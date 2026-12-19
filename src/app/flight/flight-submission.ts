import { DOCUMENT, inject, Service } from '@angular/core';
import { firstValueFrom, from, timeout, TimeoutError } from 'rxjs';
import { AuthService } from '../core/auth.service';
import {
  FlightInfoApi,
  FlightInfoOutcome,
  FlightInfoPayload,
  REPLY_TIMEOUT_MS,
} from './flight-info.api';

/** Every way a submit can end: the endpoint's outcomes, or a session that ended. */
export type SubmitOutcome = FlightInfoOutcome | { kind: 'sessionEnded' };

/**
 * Sends the guest's details: checks the connection, then the session, then
 * sends. The session check uses the network too, so it and the request share
 * one 15-second limit.
 */
@Service()
export class FlightSubmission {
  private readonly auth = inject(AuthService);
  private readonly api = inject(FlightInfoApi);
  private readonly navigator = inject(DOCUMENT).defaultView?.navigator;

  async submit(payload: FlightInfoPayload): Promise<SubmitOutcome> {
    // The connection comes first. Without one the session check fails too,
    // and an offline guest must never be told that their session ended.
    if (this.isOffline()) {
      return { kind: 'offline', requestLeft: false };
    }
    const deadline = Date.now() + REPLY_TIMEOUT_MS;
    const sessionProblem = await this.checkSession();
    if (sessionProblem) {
      return sessionProblem;
    }
    return this.api.send(payload, Math.max(deadline - Date.now(), 0));
  }

  /** Null when the session is valid, otherwise the outcome to show. */
  private async checkSession(): Promise<SubmitOutcome | null> {
    try {
      const signedIn = await firstValueFrom(
        from(this.auth.recheckSession()).pipe(timeout(REPLY_TIMEOUT_MS)),
      );
      return signedIn ? null : { kind: 'sessionEnded' };
    } catch (error) {
      // A captive-portal Wi-Fi lands here, so it is never reported as an
      // ended session. Nothing has been sent yet.
      if (error instanceof TimeoutError || errorCode(error) === 'auth/network-request-failed') {
        return this.isOffline() ? { kind: 'offline', requestLeft: false } : { kind: 'unreachable' };
      }
      return { kind: 'serverError' };
    }
  }

  private isOffline(): boolean {
    return this.navigator?.onLine === false;
  }
}

function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}
