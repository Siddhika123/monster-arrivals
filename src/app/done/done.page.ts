import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { format, parseISO } from 'date-fns';
import type { GuestAccount } from '../core/auth.service';
import { leaveWhenSignedOut } from '../core/leave-when-signed-out';
import { DATE_IN_WORDS } from '../flight/date-formats';
import { spaceFlightNumber } from '../flight/flight-form.schema';
import type { FlightInfoPayload } from '../flight/flight-info.api';

/**
 * Where a detail sits on the pass: in the green band at the top, in one of two
 * columns, across the whole pass, or across it only on phones, where a date in
 * words is too long for half the width.
 */
type SentRowPlace = 'band' | 'half' | 'wide' | 'wide-on-phone';

interface SentRow {
  label: string;
  value: string;
  place: SentRowPlace;
}

/**
 * Tells the guest they are finished and shows what was sent, laid out like a
 * boarding pass. The screen has no actions of its own, so nothing here can
 * send the details a second time.
 */
@Component({
  selector: 'app-done-page',
  template: `
    <h1>You're all set</h1>
    <p class="received">
      <svg class="mark" viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" focusable="false">
        <circle class="mark-circle" cx="24" cy="24" r="24" />
        <path class="mark-check" d="M14 24.5l7 7 13-14" pathLength="1" />
      </svg>
      <span>We've received your flight details.</span>
    </p>
    <p class="next">
      The resort will use them to plan your airport pickup. There's nothing else you need to do.
    </p>

    <h2>What you sent</h2>
    <dl class="pass">
      @for (row of rows; track row.label) {
        <div class="item" [class]="row.place">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    .received {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      margin-top: var(--space-md);
      padding: var(--space-md);
      background: var(--color-success-bg);
      border-radius: var(--radius-card);
      color: var(--color-success);
      font-weight: 700;
    }

    // The mark pops in, then its check draws, once the screen has landed.
    .mark {
      flex-shrink: 0;
    }

    .mark-circle {
      fill: var(--color-success);
      transform-box: fill-box;
      transform-origin: center;
      animation: mark-pop var(--motion-base) ease-out var(--motion-fast) backwards;
    }

    .mark-check {
      fill: none;
      stroke: var(--color-on-primary);
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 1;
      animation: mark-draw var(--motion-slow) ease-out var(--motion-slow) backwards;
    }

    @keyframes mark-pop {
      from {
        opacity: 0;
        transform: scale(0.6);
      }
    }

    @keyframes mark-draw {
      from {
        stroke-dashoffset: 1;
      }
    }

    .next {
      margin-top: var(--space-md);
    }

    h2 {
      margin-top: var(--space-xl);
      font-size: 1.0625rem;
      font-weight: 700;
      line-height: 1.3;
      letter-spacing: 0.3px;
    }

    // Two columns, with the flight itself in a green band across the top.
    .pass {
      display: grid;
      grid-template-columns: 1fr 1fr;
      margin: var(--space-sm) 0 0;
      padding-bottom: var(--space-md);
      overflow: hidden;
      border: 1px solid var(--color-divider);
      border-radius: var(--radius-card);
    }

    .item {
      min-width: 0;
      padding: var(--space-md) var(--space-md) 0;
    }

    .band {
      padding-bottom: var(--space-md);
      background: var(--color-primary-strong);
      color: var(--color-on-primary);
    }

    // The two halves meet on a half pixel when the card is centered, and some
    // screens then draw a hairline between them. The right half paints over it.
    .band + .band {
      box-shadow: -1px 0 var(--color-primary-strong);
    }

    .wide,
    .wide-on-phone {
      grid-column: 1 / -1;
    }

    dt {
      color: var(--color-text-muted);
      font-size: 0.875rem;
      line-height: 1.45;
    }

    .band dt {
      color: var(--color-primary-subtle);
    }

    // Comments keep the guest's line breaks, and long words wrap.
    dd {
      margin: 0;
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    .band dd {
      font-size: 1.375rem;
      font-weight: 700;
      line-height: 1.3;
    }

    @media (min-width: 600px) {
      .wide-on-phone {
        grid-column: auto;
      }
    }
  `,
})
export class DonePage {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly rows = toRows(this.data['sent'] as FlightInfoPayload);

  constructor() {
    leaveWhenSignedOut((this.data['account'] as GuestAccount | null)?.uid);
  }
}

/**
 * The labels are the form's own, so the guest can check each one against what
 * they typed. The flight number gets its space back, as on their boarding pass.
 */
function toRows(sent: FlightInfoPayload): SentRow[] {
  const rows: SentRow[] = [
    { label: 'Airline', value: sent.airline, place: 'band' },
    { label: 'Flight number', value: spaceFlightNumber(sent.flightNumber), place: 'band' },
    {
      label: 'Arrival date',
      value: format(parseISO(sent.arrivalDate), DATE_IN_WORDS),
      place: 'wide-on-phone',
    },
    { label: 'Arrival time', value: sent.arrivalTime, place: 'half' },
    { label: 'Number of guests', value: String(sent.numOfGuests), place: 'half' },
  ];
  if (sent.comments !== undefined) {
    rows.push({ label: 'Comments', value: sent.comments, place: 'wide' });
  }
  return rows;
}
