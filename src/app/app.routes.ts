import { Routes } from '@angular/router';

const placeholder = () => import('./shell/placeholder.page').then((m) => m.PlaceholderPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'flight' },
  { path: 'sign-in', title: 'Sign in', loadComponent: placeholder },
  { path: 'sign-in/finish', title: 'Finish signing in', loadComponent: placeholder },
  { path: 'flight', title: 'Flight details', loadComponent: placeholder },
  { path: 'done', title: "You're all set", loadComponent: placeholder },
  { path: '**', redirectTo: '' },
];
