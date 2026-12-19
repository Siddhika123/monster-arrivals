import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { routes } from './app.routes';
import { FIREBASE_AUTH } from './core/firebase-auth';
import { provideFocusOnNavigation } from './core/focus-on-navigation';
import { AppTitleStrategy } from './core/title-strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideFocusOnNavigation(),
    // Start Firebase Auth at boot, so restoring the guest's session begins
    // while the first screen renders.
    provideEnvironmentInitializer(() => inject(FIREBASE_AUTH)),
  ],
};
