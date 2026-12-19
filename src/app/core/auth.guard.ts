import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { isNextKey } from './next-route';

/**
 * Opens a screen only for a signed-in guest. It waits for Firebase to restore
 * the session first, so a reload never flashes the sign-in screen. A
 * signed-out guest goes to sign-in, which brings them back here afterwards.
 */
export const authGuard: CanActivateFn = async (route) => {
  const router = inject(Router);
  if (await inject(AuthService).whenReady()) {
    return true;
  }
  const next = route.routeConfig?.path;
  return router.createUrlTree(['/sign-in'], {
    queryParams: isNextKey(next) ? { next } : {},
  });
};
