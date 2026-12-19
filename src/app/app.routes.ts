import { Routes } from '@angular/router';
import { authGuard, skipSignInGuard } from './core/auth.guard';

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
    loadComponent: placeholder,
  },
  {
    path: 'done',
    title: "You're all set",
    canActivate: [authGuard],
    loadComponent: placeholder,
  },
  { path: '**', redirectTo: '' },
];
