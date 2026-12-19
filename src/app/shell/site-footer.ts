import { Component } from '@angular/core';

/** Every screen says plainly that this isn't Monster's real site. */
@Component({
  selector: 'app-site-footer',
  template: `
    <footer class="footer">
      Coding challenge by Siddhika Seth. Not an official Monster Reservations Group site.
    </footer>
  `,
  styles: `
    .footer {
      padding: var(--space-md);
      background: var(--color-footer);
      color: var(--color-on-footer);
      font-size: 0.875rem;
      line-height: 1.45;
      text-align: center;
    }
  `,
})
export class SiteFooter {}
