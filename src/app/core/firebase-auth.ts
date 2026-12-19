import { InjectionToken } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { environment } from '../../environments/environment';

/**
 * The app's single Firebase Auth instance.
 *
 * In development it talks to the local Auth Emulator. Production builds have no
 * emulator address, so they always use the real Firebase Auth.
 */
export const FIREBASE_AUTH = new InjectionToken<Auth>('FIREBASE_AUTH', {
  providedIn: 'root',
  factory: () => {
    const auth = getAuth(initializeApp(environment.firebase));
    if (environment.authEmulatorUrl) {
      // Firebase's "emulator mode" banner is fixed to the bottom of the page,
      // where it covers the footer in screenshots and accessibility checks.
      connectAuthEmulator(auth, environment.authEmulatorUrl, { disableWarnings: true });
    }
    return auth;
  },
});
