import { Component, DOCUMENT, ElementRef, inject, input } from '@angular/core';
import { AppIcon } from '../shell/icon';

export interface ErrorSummaryEntry {
  /** The id of the input the link moves focus to. */
  inputId: string;
  message: string;
}

/**
 * The list of problems shown after a failed submit. It takes focus, so screen
 * readers announce it, and each link moves focus to its field's input.
 */
@Component({
  selector: 'app-error-summary',
  imports: [AppIcon],
  host: {
    role: 'alert',
    tabindex: '-1',
    'aria-labelledby': 'error-summary-title',
  },
  template: `
    <h2 id="error-summary-title" class="title">
      <app-icon name="error" />
      Check these details
    </h2>
    <ul class="list">
      @for (entry of entries(); track entry.inputId) {
        <li>
          <a [href]="'#' + entry.inputId" (click)="focusInput($event, entry.inputId)">
            {{ entry.message }}
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--space-md);
      border: 2px solid var(--color-error);
      border-radius: var(--radius-card);
    }

    :host:focus-visible {
      outline-offset: var(--focus-ring-offset);
    }

    .title {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      color: var(--color-error);
      font-size: 1.0625rem;
      line-height: 1.3;
    }

    .list {
      display: grid;
      gap: var(--space-sm);
      margin: var(--space-md) 0 0;
      padding-inline-start: var(--space-lg);
    }

    a {
      color: var(--color-error);
      font-weight: 700;
    }
  `,
})
export class ErrorSummary {
  readonly entries = input.required<ErrorSummaryEntry[]>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);

  focus(): void {
    this.host.nativeElement.focus();
  }

  protected focusInput(event: Event, inputId: string): void {
    const field = this.document.getElementById(inputId);
    if (!field) {
      return;
    }
    event.preventDefault();
    // Centered, so the label above the input stays in view.
    field.scrollIntoView({ block: 'center' });
    field.focus({ preventScroll: true });
  }
}
