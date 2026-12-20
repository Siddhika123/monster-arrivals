import { fakeFlightInfoInterceptor } from '../app/flight/fake-flight-info.interceptor';
import { AppEnvironment, firebaseConfig } from './app-environment';

export const environment: AppEnvironment = {
  production: false,
  firebase: firebaseConfig,
  // `npm run emulators` serves the Auth Emulator here, so local sign-ins never
  // send real emails or use up the daily email quota.
  authEmulatorUrl: 'http://127.0.0.1:9099',
  // Answers for the flight endpoint, so local testing never sends the candidate
  // name to the real one. Add ?fake=false, ?fake=500 and so on to the address
  // to try each failure.
  httpInterceptors: [fakeFlightInfoInterceptor],
};
