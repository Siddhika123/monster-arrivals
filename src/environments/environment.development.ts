import { AppEnvironment, firebaseConfig } from './app-environment';

export const environment: AppEnvironment = {
  production: false,
  firebase: firebaseConfig,
  // `npm run emulators` serves the Auth Emulator here, so local sign-ins never
  // send real emails or use up the daily email quota.
  authEmulatorUrl: 'http://127.0.0.1:9099',
};
