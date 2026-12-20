import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, ResolveFn, Router } from '@angular/router';
import { isValid, parseISO } from 'date-fns';
import { AuthService } from '../core/auth.service';
import { GuestStorage } from '../core/guest-storage.service';
import type { FlightInfoPayload } from '../flight/flight-info.api';

/**
 * The done screen's details: what this tab sent for the signed-in guest. When
 * this tab hasn't sent anything yet, the form opens instead.
 */
export const sentDetailsResolver: ResolveFn<FlightInfoPayload> = async () => {
  const router = inject(Router);
  const sent = await loadSentDetails();
  return sent ?? new RedirectCommand(router.parseUrl('/flight'));
};

/**
 * Once this tab has sent the details, the form leads to the done screen. So
 * Back, or opening the form again, never shows a filled form ready to send a
 * second time.
 */
export const formUntilSentGuard: CanActivateFn = async () => {
  const router = inject(Router);
  return (await loadSentDetails()) ? router.parseUrl('/done') : true;
};

/** Must be called where `inject` works, such as a guard or resolver. */
async function loadSentDetails(): Promise<FlightInfoPayload | null> {
  const storage = inject(GuestStorage);
  const account = await inject(AuthService).whenReady();
  const sent = account ? storage.loadDoneSummary(account.uid) : null;
  return isSentDetails(sent) ? sent : null;
}

/** Browser storage can hold anything, so the shape is checked before the screen shows it. */
function isSentDetails(value: unknown): value is FlightInfoPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const sent = value as Partial<Record<keyof FlightInfoPayload, unknown>>;
  return (
    typeof sent.airline === 'string' &&
    typeof sent.flightNumber === 'string' &&
    typeof sent.arrivalDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(sent.arrivalDate) &&
    isValid(parseISO(sent.arrivalDate)) &&
    typeof sent.arrivalTime === 'string' &&
    /^\d{2}:\d{2}$/.test(sent.arrivalTime) &&
    Number.isInteger(sent.numOfGuests) &&
    (sent.comments === undefined || typeof sent.comments === 'string')
  );
}
