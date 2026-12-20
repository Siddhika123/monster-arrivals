import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import { ErrorStateMatcher } from '@angular/material/core';
import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AfterEditErrorStateMatcher } from './core/error-timing';
import { FIREBASE_AUTH } from './core/firebase-auth';
import { provideFocusOnNavigation } from './core/focus-on-navigation';
import { AppTitleStrategy } from './core/title-strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Each new screen opens at the top. Otherwise the done screen would open
    // where the guest had scrolled the form to, with the header out of view.
    // Back still returns to where they were.
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withInterceptors(environment.httpInterceptors)),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideFocusOnNavigation(),
    // Every form shows errors on the same schedule: after editing, or on submit.
    { provide: ErrorStateMatcher, useClass: AfterEditErrorStateMatcher },
    // Start Firebase Auth at boot, so restoring the guest's session begins
    // while the first screen renders.
    provideEnvironmentInitializer(() => inject(FIREBASE_AUTH)),
  ],
};
