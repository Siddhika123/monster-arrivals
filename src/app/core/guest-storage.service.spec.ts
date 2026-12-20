import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { GuestStorage } from './guest-storage.service';

const HOUR = 60 * 60 * 1000;
const DRAFT = { airline: 'JetBlue', flightNumber: 'B6123' };
const SUMMARY = { airline: 'JetBlue', numOfGuests: 2 };

describe('GuestStorage', () => {
  let storage: GuestStorage;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0));
    storage = TestBed.inject(GuestStorage);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Makes every storage write fail, as in some private-browsing modes. */
  function blockStorage(): void {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
  }

  /** Saves a draft as the signed-in user and lets the debounced write run. */
  function saveDraftNow(uid: string, draft: unknown): void {
    storage.saveDraft(uid, draft);
    vi.advanceTimersByTime(1000);
  }

  describe('draft', () => {
    it('returns the draft to the user who saved it', () => {
      storage.setActiveUser('user-a');
      saveDraftNow('user-a', DRAFT);

      expect(storage.loadDraft('user-a')).toEqual(DRAFT);
    });

    it("returns nothing to another user and removes the first user's draft", () => {
      storage.setActiveUser('user-a');
      saveDraftNow('user-a', DRAFT);

      expect(storage.loadDraft('user-b')).toBeNull();
      expect(storage.loadDraft('user-a')).toBeNull();
    });

    it('treats a draft saved 25 hours ago as missing', () => {
      storage.setActiveUser('user-a');
      saveDraftNow('user-a', DRAFT);
      vi.setSystemTime(Date.now() + 25 * HOUR);

      expect(storage.loadDraft('user-a')).toBeNull();
    });

    it('stores nothing when sign-out happens while a write is pending', () => {
      storage.setActiveUser('user-a');
      storage.saveDraft('user-a', DRAFT);

      storage.clearAll();
      vi.advanceTimersByTime(1000);

      expect(storage.loadDraft('user-a')).toBeNull();
    });

    it('stores nothing when the signed-in user changes while a write is pending', () => {
      storage.setActiveUser('user-a');
      storage.saveDraft('user-a', DRAFT);

      storage.setActiveUser('user-b');
      vi.advanceTimersByTime(1000);
      storage.setActiveUser('user-a');

      expect(storage.loadDraft('user-a')).toBeNull();
    });

    it('stores nothing for a user who is not the one signed in', () => {
      storage.setActiveUser('user-b');
      saveDraftNow('user-a', DRAFT);
      storage.setActiveUser('user-a');

      expect(storage.loadDraft('user-a')).toBeNull();
    });

    it('ignores a stored draft it cannot read', () => {
      localStorage.setItem('monster-arrivals:draft', '{not json');

      expect(storage.loadDraft('user-a')).toBeNull();
    });
  });

  describe('done summary', () => {
    it('returns the summary to the same user only', () => {
      storage.saveDoneSummary('user-a', SUMMARY);

      expect(storage.loadDoneSummary('user-b')).toBeNull();
      expect(storage.loadDoneSummary('user-a')).toEqual(SUMMARY);
    });

    it('keeps the summary in this tab only', () => {
      storage.saveDoneSummary('user-a', SUMMARY);

      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(1);
    });

    it("clears this tab's summary when the user becomes signed out", () => {
      storage.setActiveUser('user-a');
      storage.saveDoneSummary('user-a', SUMMARY);

      storage.setActiveUser(null);

      expect(storage.loadDoneSummary('user-a')).toBeNull();
    });

    it('still returns the summary when the browser blocks storage', () => {
      blockStorage();
      storage.setActiveUser('user-a');
      storage.saveDoneSummary('user-a', SUMMARY);

      expect(storage.loadDoneSummary('user-a')).toEqual(SUMMARY);
      expect(storage.loadDoneSummary('user-b')).toBeNull();
    });

    it('forgets a summary the blocked browser could not store once the user is signed out', () => {
      blockStorage();
      storage.setActiveUser('user-a');
      storage.saveDoneSummary('user-a', SUMMARY);
      storage.setActiveUser(null);

      expect(storage.loadDoneSummary('user-a')).toBeNull();

      storage.saveDoneSummary('user-a', SUMMARY);
      storage.clearAll();

      expect(storage.loadDoneSummary('user-a')).toBeNull();
    });
  });

  describe('sign-in email', () => {
    it('returns the saved email', () => {
      storage.saveSignInEmail('guest@example.com');

      expect(storage.loadSignInEmail()).toBe('guest@example.com');
    });

    it('treats an email saved 25 hours ago as missing', () => {
      storage.saveSignInEmail('guest@example.com');
      vi.setSystemTime(Date.now() + 25 * HOUR);

      expect(storage.loadSignInEmail()).toBeNull();
    });

    it('removes the email once sign-in no longer needs it', () => {
      storage.saveSignInEmail('guest@example.com');
      storage.clearSignInEmail();

      expect(storage.loadSignInEmail()).toBeNull();
    });
  });

  it('clears the draft, the done summary and the sign-in email on sign-out', () => {
    storage.setActiveUser('user-a');
    saveDraftNow('user-a', DRAFT);
    storage.saveDoneSummary('user-a', SUMMARY);
    storage.saveSignInEmail('guest@example.com');

    storage.clearAll();

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('keeps working when the browser blocks storage', () => {
    blockStorage();
    storage.setActiveUser('user-a');

    expect(() => saveDraftNow('user-a', DRAFT)).not.toThrow();
    expect(() => storage.saveSignInEmail('guest@example.com')).not.toThrow();
    expect(storage.loadDraft('user-a')).toBeNull();
  });
});
