import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { buildFlightInfoPayload, FLIGHT_INFO_URL } from './flight-info.api';
import { FlightSubmission, SubmitOutcome } from './flight-submission';

const PAYLOAD = buildFlightInfoPayload({
  airline: 'JetBlue',
  flightNumber: 'B6123',
  arrivalDate: new Date(2026, 11, 25),
  arrivalTime: new Date(2026, 11, 25, 14, 30),
  numOfGuests: 2,
  comments: '',
});

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

describe('FlightSubmission', () => {
  let submission: FlightSubmission;
  let http: HttpTestingController;
  let online: boolean;
  let recheckSession: ReturnType<typeof vi.fn<() => Promise<boolean>>>;

  beforeEach(() => {
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    recheckSession = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { recheckSession } },
      ],
    });
    submission = TestBed.inject(FlightSubmission);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    http.verify();
  });

  it("reports offline without checking the session, so an offline guest isn't sent to sign in", async () => {
    online = false;

    const outcome = await submission.submit(PAYLOAD);

    expect(outcome).toEqual<SubmitOutcome>({ kind: 'offline', requestLeft: false });
    expect(recheckSession).not.toHaveBeenCalled();
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('reports the session as ended, and sends nothing, when the guest must sign in again', async () => {
    recheckSession.mockResolvedValue(false);

    const outcome = await submission.submit(PAYLOAD);

    expect(outcome).toEqual<SubmitOutcome>({ kind: 'sessionEnded' });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('reports a server error, and sends nothing, when the check fails for another reason', async () => {
    recheckSession.mockRejectedValue(failure('auth/internal-error'));

    const outcome = await submission.submit(PAYLOAD);

    expect(outcome).toEqual<SubmitOutcome>({ kind: 'serverError' });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it("reports the server as unreachable when the check can't connect while the device is online", async () => {
    recheckSession.mockRejectedValue(failure('auth/network-request-failed'));

    const outcome = await submission.submit(PAYLOAD);

    expect(outcome).toEqual<SubmitOutcome>({ kind: 'unreachable' });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('reports offline when the device went offline during the check', async () => {
    recheckSession.mockImplementation(async () => {
      online = false;
      throw failure('auth/network-request-failed');
    });

    const outcome = await submission.submit(PAYLOAD);

    expect(outcome).toEqual<SubmitOutcome>({ kind: 'offline', requestLeft: false });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('reports the server as unreachable when the check gets no answer within 15 seconds', async () => {
    vi.useFakeTimers();
    recheckSession.mockReturnValue(new Promise(() => undefined));

    const outcome = submission.submit(PAYLOAD);
    await vi.advanceTimersByTimeAsync(15_000);

    expect(await outcome).toEqual<SubmitOutcome>({ kind: 'unreachable' });
    http.expectNone(FLIGHT_INFO_URL);
  });

  it('sends the details once when the session is valid', async () => {
    const outcome = submission.submit(PAYLOAD);

    const request = await vi.waitFor(() => http.expectOne(FLIGHT_INFO_URL));
    expect(request.request.body).toEqual(PAYLOAD);
    request.flush('true');

    expect(await outcome).toEqual<SubmitOutcome>({ kind: 'success' });
  });

  it('gives the check and the request 15 seconds between them', async () => {
    vi.useFakeTimers();
    recheckSession.mockReturnValue(
      new Promise((resolve) => setTimeout(() => resolve(true), 10_000)),
    );
    let settled = false;

    const outcome = submission.submit(PAYLOAD).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(10_000);
    http.expectOne(FLIGHT_INFO_URL);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(await outcome).toEqual<SubmitOutcome>({ kind: 'timeout' });
  });
});
