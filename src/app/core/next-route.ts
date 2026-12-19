/**
 * Where to send a guest after sign-in. The address bar only ever carries one
 * of these keys (`?next=done`), never a URL, so a crafted link can't send a
 * guest to another site after they sign in.
 */
const NEXT_ROUTES = {
  flight: '/flight',
  done: '/done',
} as const;

export type NextKey = keyof typeof NEXT_ROUTES;

const DEFAULT_ROUTE = NEXT_ROUTES.flight;

export function isNextKey(value: unknown): value is NextKey {
  return typeof value === 'string' && Object.hasOwn(NEXT_ROUTES, value);
}

/** The app path for a `next` key. Anything unknown goes to the flight form. */
export function resolveNextRoute(key: string | null | undefined): string {
  return isNextKey(key) ? NEXT_ROUTES[key] : DEFAULT_ROUTE;
}
