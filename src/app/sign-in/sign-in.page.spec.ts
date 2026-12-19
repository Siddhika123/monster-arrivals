import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ErrorStateMatcher } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { AfterEditErrorStateMatcher } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { NextKey } from '../core/next-route';
import { SignInPage } from './sign-in.page';

@Component({ template: '<h1>Flight details</h1>' })
class FlightScreen {}

/** A promise the test settles by hand, to hold a call "in flight". */
function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
}

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

/** Records sign-in calls; each test decides how they settle. */
class FakeAuthService {
  googleResult: () => Promise<void> = () => Promise.resolve();
  linkResult: () => Promise<void> = () => Promise.resolve();
  readonly linksSent: { email: string; next: NextKey }[] = [];

  whenReady() {
    return Promise.resolve(null);
  }

  signInWithGoogle(): Promise<void> {
    return this.googleResult();
  }

  sendSignInLink(email: string, next: NextKey): Promise<void> {
    this.linksSent.push({ email, next });
    return this.linkResult();
  }
}

describe('SignInPage', () => {
  let auth: FakeAuthService;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in', component: SignInPage },
          { path: 'flight', component: FlightScreen },
        ]),
        { provide: AuthService, useValue: auth },
        { provide: ErrorStateMatcher, useClass: AfterEditErrorStateMatcher },
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/sign-in?next=flight');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Lets a settled call finish its follow-up work, then renders. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  function page(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function button(label: RegExp): HTMLButtonElement {
    const match = [...page().querySelectorAll('button')].find((b) => label.test(b.textContent ?? ''));
    if (!match) {
      throw new Error(`No button matching ${label}`);
    }
    return match;
  }

  it("explains that nothing was sent when the session ended as the form was sent", async () => {
    await harness.navigateByUrl('/flight');

    await TestBed.inject(Router).navigateByUrl('/sign-in?next=flight', {
      state: { sessionEnded: true },
    });
    await harness.fixture.whenStable();

    expect(page().textContent?.replace(/\s+/g, ' ')).toContain(
      "You were signed out, so your details weren't sent. Sign in with the same account to pick up where you left off.",
    );
  });

  it('shows no signed-out notice on an ordinary visit', () => {
    expect(page().textContent).not.toContain('You were signed out');
  });

  async function typeEmail(value: string): Promise<void> {
    const input = page().querySelector<HTMLInputElement>('input[type="email"]')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  async function sendLinkTo(address: string): Promise<void> {
    await typeEmail(address);
    button(/Email me a link/).click();
    await harness.fixture.whenStable();
  }

  it('offers Google first, then the email link', () => {
    const labels = [...page().querySelectorAll('button')].map((b) => b.textContent?.trim());

    expect(labels[0]).toContain('Continue with Google');
    expect(labels[1]).toContain('Email me a link');
  });

  it('opens the form after Google sign-in', async () => {
    button(/Continue with Google/).click();
    await harness.fixture.whenStable();

    expect(page().querySelector('h1')?.textContent).toBe('Flight details');
  });

  it('points to Google when the daily email limit is reached', async () => {
    auth.linkResult = () => Promise.reject(failure('auth/quota-exceeded'));

    await sendLinkTo('guest@example.com');

    expect(page().querySelector('[role="alert"]')?.textContent).toContain(
      'Continue with Google instead.',
    );
  });

  for (const code of ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment']) {
    it(`points to the email link or another browser for ${code}`, async () => {
      auth.googleResult = () => Promise.reject(failure(code));

      button(/Continue with Google/).click();
      await harness.fixture.whenStable();

      expect(page().querySelector('[role="alert"]')?.textContent).toMatch(
        /use the email link below, or open this page in Safari or Chrome\./i,
      );
    });
  }

  it('shows a quiet hint, with no error styling, when the Google window closes', async () => {
    auth.googleResult = () => Promise.reject(failure('auth/popup-closed-by-user'));

    button(/Continue with Google/).click();
    await harness.fixture.whenStable();

    expect(page().querySelector('[role="alert"]')).toBeNull();
    expect(page().querySelector('.notice--error')).toBeNull();
    expect(page().textContent).toContain('The Google window closed.');
  });

  it('sends one email for a double tap, and reads "Sending…" until the call settles', async () => {
    const sending = deferred();
    auth.linkResult = () => sending.promise;
    await typeEmail('guest@example.com');

    button(/Email me a link/).click();
    await harness.fixture.whenStable();
    button(/Sending…/).click();
    await harness.fixture.whenStable();

    expect(auth.linksSent).toEqual([{ email: 'guest@example.com', next: 'flight' }]);
    expect(button(/Sending…/).getAttribute('aria-disabled')).toBe('true');

    sending.resolve();
    await settle();

    expect(page().querySelector('h1')?.textContent).toBe('Check your email');
    expect(page().textContent).toContain('We sent a sign-in link to guest@example.com.');
    expect(TestBed.inject(GuestStorage).loadSignInEmail()).toBe('guest@example.com');
  });

  it('shows the required error only after a submit attempt', async () => {
    const input = page().querySelector<HTMLInputElement>('input[type="email"]')!;
    input.dispatchEvent(new Event('focus'));
    input.dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
    expect(page().querySelector('mat-error')).toBeNull();

    button(/Email me a link/).click();
    await harness.fixture.whenStable();

    expect(page().querySelector('mat-error')?.textContent).toContain('Enter your email address.');
    expect(auth.linksSent).toEqual([]);
  });

  it('hides an error while the guest corrects the field, and checks again when they leave it', async () => {
    button(/Email me a link/).click();
    await harness.fixture.whenStable();
    expect(page().querySelector('mat-error')?.textContent).toContain('Enter your email address.');

    const input = page().querySelector<HTMLInputElement>('input[type="email"]')!;
    input.focus();
    await typeEmail('g');
    expect(page().querySelector('mat-error')).toBeNull();

    input.blur();
    await harness.fixture.whenStable();
    expect(page().querySelector('mat-error')?.textContent).toContain(
      'Enter an email address like name@example.com.',
    );
  });

  it('keeps "Send the link again" off for 60 seconds, with its reason, then turns it on', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    await sendLinkTo('guest@example.com');

    const resend = button(/Send the link again/);
    expect(resend.getAttribute('aria-disabled')).toBe('true');
    expect(page().textContent).toContain('You can send it again in 60 seconds.');

    vi.advanceTimersByTime(59_000);
    await harness.fixture.whenStable();
    expect(page().textContent).toContain('You can send it again in 1 second.');
    expect(button(/Send the link again/).getAttribute('aria-disabled')).toBe('true');

    vi.advanceTimersByTime(1_000);
    await harness.fixture.whenStable();
    expect(button(/Send the link again/).getAttribute('aria-disabled')).not.toBe('true');
    expect(page().textContent).not.toContain('You can send it again');

    button(/Send the link again/).click();
    await harness.fixture.whenStable();
    expect(auth.linksSent.length).toBe(2);
  });

  it('goes back to the email field with "Use a different email"', async () => {
    await sendLinkTo('guest@example.com');

    button(/Use a different email/).click();
    await harness.fixture.whenStable();

    expect(page().querySelector('h1')?.textContent).toBe('Sign in');
    expect(page().querySelector<HTMLInputElement>('input[type="email"]')?.value).toBe(
      'guest@example.com',
    );
  });
});
