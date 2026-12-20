export interface FakeUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  getIdToken(forceRefresh?: boolean): Promise<string>;
}

/**
 * Stands in for Firebase Auth, so no test talks to Firebase. Provide it as
 * `FIREBASE_AUTH`; the real `AuthService` then runs on top of it.
 */
export class FakeFirebaseAuth {
  currentUser: FakeUser | null = null;
  private listener: ((user: FakeUser | null) => void) | undefined;

  onAuthStateChanged(listener: (user: FakeUser | null) => void): () => void {
    this.listener = listener;
    listener(this.currentUser);
    return () => (this.listener = undefined);
  }

  authStateReady(): Promise<void> {
    return Promise.resolve();
  }

  /** Like Firebase, tells listeners about the sign-out a moment later. */
  async signOut(): Promise<void> {
    await Promise.resolve();
    this.emit(null);
  }

  /**
   * Firebase reporting a new signed-in user, or null for none. This is also
   * what a tab hears when another tab signs out.
   */
  emit(user: FakeUser | null): void {
    this.currentUser = user;
    this.listener?.(user);
  }
}

export function fakeUser(uid: string): FakeUser {
  return {
    uid,
    email: `${uid}@example.com`,
    displayName: null,
    getIdToken: () => Promise.resolve('token'),
  };
}
