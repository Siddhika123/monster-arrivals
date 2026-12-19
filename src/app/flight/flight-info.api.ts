import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT, inject, Service } from '@angular/core';
import { format } from 'date-fns';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

export const FLIGHT_INFO_URL = 'https://us-central1-crm-sdk.cloudfunctions.net/flightInfoChallenge';

/** How long a submit may take before the guest is told it timed out. */
export const REPLY_TIMEOUT_MS = 15_000;

/**
 * Headers the challenge endpoint requires, sent exactly as given.
 *
 * They ship to the browser by design: the app calls the endpoint straight from
 * the guest's device, so there is no server to keep them on. The token is sent
 * as is and never decoded.
 */
const CHALLENGE_HEADERS = {
  token:
    'WW91IG11c3QgYmUgdGhlIGN1cmlvdXMgdHlwZS4gIEJyaW5nIHRoaXMgdXAgYXQgdGhlIGludGVydmlldyBmb3IgYm9udXMgcG9pbnRzICEh',
  candidate: 'Siddhika Seth',
} as const;

/** The guest's flight details, already validated. */
export interface FlightDetails {
  airline: string;
  flightNumber: string;
  /** The landing date on the ticket, as a local calendar date. */
  arrivalDate: Date;
  /** Only the hours and minutes are used. */
  arrivalTime: Date;
  numOfGuests: number;
  comments: string;
}

/** The request body, in the shape the endpoint expects. */
export interface FlightInfoPayload {
  airline: string;
  /** `YYYY-MM-DD` */
  arrivalDate: string;
  /** 24-hour `HH:mm` */
  arrivalTime: string;
  /** Compact, such as `AA1234`. */
  flightNumber: string;
  numOfGuests: number;
  comments?: string;
}

/**
 * Every way a send can end.
 *
 * Only `success` means the details arrived. `offline` says whether the request
 * had already left the device, so the guest is never told "nothing was sent"
 * when it may have been.
 */
export type FlightInfoOutcome =
  | { kind: 'success' }
  | { kind: 'rejected' }
  | { kind: 'offline'; requestLeft: boolean }
  | { kind: 'timeout' }
  | { kind: 'unreachable' }
  | { kind: 'serverError' };

/** Trims, uppercases and removes spaces and hyphens: ` aa-1234 ` becomes `AA1234`. */
export function normalizeFlightNumber(text: string): string {
  return text.replace(/[\s-]/g, '').toUpperCase();
}

/**
 * The request body for the guest's details. Blank comments are left out: one
 * live request on 2026-12-19 confirmed the endpoint still returns `true`
 * without them.
 */
export function buildFlightInfoPayload(details: FlightDetails): FlightInfoPayload {
  const comments = details.comments.trim();
  return {
    airline: details.airline.trim(),
    // Formatted in local time. Converting to UTC first would move the date
    // back a day for guests east of UTC.
    arrivalDate: format(details.arrivalDate, 'yyyy-MM-dd'),
    arrivalTime: format(details.arrivalTime, 'HH:mm'),
    flightNumber: normalizeFlightNumber(details.flightNumber),
    numOfGuests: details.numOfGuests,
    ...(comments ? { comments } : {}),
  };
}

/** Sends the guest's flight details to the challenge endpoint. */
@Service()
export class FlightInfoApi {
  private readonly http = inject(HttpClient);
  private readonly navigator = inject(DOCUMENT).defaultView?.navigator;

  /** `timeoutMs` is what is left of the submit's time limit. */
  async send(
    payload: FlightInfoPayload,
    timeoutMs = REPLY_TIMEOUT_MS,
  ): Promise<FlightInfoOutcome> {
    if (!this.isOnline()) {
      return { kind: 'offline', requestLeft: false };
    }
    try {
      // Read as text, so only the JSON value `true` counts as success, not the
      // string "true" or any other body.
      const body = await firstValueFrom(
        this.http
          .post(FLIGHT_INFO_URL, payload, { headers: CHALLENGE_HEADERS, responseType: 'text' })
          .pipe(timeout(timeoutMs)),
      );
      return readReply(body);
    } catch (error) {
      if (error instanceof TimeoutError) {
        return { kind: 'timeout' };
      }
      // Status 0 means no response arrived at all.
      if (error instanceof HttpErrorResponse && error.status === 0) {
        return this.isOnline() ? { kind: 'unreachable' } : { kind: 'offline', requestLeft: true };
      }
      return { kind: 'serverError' };
    }
  }

  private isOnline(): boolean {
    return this.navigator?.onLine ?? true;
  }
}

function readReply(body: string): FlightInfoOutcome {
  let reply: unknown;
  try {
    reply = JSON.parse(body);
  } catch {
    return { kind: 'serverError' };
  }
  if (reply === true) {
    return { kind: 'success' };
  }
  return reply === false ? { kind: 'rejected' } : { kind: 'serverError' };
}
