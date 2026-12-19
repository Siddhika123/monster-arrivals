import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorStateMatcher } from '@angular/material/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { inTimeZone } from '../../testing/time-zone';
import { AuthService, type GuestAccount } from '../core/auth.service';
import { AfterEditErrorStateMatcher } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { FlightFormPage } from './flight-form.page';

const GUEST: GuestAccount = { uid: 'guest-1', email: 'guest-1@example.com', displayName: null };
const OTHER_GUEST: GuestAccount = { uid: 'guest-2', email: 'guest-2@example.com', displayName: null };

describe('FlightFormPage', () => {
  let fixture: ComponentFixture<FlightFormPage>;
  let storage: GuestStorage;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T12:00:00Z'));
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
  });

  /** Opens the form signed in as `account`, like the flight route does. */
  async function openForm(account: GuestAccount = GUEST): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal(account) } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { account } } } },
        { provide: ErrorStateMatcher, useClass: AfterEditErrorStateMatcher },
      ],
    });
    storage = TestBed.inject(GuestStorage);
    storage.setActiveUser(account.uid);
    await reopenForm();
  }

  /** A reload: a fresh form, reading what the browser kept. */
  async function reopenForm(): Promise<void> {
    fixture?.destroy();
    fixture = TestBed.createComponent(FlightFormPage);
    await fixture.whenStable();
  }

  function input(id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`);
  }

  function field(id: string): HTMLElement {
    return input(id).closest('mat-form-field')!;
  }

  /** The error shown under a field, or '' when none is shown. */
  function errorFor(id: string): string {
    return field(id).querySelector('mat-error')?.textContent?.trim() ?? '';
  }

  function hintsFor(id: string): string[] {
    return [...field(id).querySelectorAll('mat-hint')].map((hint) => hint.textContent!.trim());
  }

  async function type(id: string, text: string): Promise<void> {
    const element = input(id);
    element.focus();
    element.value = text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  async function leave(id: string): Promise<void> {
    input(id).blur();
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    await fixture.whenStable();
  }

  function button(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  /** Waits out the pause before the draft is written. */
  async function draftSaved(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  describe('airline', () => {
    async function pickAirline(typed: string, name: string): Promise<void> {
      await type('airline', typed);
      const option = [...document.querySelectorAll<HTMLElement>('mat-option')].find((item) =>
        item.textContent?.includes(name),
      );
      option!.click();
      await fixture.whenStable();
    }

    it('fills the airline code into an empty flight number', async () => {
      await openForm();

      await pickAirline('jetb', 'JetBlue');

      expect(input('airline').value).toBe('JetBlue');
      expect(input('flight-number').value).toBe('B6');
    });

    it('replaces a flight number that holds only another code', async () => {
      await openForm();
      await type('flight-number', 'AA');

      await pickAirline('jetb', 'JetBlue');

      expect(input('flight-number').value).toBe('B6');
    });

    it('leaves a full flight number alone', async () => {
      await openForm();
      await type('flight-number', 'AA1234');

      await pickAirline('jetb', 'JetBlue');

      expect(input('flight-number').value).toBe('AA1234');
    });
  });

  describe('arrival date', () => {
    it('keeps a typed 2026-12-25 on 25 December in a US time zone', async () => {
      await inTimeZone('America/New_York', async () => {
        await openForm();

        await type('arrival-date', '2026-12-25');
        await leave('arrival-date');
        await draftSaved();

        expect(input('arrival-date').value).toBe('12/25/2026');
        expect(hintsFor('arrival-date')).toEqual(['Landing on Friday, December 25, 2026.']);
        expect(storage.loadDraft(GUEST.uid)).toMatchObject({ arrivalDate: '2026-12-25' });
      });
    });

    it('reads a 2-digit year as this century', async () => {
      await openForm();

      await type('arrival-date', '12/25/26');
      await leave('arrival-date');

      expect(input('arrival-date').value).toBe('12/25/2026');
    });

    it('shows a single error for a past date', async () => {
      await openForm();

      await type('arrival-date', '12/01/2026');
      await leave('arrival-date');

      expect(errorFor('arrival-date')).toBe("Arrival date can't be in the past.");
    });

    it("doesn't flag the empty date when the calendar button takes focus", async () => {
      await openForm();
      input('arrival-date').focus();

      field('arrival-date').querySelector<HTMLButtonElement>('mat-datepicker-toggle button')!.click();
      await fixture.whenStable();

      expect(errorFor('arrival-date')).toBe('');
    });
  });

  describe('arrival time', () => {
    it.each(['14:47', '2:47 PM', '1447'])('reads a typed %j as 14:47', async (typed) => {
      await openForm();

      await type('arrival-time', typed);
      await leave('arrival-time');

      expect(input('arrival-time').value).toBe('14:47');
      expect(errorFor('arrival-time')).toBe('');
    });

    it('explains a time it cannot read', async () => {
      await openForm();

      await type('arrival-time', '25:00');
      await leave('arrival-time');

      expect(errorFor('arrival-time')).toBe('Enter a time like 14:30 or 2:30 PM.');
    });

    it('opens the time list on a typed time between the 15-minute steps', async () => {
      await openForm();
      await type('arrival-time', '14:47');
      await leave('arrival-time');

      field('arrival-time').querySelector<HTMLButtonElement>('mat-timepicker-toggle button')!.click();
      await fixture.whenStable();

      const labels = [...document.querySelectorAll('mat-option')].map((option) =>
        option.textContent!.trim(),
      );
      const at = labels.indexOf('14:45');
      expect(labels.slice(at, at + 3)).toEqual(['14:45', '14:47', '15:00']);
      expect(document.querySelector('mat-option[aria-selected="true"]')?.textContent?.trim()).toBe(
        '14:47',
      );
    });
  });

  describe('number of guests', () => {
    it('adds the first guest to an empty field', async () => {
      await openForm();

      button('Add a guest').click();
      await fixture.whenStable();

      expect(input('guests').value).toBe('1');
    });

    it('keeps focus on the button, so the guest can press it again', async () => {
      await openForm();
      const add = button('Add a guest');
      add.focus();

      add.click();
      await fixture.whenStable();

      expect(document.activeElement).toBe(add);
    });

    it('stops at 1 and at 10', async () => {
      await openForm();

      await type('guests', '1');
      expect(button('Remove a guest').getAttribute('aria-disabled')).toBe('true');
      expect(button('Add a guest').getAttribute('aria-disabled')).not.toBe('true');

      await type('guests', '10');
      expect(button('Add a guest').getAttribute('aria-disabled')).toBe('true');
      button('Add a guest').click();
      await fixture.whenStable();
      expect(input('guests').value).toBe('10');
    });
  });

  describe('comments', () => {
    it('shows the counter from 375 characters', async () => {
      await openForm();

      await type('comments', 'a'.repeat(374));
      expect(hintsFor('comments')).not.toContain('374 of 500 characters');

      await type('comments', 'a'.repeat(375));
      expect(hintsFor('comments')).toContain('375 of 500 characters');
    });

    it('flags comments over 500 characters once the guest leaves the field', async () => {
      await openForm();

      await type('comments', 'a'.repeat(501));
      expect(errorFor('comments')).toBe('');
      await leave('comments');

      expect(errorFor('comments')).toBe('Shorten your comments by 1 character. The limit is 500.');
    });
  });

  describe('when errors appear', () => {
    it('shows no error for an empty field the guest only tabbed past', async () => {
      await openForm();

      input('airline').focus();
      await leave('airline');

      expect(errorFor('airline')).toBe('');
    });

    it('shows every missing field and focuses the summary after a failed submit', async () => {
      await openForm();

      await submit();

      expect(errorFor('airline')).toBe('Enter your airline.');
      expect(errorFor('flight-number')).toBe('Enter your flight number.');
      expect(errorFor('arrival-date')).toBe('Enter your arrival date.');
      expect(errorFor('arrival-time')).toBe('Enter your arrival time.');
      expect(errorFor('guests')).toBe('Enter the number of guests.');
      expect(errorFor('comments')).toBe('');

      const summary = fixture.nativeElement.querySelector('app-error-summary');
      expect(document.activeElement).toBe(summary);
      expect(summary.getAttribute('role')).toBe('alert');
      const links = [...summary.querySelectorAll('a')].map((link) => link.getAttribute('href'));
      expect(links).toEqual([
        '#airline',
        '#flight-number',
        '#arrival-date',
        '#arrival-time',
        '#guests',
      ]);
    });

    it('moves focus to the date input, not its calendar button, from the summary', async () => {
      await openForm();
      await submit();

      fixture.nativeElement.querySelector('app-error-summary a[href="#arrival-date"]').click();
      await fixture.whenStable();

      expect(document.activeElement).toBe(input('arrival-date'));
    });
  });

  describe('draft', () => {
    it('restores every field after a reload', async () => {
      await openForm();
      await type('airline', 'Island Hopper Air');
      await type('flight-number', 'IH 204');
      await type('arrival-date', '12/20/2026');
      await leave('arrival-date');
      await type('arrival-time', '14:30');
      await leave('arrival-time');
      await type('guests', '3');
      await type('comments', 'Two surfboards');
      await draftSaved();

      await reopenForm();

      expect(input('airline').value).toBe('Island Hopper Air');
      expect(input('flight-number').value).toBe('IH 204');
      expect(input('arrival-date').value).toBe('12/20/2026');
      expect(input('arrival-time').value).toBe('14:30');
      expect(input('guests').value).toBe('3');
      expect(input('comments').value).toBe('Two surfboards');
      expect(fixture.nativeElement.textContent).toContain('Welcome back. We kept what you entered.');
    });

    it("doesn't restore a draft another account saved on this device", async () => {
      await openForm(OTHER_GUEST);
      await type('airline', 'JetBlue');
      await draftSaved();
      fixture.destroy();
      TestBed.resetTestingModule();

      await openForm(GUEST);

      expect(input('airline').value).toBe('');
      expect(fixture.nativeElement.textContent).not.toContain('Welcome back');
    });

    it('shows no welcome-back note on a first visit', async () => {
      await openForm();

      expect(fixture.nativeElement.textContent).not.toContain('Welcome back');
    });
  });
});
