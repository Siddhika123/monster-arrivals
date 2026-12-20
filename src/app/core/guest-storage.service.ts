import { DOCUMENT, inject, Service } from '@angular/core';

const DRAFT_KEY = 'monster-arrivals:draft';
const DONE_SUMMARY_KEY = 'monster-arrivals:done-summary';
const SIGN_IN_EMAIL_KEY = 'emailForSignIn';

/** Drafts and saved sign-in emails expire after a day. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** How long typing must pause before the draft is written. */
const DRAFT_WRITE_DELAY_MS = 300;

interface UserRecord {
  uid: string;
  value: unknown;
}

interface DraftRecord extends UserRecord {
  savedAt: number;
}

interface SignInEmailRecord {
  email: string;
  savedAt: number;
}

/**
 * The only place the app reads or writes browser storage.
 *
 * - The form draft lives in `localStorage` for 24 hours, tagged with the
 *   user it belongs to. It must survive the new tab an email link opens.
 * - The done summary lives in `sessionStorage`, so it belongs to one tab. A
 *   copy is also kept in memory, so the done screen still works when the
 *   browser blocks storage.
 * - The email typed on the sign-in screen is kept for 24 hours, so the link
 *   can finish sign-in without asking for it again.
 *
 * A draft write only goes through for the user who is signed in at that
 * moment, and sign-out cancels pending writes. Otherwise a late write could
 * put back a draft that sign-out just cleared.
 */
@Service()
export class GuestStorage {
  private readonly window = inject(DOCUMENT).defaultView;
  private activeUid: string | null = null;
  private doneSummaryInMemory: UserRecord | null = null;
  private pendingDraftWrite: ReturnType<typeof setTimeout> | undefined;

  /**
   * Called whenever the signed-in user changes, in every tab. When the user
   * becomes signed out, this tab also forgets its done summary.
   */
  setActiveUser(uid: string | null): void {
    this.activeUid = uid;
    if (uid === null) {
      this.forgetDoneSummary();
    }
  }

  /** Saves the draft once typing pauses, if this user is still signed in. */
  saveDraft(uid: string, draft: unknown): void {
    this.cancelPendingDraftWrite();
    this.pendingDraftWrite = setTimeout(() => {
      this.pendingDraftWrite = undefined;
      if (uid !== this.activeUid) {
        return;
      }
      const record: DraftRecord = { uid, value: draft, savedAt: Date.now() };
      this.write(this.local(), DRAFT_KEY, record);
    }, DRAFT_WRITE_DELAY_MS);
  }

  /**
   * The draft for this user, or null. A draft from another user or older
   * than a day is removed. Callers must check the draft's shape.
   */
  loadDraft(uid: string): unknown {
    const record = this.read(this.local(), DRAFT_KEY);
    if (!isDraftRecord(record) || record.uid !== uid || isExpired(record.savedAt)) {
      this.remove(this.local(), DRAFT_KEY);
      return null;
    }
    return record.value;
  }

  clearDraft(): void {
    this.cancelPendingDraftWrite();
    this.remove(this.local(), DRAFT_KEY);
  }

  saveDoneSummary(uid: string, summary: unknown): void {
    const record: UserRecord = { uid, value: summary };
    this.doneSummaryInMemory = record;
    this.write(this.session(), DONE_SUMMARY_KEY, record);
  }

  /** The summary this tab saved for this user, or null. Callers must check its shape. */
  loadDoneSummary(uid: string): unknown {
    const stored = this.read(this.session(), DONE_SUMMARY_KEY);
    const record = isUserRecord(stored) ? stored : this.doneSummaryInMemory;
    return record?.uid === uid ? record.value : null;
  }

  saveSignInEmail(email: string): void {
    const record: SignInEmailRecord = { email, savedAt: Date.now() };
    this.write(this.local(), SIGN_IN_EMAIL_KEY, record);
  }

  loadSignInEmail(): string | null {
    const record = this.read(this.local(), SIGN_IN_EMAIL_KEY);
    if (!isSignInEmailRecord(record) || isExpired(record.savedAt)) {
      this.remove(this.local(), SIGN_IN_EMAIL_KEY);
      return null;
    }
    return record.email;
  }

  clearSignInEmail(): void {
    this.remove(this.local(), SIGN_IN_EMAIL_KEY);
  }

  /** Sign-out: forgets everything the app stored for the guest. */
  clearAll(): void {
    this.cancelPendingDraftWrite();
    this.remove(this.local(), DRAFT_KEY);
    this.remove(this.local(), SIGN_IN_EMAIL_KEY);
    this.forgetDoneSummary();
  }

  private forgetDoneSummary(): void {
    this.doneSummaryInMemory = null;
    this.remove(this.session(), DONE_SUMMARY_KEY);
  }

  private cancelPendingDraftWrite(): void {
    clearTimeout(this.pendingDraftWrite);
    this.pendingDraftWrite = undefined;
  }

  // Browsers can block storage (private modes, strict privacy settings), and
  // then even touching `localStorage` throws. The app then simply keeps
  // nothing between visits.

  private local(): Storage | null {
    try {
      return this.window?.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private session(): Storage | null {
    try {
      return this.window?.sessionStorage ?? null;
    } catch {
      return null;
    }
  }

  private read(storage: Storage | null, key: string): unknown {
    try {
      const raw = storage?.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private write(storage: Storage | null, key: string, value: unknown): void {
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch {
      // Full or blocked storage: nothing is kept.
    }
  }

  private remove(storage: Storage | null, key: string): void {
    try {
      storage?.removeItem(key);
    } catch {
      // Blocked storage holds nothing to remove.
    }
  }
}

function isExpired(savedAt: number): boolean {
  const age = Date.now() - savedAt;
  return age < 0 || age > MAX_AGE_MS;
}

function isUserRecord(value: unknown): value is UserRecord {
  return typeof value === 'object' && value !== null && typeof (value as UserRecord).uid === 'string';
}

function isDraftRecord(value: unknown): value is DraftRecord {
  return isUserRecord(value) && typeof (value as DraftRecord).savedAt === 'number';
}

function isSignInEmailRecord(value: unknown): value is SignInEmailRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SignInEmailRecord).email === 'string' &&
    typeof (value as SignInEmailRecord).savedAt === 'number'
  );
}
