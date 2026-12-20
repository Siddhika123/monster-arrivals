import {
  afterNextRender,
  DestroyRef,
  DOCUMENT,
  EnvironmentProviders,
  inject,
  Injector,
  provideEnvironmentInitializer,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, skip } from 'rxjs';

/**
 * After every navigation except the first, moves focus to the new screen's
 * heading. Screen-reader and keyboard users then start at the top of the new
 * screen instead of on whatever was focused before. The first load keeps the
 * browser's own focus.
 */
export function provideFocusOnNavigation(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const document = inject(DOCUMENT);
    const injector = inject(Injector);

    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        afterNextRender(() => focusScreenHeading(document), { injector });
      });
  });
}

function focusScreenHeading(document: Document): void {
  const heading = document.querySelector<HTMLElement>('main h1');
  if (!heading) {
    return;
  }
  if (!heading.hasAttribute('tabindex')) {
    heading.setAttribute('tabindex', '-1');
  }
  heading.focus();
}
