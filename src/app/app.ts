import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationError, Router, RouterOutlet } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { SiteAccount } from './shell/site-account';
import { SiteFooter } from './shell/site-footer';
import { SiteHeader } from './shell/site-header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, SiteAccount, SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  /** False until the first screen opens, which waits for the session restore. */
  protected readonly firstScreenOpened = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd || event instanceof NavigationError),
      take(1),
      map(() => true),
    ),
    { initialValue: false },
  );

  constructor() {
    // Creates the polite live region now, before the first screen renders.
    // Screen readers can miss messages written to a region added later.
    inject(LiveAnnouncer);
  }
}
