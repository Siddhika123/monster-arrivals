import {
  FieldTree,
  maxDate,
  minDate,
  required,
  requiredError,
  schema,
  SchemaPath,
  validate,
  ValidationError,
} from '@angular/forms/signals';
import { addYears } from 'date-fns';
import { normalizeFlightNumber } from './flight-info.api';

/** The form as the guest fills it in. Guests stay text until sent, so "2.5" can be explained. */
export interface FlightFormModel {
  airline: string;
  flightNumber: string;
  arrivalDate: Date | null;
  arrivalTime: Date | null;
  numOfGuests: string;
  comments: string;
}

export const EMPTY_FLIGHT_FORM: FlightFormModel = {
  airline: '',
  flightNumber: '',
  arrivalDate: null,
  arrivalTime: null,
  numOfGuests: '',
  comments: '',
};

export const MIN_GUESTS = 1;
export const MAX_GUESTS = 10;
export const MAX_COMMENT_LENGTH = 500;
const MAX_AIRLINE_LENGTH = 60;

// The form's own date checks and the date picker's report the same problems.
const PAST_DATE_MESSAGE = "Arrival date can't be in the past.";
const FAR_DATE_MESSAGE = 'Choose a date within the next year.';

/**
 * A 2-character IATA code (letters or digits, but not two digits) or a
 * 3-letter ICAO code, then 1 to 4 digits and an optional letter.
 */
const AIRLINE_CODE = '(?:(?!\\d\\d)[A-Z\\d]{2}|[A-Z]{3})';
const FLIGHT_NUMBER_PATTERN = new RegExp(`^${AIRLINE_CODE}\\d{1,4}[A-Z]?$`);
const AIRLINE_CODE_PATTERN = new RegExp(`^${AIRLINE_CODE}$`);
const FLIGHT_NUMBER_PARTS = new RegExp(`^(${AIRLINE_CODE})(\\d{1,4}[A-Z]?)$`);

/**
 * The earliest arrival date the form accepts: today's date in UTC−12, the
 * last time zone to reach each date. A date counts as past only once it has
 * passed everywhere, so a guest abroad is never told their arrival today is
 * in the past.
 */
export function earliestArrivalDate(): Date {
  const utcMinus12 = new Date(Date.now() - 12 * 60 * 60 * 1000);
  return new Date(
    utcMinus12.getUTCFullYear(),
    utcMinus12.getUTCMonth(),
    utcMinus12.getUTCDate(),
  );
}

export function latestArrivalDate(): Date {
  return addYears(earliestArrivalDate(), 1);
}

/**
 * A compact flight number with a space after the airline code, as a boarding
 * pass prints it: `B6123` becomes `B6 123`. Anything else comes back unchanged.
 */
export function spaceFlightNumber(compact: string): string {
  const parts = FLIGHT_NUMBER_PARTS.exec(compact);
  return parts ? `${parts[1]} ${parts[2]}` : compact;
}

/** True for a compact flight number that holds only an airline code, such as `AA`. */
export function isAirlineCodeOnly(flightNumber: string): boolean {
  return AIRLINE_CODE_PATTERN.test(flightNumber);
}

/** The guest count as a whole number, or null if the text isn't one. */
export function parseGuestCount(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

export const flightFormSchema = schema<FlightFormModel>((path) => {
  requiredText(path.airline, 'Enter your airline.');
  validate(path.airline, ({ value }) => {
    const length = value().trim().length;
    if (length === 1) {
      return { kind: 'airlineTooShort', message: "Enter the airline's full name, like JetBlue." };
    }
    if (length > MAX_AIRLINE_LENGTH) {
      return {
        kind: 'airlineTooLong',
        message: `Shorten the airline name to ${MAX_AIRLINE_LENGTH} characters or fewer.`,
      };
    }
    return undefined;
  });

  requiredText(path.flightNumber, 'Enter your flight number.');
  validate(path.flightNumber, ({ value }) => {
    const number = normalizeFlightNumber(value());
    if (number === '' || FLIGHT_NUMBER_PATTERN.test(number)) {
      return undefined;
    }
    return {
      kind: 'flightNumber',
      message: 'Enter the airline code and up to 4 digits, like AA 1234.',
    };
  });

  // The date picker receives these limits too, so it greys out other days.
  required(path.arrivalDate, { message: 'Enter your arrival date.' });
  minDate(path.arrivalDate, () => earliestArrivalDate(), { message: PAST_DATE_MESSAGE });
  maxDate(path.arrivalDate, () => latestArrivalDate(), { message: FAR_DATE_MESSAGE });

  required(path.arrivalTime, { message: 'Enter your arrival time.' });

  requiredText(path.numOfGuests, 'Enter the number of guests.');
  validate(path.numOfGuests, ({ value }) => {
    if (value().trim() === '') {
      return undefined;
    }
    const count = parseGuestCount(value());
    if (count === null) {
      return { kind: 'guestsNotWhole', message: 'Enter a whole number, like 2.' };
    }
    if (count < MIN_GUESTS) {
      return { kind: 'guestsTooFew', message: 'Enter at least 1 guest.' };
    }
    if (count > MAX_GUESTS) {
      return {
        kind: 'guestsTooMany',
        message: `Enter ${MAX_GUESTS} at most, and mention the other guests in comments.`,
      };
    }
    return undefined;
  });

  // Not `maxLength`: that would also stop the browser accepting more text,
  // and a long paste would be cut off without a word.
  validate(path.comments, ({ value }) => {
    const over = value().length - MAX_COMMENT_LENGTH;
    if (over <= 0) {
      return undefined;
    }
    const amount = over === 1 ? '1 character' : `${over} characters`;
    return {
      kind: 'commentsTooLong',
      message: `Shorten your comments by ${amount}. The limit is ${MAX_COMMENT_LENGTH}.`,
    };
  });
});

/** Required, with text that is only spaces counting as empty. */
function requiredText(path: SchemaPath<string>, message: string): void {
  required(path, { message });
  validate(path, ({ value }) =>
    value() !== '' && value().trim() === '' ? requiredError({ message }) : undefined,
  );
}

/**
 * Messages for the checks the date and time pickers run themselves, on text
 * they can't read or dates outside their limits.
 */
const PICKER_MESSAGES: Record<string, string> = {
  matDatepickerParse: 'Enter a date like 12/25/2026.',
  matDatepickerMin: PAST_DATE_MESSAGE,
  matDatepickerMax: FAR_DATE_MESSAGE,
  matTimepickerParse: 'Enter a time like 14:30 or 2:30 PM.',
};

/** The message for a field's first error, or '' when the field is valid. */
export function fieldErrorMessage(field: FieldTree<unknown>): string {
  const error: ValidationError | undefined = field().errors()[0];
  if (!error) {
    return '';
  }
  return error.message ?? PICKER_MESSAGES[error.kind] ?? 'Check this field.';
}
