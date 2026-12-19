import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, skipSignInGuard } from './core/auth.guard';
import { AuthService } from './core/auth.service';
import { formUntilSentGuard, sentDetailsResolver } from './done/sent-details';

/** The signed-in guest, which the form and done screens need up front. */
const currentAccount = () => inject(AuthService).whenReady();

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'flight' },
  {
    path: 'sign-in',
    title: 'Sign in',
    canActivate: [skipSignInGuard],
    loadComponent: () => import('./sign-in/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: 'sign-in/finish',
    title: 'Finish signing in',
    loadComponent: () => import('./sign-in/sign-in-finish.page').then((m) => m.SignInFinishPage),
  },
  {
    path: 'flight',
    title: 'Flight details',
    canActivate: [authGuard, formUntilSentGuard],
    resolve: { account: currentAccount },
    loadComponent: () => import('./flight/flight-form.page').then((m) => m.FlightFormPage),
  },
  {
    path: 'done',
    title: "You're all set",
    canActivate: [authGuard],
    resolve: { account: currentAccount, sent: sentDetailsResolver },
    loadComponent: () => import('./done/done.page').then((m) => m.DonePage),
  },
  { path: '**', redirectTo: '' },
];
