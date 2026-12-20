# Plan: guest flight form

Written 2026-12-18, before the build, and updated to match what shipped. The [README](../README.md) covers how to try the app, what it stores, the endpoint, hosting and known limits. This page covers what the app had to do, the decisions behind it, and how it was checked.

## Goal

A resort guest who opens the app on a phone can sign in without a password, send their flight details, and know for certain whether it worked and that they are finished. A reviewer who has only the URL can do the same.

The spec leaves the hard cases open. Since guests reach this form from an email, usually on a phone, the plan treats these as everyday cases rather than edge cases:

- the sign-in link opens in a different browser than the one that asked for it;
- the guest's time zone differs from the arrival airport's;
- the connection drops, or the session ends, mid-form;
- the endpoint says no.

## What the app must do

**Access**

- The flight and done screens open only for a signed-in guest. A signed-out visit goes to sign-in and comes back to the screen it asked for. A reload never sends a signed-in guest back to sign-in.
- Sign-in offers "Continue with Google" first and an email link second. No password exists anywhere.
- An email link works in another browser or device after the guest confirms their email. An expired or used link offers a new one in one tap.
- Each sign-in failure (blocked popup, in-app browser, daily email limit, offline, wrong email) has its own message and next step.
- The form and done screens show who is signed in. Signing out clears everything the app stored for that guest.

**The form**

- Fields are grouped as a boarding pass reads: your flight (airline, flight number), your arrival (date, time), who's coming (guests, comments).
- Airline suggests matches by name or code from 124 airlines, and accepts any typed name of 2 to 60 characters.
- Flight number is trimmed, uppercased and compacted (`aa 1234` becomes `AA1234`). It must be an IATA or ICAO code followed by 1 to 4 digits and an optional letter. Picking an airline fills in its code only when the field is empty or holds just a code.
- Arrival date runs from today to a year ahead and is sent as `YYYY-MM-DD` with no time-zone conversion. "Today" is the date in UTC−12, so a real same-day arrival is never rejected as past.
- Arrival time accepts a picked or typed time (`14:30`, `2:30 PM`, `1430`) and is sent as `HH:mm`.
- Guests are a whole number from 1 to 10, sent as a number. Above 10, the error suggests mentioning the rest in comments.
- Comments are optional, up to 500 characters. Blank comments are not sent.
- A format error appears when the guest leaves a field; a "required" error only after a submit attempt. A failed submit shows an error summary that takes focus and links to each field.
- Input survives a reload, a lost session and signing in again, for 24 hours, for the same account only.

**Sending**

- Submit re-checks the session, then sends one POST with the `token` and `candidate` headers. A double tap sends once.
- Only a body of exactly `true` is success. Everything else keeps the guest's input and shows one of five messages: offline, timed out after 15 seconds, couldn't reach the server, server error, or not accepted.
- The done screen says the guest is finished, lists what was sent, says what happens next without promising more than the app knows, and offers nothing that sends again. Reload keeps it; Back never shows a filled form ready to send.

**Look, accessibility, delivery**

- Monster's brand from monsterrg.com, modernized, with the honesty footer on every screen.
- WCAG 2.2 AA: no axe violations, keyboard-only use, visible focus, 44px touch targets, 16px input text, a title per screen, focus on the heading after navigation, and reduced motion respected.
- Firebase Hosting serves a fresh `index.html` after every deploy, with security headers that don't break Google sign-in.

## Decisions

- **Google first, email link as the fallback, on the free plan.** The free plan sends only 5 sign-in emails a day, so email can't be the main path. Google needs no billing, no test account and no password handed over.
- **Monster's brand, modernized.** The logo, the two greens and Lato keep the app recognizable. Spacing, sizes, states, motion and contrast are new. When the two conflict, accessibility wins first, brand recognition second.
- **Six outcomes, not four.** "Couldn't reach the server" while the device is online isn't "offline", and saying so would mislead. A timeout says the details may or may not have arrived rather than guessing.
- **Sensible bounds made testable:** 1 to 10 guests, dates up to a year ahead, UTC−12 for "today".

## Technical approach

- **Firebase modular SDK behind one `AuthService`, not AngularFire.** AngularFire's wrappers exist for zone.js and server rendering, and this app uses neither. Tests replace the service, so no test touches Firebase.
- **Google sign-in by popup from the tap handler.** A popup started by a tap is rarely blocked, and the redirect flow breaks under current browsers' third-party storage rules.
- **Email link:** the address waits in `localStorage` (never in the URL, which invites session injection) and expires after 24 hours. The finish screen strips the sign-in code from the address bar.
- **The return target is a key from an allow-list** (`next=flight` or `next=done`), never a URL, so there is no open redirect.
- **The guard waits for Firebase to restore the session** (`authStateReady()`), so a reload never flashes sign-in.
- **Signal Forms bound to Angular Material inputs.** Dates and times use the date-fns adapter with explicit formats. Its time parsing is narrowed, because the default would read a typed `1447` as a year. The native adapter was rejected: it reads `2026-12-25` as UTC and shows 24 December in US time zones.
- **One `FlightInfoApi`** sends the request with a 15-second timeout and no credentials, and returns a typed outcome. It checks for offline before sending and again on a network failure, so it knows whether the request had already left.
- **One `GuestStorage` owns browser storage.** The draft lives in `localStorage` keyed by user, with a 24-hour expiry. What was sent lives in `sessionStorage` for that tab. A write only lands if its user is still signed in, so a late write can't undo a sign-out.
- **A hand-compiled airline list** instead of the OpenFlights data, which was last updated in 2017, lists defunct airlines and carries share-alike terms.
- **Theme:** Material 3 with the exact brand hex values, Lato bundled with the app (not loaded from Google Fonts), and inline SVG icons instead of an icon font.
- **Development and tests use the Firebase Auth Emulator and a dev-only endpoint fake.** Production builds include neither.
- **Hosting:** `index.html` is served `no-cache` and hashed files `immutable`, with `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` and `Permissions-Policy`. The rules skip `/__/`, which Google sign-in frames.

### Sign-in

```mermaid
flowchart TB
  A[Any route] --> B{Session restored?}
  B -- signed in --> T[Requested screen]
  B -- signed out --> S["/sign-in?next=key"]
  S --> G[Continue with Google]
  S --> E[Email me a link]
  G -- ok --> T
  G -- popup blocked or in-app browser --> GX[Suggest the email link or a real browser]
  E -- sent --> W[Check your email, resend after 60 seconds]
  E -- daily limit reached --> EX[Suggest Google]
  W -. guest taps link .-> F["/sign-in/finish"]
  F --> H{Email saved in this browser?}
  H -- yes --> K[Sign in]
  H -- no --> C[Confirm your email] --> K
  K -- ok --> T
  K -- expired or used --> X[Send a new link]
```

### Sending

```mermaid
stateDiagram-v2
  [*] --> Editing
  Editing --> Invalid: submit with errors
  Invalid --> Editing: guest fixes
  Editing --> Checking: submit valid
  Checking --> Offline: device offline
  Checking --> SignInAgain: session gone
  Checking --> Unreachable: session check fails while online
  Checking --> Sending: ok
  SignInAgain --> Editing: same account, draft restored
  Sending --> Done: body is true
  Sending --> Rejected: body is false
  Sending --> ServerError: HTTP 400+ or other body
  Sending --> Timeout: 15 s
  Sending --> Unreachable: no response while online
  Sending --> Offline: no response while offline
  Rejected --> Sending: Retry
  ServerError --> Sending: Retry
  Timeout --> Sending: Retry
  Unreachable --> Sending: Retry
  Offline --> Sending: Retry after reconnect
  Done --> [*]
```

## Not built, on purpose

- **A server-side proxy that checks the Firebase ID token.** The endpoint checks no token, and a Cloud Function needs the paid plan. The route guard is a UX gate, not a security boundary.
- **A Content-Security-Policy.** Nothing renders raw HTML, and a wrong CSP silently breaks Google sign-in. Adding one later is a single `firebase.json` change.
- **Duplicate protection on retry after a timeout.** The endpoint has no idempotency key.
- **A "send a correction" link on the done screen.** It would blur "you're done".
- **Flagging an airline that doesn't match the flight number's code.** Codeshares make mismatches legitimate.
- **Detecting in-app browsers from the user agent.** The app reacts to what the sign-in attempt reports instead.
- **Offline queueing.** Retry on reconnect covers it.
- **Saved submissions, an admin view, editing a submission, other languages.** Outside the challenge.

## How it was built and checked

Build order: setup and Firebase config; theme and app shell; auth service, guard and storage; sign-in screens; endpoint client; form and validation; sending and outcomes; done screen; hosting and README.

- **Tests first** for the rules where a mistake leaks data or misleads the guest: route keys, storage, outcome classification and the order of checks before sending. Removing each guard makes its test fail.
- **Browser checks** against the emulator and the endpoint fake, at 390px and desktop widths: every route reloads correctly, Back from done, double tap, offline then online, and sign-out in a second tab. axe on every screen state.
- **Only two real requests** went to the challenge endpoint: one contract check from localhost (it returns `true` without `comments`), and one submit from the live site.
- **A full code review** before the pull request. Its open low-priority findings and known risks are listed in the pull request.

## Changed during the build

- Corners went from near-square to 6px on controls and 8px on cards, and a Monster Green band now runs behind each screen's card on wider screens.
- Screens and panels fade in and rise slightly; reduced motion shows them at once.
- The done screen lays out what was sent like a boarding pass, with the flight number spaced as on a ticket (`B6 123`), though it is still sent compact.
- On phones, Sign out shares the logo's row, form groups have more space between them, and the line under each title is a step larger.

## Still open

- Google sign-in on iOS Safari with an account outside the Firebase project. If the popup proves unreliable there, the fallback is a redirect flow with `authDomain` set to the app's own domain.
- One email-link sign-in on a phone, done at least a day before review so the daily email quota has reset.

## Sources

- Firebase Auth limits: https://firebase.google.com/docs/auth/limits
- Firebase email-link sign-in: https://firebase.google.com/docs/auth/web/email-link-auth
- Firebase redirect best practices: https://firebase.google.com/docs/auth/web/redirect-best-practices
- Firebase Hosting config and caching: https://firebase.google.com/docs/hosting/full-config
- Angular Signal Forms: https://angular.dev/guide/forms/signals/form-submission
- GOV.UK error summary and confirmation pages: https://design-system.service.gov.uk/components/error-summary/ and https://design-system.service.gov.uk/patterns/confirmation-pages/
- OWASP unvalidated redirects: https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html
- Google OAuth in embedded webviews: https://developers.googleblog.com/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/
