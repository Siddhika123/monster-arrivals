# Monster Arrivals

A coding challenge for Monster Reservations Group. A resort guest signs in, sends their flight details so the resort can plan their airport pickup, and sees clearly that they are done.

**Live app:** https://monster-arrivals.web.app

## Try it

1. Open the live app, on a phone or a computer.
2. Choose **Continue with Google** and sign in with any Google account. You don't need a test account or a password.
3. Fill in the flight details and send them. The done screen lists exactly what was sent.
4. Sign out from the header when you finish. That clears everything the app kept in the browser.

Every send makes one real request to the challenge endpoint.

**Email link instead of Google.** Enter any email address and open the link from the email. The link also works in a different browser from the one that asked for it. The app then asks you to confirm the address. Please use Google first. Firebase's free plan sends only 5 sign-in emails a day for the whole project, and when they run out, the sign-in screen says so and points to Google.

## What it does

- **Three screens:** sign in, flight details, and done. The form and done screens open only for a signed-in guest. A signed-out guest goes to sign-in and comes back to the screen they asked for.
- **Validation before sending.** A field with a wrong format shows its error once the guest leaves it, never while they type. A submit with problems lists every one at the top, with links to the fields. Flight numbers are trimmed and uppercased, so `aa 1234` is sent as `AA1234`. Guests are whole numbers from 1 to 10. Comments are optional, up to 500 characters.
- **Dates that don't shift.** The arrival date is a calendar date and is sent as `YYYY-MM-DD`, never converted to UTC. "Today" is judged in UTC−12, where each date ends last, so a same-day arrival is never rejected, wherever the guest's device is. Dates up to one year ahead are accepted. Times are 24-hour `HH:mm`, local to the arrival airport.
- **A saved draft.** The form keeps what the guest types for 24 hours, so a reload, an expired session or an email link opening a new tab doesn't lose it.
- **One check, one request.** Just before sending, the app asks Firebase whether the session is still valid. If it isn't, the guest signs in again and the draft comes back. A double tap or a second Enter sends once.
- **Six outcomes, each with its own message:** sent, not accepted (`false`), offline, no reply within 15 seconds, couldn't connect, and server error. After any failure, everything the guest typed stays in the form, and the button reads "Send details again". After an offline failure, the button stays inactive until the connection returns.
- **The done screen.** It confirms the details arrived, says what happens next and lists exactly what was sent, laid out like a boarding pass. The flight number keeps its space (`B6 123`) even though it was sent as `B6123`. It has no button that sends again. Reloading keeps it. Back, or opening the form again in that tab, leads back to it instead of a filled form.
- **Accessible.** WCAG 2.2 AA: each screen and its states were checked with axe, the whole flow works by keyboard, focus moves to each new screen's title, inputs use 16px text and touch targets are at least 44px.

The look comes from monsterrg.com: the logo, Monster Green, Lato and the tracked uppercase titles. Spacing, sizes, states and mobile layout are modernized. The logo belongs to Monster Reservations Group and is used here only to recreate their look. Every screen says in the footer that this is not an official Monster site.

## Why some values are in the code

- **The Firebase config** (`src/environments/app-environment.ts`) is a public identifier, not a secret. Every Firebase web app sends it to the browser. The project is protected by Firebase Authentication and its list of authorized domains, not by hiding these values.
- **The challenge `token` and `candidate` headers** (`src/app/flight/flight-info.api.ts`) ship in the bundle by design. The app calls the endpoint straight from the guest's browser, so there is no server to keep them on. The token is sent exactly as given and never decoded.

There are no usernames or passwords anywhere in the code or config.

## What the app keeps in the browser

| What | Where | How long | Cleared when |
|---|---|---|---|
| The Firebase session | IndexedDB, managed by Firebase | Until sign-out | The guest signs out |
| The form draft, tagged with the guest's account | `localStorage` | 24 hours | The details are sent, the guest signs out, or another account opens the form |
| What was sent, for the done screen | `sessionStorage`, this tab only | Until the tab closes | The guest signs out, in this tab or any other |
| The email typed for a sign-in link | `localStorage` | 24 hours | The link sign-in finishes, or the guest signs out |

All storage goes through one service, `src/app/core/guest-storage.service.ts`. When a guest signs out in one tab, every other open tab clears its own copy and moves to sign-in.

## The endpoint

The app sends `POST https://us-central1-crm-sdk.cloudfunctions.net/flightInfoChallenge` with this body:

```json
{
  "airline": "JetBlue",
  "arrivalDate": "2026-12-25",
  "arrivalTime": "14:30",
  "flightNumber": "B6123",
  "numOfGuests": 2,
  "comments": "Two surfboards"
}
```

`numOfGuests` is a number. `comments` is left out when the guest typed nothing. One request on 2026-12-19, with valid details and no `comments`, returned HTTP 200 with the body `true`, and the browser allowed the cross-origin request with the custom headers.

Only the JSON value `true` counts as success. The string `"true"`, any other body, or HTTP 400 and above counts as a server error.

## The airline list

The airline field suggests 124 airlines with their IATA codes, compiled by hand: the carriers that fly most guests to resorts in the Americas, plus the large international ones. Picking one puts its code into an empty flight number field. Any airline that isn't listed can be typed in full.

The open OpenFlights dataset was considered and not used. It was last updated in 2017, lists airlines that no longer fly, and its license requires attribution and share-alike.

## Hosting

`firebase.json` sets up classic Firebase Hosting:

- Every path serves `index.html`, so the app's own routes work on reload.
- App pages are served `no-cache`, so a new deploy takes effect on the next visit. The hashed JavaScript, CSS and font files are cached for a year as `immutable`.
- Security headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and a `Permissions-Policy` that turns off camera, microphone, location and payments.
- None of these rules touch `/__/`. That path serves Firebase's sign-in helper, which the app loads in a frame during Google sign-in, so `X-Frame-Options: DENY` there would break it.
- There is no `Cross-Origin-Opener-Policy: same-origin`, because it breaks the Google sign-in popup.
- There is no Content-Security-Policy. Angular escapes every value it shows, and the app renders no outside HTML. A wrong policy silently breaks Google sign-in. Adding one later is a single `firebase.json` change.

## Known limits

- **A send can arrive twice.** The endpoint has no way to recognize a repeated request. After a timeout or a dropped connection, the app can't tell whether the details arrived, so its message says so and leaves the choice to send again with the guest.
- **No one to contact.** If the endpoint keeps answering `false`, the guest has nobody to ask, because the challenge gives no contact details. The message says the problem is on our side, not in what they typed.
- **Anyone can call the endpoint.** The headers are in the bundle, so anyone can send requests with them. A static app can't prevent that.
- **The session outlives the draft.** Firebase keeps the guest signed in until they sign out, which is longer than the 24-hour draft. On a shared device, the guest should sign out.
- **5 sign-in emails a day.** This is the free plan's limit for email links. Google sign-in has no such limit.
- **English only.**

## Run it locally

You need Node.js with npm, and Java 21 or newer for the Auth Emulator.

```sh
npm install
npm run emulators
npm start
```

- `npm run emulators` starts the Firebase Auth Emulator on port 9099, with its UI at http://localhost:4000. Local sign-in never reaches the real Firebase Auth, and sign-in links appear in the emulator UI and the terminal instead of an inbox.
- `npm start` serves the app at http://localhost:4200, connected to the emulator.
- During `npm start`, a development-only fake answers for the challenge endpoint, so local testing never sends real requests. It answers `true`. Add `?fake=false`, `?fake=500`, `?fake=not-boolean`, `?fake=no-reply` or `?fake=network` to the page address to see the other outcomes, or `?fake=off` to reach the real endpoint. Production builds don't contain the fake.
- `npm test` runs the unit tests with Vitest.
- `npm run build` writes the production build to `dist/monster-arrivals/browser`, and `firebase deploy --only hosting` deploys it.

## Where things are

- `src/app/core`: sign-in state, browser storage, route guards, focus and page titles.
- `src/app/sign-in`: the Google and email-link sign-in screens.
- `src/app/flight`: the form, its validation, the airline list, the endpoint client and the development fake.
- `src/app/done`: the done screen.
- `src/app/shell`: the header, footer and icons.
- `src/theme`: the Angular Material theme.
- `docs/plan.md`: the plan behind the app: what it had to do, the decisions and trade-offs, what was left out on purpose, and how it was checked.
- `docs/brand-guidelines.md` and `assets/design-tokens.json`: the Monster look, and the color and spacing values the app uses.

Built with Angular 22 (standalone components, signals, Signal Forms), Angular Material, the Firebase Auth web SDK and Vitest.
