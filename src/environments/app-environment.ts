import type { HttpInterceptorFn } from '@angular/common/http';
import type { FirebaseOptions } from 'firebase/app';

/** Settings that differ between `ng serve` and the deployed app. */
export interface AppEnvironment {
  production: boolean;
  firebase: FirebaseOptions;
  /** Address of the local Firebase Auth Emulator, or null to use the real Firebase Auth. */
  authEmulatorUrl: string | null;
  /** Extra HTTP interceptors. Development uses one to fake the flight endpoint. */
  httpInterceptors: HttpInterceptorFn[];
}

/**
 * Firebase web config for the `monster-arrivals` project.
 *
 * This is a public identifier, not a secret: every Firebase web app sends it to
 * the browser. The project is protected by Firebase Authentication and its list
 * of authorized domains, not by hiding these values.
 */
export const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyAhStHITc1Mgxmgbjhh4-5GwW8k5-KZOsI',
  authDomain: 'monster-arrivals.firebaseapp.com',
  projectId: 'monster-arrivals',
  appId: '1:79387452259:web:2011aafdf5c3ad4ecb6956',
};
