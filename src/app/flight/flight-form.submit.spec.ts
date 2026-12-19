import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ErrorStateMatcher } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AuthService, GuestAccount } from '../core/auth.service';
import { AfterEditErrorStateMatcher } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { FLIGHT_INFO_URL, FlightInfoApi } from './flight-info.api';
import { FlightFormPage } from './flight-form.page';

const GUEST: GuestAccount = { uid: 'guest-1', email: 'guest-1@example.com', displayName: null };

@Component({ template: '<h1>Sign in</h1>' })
class SignInScreen {}

@Component({ template: "<h1>You're all set</h1>" })
class DoneScreen {}

class FakeAuthService {
  readonly user = signal<GuestAccount | null>(GUEST);
  readonly recheckSession = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
}

describe('FlightFormPage submit', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let auth: FakeAuthService;
  let storage: GuestStorage;
  let announce: ReturnType<typeof vi.spyOn>;
  let online: boolean;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T12:00:00Z'));
    Element.prototype.scrollIntoView = vi.fn();
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'flight', resolve: { account: () => GUEST }, component: FlightFormPage },
          { path: 'sign-in', component: SignInScreen },
          { path: 'done', component: DoneScreen },
        ]),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: ErrorStateMatcher, useClass: AfterEditErrorStateMatcher },
      ],
    });
    storage = TestBed.inject(GuestStorage);
    storage.setActiveUser(GUEST.uid);
    http = TestBed.inject(HttpTestingController);
    announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/flight');
  });

  afterEach(() => {
    // A draft write still waiting would otherwise land in the next test.
    storage.clearDraft();
    vi.useRealTimers();
    vi.restoreAllMocks();
    http.verify();
  });

  function page(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function input(id: string): HTMLInputElement {
    return page().querySelector(`#${id}`)!;
  }

  function submitButton(): HTMLButtonElement {
    return page().querySelector('button[type="submit"]')!;
  }

  function panel(): HTMLElement | null {
    return page().querySelector('.outcome');
  }

  /** Lets a settled call finish its follow-up work, then renders. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  async function type(id: string, text: string): Promise<void> {
    const element = input(id);
    element.value = text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();
  }

  async function fillValidForm(): Promise<void> {
    await type('airline', 'JetBlue');
    await type('flight-number', 'B6 123');
    await type('arrival-date', '12/25/2026');
    await type('arrival-time', '14:30');
    await type('guests', '2');
  }

  async function submit(): Promise<void> {
    submitButton().click();
    await settle();
  }

  /** The request the form sent, once it has gone out. */
  function sentRequest(): Promise<TestRequest> {
    return vi.waitFor(() => http.expectOne(FLIGHT_INFO_URL));
  }

  function expectEveryValueKept(): void {
    expect(input('airline').value).toBe('JetBlue');
    expect(input('flight-number').value).toBe('B6 123');
    expect(input('arrival-date').value).toBe('12/25/2026');
    expect(input('arrival-time').value).toBe('14:30');
    expect(input('guests').value).toBe('2');
  }

  it('shows the offline message, sends nothing, and lets the guest send again once back online', async () => {
    await fillValidForm();
    online = false;

    await submit();

    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe("Your details weren't sent");
    expect(panel()?.textContent).toContain('Your device was offline.');
    expect(document.activeElement).toBe(panel());
    expect(TestBed.inject(Router).url).toBe('/flight');
    expect(submitButton().getAttribute('aria-disabled')).toBe('true');
    expect(page().textContent).toContain("You can send again once you're back online.");
    expectEveryValueKept();

    online = true;
    window.dispatchEvent(new Event('online'));
    await settle();

    expect(submitButton().getAttribute('aria-disabled')).not.toBe('true');
    expect(announce).toHaveBeenCalledWith("You're back online. You can send your details again.");
    http.expectNone(FLIGHT_INFO_URL);

    await submit();
    (await sentRequest()).flush('true');
    await settle();
  });

  it('keeps every value and offers to send again when the details are not accepted', async () => {
    await fillValidForm();
    await submit();

    (await sentRequest()).flush('false');
    await settle();

    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe("We couldn't accept your details");
    expect(panel()?.textContent).toContain('not with what you entered');
    expect(panel()?.getAttribute('role')).toBe('alert');
    expect(document.activeElement).toBe(panel());
    expect(submitButton().textContent?.trim()).toBe('Send details again');
    expectEveryValueKept();
  });

  it.each([
    {
      outcome: 'unreachable',
      reply: (request: TestRequest) => request.error(new ProgressEvent('error')),
      title: "We couldn't connect to our server",
    },
    {
      outcome: 'a server error',
      reply: (request: TestRequest) =>
        request.flush('oops', { status: 500, statusText: 'Server Error' }),
      title: 'Something went wrong on our side',
    },
    {
      outcome: 'a dropped connection',
      reply: (request: TestRequest) => {
        online = false;
        request.error(new ProgressEvent('error'));
      },
      title: "We can't tell if your details arrived",
    },
  ])('shows its own message for $outcome and keeps every value', async ({ reply, title }) => {
    await fillValidForm();
    await submit();

    reply(await sentRequest());
    await settle();

    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe(title);
    expectEveryValueKept();
  });

  it('says the details may have arrived when the reply takes too long', async () => {
    vi.spyOn(TestBed.inject(FlightInfoApi), 'send').mockResolvedValue({ kind: 'timeout' });
    await fillValidForm();

    await submit();

    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe(
      "We can't tell if your details arrived",
    );
    expect(panel()?.textContent).toContain("We didn't get a reply in time.");
    expectEveryValueKept();
  });

  it('says nothing was sent only when the device was offline before sending', async () => {
    await fillValidForm();
    await submit();

    online = false;
    (await sentRequest()).error(new ProgressEvent('error'));
    await settle();

    expect(panel()?.textContent).toContain('Your connection dropped while they were being sent.');
    expect(panel()?.textContent).not.toContain("weren't sent");
  });

  it('sends the same details again from the retry button', async () => {
    await fillValidForm();
    await submit();
    const first = await sentRequest();
    first.flush('false');
    await settle();

    await submit();

    const second = await sentRequest();
    expect(second.request.body).toEqual(first.request.body);
    second.flush('true');
    await settle();
  });

  it('sends once when the guest taps twice or presses Enter again', async () => {
    await fillValidForm();

    submitButton().click();
    submitButton().click();
    page().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();

    (await sentRequest()).flush('true');
    await settle();
  });

  it('reads "Submitting…" while the details are on their way', async () => {
    await fillValidForm();

    await submit();
    const request = await sentRequest();

    expect(submitButton().textContent?.trim()).toBe('Submitting…');
    expect(submitButton().getAttribute('aria-disabled')).toBe('true');
    request.flush('true');
    await settle();
  });

  it('sends the guest to sign in, keeping their input, when the session has ended', async () => {
    // The check signs the guest out as it finds the session gone, and the
    // page can hear about the sign-out before the check returns.
    auth.recheckSession.mockImplementation(async () => {
      auth.user.set(null);
      await harness.fixture.whenStable();
      return false;
    });
    await fillValidForm();
    await new Promise((resolve) => setTimeout(resolve, 350));

    await submit();

    expect(TestBed.inject(Router).url).toBe('/sign-in?next=flight');
    expect(TestBed.inject(Location).getState()).toMatchObject({ sessionEnded: true });
    expect(storage.loadDraft(GUEST.uid)).toMatchObject({ airline: 'JetBlue', numOfGuests: '2' });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it("shows the unreachable message, and doesn't send to sign in, when the session check can't connect", async () => {
    auth.recheckSession.mockRejectedValue(
      Object.assign(new Error('offline'), { code: 'auth/network-request-failed' }),
    );
    await fillValidForm();

    await submit();

    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe(
      "We couldn't connect to our server",
    );
    expect(TestBed.inject(Router).url).toBe('/flight');
    expectEveryValueKept();
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('moves to sign in, leaving no draft behind, when another tab signs out', async () => {
    await type('airline', 'JetBlue');

    // The other tab cleared storage; this tab only hears that nobody is signed in.
    localStorage.clear();
    storage.setActiveUser(null);
    auth.user.set(null);
    await settle();

    expect(TestBed.inject(Router).url).toBe('/sign-in');
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('keeps nothing and stays on sign-in when the guest signs out here while sending', async () => {
    await fillValidForm();
    await submit();
    const request = await sentRequest();

    // What the header's Sign out does.
    storage.setActiveUser(null);
    storage.clearAll();
    auth.user.set(null);
    await TestBed.inject(Router).navigateByUrl('/sign-in');
    request.flush('true');
    await settle();

    expect(TestBed.inject(Router).url).toBe('/sign-in');
    expect(sessionStorage.length).toBe(0);
  });

  it('shows the plain sign-in screen when the guest signs out here during the session check', async () => {
    let finishCheck!: (signedIn: boolean) => void;
    auth.recheckSession.mockImplementation(
      () => new Promise<boolean>((resolve) => (finishCheck = resolve)),
    );
    await fillValidForm();
    await submit();

    // What the header's Sign out does.
    storage.setActiveUser(null);
    storage.clearAll();
    auth.user.set(null);
    await TestBed.inject(Router).navigateByUrl('/sign-in');
    finishCheck(false);
    await settle();

    expect(TestBed.inject(Router).url).toBe('/sign-in');
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('keeps nothing and moves to sign-in when another tab signs out while sending', async () => {
    await fillValidForm();
    await submit();
    const request = await sentRequest();

    localStorage.clear();
    storage.setActiveUser(null);
    auth.user.set(null);
    await settle();
    request.flush('true');
    await settle();

    expect(TestBed.inject(Router).url).toBe('/sign-in');
    expect(sessionStorage.length).toBe(0);
  });

  it('saves what was sent, clears the draft and replaces the form in history with done', async () => {
    await fillValidForm();
    await submit();

    const request = await sentRequest();
    request.flush('true');
    await settle();

    expect(TestBed.inject(Router).url).toBe('/done');
    expect((TestBed.inject(Location) as SpyLocation).urlChanges).toContain('replace: /done');
    expect(storage.loadDoneSummary(GUEST.uid)).toEqual(request.request.body);
    expect(storage.loadDraft(GUEST.uid)).toBeNull();
  });
});
