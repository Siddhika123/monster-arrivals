import { Component } from '@angular/core';

/**
 * The white header bar with Monster's name at the top left, as on
 * monsterrg.com. Content placed inside it (the signed-in account and sign-out)
 * sits at the right.
 */
@Component({
  selector: 'app-site-header',
  template: `
    <header class="header">
      <span class="wordmark">Monster Reservations Group</span>
      <div class="account"><ng-content /></div>
    </header>
  `,
  styles: `
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-md);
      min-height: 64px;
      padding: var(--space-sm) var(--space-md);
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-divider);
    }

    .wordmark {
      color: var(--color-primary);
      font-size: 1.125rem;
      font-weight: 700;
      line-height: 1.3;
    }

    @media (min-width: 600px) {
      .header {
        padding-inline: var(--space-xl);
      }
    }
  `,
})
export class SiteHeader {}
