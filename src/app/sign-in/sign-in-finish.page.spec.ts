import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ErrorStateMatcher } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService, GuestAccount } from '../core/auth.service';
import { AfterEditErrorStateMatcher } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { NextKey } from '../core/next-route';
import { SignInFinishPage } from './sign-in-finish.page';

@Component({ template: '<h1>Other screen</h1>' })
class OtherScreen {}

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => (resolve = res));
  return { promise, resolve };
}

const LINK_PARAMS = 'mode=signIn&oobCode=code-123&apiKey=key';

class FakeAuthService {
  signedIn: GuestAccount | null = null;
  finishResult: () => Promise<void> = () => Promise.resolve();
  readonly finished: { email: string; url: string }[] = [];
  readonly linksSent: { email: string; next: NextKey }[] = [];

  whenReady() {
    return Promise.resolve(this.signedIn);
  }

  isSignInLink(url: string): boolean {
    return url.includes('oobCode=');
  }

  finishSignInLink(email: string, url: string): Promise<void> {
    this.finished.push({ email, url });
    return this.finishResult();
  }

  sendSignInLink(email: string, next: NextKey): Promise<void> {
    this.linksSent.push({ email, next });
    return Promise.resolve();
  }
}

describe('SignInFinishPage', () => {
  let auth: FakeAuthService;
  let storage: GuestStorage;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in/finish', component: SignInFinishPage },
          { path: 'sign-in', component: OtherScreen },
          { path: 'flight', component: OtherScreen },
          { path: 'done', component: OtherScreen },
        ]),
        { provide: AuthService, useValue: auth },
        { provide: ErrorStateMatcher, useClass: AfterEditErrorStateMatcher },
      ],
    });
    storage = TestBed.inject(GuestStorage);
    router = TestBed.inject(Router);
  });

  async function openLink(next: string): Promise<RouterTestingHarness> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/sign-in/finish?next=${encodeURIComponent(next)}&${LINK_PARAMS}`);
    await harness.fixture.whenStable();
    return harness;
  }

  function text(harness: RouterTestingHarness): string {
    return (harness.routeNativeElement as HTMLElement).textContent ?? '';
  }

  function button(harness: RouterTestingHarness, label: RegExp): HTMLButtonElement {
    const buttons = [...(harness.routeNativeElement as HTMLElement).querySelectorAll('button')];
    const match = buttons.find((b) => label.test(b.textContent ?? ''));
    if (!match) {
      throw new Error(`No button matching ${label}`);
    }
    return match;
  }

  async function typeEmail(harness: RouterTestingHarness, value: string): Promise<void> {
    const input = (harness.routeNativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[type="email"]',
    )!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  it('asks for the email when this browser has none saved, then signs in and opens the screen asked for', async () => {
    const harness = await openLink('done');
    expect(text(harness)).toContain('enter the email address this link was sent to');
    expect(auth.finished).toEqual([]);

    await typeEmail(harness, 'guest@example.com');
    button(harness, /Sign in/).click();
    await harness.fixture.whenStable();

    expect(auth.finished[0].email).toBe('guest@example.com');
    expect(auth.finished[0].url).toContain('oobCode=code-123');
    expect(router.url).toBe('/done');
  });

  it('signs in without asking when the email is saved, drops the code from the address and forgets the email', async () => {
    storage.saveSignInEmail('guest@example.com');

    await openLink('flight');

    expect(auth.finished.map((call) => call.email)).toEqual(['guest@example.com']);
    expect(router.url).toBe('/flight');
    expect(storage.loadSignInEmail()).toBeNull();
  });

  it('ignores a return address that is not one of the app screens', async () => {
    storage.saveSignInEmail('guest@example.com');

    await openLink('//evil.com');

    expect(router.url).toBe('/flight');
  });

  it('shows "Signing you in…" while it works on the link', async () => {
    storage.saveSignInEmail('guest@example.com');
    const signingIn = deferred();
    auth.finishResult = () => signingIn.promise;

    const harness = await RouterTestingHarness.create();
    void harness.navigateByUrl(`/sign-in/finish?next=flight&${LINK_PARAMS}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
    harness.fixture.detectChanges();

    expect(text(harness)).toContain('Signing you in…');
    signingIn.resolve();
  });

  it('offers a new link, with the email filled in, for an expired or used link', async () => {
    storage.saveSignInEmail('guest@example.com');
    auth.finishResult = () => Promise.reject(failure('auth/expired-action-code'));

    const harness = await openLink('done');

    expect(text(harness)).toContain('This sign-in link has expired or was already used.');
    expect(
      (harness.routeNativeElement as HTMLElement).querySelector<HTMLInputElement>('input')?.value,
    ).toBe('guest@example.com');

    button(harness, /Send a new link/).click();
    await harness.fixture.whenStable();

    expect(auth.linksSent).toEqual([{ email: 'guest@example.com', next: 'done' }]);
    expect(router.url).toBe('/sign-in?next=done');
  });

  it('forgets an email saved for another link, and leaves the field empty, when it does not match', async () => {
    storage.saveSignInEmail('earlier.guest@example.com');
    auth.finishResult = () => Promise.reject(failure('auth/invalid-email'));

    const harness = await openLink('flight');

    expect(text(harness)).toContain("That email doesn't match this link.");
    expect(text(harness)).not.toContain('earlier.guest@example.com');
    expect(
      (harness.routeNativeElement as HTMLElement).querySelector<HTMLInputElement>('input')?.value,
    ).toBe('');
    expect(storage.loadSignInEmail()).toBeNull();
  });

  it('says so when the confirmed email does not match the link', async () => {
    auth.finishResult = () => Promise.reject(failure('auth/invalid-email'));
    const harness = await openLink('flight');

    await typeEmail(harness, 'other@example.com');
    button(harness, /Sign in/).click();
    await harness.fixture.whenStable();

    expect(text(harness)).toContain("That email doesn't match this link.");
    expect(router.url).toContain('/sign-in/finish');
  });

  it('treats a link opened again after signing in as done', async () => {
    auth.signedIn = { uid: 'user-a', email: 'guest@example.com', displayName: null };

    await openLink('done');

    expect(auth.finished).toEqual([]);
    expect(router.url).toBe('/done');
  });
});
