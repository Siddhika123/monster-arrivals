import { LiveAnnouncer } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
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
import { ActivatedRoute, Router } from '@angular/router';
import { format, isValid } from 'date-fns';
import { fromEvent, map, merge } from 'rxjs';
import { AuthService, type GuestAccount } from '../core/auth.service';
import { revealAllErrors } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { leaveWhenSignedOut } from '../core/leave-when-signed-out';
import { AppIcon } from '../shell/icon';
import type { SignInScreenState } from '../sign-in/sign-in.page';
import { findAirlineByName, findAirlines } from './airlines';
import { CalendarHeader } from './calendar-header';
import { arrivalTimeOptions, DATE_IN_WORDS, provideFlightDates } from './date-formats';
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
import {
  buildFlightInfoPayload,
  FlightDetails,
  FlightInfoPayload,
  normalizeFlightNumber,
} from './flight-info.api';
import { FlightSubmission } from './flight-submission';
import { FailedOutcome, outcomeMessage } from './submit-outcome';

/** The comments counter appears once the guest has used three quarters of the limit. */
const COMMENT_COUNTER_FROM = MAX_COMMENT_LENGTH * 0.75;

/** After this long without a reply, screen readers hear that sending goes on. */
const STILL_SENDING_AFTER_MS = 5_000;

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
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly submission = inject(FlightSubmission);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly injector = inject(Injector);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly account = inject(ActivatedRoute).snapshot.data['account'] as GuestAccount | null;
  private readonly summary = viewChild(ErrorSummary);
  private readonly outcomePanel = viewChild<ElementRef<HTMLElement>>('outcomePanel');
  private destroyed = false;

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
        // Signal Forms ignores a submit while this runs, so a double tap or a
        // second Enter sends once.
        action: async (fields) => {
          await this.send(fields().value());
          return undefined;
        },
        onInvalid: (fields) => {
          this.failure.set(null);
          revealAllErrors(fields);
          this.submitFailed.set(true);
          afterNextRender(() => this.summary()?.focus(), { injector: this.injector });
        },
      },
    },
  );

  private readonly submitFailed = signal(false);

  /** How the last submit failed, shown above the button until the next submit. */
  protected readonly failure = signal<FailedOutcome | null>(null);
  protected readonly failureMessage = computed(() => {
    const failure = this.failure();
    return failure ? outcomeMessage(failure) : null;
  });

  private readonly online = signal(this.isOnline());
  /** After an offline failure, sending again waits until the connection returns. */
  protected readonly waitingForConnection = computed(
    () => this.failure()?.kind === 'offline' && !this.online(),
  );
  protected readonly submitting = computed(() => this.flightForm().submitting());
  protected readonly submitLabel = computed(() => {
    if (this.submitting()) {
      return 'Submitting…';
    }
    return this.failure() ? 'Send details again' : 'Send flight details';
  });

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
      ? `Landing on ${format(date, DATE_IN_WORDS)}.`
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

    // A submit that finds the session gone moves to sign-in itself, with a
    // notice, so it is left to finish.
    leaveWhenSignedOut(this.account?.uid, () => this.submitting());
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));

    const window = this.window;
    if (window) {
      merge(fromEvent(window, 'online'), fromEvent(window, 'offline'))
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.connectionChanged());
    }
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

  private async send(model: FlightFormModel): Promise<void> {
    this.failure.set(null);
    const payload = buildFlightInfoPayload(toFlightDetails(model));
    const stillSending = setTimeout(
      () => this.announcer.announce('Still sending…'),
      STILL_SENDING_AFTER_MS,
    );
    const outcome = await this.submission.submit(payload).finally(() => clearTimeout(stillSending));
    // The guest signed out on this screen while it was sending, so it is gone.
    if (this.destroyed) {
      return;
    }

    switch (outcome.kind) {
      case 'success':
        // After a sign-out in another tab nothing is kept for the guest, and
        // the screen moves to sign-in once the send is over.
        if (this.auth.user()?.uid === this.account?.uid) {
          await this.finish(payload);
        }
        return;
      case 'sessionEnded':
        // Autosave already holds the draft, and it comes back when the guest
        // signs in again with the same account.
        await this.router.navigate(['/sign-in'], {
          queryParams: { next: 'flight' },
          state: { sessionEnded: true } satisfies SignInScreenState,
        });
        return;
      default:
        this.online.set(this.isOnline());
        this.failure.set(outcome);
        afterNextRender(() => this.outcomePanel()?.nativeElement.focus(), {
          injector: this.injector,
        });
    }
  }

  /** Keeps what was sent for the done screen, then replaces the form in history. */
  private async finish(payload: FlightInfoPayload): Promise<void> {
    if (this.account) {
      this.storage.saveDoneSummary(this.account.uid, payload);
    }
    this.storage.clearDraft();
    await this.router.navigateByUrl('/done', { replaceUrl: true });
  }

  private connectionChanged(): void {
    const wasWaiting = this.waitingForConnection();
    this.online.set(this.isOnline());
    if (wasWaiting && this.online()) {
      this.announcer.announce("You're back online. You can send your details again.");
    }
  }

  private isOnline(): boolean {
    return this.window?.navigator.onLine ?? true;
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

/** The form's values as the endpoint client takes them. Only called for a valid form. */
function toFlightDetails(model: FlightFormModel): FlightDetails {
  return {
    airline: model.airline,
    flightNumber: model.flightNumber,
    arrivalDate: model.arrivalDate!,
    arrivalTime: model.arrivalTime!,
    numOfGuests: parseGuestCount(model.numOfGuests)!,
    comments: model.comments,
  };
}
