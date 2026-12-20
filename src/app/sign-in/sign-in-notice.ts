import { Component, input } from '@angular/core';
import { AppIcon } from '../shell/icon';
import { SignInMessage } from './auth-messages';

/**
 * A sign-in message. Errors carry an icon and are announced at once; a hint
 * is quiet help text with no error styling.
 */
@Component({
  selector: 'app-sign-in-notice',
  imports: [AppIcon],
  template: `
    @if (message().tone === 'error') {
      <p class="notice notice--error" role="alert">
        <app-icon name="error" />
        <span>{{ message().text }}</span>
      </p>
    } @else {
      <p class="notice">{{ message().text }}</p>
    }
  `,
  styles: `
    .notice {
      display: flex;
      align-items: flex-start;
      gap: var(--space-sm);
      color: var(--color-text-muted);
      font-size: 0.875rem;
      line-height: 1.45;
    }

    .notice--error {
      color: var(--color-error);
    }

    app-icon {
      margin-top: -2px;
    }
  `,
})
export class SignInNotice {
  readonly message = input.required<SignInMessage>();
}
