import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { fakeFlightInfoInterceptor } from './fake-flight-info.interceptor';
import { FLIGHT_INFO_URL, FlightInfoApi, FlightInfoOutcome } from './flight-info.api';

const PAYLOAD = {
  airline: 'JetBlue',
  arrivalDate: '2026-12-25',
  arrivalTime: '14:30',
  flightNumber: 'B6123',
  numOfGuests: 2,
};

describe('fakeFlightInfoInterceptor', () => {
  let api: FlightInfoApi;
  let http: HttpTestingController;

  /** Sends through the fake as if the page address ended in `search`. */
  async function sendWith(search: string): Promise<FlightInfoOutcome> {
    history.replaceState(null, '', `/flight${search}`);
    const outcome = api.send(PAYLOAD);
    await vi.advanceTimersByTimeAsync(15_000);
    return outcome;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([fakeFlightInfoInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(FlightInfoApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    history.replaceState(null, '', '/');
    vi.useRealTimers();
    vi.restoreAllMocks();
    http.verify();
  });

  it.each<[string, FlightInfoOutcome]>([
    ['', { kind: 'success' }],
    ['?fake=false', { kind: 'rejected' }],
    ['?fake=500', { kind: 'serverError' }],
    ['?fake=not-boolean', { kind: 'serverError' }],
    ['?fake=network', { kind: 'unreachable' }],
    ['?fake=no-reply', { kind: 'timeout' }],
  ])('answers for the endpoint with "%s" in the address', async (search, expected) => {
    expect(await sendWith(search)).toEqual(expected);

    // The real endpoint never hears from it, so the candidate name stays put.
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('lets the request through to the real endpoint with ?fake=off', async () => {
    history.replaceState(null, '', '/flight?fake=off');
    const outcome = api.send(PAYLOAD);

    http.expectOne(FLIGHT_INFO_URL).flush('true');

    expect(await outcome).toEqual({ kind: 'success' });
  });

  it('leaves other requests alone', () => {
    TestBed.inject(HttpClient).get('/somewhere-else').subscribe();

    http.expectOne('/somewhere-else').flush('ok');
  });
});
