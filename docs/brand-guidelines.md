# Brand Guidelines v1.0: Monster Arrivals

> Last updated: 2026-12-19
> Status: Draft
> Source: the visual theme of monsterrg.com (Monster Reservations Group's public website). Extracted with Dembrandt v0.49.0 from `/`, `/about-us/` and `/contact/`, then checked against a screenshot of the home page. Accessibility adjustments are called out where they differ from the source.

## Quick Reference

| Element | Value |
|---------|-------|
| Primary Color | #34762F |
| Secondary Color | #898989 |
| Accent Color | #1A2236 |
| Primary Font | Lato |
| Voice | Warm, Clear, Reassuring |

**Goal:** a guest who taps the link in a Monster email should feel they never left monsterrg.com. Same greens, same Lato type, same tracked uppercase headings. On top of that, the form has to meet modern mobile and accessibility standards.

### Familiar, not old

The app should feel like **the next version of monsterrg.com, not a copy of it**. The site's identity is sound; its execution is dated (2018-era WordPress/Elementor).

| From monsterrg.com | Decision |
|---|---|
| Logo, Monster Green `#34762F` / `#2A6226`, Lato | **Keep.** This is the recognition layer |
| Tracked uppercase headings | **Keep, in two places only:** the page title and buttons |
| 26px inputs | **Upgrade** to 56px touch-friendly fields |
| `#898989` small text (3.50:1) | **Upgrade** to `#5F5F5F` (6.39:1) |
| Elementor's `#61CE70`, the diamond divider, uppercase eyebrows | **Drop.** Clutter, not brand |
| Two fonts (Lato + Livvic) | **One font:** Lato |
| 1px to 8px ad-hoc spacing | **Upgrade** to a 4px-based scale with generous whitespace |
| Square corners | **Upgrade** to softly rounded corners (6px controls, 8px cards). Corners are execution, not recognition |

**When brand and the UI/UX skills disagree, decide in this order:**

1. **Accessibility first.** A brand value that fails WCAG AA gets the nearest compliant shade or size.
2. **Brand recognition second.** Never replace the logo, the greens or Lato, and never add a second brand color or font.
3. **Skill style preferences third.** Trends only go in if they work inside the brand palette and font.

---

## 1. Color Palette

### Primary Colors

| Name | Hex | RGB | Usage |
|------|-----|-----|-------|
| Monster Green | #34762F | rgb(52,118,47) | Headings, links, nav text, outlined buttons, focus ring. Used 77 times on monsterrg.com |
| Monster Green Dark | #2A6226 | rgb(42,98,38) | Filled primary button background, hover and pressed states. It is the site's call-to-action color |
| Monster Green Light | #EAF2E9 | rgb(234,242,233) | Tinted panels such as the success confirmation, and selected states. Not on the source site; it is a tint of Monster Green |

### Secondary Colors

| Name | Hex | RGB | Usage |
|------|-----|-----|-------|
| Stone Gray | #898989 | rgb(137,137,137) | The site's tracked uppercase subheadings. **Use only at 18.66px bold or larger** (3.50:1 on white) |
| Stone Gray Dark | #5F5F5F | rgb(95,95,95) | Body text, helper text and captions. Replaces #898989 for small text (6.39:1 on white) |
| Stone Gray Light | #F4F4F4 | rgb(244,244,244) | Page background and section bands, matching the site's light gray surfaces |

### Accent Colors

| Name | Hex | RGB | Usage |
|------|-----|-----|-------|
| Night Navy | #1A2236 | rgb(26,34,54) | Rare deep accent (seen 3 times on the site). Use for the footer band only |

### Neutral Palette

| Name | Hex | RGB | Usage |
|------|-----|-----|-------|
| Background | #FFFFFF | rgb(255,255,255) | Header, cards, inputs |
| Surface | #F4F4F4 | rgb(244,244,244) | Page background |
| Text Primary | #3A3A3A | rgb(58,58,58) | Input values and main body copy (11.37:1) |
| Text Secondary | #5F5F5F | rgb(95,95,95) | Hints and captions (6.39:1) |
| Border | #8C8C8C | rgb(140,140,140) | Input outlines (3.36:1, meets the 3:1 rule for UI components) |
| Divider | #E0E0E0 | rgb(224,224,224) | Decorative rules only, never an input's outline |

### Semantic Colors

| State | Hex | Usage |
|-------|-----|-------|
| Success | #2A6226 | Confirmation text and icons, on white or Monster Green Light |
| Warning | #8A5300 | Session-expiry notices (6.33:1) |
| Error | #B3261E | Field errors and the error summary (6.54:1). Always paired with an icon and text, never color alone |
| Info | #1A2236 | Neutral notices |

### Do not use

| Color | Why |
|-------|-----|
| #61CE70 (bright green) | Elementor's built-in default accent, not a Monster brand choice. 1.99:1 on white, so it fails as text |
| #898989 for small text | 3.50:1 on white and 3.18:1 on #F4F4F4 fail WCAG AA for normal text. Use Stone Gray Dark |

### Accessibility

Contrast measured with the WCAG 2.1 relative-luminance formula:

- On white: Monster Green 5.56:1 (AA), Monster Green Dark 7.31:1 (AAA), Text Primary 11.37:1 (AAA), Stone Gray Dark 6.39:1 (AA), Error 6.54:1 (AA), Warning 6.33:1 (AA)
- White on Monster Green Dark: 7.31:1, so the filled button label passes AAA
- Monster Green Dark on Monster Green Light: 6.39:1, so success text on the tinted panel passes AA
- On Stone Gray Light (#F4F4F4): Monster Green 5.05:1, Stone Gray Dark 5.81:1, Error 5.94:1, all AA
- Focus ring: 2px Monster Green with a 2px offset (5.56:1 against white, above the 3:1 needed)

---

## 2. Typography

### Font Stack

```css
--font-heading: 'Lato', system-ui, -apple-system, 'Segoe UI', sans-serif;
--font-body: 'Lato', system-ui, -apple-system, 'Segoe UI', sans-serif;
```

The site also loads Livvic for a few labels. Leave it out: one family is enough and loads faster.

### Brand signature: tracked uppercase

monsterrg.com sets its navigation and headings in **uppercase Lato with wide letter spacing** (2px to 5px). Use it in exactly two places: **the one page title per screen, and buttons**. Those two, plus the logo, the greens and Lato, are enough for the app to read as Monster at a glance. Everything else is **sentence case** with normal spacing: group headings, field labels, help text, errors and body copy. Long uppercase text is hard to read, and screen readers can spell it out letter by letter. (taste-skill review: no uppercase eyebrows above sections.)

### Type Scale

| Element | Size (Desktop) | Size (Mobile) | Weight | Line Height | Letter spacing | Case |
|---------|----------------|---------------|--------|-------------|----------------|------|
| Page title (H1) | 34px | 26px | 400 | 1.3 | 4px | Uppercase, Monster Green |
| Group heading (H2) | 18px | 17px | 700 | 1.3 | 0.3px | Sentence, Text Primary ("Your flight", "Your arrival", "Who's coming") |
| H3 | 20px | 18px | 700 | 1.35 | 0.5px | Sentence |
| Lead (the one line under the title) | 20px | 18px | 400 | 1.45 | 0 | Sentence |
| Body | 17px | 16px | 400 | 1.5 | 0 | Sentence |
| Field label | 15px | 15px | 700 | 1.4 | 0.2px | Sentence |
| Input text | 16px | 16px | 400 | 1.4 | 0 | Sentence (16px stops iOS zooming in on focus) |
| Helper and error text | 14px | 14px | 400 | 1.45 | 0 | Sentence |
| Button | 15px | 15px | 700 | 1 | 2px | Uppercase |

### Font Loading

Lato 400 and 700 are bundled with the app from the `@fontsource/lato` package, listed in the `styles` array in `angular.json`. They are not loaded from Google Fonts, so guests' IP addresses are not sent to Google, and the app needs no second origin. The browser downloads only the character subsets a page uses.

---

## 3. Logo Usage

The source logo is a green and white "Monster" mascot logomark (PNG, 100×106) shown in the site header.

| Rule | Value |
|------|-------|
| Display height | 48px max. The source file is 100×106, so anything larger looks soft on high-DPI screens |
| Placement | Top left of the app header on white, as on monsterrg.com. On phones Sign out shares its row, and the signed-in address takes one line below |
| Alt text | "Monster Reservations Group" |
| Clear space | At least 12px on all sides |

### Don'ts

- Don't recolor, stretch or crop the mascot
- Don't place it on the green or navy bands
- Don't upscale the PNG. Request a vector if a larger size is needed

### Honesty marker

The app collects travel details while looking like Monster's site, so it could pass for a phishing page. Every screen carries a small footer line: "Coding challenge by Siddhika Seth. Not an official Monster Reservations Group site."

---

## 4. Voice & Tone

### Brand Personality

| Trait | Description |
|-------|-------------|
| **Warm** | A friendly travel host, not a form processor |
| **Clear** | One idea per sentence. Plain words a tired traveler understands on a phone |
| **Reassuring** | Guests are handing over trip details; tell them what happens next |

### Tone by Context

| Context | Tone | Example |
|---------|------|---------|
| Sign-in | Welcoming, brief | "Sign in to share your flight details." |
| Field help | Practical | "The code on your boarding pass, like AA 1234." |
| Errors | Calm, specific, fixable | "Arrival date can't be in the past." |
| Success | Brief and final, only what actually happened | "You're all set. We've received your flight details." |

taste-copywriting writes the final wording for every label and message.

---

## 5. Design Components

### Buttons

Uppercase, as on monsterrg.com ("SEND US A MESSAGE": 1px green outline, 0 radius, 12px padding), with softly rounded corners.

| Type | Background | Text | Border | Border Radius | Min height |
|------|------------|------|--------|---------------|------------|
| Primary | #2A6226 | #FFFFFF | none | 6px | 48px |
| Primary hover | #34762F | #FFFFFF | none | 6px | 48px |
| Secondary | Transparent | #34762F | 1px solid #34762F | 6px | 48px |
| Tertiary (text) | Transparent | #34762F | none | 6px | 44px |

The site uses 0px corners. Here they are 6px: square corners were the site's execution, not its identity, and the softer shape reads as current without competing with the greens and the tracked title.

### Inputs

| Property | Value | Note |
|----------|-------|------|
| Style | Outlined | Matches the site's 1px-border inputs |
| Height | 56px | The site's 26px inputs are too small for touch. 56px is the Material outlined default |
| Border | 1px #8C8C8C; 2px #34762F on focus; 2px #B3261E on error | |
| Border Radius | 6px | Same as buttons |
| Background | #FFFFFF | |

### Ornament: not used

The site underlines its main heading with a thin rule broken by a small diamond (───◆───). taste-skill flags decorative rules as clutter, and on a task screen it pushes the first field further down the phone. The logo, the greens, Lato and the tracked title already make the app feel like Monster, so leave the ornament out.

### Elevation

Cards use the site's softest shadow: `0 8px 10px rgba(0,0,0,0.25)` at reduced opacity, `0 4px 12px rgba(0,0,0,0.08)`. One elevation level only.

### Motion

| Context | Duration | Easing |
|---------|----------|--------|
| Input focus | 200ms | ease |
| Button hover and press | 150ms | ease |
| Panel or step change | 300ms | ease |
| Screen change, error summary, failure panel | 300ms | ease-out: fades in and rises 8px |
| Success mark | 200ms pop, then a 300ms check draw | ease-out |

All motion turns off under `prefers-reduced-motion: reduce`.

### Spacing Scale

The extracted spacing (1px to 8px) is Elementor noise, not a system. Use a 4px base:

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps |
| sm | 8px | Label to input |
| md | 16px | Between fields |
| lg | 24px | Card padding (mobile) |
| xl | 32px | Card padding (desktop), section gaps |
| 2xl | 48px | Header to content |

### Border Radius

| Element | Radius |
|---------|--------|
| Buttons | 6px |
| Inputs | 6px |
| Cards and pop-up lists | 8px |
| Chips | 9999px |

---

## 6. Screen Rules (taste-skill review)

### Start inside the task

monsterrg.com is a marketing site, but this app is a task. No hero image, no welcome banner, no marketing copy. Each screen gets the logo, one tracked title, at most one short sentence, then the controls. On a phone, the first field must be visible without scrolling.

### Layout

- **Phones (under 600px):** the form sits edge to edge on white with 16px side padding. No card floating on gray, which wastes width.
- **600px and up:** a white card (max 560px wide, `--shadow-card`, 8px radius) centered on the Stone Gray Light background, like the site's white panels on gray. A band of Monster Green Dark runs behind the top of the card, so the brand color frames the task without a banner or copy.
- One column at every width. A form reads top to bottom.

### Field grouping

Group the fields the way a boarding pass reads, under sentence-case group headings:

1. **Your flight:** airline, flight number. Picking an airline from the autocomplete pre-fills its two-letter code in the flight number.
2. **Your arrival:** arrival date, arrival time (local time at the destination airport, as printed on the ticket).
3. **Who's coming:** number of guests, comments (optional, labeled as optional).

### Success screen

- Show it only when the endpoint returns `true`. Never on a guess or a timeout.
- Show a summary of exactly what was sent, so the guest can check it. Lay it out like a boarding pass: airline and flight number large in a green band, then date, time, guests and comments. The flight number keeps the space after the airline code (B6 123), as on the guest's ticket.
- Say only what happened ("We've received your flight details"). Don't promise anything the app doesn't do.
- No primary "Submit another" button. The guest is done. At most, a quiet text link to correct a mistake.

### Angular Material defaults to override

Material 3 defaults will drift the app away from the brand unless they're overridden:

| M3 default | Override to |
|------------|-------------|
| Pill-shaped buttons (fully rounded) | 6px corners (`--radius-control`) |
| Roboto | Lato |
| A palette generated from a seed color (shifts the exact greens) | System color tokens set to the exact brand hex values from `assets/design-tokens.css` |
| Tonal (light green) filled buttons | Solid Monster Green Dark with white text |
| Desktop calendar popup on phones | `touchUi` datepicker under 600px (full-screen dialog) |
| Timepicker list in 30-minute steps | 15-minute steps, and typed exact times (14:47) accepted, since flights rarely land on the half hour |

### Icons

One color, outlined, 24px (Material Symbols Outlined), in Text Muted or the state color. No decorative icons, badges or glow.

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-12-18 | Initial guidelines from the monsterrg.com extraction, with WCAG AA adjustments |
| 1.1 | 2026-12-18 | taste-skill review: dropped eyebrows and the diamond ornament, added screen rules and Material overrides, success copy states only what happened |
| 1.2 | 2026-12-19 | UI/UX audit: 6px and 8px corners, a green band behind the card, screen and panel motion, a larger lead line, 48px above each form group, a two-row phone header |
