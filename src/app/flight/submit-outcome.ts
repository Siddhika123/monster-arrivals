import type { SubmitOutcome } from './flight-submission';

/** A submit that ended without success, and without leaving the form. */
export type FailedOutcome = Exclude<SubmitOutcome, { kind: 'success' } | { kind: 'sessionEnded' }>;

export interface OutcomeMessage {
  title: string;
  text: string;
}

const MAY_HAVE_ARRIVED = "We can't tell if your details arrived";

/**
 * What the guest is told after a failed submit. Each message says only what
 * the app knows: whether anything was sent, and what to do next.
 */
export function outcomeMessage(outcome: FailedOutcome): OutcomeMessage {
  switch (outcome.kind) {
    case 'offline':
      return outcome.requestLeft
        ? {
            title: MAY_HAVE_ARRIVED,
            text: 'Your connection dropped while they were being sent. To be sure we have them, send them again.',
          }
        : { title: "Your details weren't sent", text: 'Your device was offline.' };
    case 'timeout':
      return {
        title: MAY_HAVE_ARRIVED,
        text: "We didn't get a reply in time. To be sure we have them, send them again.",
      };
    case 'unreachable':
      return {
        title: "We couldn't connect to our server",
        text: 'Check your connection, then send your details again. On hotel or airport Wi-Fi, you may need to sign in to the Wi-Fi first.',
      };
    case 'serverError':
      return {
        title: 'Something went wrong on our side',
        text: "We can't confirm we received your details. Please send them again in a moment.",
      };
    case 'rejected':
      return {
        title: "We couldn't accept your details",
        text: 'This is a problem on our side, not with what you entered. Please send them again in a moment.',
      };
  }
}
