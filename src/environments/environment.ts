import { AppEnvironment, firebaseConfig } from './app-environment';

export const environment: AppEnvironment = {
  production: true,
  firebase: firebaseConfig,
  authEmulatorUrl: null,
  httpInterceptors: [],
};
