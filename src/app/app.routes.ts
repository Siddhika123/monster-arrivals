import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, skipSignInGuard } from './core/auth.guard';
import { AuthService } from './core/auth.service';

const placeholder = () => import('./shell/placeholder.page').then((m) => m.PlaceholderPage);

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
    canActivate: [authGuard],
    // The form opens with this guest's saved draft, so it needs the account
    // up front.
    resolve: { account: () => inject(AuthService).whenReady() },
    loadComponent: () => import('./flight/flight-form.page').then((m) => m.FlightFormPage),
  },
  {
    path: 'done',
    title: "You're all set",
    canActivate: [authGuard],
    loadComponent: placeholder,
  },
  { path: '**', redirectTo: '' },
];
