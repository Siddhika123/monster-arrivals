import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { FIREBASE_AUTH } from './core/firebase-auth';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Start Firebase Auth at boot, so restoring the guest's session begins
    // while the first screen renders.
    provideEnvironmentInitializer(() => inject(FIREBASE_AUTH)),
  ],
};
