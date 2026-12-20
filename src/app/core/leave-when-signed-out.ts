import { effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Moves a guarded screen to sign-in once its guest is no longer the one signed
 * in, for example after a sign-out in another tab. Call it from the screen's
 * constructor. While `hold()` is true the screen stays, so it can finish what
 * it is doing.
 *
 * It goes to the address the header's own sign-out uses, so the two agree.
 */
export function leaveWhenSignedOut(uid: string | undefined, hold: () => boolean = () => false) {
  const auth = inject(AuthService);
  const router = inject(Router);
  // The screen can open a moment before Firebase reports the restored guest,
  // so only a guest seen here first counts as signed out later.
  let wasSignedIn = false;
  effect(() => {
    if (auth.user()?.uid === uid) {
      wasSignedIn = true;
    } else if (wasSignedIn && !hold()) {
      void router.navigateByUrl('/sign-in');
    }
  });
}
