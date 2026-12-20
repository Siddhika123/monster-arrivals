import { DOCUMENT, inject, Service, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { errorCode } from './error-code';
import { FIREBASE_AUTH } from './firebase-auth';
import { GuestStorage } from './guest-storage.service';
import { NextKey } from './next-route';

/**
 * Firebase errors that mean the session can't be renewed, so the guest has to
 * sign in again. Firebase signs the browser out by itself only for the first
 * two.
 */
const SESSION_ENDED_CODES = new Set([
  'auth/user-token-expired',
  'auth/user-disabled',
  'auth/user-not-found',
  'auth/invalid-user-token',
  'auth/invalid-refresh-token',
]);

/** The parts of a Firebase user the screens need. */
export interface GuestAccount {
  uid: string;
  email: string | null;
  displayName: string | null;
}

/**
 * The single source of truth for who is signed in, and the only code that
 * calls Firebase Auth. Firebase errors are passed on unchanged, so each screen
 * can show its own message for each error code.
 */
@Service()
export class AuthService {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly storage = inject(GuestStorage);
  private readonly document = inject(DOCUMENT);
  private readonly signedInUser = signal<GuestAccount | null>(null);

  /** The signed-in guest, or null. Also null until the session is restored. */
  readonly user = this.signedInUser.asReadonly();

  constructor() {
    // Fires in every open tab, including when another tab signs out.
    onAuthStateChanged(this.auth, (user) => {
      this.storage.setActiveUser(user?.uid ?? null);
      this.signedInUser.set(user ? toGuestAccount(user) : null);
    });
  }

  /**
   * Resolves once Firebase has restored any saved session, with the guest who
   * is signed in. Asks Firebase directly, so a reload never mistakes a
   * signed-in guest for a signed-out one.
   */
  async whenReady(): Promise<GuestAccount | null> {
    await this.auth.authStateReady();
    const user = this.auth.currentUser;
    return user ? toGuestAccount(user) : null;
  }

  /** Must be called straight from a tap, or the browser may block the popup. */
  async signInWithGoogle(): Promise<void> {
    await signInWithPopup(this.auth, googleSignInProvider());
  }

  /** Emails a sign-in link that brings the guest back to `next` after sign-in. */
  async sendSignInLink(email: string, next: NextKey): Promise<void> {
    const continueUrl = new URL('/sign-in/finish', this.document.location.origin);
    continueUrl.searchParams.set('next', next);
    await sendSignInLinkToEmail(this.auth, email, {
      url: continueUrl.href,
      handleCodeInApp: true,
    });
  }

  isSignInLink(url: string): boolean {
    return isSignInWithEmailLink(this.auth, url);
  }

  async finishSignInLink(email: string, url: string): Promise<void> {
    await signInWithEmailLink(this.auth, email, url);
  }

  /** Signs out and forgets everything the app stored for the guest. */
  async signOut(): Promise<void> {
    // Stop draft writes first, so nothing typed from here on is stored.
    this.storage.setActiveUser(null);
    this.storage.clearAll();
    await signOut(this.auth);
  }

  /**
   * Asks Firebase whether the session is still valid, just before submitting.
   * Returns false when it isn't: nobody is signed in, or Firebase can't renew
   * the session. Then this browser is signed out as well, keeping the draft,
   * so the sign-in screen opens instead of sending the guest back to the form.
   * Any other error, such as no network, is thrown.
   */
  async recheckSession(): Promise<boolean> {
    const user = this.auth.currentUser;
    if (!user) {
      return false;
    }
    try {
      await user.getIdToken(true);
      return true;
    } catch (error) {
      const code = errorCode(error);
      if (code === undefined || !SESSION_ENDED_CODES.has(code)) {
        throw error;
      }
      await signOut(this.auth);
      return false;
    }
  }
}

/**
 * Google sign-in that always shows the account picker. Signing out of the app
 * leaves the browser signed in to Google, so without the picker the next guest
 * on a shared browser could be put straight into the last guest's account.
 */
export function googleSignInProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function toGuestAccount(user: User): GuestAccount {
  return { uid: user.uid, email: user.email, displayName: user.displayName };
}
