import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { FIREBASE_AUTH } from './firebase-auth';
import { GuestStorage } from './guest-storage.service';

interface FakeUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  getIdToken(forceRefresh?: boolean): Promise<string>;
}

/** Stands in for Firebase Auth, so no test talks to Firebase. */
class FakeFirebaseAuth {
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

  /** Firebase reporting a new signed-in user, or null for none. */
  emit(user: FakeUser | null): void {
    this.currentUser = user;
    this.listener?.(user);
  }
}

function fakeUser(uid: string): FakeUser {
  return {
    uid,
    email: `${uid}@example.com`,
    displayName: null,
    getIdToken: () => Promise.resolve('token'),
  };
}

const DRAFT = { airline: 'JetBlue' };

describe('AuthService', () => {
  let firebase: FakeFirebaseAuth;
  let storage: GuestStorage;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.useFakeTimers();
    firebase = new FakeFirebaseAuth();
    TestBed.configureTestingModule({
      providers: [{ provide: FIREBASE_AUTH, useValue: firebase }],
    });
    storage = TestBed.inject(GuestStorage);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function saveDraftNow(uid: string): void {
    storage.saveDraft(uid, DRAFT);
    vi.advanceTimersByTime(1000);
  }

  it('shows the signed-in guest once Firebase reports them', () => {
    firebase.emit(fakeUser('user-a'));

    expect(auth.user()).toEqual({
      uid: 'user-a',
      email: 'user-a@example.com',
      displayName: null,
    });
  });

  it('returns the restored guest when the session is ready', async () => {
    firebase.emit(fakeUser('user-a'));

    expect((await auth.whenReady())?.uid).toBe('user-a');
  });

  it('lets drafts be saved only for the signed-in guest', () => {
    firebase.emit(fakeUser('user-a'));
    saveDraftNow('user-a');

    expect(storage.loadDraft('user-a')).toEqual(DRAFT);
  });

  it('clears the draft, the done summary and the sign-in email on sign-out', async () => {
    firebase.emit(fakeUser('user-a'));
    saveDraftNow('user-a');
    storage.saveDoneSummary('user-a', { airline: 'JetBlue' });
    storage.saveSignInEmail('user-a@example.com');

    await auth.signOut();

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(auth.user()).toBeNull();
  });

  it('stores nothing typed after sign-out starts', async () => {
    firebase.emit(fakeUser('user-a'));
    const signingOut = auth.signOut();
    storage.saveDraft('user-a', DRAFT);
    vi.advanceTimersByTime(1000);
    await signingOut;

    expect(localStorage.length).toBe(0);
  });

  it('keeps the draft when the session is lost without a sign-out', () => {
    firebase.emit(fakeUser('user-a'));
    saveDraftNow('user-a');

    firebase.emit(null);
    firebase.emit(fakeUser('user-a'));

    expect(storage.loadDraft('user-a')).toEqual(DRAFT);
  });

  it('reports no session when nobody is signed in', async () => {
    expect(await auth.recheckSession()).toBe(false);
  });

  it('confirms a session Firebase can still renew', async () => {
    firebase.emit(fakeUser('user-a'));

    expect(await auth.recheckSession()).toBe(true);
  });

  it.each([
    'auth/user-token-expired',
    'auth/user-disabled',
    'auth/user-not-found',
    'auth/invalid-user-token',
    'auth/invalid-refresh-token',
  ])(
    'signs this browser out, keeping the draft, when renewing the session fails with %s',
    async (code) => {
      const user = fakeUser('user-a');
      user.getIdToken = () => Promise.reject(failure(code));
      firebase.emit(user);
      saveDraftNow('user-a');

      expect(await auth.recheckSession()).toBe(false);

      expect(auth.user()).toBeNull();
      firebase.emit(fakeUser('user-a'));
      expect(storage.loadDraft('user-a')).toEqual(DRAFT);
    },
  );

  it('passes on a network failure and stays signed in', async () => {
    const user = fakeUser('user-a');
    user.getIdToken = () => Promise.reject(failure('auth/network-request-failed'));
    firebase.emit(user);

    await expect(auth.recheckSession()).rejects.toMatchObject({
      code: 'auth/network-request-failed',
    });
    expect(auth.user()?.uid).toBe('user-a');
  });
});

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}
