import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

/**
 * The white header bar with Monster's logo at the top left, as on
 * monsterrg.com. Content placed inside it (the signed-in account and sign-out)
 * sits at the right.
 */
@Component({
  selector: 'app-site-header',
  imports: [NgOptimizedImage],
  template: `
    <header class="header">
      <!-- Shown at 48px: the source file is 100 by 106, so larger looks soft. -->
      <img
        class="logo"
        ngSrc="monster-logo.png"
        width="45"
        height="48"
        alt="Monster Reservations Group"
        priority
      />
      <div class="account"><ng-content /></div>
    </header>
  `,
  styles: `
    // The logo keeps at least 12px of clear space on every side.
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-xs) var(--space-md);
      padding: calc(var(--space-sm) + var(--space-xs)) var(--space-md);
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-divider);
    }

    .logo {
      display: block;
    }

    .account {
      min-width: 0;
      margin-inline-start: auto;
    }

    // Phones: the account's own items join this row (see SiteAccount).
    @media (max-width: 599.98px) {
      .account {
        display: contents;
      }
    }

    @media (min-width: 600px) {
      .header {
        padding-inline: var(--space-xl);
      }
    }
  `,
})
export class SiteHeader {}
