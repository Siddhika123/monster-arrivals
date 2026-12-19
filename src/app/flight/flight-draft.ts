import { format, isValid, parse } from 'date-fns';
import { FlightFormModel } from './flight-form.schema';

/** The form as stored between visits. Dates and times are text, so they survive JSON. */
interface FlightDraft {
  airline: string;
  flightNumber: string;
  /** `yyyy-MM-dd`, or '' */
  arrivalDate: string;
  /** `HH:mm`, or '' */
  arrivalTime: string;
  numOfGuests: string;
  comments: string;
}

const DRAFT_KEYS: readonly (keyof FlightDraft)[] = [
  'airline',
  'flightNumber',
  'arrivalDate',
  'arrivalTime',
  'numOfGuests',
  'comments',
];

/** The draft to store, or null when the guest hasn't entered anything. */
export function toFlightDraft(model: FlightFormModel): FlightDraft | null {
  const draft: FlightDraft = {
    airline: model.airline,
    flightNumber: model.flightNumber,
    arrivalDate: formatIfValid(model.arrivalDate, 'yyyy-MM-dd'),
    arrivalTime: formatIfValid(model.arrivalTime, 'HH:mm'),
    numOfGuests: model.numOfGuests,
    comments: model.comments,
  };
  return DRAFT_KEYS.some((key) => draft[key].trim() !== '') ? draft : null;
}

/** The form values in a stored draft, or null when it isn't a usable draft. */
export function fromFlightDraft(value: unknown): FlightFormModel | null {
  if (!isFlightDraft(value) || DRAFT_KEYS.every((key) => value[key].trim() === '')) {
    return null;
  }
  return {
    airline: value.airline,
    flightNumber: value.flightNumber,
    arrivalDate: parseIfValid(value.arrivalDate, 'yyyy-MM-dd'),
    arrivalTime: parseIfValid(value.arrivalTime, 'HH:mm'),
    numOfGuests: value.numOfGuests,
    comments: value.comments,
  };
}

function isFlightDraft(value: unknown): value is FlightDraft {
  return (
    typeof value === 'object' &&
    value !== null &&
    DRAFT_KEYS.every((key) => typeof (value as Record<string, unknown>)[key] === 'string')
  );
}

function formatIfValid(date: Date | null, pattern: string): string {
  return date && isValid(date) ? format(date, pattern) : '';
}

function parseIfValid(text: string, pattern: string): Date | null {
  const date = parse(text, pattern, new Date());
  return isValid(date) ? date : null;
}
