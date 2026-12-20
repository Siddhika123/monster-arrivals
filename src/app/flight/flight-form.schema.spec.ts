import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { vi } from 'vitest';
import { inTimeZone } from '../../testing/time-zone';
import { normalizeFlightNumber } from './flight-info.api';
import {
  fieldErrorMessage,
  FlightFormModel,
  flightFormSchema,
  spaceFlightNumber,
} from './flight-form.schema';

const VALID: FlightFormModel = {
  airline: 'JetBlue',
  flightNumber: 'B6 123',
  arrivalDate: new Date(2026, 11, 20),
  arrivalTime: new Date(2026, 11, 20, 14, 30),
  numOfGuests: '2',
  comments: '',
};

function flightForm(changes: Partial<FlightFormModel>) {
  return TestBed.runInInjectionContext(() =>
    form(signal<FlightFormModel>({ ...VALID, ...changes }), flightFormSchema),
  );
}

/** The message the guest would see for this field, or '' when it is valid. */
function messageFor<K extends keyof FlightFormModel>(
  key: K,
  value: FlightFormModel[K],
): string {
  const fields = flightForm({ [key]: value });
  return fieldErrorMessage(fields[key] as FieldTree<unknown>);
}

describe('flightFormSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('accepts a complete form', () => {
    expect(flightForm({})().valid()).toBe(true);
  });

  it('asks for each required field', () => {
    const fields = flightForm({
      airline: '',
      flightNumber: '',
      arrivalDate: null,
      arrivalTime: null,
      numOfGuests: '',
    });

    expect(fieldErrorMessage(fields.airline)).toBe('Enter your airline.');
    expect(fieldErrorMessage(fields.flightNumber)).toBe('Enter your flight number.');
    expect(fieldErrorMessage(fields.arrivalDate)).toBe('Enter your arrival date.');
    expect(fieldErrorMessage(fields.arrivalTime)).toBe('Enter your arrival time.');
    expect(fieldErrorMessage(fields.numOfGuests)).toBe('Enter the number of guests.');
    expect(fieldErrorMessage(fields.comments)).toBe('');
  });

  describe('airline', () => {
    it('accepts an airline that is not on the list', () => {
      expect(messageFor('airline', 'Island Hopper Air')).toBe('');
    });

    it('rejects a single character', () => {
      expect(messageFor('airline', 'A')).toBe("Enter the airline's full name, like JetBlue.");
    });

    it('treats only spaces as empty', () => {
      expect(messageFor('airline', '   ')).toBe('Enter your airline.');
    });

    it('rejects more than 60 characters', () => {
      expect(messageFor('airline', 'A'.repeat(61))).toBe(
        'Shorten the airline name to 60 characters or fewer.',
      );
    });
  });

  describe('flight number', () => {
    it('compacts a typed flight number', () => {
      expect(normalizeFlightNumber('aa 1234')).toBe('AA1234');
      expect(normalizeFlightNumber(' aa-1234 ')).toBe('AA1234');
      expect(messageFor('flightNumber', 'aa 1234')).toBe('');
    });

    it.each(['B6 123', 'AAL1234', 'U2 8001', 'AA1234A'])('accepts %s', (number) => {
      expect(messageFor('flightNumber', number)).toBe('');
    });

    it.each(['12345', 'A1', 'AA', 'AA12345', 'AA 12 34 5'])('rejects %s', (number) => {
      expect(messageFor('flightNumber', number)).toBe(
        'Enter the airline code and up to 4 digits, like AA 1234.',
      );
    });

    it.each([
      ['B6123', 'B6 123'],
      ['AAL1234', 'AAL 1234'],
      ['U28001', 'U2 8001'],
      ['AA1234A', 'AA 1234A'],
    ])('prints %s as %s, the way a boarding pass does', (compact, spaced) => {
      expect(spaceFlightNumber(compact)).toBe(spaced);
    });

    it('leaves a flight number it does not recognize as it is', () => {
      expect(spaceFlightNumber('12345')).toBe('12345');
    });
  });

  describe('arrival date', () => {
    // It is already 19 December in Europe, but still 18 December in UTC−12,
    // where the last arrivals of the 18th haven't landed yet.
    it('counts today in UTC−12, so a same-day arrival is never rejected', () => {
      vi.setSystemTime(new Date('2026-12-19T02:00:00+01:00'));

      inTimeZone('Europe/Paris', () => {
        expect(messageFor('arrivalDate', new Date(2026, 11, 18))).toBe('');
        expect(messageFor('arrivalDate', new Date(2026, 11, 17))).toBe(
          "Arrival date can't be in the past.",
        );
      });
    });

    it('accepts up to one year ahead', () => {
      expect(messageFor('arrivalDate', new Date(2027, 11, 18))).toBe('');
      expect(messageFor('arrivalDate', new Date(2027, 11, 19))).toBe(
        'Choose a date within the next year.',
      );
    });
  });

  describe('number of guests', () => {
    it.each(['1', '10', ' 3 '])('accepts %j', (count) => {
      expect(messageFor('numOfGuests', count)).toBe('');
    });

    it.each([
      ['0', 'Enter at least 1 guest.'],
      ['2.5', 'Enter a whole number, like 2.'],
      ['abc', 'Enter a whole number, like 2.'],
      ['11', 'Enter 10 at most, and mention the other guests in comments.'],
    ])('rejects %j', (count, message) => {
      expect(messageFor('numOfGuests', count)).toBe(message);
    });
  });

  describe('comments', () => {
    it('allows up to 500 characters', () => {
      expect(messageFor('comments', 'a'.repeat(500))).toBe('');
    });

    it('says how much to remove past 500 characters', () => {
      expect(messageFor('comments', 'a'.repeat(501))).toBe(
        'Shorten your comments by 1 character. The limit is 500.',
      );
      expect(messageFor('comments', 'a'.repeat(512))).toBe(
        'Shorten your comments by 12 characters. The limit is 500.',
      );
    });
  });
});
