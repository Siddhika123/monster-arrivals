import { signInMessage } from './auth-messages';

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

const OTHER_BROWSER = /use the email link below, or open this page in Safari or Chrome\./i;

describe('signInMessage', () => {
  it('says nothing when a second Google window replaces the first', () => {
    expect(signInMessage(failure('auth/cancelled-popup-request'), 'google')).toBeNull();
  });

  it('gives a quiet hint, not an error, when the Google window closes', () => {
    const message = signInMessage(failure('auth/popup-closed-by-user'), 'google');

    expect(message?.tone).toBe('hint');
    expect(message?.text).toMatch(OTHER_BROWSER);
    expect(message?.nextStep).toBe('use-email');
  });

  for (const code of ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment']) {
    it(`points to the email link or another browser for ${code}`, () => {
      const message = signInMessage(failure(code), 'google');

      expect(message?.tone).toBe('error');
      expect(message?.text).toMatch(OTHER_BROWSER);
      expect(message?.nextStep).toBe('use-email');
    });
  }

  it('points to another browser when storage is blocked', () => {
    const message = signInMessage(failure('auth/web-storage-unsupported'), 'google');

    expect(message?.text).toContain('Safari or Chrome');
    expect(message?.nextStep).toBe('open-in-browser');
  });

  it('points to Google when the daily email limit is reached', () => {
    const message = signInMessage(failure('auth/quota-exceeded'), 'send-link');

    expect(message?.text).toBe("We can't send more sign-in emails today. Continue with Google instead.");
    expect(message?.nextStep).toBe('use-google');
  });

  for (const code of ['auth/invalid-action-code', 'auth/expired-action-code']) {
    it(`offers a new link for ${code}`, () => {
      const message = signInMessage(failure(code), 'finish-link');

      expect(message?.text).toBe('This sign-in link has expired or was already used.');
      expect(message?.nextStep).toBe('send-new-link');
    });
  }

  it('says the email does not match on the confirm step', () => {
    const message = signInMessage(failure('auth/invalid-email'), 'finish-link');

    expect(message?.text).toBe(
      "That email doesn't match this link. Enter the address the link was sent to.",
    );
    expect(message?.nextStep).toBe('fix-email');
  });

  it('asks to check the address when sending to a bad email', () => {
    const message = signInMessage(failure('auth/invalid-email'), 'send-link');

    expect(message?.text).toBe('Check the email address and try again.');
    expect(message?.nextStep).toBe('fix-email');
  });

  it('says the sign-in service could not be reached when the network fails', () => {
    const message = signInMessage(failure('auth/network-request-failed'), 'send-link');

    expect(message?.text).toBe(
      "We couldn't reach the sign-in service. Check your connection and try again.",
    );
    expect(message?.nextStep).toBe('retry');
  });

  it('points to the email link when the account already uses it', () => {
    const message = signInMessage(failure('auth/account-exists-with-different-credential'), 'google');

    expect(message?.text).toBe(
      'This email address already uses email-link sign-in. Use the email link below.',
    );
    expect(message?.nextStep).toBe('use-email');
  });

  it('has a fallback for any other failure', () => {
    expect(signInMessage(new Error('boom'), 'google')?.text).toBe(
      "Sign-in didn't work. Try again, or use the other option.",
    );
    expect(signInMessage(failure('auth/internal-error'), 'finish-link')?.nextStep).toBe(
      'send-new-link',
    );
  });
});
