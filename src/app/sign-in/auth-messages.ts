/** Which sign-in step failed. Some errors mean different things per step. */
export type SignInAttempt = 'google' | 'send-link' | 'finish-link';

/** What the guest should do next. */
export type SignInNextStep =
  | 'use-email'
  | 'use-google'
  | 'open-in-browser'
  | 'retry'
  | 'fix-email'
  | 'send-new-link';

export interface SignInMessage {
  /** A hint is quiet help text, not an error. */
  tone: 'error' | 'hint';
  text: string;
  nextStep: SignInNextStep;
}

const OTHER_OPTIONS = 'use the email link below, or open this page in Safari or Chrome.';
const OTHER_OPTIONS_SENTENCE = 'Use the email link below, or open this page in Safari or Chrome.';

/**
 * The one message and next step for a failed sign-in, or null when the
 * failure needs no message.
 */
export function signInMessage(error: unknown, attempt: SignInAttempt): SignInMessage | null {
  switch (errorCode(error)) {
    // A second tap on Google replaced the first window. Nothing went wrong.
    case 'auth/cancelled-popup-request':
      return null;

    // The guest closed the window, or an in-app browser showed Google's own
    // error page inside it, which reaches the app only as a closed window.
    case 'auth/popup-closed-by-user':
      return hint(`The Google window closed. If it showed an error, ${OTHER_OPTIONS}`, 'use-email');

    case 'auth/popup-blocked':
      return problem(`Your browser blocked the Google window. ${OTHER_OPTIONS_SENTENCE}`, 'use-email');

    case 'auth/operation-not-supported-in-this-environment':
      return problem(`Google sign-in can't open in this browser. ${OTHER_OPTIONS_SENTENCE}`, 'use-email');

    case 'auth/web-storage-unsupported':
      return problem(
        'Your browser is blocking the storage that sign-in needs. Turn off private browsing, or open this page in Safari or Chrome.',
        'open-in-browser',
      );

    case 'auth/quota-exceeded':
      return problem(
        "We can't send more sign-in emails today. Continue with Google instead.",
        'use-google',
      );

    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return problem('This sign-in link has expired or was already used.', 'send-new-link');

    case 'auth/invalid-email':
      return attempt === 'finish-link'
        ? problem(
            "That email doesn't match this link. Enter the address the link was sent to.",
            'fix-email',
          )
        : problem('Check the email address and try again.', 'fix-email');

    case 'auth/network-request-failed':
      return problem(
        "We couldn't reach the sign-in service. Check your connection and try again.",
        'retry',
      );

    case 'auth/account-exists-with-different-credential':
      return problem(
        'This email address already uses email-link sign-in. Use the email link below.',
        'use-email',
      );

    default:
      return attempt === 'finish-link'
        ? problem("Sign-in didn't work. Send yourself a new link and try again.", 'send-new-link')
        : problem("Sign-in didn't work. Try again, or use the other option.", 'retry');
  }
}

function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

function hint(text: string, nextStep: SignInNextStep): SignInMessage {
  return { tone: 'hint', text, nextStep };
}

function problem(text: string, nextStep: SignInNextStep): SignInMessage {
  return { tone: 'error', text, nextStep };
}
