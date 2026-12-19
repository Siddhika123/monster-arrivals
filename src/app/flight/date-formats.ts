import { Provider } from '@angular/core';
import { DateFnsAdapter } from '@angular/material-date-fns-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatDateFormats } from '@angular/material/core';
import type { MatTimepickerOption } from '@angular/material/timepicker';
import { format, getHours, getMinutes, isValid, set } from 'date-fns';
import { enUS } from 'date-fns/locale';

/** Times show as 24-hour HH:mm, in the field and in the time list. */
const TIME_FORMAT = 'HH:mm';

/** A date in words, like "Friday, December 18, 2026". */
export const DATE_IN_WORDS = 'EEEE, MMMM d, yyyy';

/** Minutes between the times in the arrival time list. */
const TIME_STEP_MINUTES = 15;

/**
 * How the flight form reads and shows dates and times.
 *
 * - Dates show as MM/DD/YYYY. Typed dates may use 2- or 4-digit years, or
 *   YYYY-MM-DD, which the adapter reads as a local date, not UTC.
 * - Times show as 24-hour HH:mm. Typed times may be 14:30, 9:05, 2:30 PM or
 *   1430.
 */
const FLIGHT_DATE_FORMATS: MatDateFormats = {
  parse: {
    // Two-digit years first: with 4-digit year parsing, "12/25/26" would mean
    // the year 26.
    dateInput: ['M/d/yy', 'M/d/yyyy', 'yyyy-MM-dd'],
    timeInput: ['H:mm', 'h:mm a', 'h:mma', 'HHmm'],
  },
  display: {
    dateInput: 'MM/dd/yyyy',
    monthYearLabel: 'LLL yyyy',
    // It contains the "18" shown on the day's button, so voice control can
    // find it.
    dateA11yLabel: DATE_IN_WORDS,
    monthYearA11yLabel: 'LLLL yyyy',
    timeInput: TIME_FORMAT,
    timeOptionLabel: TIME_FORMAT,
  },
};

/** The date adapter for the flight form, with date-fns and US English. */
export function provideFlightDates(): Provider[] {
  return [
    { provide: DateAdapter, useClass: DateFnsAdapter },
    { provide: MAT_DATE_FORMATS, useValue: FLIGHT_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: enUS },
  ];
}

// Only the time of day is used, so any day works. 1 January has no clock
// change, so every time exists on it.
const TIME_LIST_DAY = new Date(2000, 0, 1);

/** Every 15 minutes of the day. Built once, so typing a time doesn't rebuild the list. */
const STEP_TIME_OPTIONS = Array.from({ length: (24 * 60) / TIME_STEP_MINUTES }, (_, index) =>
  timeOption(index * TIME_STEP_MINUTES),
);

/**
 * The arrival time list: every 15 minutes, plus the time in the field when it
 * falls between two of them. Material opens the list on the field's time only
 * when the list contains it, so without this a typed 14:47 opens it at 00:00.
 */
export function arrivalTimeOptions(current: Date | null): MatTimepickerOption<Date>[] {
  if (!current || !isValid(current)) {
    return STEP_TIME_OPTIONS;
  }
  const minuteOfDay = getHours(current) * 60 + getMinutes(current);
  if (minuteOfDay % TIME_STEP_MINUTES === 0) {
    return STEP_TIME_OPTIONS;
  }
  const nextStep = Math.ceil(minuteOfDay / TIME_STEP_MINUTES);
  return [
    ...STEP_TIME_OPTIONS.slice(0, nextStep),
    timeOption(minuteOfDay),
    ...STEP_TIME_OPTIONS.slice(nextStep),
  ];
}

function timeOption(minuteOfDay: number): MatTimepickerOption<Date> {
  const value = set(TIME_LIST_DAY, {
    hours: Math.floor(minuteOfDay / 60),
    minutes: minuteOfDay % 60,
  });
  return { value, label: format(value, TIME_FORMAT) };
}
