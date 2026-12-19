import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { inTimeZone } from '../../testing/time-zone';
import {
  buildFlightInfoPayload,
  FlightDetails,
  FlightInfoApi,
  FlightInfoOutcome,
  FlightInfoPayload,
} from './flight-info.api';

const ENDPOINT = 'https://us-central1-crm-sdk.cloudfunctions.net/flightInfoChallenge';

const DETAILS: FlightDetails = {
  airline: 'JetBlue',
  flightNumber: 'B6123',
  arrivalDate: new Date(2026, 11, 25),
  arrivalTime: new Date(2026, 11, 25, 14, 30),
  numOfGuests: 2,
  comments: '',
};

const PAYLOAD: FlightInfoPayload = buildFlightInfoPayload(DETAILS);

describe('FlightInfoApi', () => {
  let api: FlightInfoApi;
  let http: HttpTestingController;
  let online: boolean;

  beforeEach(() => {
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(FlightInfoApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    http.verify();
  });

  it('counts a reply of true as success, after sending both headers exactly as given', async () => {
    const outcome = api.send(PAYLOAD);

    const request = http.expectOne(ENDPOINT);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('token')).toBe(
      'WW91IG11c3QgYmUgdGhlIGN1cmlvdXMgdHlwZS4gIEJyaW5nIHRoaXMgdXAgYXQgdGhlIGludGVydmlldyBmb3IgYm9udXMgcG9pbnRzICEh',
    );
    expect(request.request.headers.get('candidate')).toBe('Siddhika Seth');
    expect(request.request.withCredentials).toBe(false);
    request.flush('true');

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'success' });
  });

  it('counts a reply of false as not accepted', async () => {
    const outcome = api.send(PAYLOAD);
    http.expectOne(ENDPOINT).flush('false');

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'rejected' });
  });

  it.each(['"true"', '{}', '', 'ok'])('counts a reply of %j as a server error', async (body) => {
    const outcome = api.send(PAYLOAD);
    http.expectOne(ENDPOINT).flush(body);

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'serverError' });
  });

  it.each([500, 400])('counts HTTP %i as a server error', async (status) => {
    const outcome = api.send(PAYLOAD);
    http.expectOne(ENDPOINT).flush('true', { status, statusText: 'Error' });

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'serverError' });
  });

  it('gives up after 15 seconds without a reply', async () => {
    vi.useFakeTimers();
    let settled = false;
    const outcome = api.send(PAYLOAD).finally(() => (settled = true));
    http.expectOne(ENDPOINT);

    await vi.advanceTimersByTimeAsync(14_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'timeout' });
  });

  it('reports the server as unreachable when the request fails while the device is online', async () => {
    const outcome = api.send(PAYLOAD);
    http.expectOne(ENDPOINT).error(new ProgressEvent('error'));

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'unreachable' });
  });

  it('reports offline, possibly sent, when the connection drops after the request left', async () => {
    const outcome = api.send(PAYLOAD);
    const request = http.expectOne(ENDPOINT);
    online = false;
    request.error(new ProgressEvent('error'));

    expect(await outcome).toEqual<FlightInfoOutcome>({ kind: 'offline', requestLeft: true });
  });

  it('sends nothing while the device is offline', async () => {
    online = false;

    const outcome = await api.send(PAYLOAD);

    http.expectNone(ENDPOINT);
    expect(outcome).toEqual<FlightInfoOutcome>({ kind: 'offline', requestLeft: false });
  });
});

describe('buildFlightInfoPayload', () => {
  it('sends a whole number, a calendar date, a 24-hour time and a compact flight number', () => {
    const payload = buildFlightInfoPayload({
      airline: '  JetBlue ',
      flightNumber: ' b6 123 ',
      arrivalDate: new Date(2026, 11, 5),
      arrivalTime: new Date(2026, 0, 1, 9, 5),
      numOfGuests: 3,
      comments: '',
    });

    expect(payload).toStrictEqual({
      airline: 'JetBlue',
      arrivalDate: '2026-12-05',
      arrivalTime: '09:05',
      flightNumber: 'B6123',
      numOfGuests: 3,
    });
  });

  // Converting local midnight to UTC moves the date back a day east of UTC.
  it('keeps the calendar date in a time zone ahead of UTC', () => {
    const payload = inTimeZone('Europe/Paris', () =>
      buildFlightInfoPayload({ ...DETAILS, arrivalDate: new Date(2026, 11, 25) }),
    );

    expect(payload.arrivalDate).toBe('2026-12-25');
  });

  it('leaves out comments that are empty or only spaces, and trims the rest', () => {
    expect('comments' in buildFlightInfoPayload({ ...DETAILS, comments: '   \n ' })).toBe(false);
    expect(buildFlightInfoPayload({ ...DETAILS, comments: ' Two surfboards ' }).comments).toBe(
      'Two surfboards',
    );
  });
});
