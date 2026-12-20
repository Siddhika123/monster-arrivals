import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

/** Shows who is signed in, with a way to sign out. Empty when signed out. */
@Component({
  selector: 'app-site-account',
  imports: [MatButton],
  template: `
    @if (user(); as user) {
      <p class="signed-in">
        Signed in as <span class="address">{{ user.email ?? user.displayName }}</span>
      </p>
      <button matButton type="button" (click)="signOut()">Sign out</button>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      min-width: 0;
    }

    .signed-in {
      min-width: 0;
      color: var(--color-text-muted);
      font-size: 0.875rem;
      line-height: 1.45;
    }

    // A long address wraps rather than being cut off, so the guest can
    // always read which account they are using.
    .address {
      color: var(--color-text);
      overflow-wrap: anywhere;
    }

    button {
      flex-shrink: 0;
      white-space: nowrap;
    }

    // Phones: the address and Sign out join the header row (SiteHeader lets
    // them), so Sign out sits beside the logo and the address takes one line
    // underneath. The address stays first in reading order.
    @media (max-width: 599.98px) {
      :host {
        display: contents;
      }

      .signed-in {
        order: 2;
        flex-basis: 100%;
      }

      button {
        order: 1;
        margin-inline-start: auto;
      }
    }
  `,
})
export class SiteAccount {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = this.auth.user;

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
