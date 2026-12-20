import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { FakeFirebaseAuth, fakeUser } from '../../testing/fake-firebase-auth';
import { App } from '../app';
import { routes } from '../app.routes';
import { FIREBASE_AUTH } from '../core/firebase-auth';
import { GuestStorage } from '../core/guest-storage.service';
import type { FlightInfoPayload } from '../flight/flight-info.api';

/** What the form saves for the done screen after the endpoint says yes. */
const SENT: FlightInfoPayload = {
  airline: 'JetBlue',
  arrivalDate: '2026-12-25',
  arrivalTime: '14:30',
  flightNumber: 'B6123',
  numOfGuests: 2,
  comments: 'Two surfboards',
};

describe('Done screen', () => {
  let firebase: FakeFirebaseAuth;
  let storage: GuestStorage;
  let router: Router;
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    firebase = new FakeFirebaseAuth();
    firebase.currentUser = fakeUser('user-a');
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FIREBASE_AUTH, useValue: firebase },
      ],
    });
    storage = TestBed.inject(GuestStorage);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  /** Opens the app at `url`, as a reload or a typed address would. */
  async function open(url: string): Promise<void> {
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement as HTMLElement;
    await router.navigateByUrl(url);
    await fixture.whenStable();
  }

  /** Each label on the screen with the value next to it. */
  function sentRows(): [string, string][] {
    const values = [...page.querySelectorAll('main dd')];
    return [...page.querySelectorAll('main dt')].map((label, index) => [
      label.textContent!.trim(),
      values[index].textContent!.trim(),
    ]);
  }

  it('confirms the details arrived and lists what was sent', async () => {
    storage.saveDoneSummary('user-a', SENT);
    await open('/done');

    expect(router.url).toBe('/done');
    expect(page.querySelector('main h1')?.textContent?.trim()).toBe("You're all set");
    expect(page.querySelector('main')?.textContent).toContain(
      "We've received your flight details.",
    );
    expect(sentRows()).toEqual([
      ['Airline', 'JetBlue'],
      // Sent compact; shown with its space, as on the guest's boarding pass.
      ['Flight number', 'B6 123'],
      ['Arrival date', 'Friday, December 25, 2026'],
      ['Arrival time', '14:30'],
      ['Number of guests', '2'],
      ['Comments', 'Two surfboards'],
    ]);
  });

  it('leaves out comments when none were sent', async () => {
    const { comments: _, ...withoutComments } = SENT;
    storage.saveDoneSummary('user-a', withoutComments);
    await open('/done');

    expect(sentRows().map(([label]) => label)).toEqual([
      'Airline',
      'Flight number',
      'Arrival date',
      'Arrival time',
      'Number of guests',
    ]);
  });

  it('shows comments as plain text, so markup in them never runs', async () => {
    storage.saveDoneSummary('user-a', { ...SENT, comments: '<img src=x onerror=alert(1)>' });
    await open('/done');

    expect(sentRows().at(-1)).toEqual(['Comments', '<img src=x onerror=alert(1)>']);
    expect(page.querySelector('main img')).toBeNull();
  });

  it('offers nothing that would send the details again', async () => {
    storage.saveDoneSummary('user-a', SENT);
    await open('/done');

    expect(page.querySelector('main h1')).not.toBeNull();
    expect(page.querySelectorAll('main button, main a, main form')).toHaveLength(0);
  });

  it('still confirms what was sent when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    storage.saveDoneSummary('user-a', SENT);
    await open('/done');

    expect(router.url).toBe('/done');
    expect(sentRows()[0]).toEqual(['Airline', 'JetBlue']);
  });

  it('opens the form when this tab has sent nothing', async () => {
    await open('/done');

    expect(router.url).toBe('/flight');
  });

  it('opens the form when the saved details belong to another guest', async () => {
    storage.saveDoneSummary('user-b', SENT);
    await open('/done');

    expect(router.url).toBe('/flight');
  });

  it('opens the form when the saved details are damaged', async () => {
    storage.saveDoneSummary('user-a', { ...SENT, arrivalDate: 'soon' });
    await open('/done');

    expect(router.url).toBe('/flight');
  });

  it('leads from the form back to the done screen once this tab sent the details', async () => {
    storage.saveDoneSummary('user-a', SENT);
    await open('/flight');

    expect(router.url).toBe('/done');
  });

  it('forgets what was sent and opens sign-in when the guest signs out here', async () => {
    storage.saveDoneSummary('user-a', SENT);
    await open('/done');

    const signOut = [...page.querySelectorAll<HTMLButtonElement>('header button')].find(
      (button) => button.textContent?.trim() === 'Sign out',
    );
    signOut!.click();
    await fixture.whenStable();

    expect(router.url).toBe('/sign-in');
    expect(storage.loadDoneSummary('user-a')).toBeNull();
  });

  it('forgets what was sent and opens sign-in when another tab signs out', async () => {
    storage.saveDoneSummary('user-a', SENT);
    await open('/done');

    firebase.emit(null);
    await fixture.whenStable();

    expect(router.url).toBe('/sign-in');
    expect(storage.loadDoneSummary('user-a')).toBeNull();
  });
});
