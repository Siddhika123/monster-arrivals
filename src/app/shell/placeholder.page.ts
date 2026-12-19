import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/** Stands in for a screen that a later build step adds. */
@Component({
  selector: 'app-placeholder-page',
  template: `
    <h1>{{ title }}</h1>
    <p class="note">This screen is still being built.</p>
  `,
  styles: `
    .note {
      margin-top: var(--space-md);
      color: var(--color-text-muted);
    }
  `,
})
export class PlaceholderPage {
  protected readonly title = inject(ActivatedRoute).snapshot.title ?? '';
}
