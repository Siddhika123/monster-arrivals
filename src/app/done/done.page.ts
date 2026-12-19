import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { format, parseISO } from 'date-fns';
import type { GuestAccount } from '../core/auth.service';
import { leaveWhenSignedOut } from '../core/leave-when-signed-out';
import { DATE_IN_WORDS } from '../flight/date-formats';
import type { FlightInfoPayload } from '../flight/flight-info.api';
import { AppIcon } from '../shell/icon';

interface SentRow {
  label: string;
  value: string;
}

/**
 * Tells the guest they are finished and shows exactly what was sent. The
 * screen has no actions of its own, so nothing here can send the details a
 * second time.
 */
@Component({
  selector: 'app-done-page',
  imports: [AppIcon],
  template: `
    <h1>You're all set</h1>
    <p class="received">
      <app-icon name="check-circle" />
      <span>We've received your flight details.</span>
    </p>
    <p class="next">
      The resort will use them to plan your airport pickup. There's nothing else you need to do.
    </p>

    <h2>What you sent</h2>
    <dl class="sent">
      @for (row of rows; track row.label) {
        <div class="row">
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
      align-items: flex-start;
      gap: var(--space-sm);
      margin-top: var(--space-md);
      padding: var(--space-md);
      background: var(--color-success-bg);
      border-radius: var(--radius-card);
      color: var(--color-success);
      font-weight: 700;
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

    .sent {
      margin: var(--space-sm) 0 0;
    }

    .row {
      padding-block: calc(var(--space-sm) + var(--space-xs));
      border-top: 1px solid var(--color-divider);
    }

    .row:last-child {
      border-bottom: 1px solid var(--color-divider);
    }

    dt {
      color: var(--color-text-muted);
      font-size: 0.875rem;
      line-height: 1.45;
    }

    // Comments keep the guest's line breaks, and long words wrap.
    dd {
      margin: 0;
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    @media (min-width: 600px) {
      .row {
        display: grid;
        grid-template-columns: 10rem 1fr;
        gap: var(--space-md);
        align-items: baseline;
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

/** The labels are the form's own, so the guest can check each one against what they typed. */
function toRows(sent: FlightInfoPayload): SentRow[] {
  const rows: SentRow[] = [
    { label: 'Airline', value: sent.airline },
    { label: 'Flight number', value: sent.flightNumber },
    { label: 'Arrival date', value: format(parseISO(sent.arrivalDate), DATE_IN_WORDS) },
    { label: 'Arrival time', value: sent.arrivalTime },
    { label: 'Number of guests', value: String(sent.numOfGuests) },
  ];
  if (sent.comments !== undefined) {
    rows.push({ label: 'Comments', value: sent.comments });
  }
  return rows;
}
