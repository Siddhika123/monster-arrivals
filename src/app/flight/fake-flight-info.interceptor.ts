import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';
import { NEVER, Observable, of, switchMap, throwError, timer } from 'rxjs';
import { FLIGHT_INFO_URL } from './flight-info.api';

/** Long enough to see the "Submitting…" state. */
const REPLY_DELAY_MS = 800;

type Reply = (request: HttpRequest<unknown>) => Observable<HttpEvent<unknown>>;

const REPLIES: Record<string, Reply> = {
  true: (request) => okWith('true', request),
  false: (request) => okWith('false', request),
  'not-boolean': (request) => okWith('{"accepted":true}', request),
  '500': ({ url }) => throwError(() => new HttpErrorResponse({ status: 500, url })),
  network: ({ url }) => throwError(() => new HttpErrorResponse({ status: 0, url })),
  'no-reply': () => NEVER,
};

/**
 * Stands in for the challenge endpoint during `ng serve`, so local testing
 * never sends the candidate name to the real one. Only the development
 * environment registers it; production builds don't contain it.
 *
 * It answers `true`. Add `?fake=<mode>` to the page address to pick another
 * answer: `false`, `500`, `not-boolean`, `no-reply` or `network`. Use
 * `?fake=off` to reach the real endpoint.
 */
export const fakeFlightInfoInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url !== FLIGHT_INFO_URL) {
    return next(request);
  }
  const requested = new URLSearchParams(inject(DOCUMENT).location.search).get('fake');
  if (requested === 'off') {
    return next(request);
  }
  const mode = requested && Object.hasOwn(REPLIES, requested) ? requested : 'true';
  console.info(`[dev] The flight endpoint fake answered "${mode}".`);
  return timer(REPLY_DELAY_MS).pipe(switchMap(() => REPLIES[mode](request)));
};

function okWith(body: string, { url }: HttpRequest<unknown>): Observable<HttpResponse<string>> {
  return of(new HttpResponse({ status: 200, body, url }));
}
