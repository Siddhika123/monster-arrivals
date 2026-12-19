import { LiveAnnouncer } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { MatAutocomplete, MatAutocompleteTrigger, MatOption } from '@angular/material/autocomplete';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from '@angular/material/datepicker';
import {
  MatError,
  MatFormField,
  MatHint,
  MatInput,
  MatLabel,
  MatPrefix,
  MatSuffix,
} from '@angular/material/input';
import { MatTimepicker, MatTimepickerInput, MatTimepickerToggle } from '@angular/material/timepicker';
import { ActivatedRoute } from '@angular/router';
import { format, isValid } from 'date-fns';
import { map } from 'rxjs';
import type { GuestAccount } from '../core/auth.service';
import { revealAllErrors } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { AppIcon } from '../shell/icon';
import { findAirlineByName, findAirlines } from './airlines';
import { CalendarHeader } from './calendar-header';
import { arrivalTimeOptions, provideFlightDates } from './date-formats';
import { ErrorSummary, ErrorSummaryEntry } from './error-summary';
import { fromFlightDraft, toFlightDraft } from './flight-draft';
import {
  EMPTY_FLIGHT_FORM,
  fieldErrorMessage,
  FlightFormModel,
  flightFormSchema,
  isAirlineCodeOnly,
  MAX_COMMENT_LENGTH,
  MAX_GUESTS,
  MIN_GUESTS,
  parseGuestCount,
} from './flight-form.schema';
import { normalizeFlightNumber } from './flight-info.api';

/** The comments counter appears once the guest has used three quarters of the limit. */
const COMMENT_COUNTER_FROM = 375;

/** Each field's input, in screen order, for the error summary's links. */
const INPUT_IDS: Record<keyof FlightFormModel, string> = {
  airline: 'airline',
  flightNumber: 'flight-number',
  arrivalDate: 'arrival-date',
  arrivalTime: 'arrival-time',
  numOfGuests: 'guests',
  comments: 'comments',
};

@Component({
  selector: 'app-flight-form-page',
  imports: [
    AppIcon,
    CdkTextareaAutosize,
    ErrorSummary,
    FormField,
    FormRoot,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatPrefix,
    MatSuffix,
    MatTimepicker,
    MatTimepickerInput,
    MatTimepickerToggle,
  ],
  providers: [provideFlightDates()],
  templateUrl: './flight-form.page.html',
  styleUrl: './flight-form.page.scss',
})
export class FlightFormPage {
  private readonly storage = inject(GuestStorage);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly injector = inject(Injector);
  private readonly account = inject(ActivatedRoute).snapshot.data['account'] as GuestAccount | null;
  private readonly summary = viewChild(ErrorSummary);

  private readonly restoredDraft = this.account
    ? fromFlightDraft(this.storage.loadDraft(this.account.uid))
    : null;
  /** True when the guest's earlier input was put back, so they're asked to check it. */
  protected readonly draftRestored = this.restoredDraft !== null;

  protected readonly flightForm = form(
    signal<FlightFormModel>(this.restoredDraft ?? { ...EMPTY_FLIGHT_FORM }),
    flightFormSchema,
    {
      submission: {
        // Sending is added together with the screen's outcome messages.
        action: async () => undefined,
        onInvalid: (fields) => {
          revealAllErrors(fields);
          this.submitFailed.set(true);
          afterNextRender(() => this.summary()?.focus(), { injector: this.injector });
        },
      },
    },
  );

  private readonly submitFailed = signal(false);

  protected readonly errors = {
    airline: computed(() => fieldErrorMessage(this.flightForm.airline)),
    flightNumber: computed(() => fieldErrorMessage(this.flightForm.flightNumber)),
    arrivalDate: computed(() => fieldErrorMessage(this.flightForm.arrivalDate)),
    arrivalTime: computed(() => fieldErrorMessage(this.flightForm.arrivalTime)),
    numOfGuests: computed(() => fieldErrorMessage(this.flightForm.numOfGuests)),
    comments: computed(() => fieldErrorMessage(this.flightForm.comments)),
  };

  /** After a failed submit, every field that still has a problem. */
  protected readonly summaryEntries = computed<ErrorSummaryEntry[]>(() => {
    if (!this.submitFailed()) {
      return [];
    }
    return (Object.keys(INPUT_IDS) as (keyof FlightFormModel)[])
      .map((key) => ({ inputId: INPUT_IDS[key], message: this.errors[key]() }))
      .filter((entry) => entry.message !== '');
  });

  protected readonly airlineMatches = computed(() =>
    findAirlines(this.flightForm.airline().value()),
  );

  protected readonly dateHint = computed(() => {
    const field = this.flightForm.arrivalDate();
    const date = field.value();
    return date && isValid(date) && field.valid()
      ? `Landing on ${format(date, 'EEEE, MMMM d, yyyy')}.`
      : 'The landing date on your ticket, like 12/25/2026.';
  });

  protected readonly timeOptions = computed(() =>
    arrivalTimeOptions(this.flightForm.arrivalTime().value()),
  );

  /** Phones get the full-screen calendar, which is easier to tap. */
  protected readonly isPhone = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 599.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  private readonly guestCount = computed(() =>
    parseGuestCount(this.flightForm.numOfGuests().value()),
  );
  protected readonly canRemoveGuest = computed(() => (this.guestCount() ?? 0) > MIN_GUESTS);
  protected readonly canAddGuest = computed(() => {
    const count = this.guestCount();
    return count === null || count < MAX_GUESTS;
  });

  protected readonly commentLength = computed(() => this.flightForm.comments().value().length);
  protected readonly showCommentCounter = computed(
    () => this.commentLength() >= COMMENT_COUNTER_FROM,
  );
  protected readonly maxCommentLength = MAX_COMMENT_LENGTH;
  protected readonly calendarHeader = CalendarHeader;

  constructor() {
    // Saves the draft as the guest types, so a reload or a new sign-in keeps
    // their input. The first run is the form as it opened, which is already
    // stored.
    let opening = true;
    effect(() => {
      const draft = toFlightDraft(this.flightForm().value());
      if (opening) {
        opening = false;
        return;
      }
      if (!this.account) {
        return;
      }
      if (draft) {
        this.storage.saveDraft(this.account.uid, draft);
      } else {
        this.storage.clearDraft();
      }
    });
  }

  /** Puts the airline's code into the flight number, unless the guest typed more than a code. */
  protected airlinePicked(name: string): void {
    const airline = findAirlineByName(name);
    const flightNumber = this.flightForm.flightNumber();
    const current = normalizeFlightNumber(flightNumber.value());
    if (!airline || (current !== '' && !isAirlineCodeOnly(current))) {
      return;
    }
    flightNumber.value.set(airline.code);
    this.announcer.announce(`Flight number starts with ${airline.code}.`);
  }

  protected changeGuests(step: 1 | -1, event: Event): void {
    // A click inside a form field normally moves focus to its input. Keeping
    // focus on the button lets the guest press it again, and keeps screen
    // reader users where they were.
    event.stopPropagation();
    if (step === 1 ? !this.canAddGuest() : !this.canRemoveGuest()) {
      return;
    }
    const count = this.guestCount();
    const next =
      count === null ? MIN_GUESTS : Math.min(Math.max(count + step, MIN_GUESTS), MAX_GUESTS);
    this.flightForm.numOfGuests().value.set(String(next));
    this.announcer.announce(next === 1 ? '1 guest' : `${next} guests`);
  }
}
