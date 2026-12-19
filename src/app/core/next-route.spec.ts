import { isNextKey, resolveNextRoute } from './next-route';

describe('resolveNextRoute', () => {
  it('sends the done key to the done screen', () => {
    expect(resolveNextRoute('done')).toBe('/done');
  });

  it('sends the flight key to the flight form', () => {
    expect(resolveNextRoute('flight')).toBe('/flight');
  });

  for (const unsafe of ['//evil.com', 'https://x', '/done', 'DONE', 'unknown', '', null, undefined]) {
    it(`falls back to the flight form for ${JSON.stringify(unsafe)}`, () => {
      expect(resolveNextRoute(unsafe)).toBe('/flight');
    });
  }
});

describe('isNextKey', () => {
  it('accepts only the two route keys', () => {
    expect(isNextKey('flight')).toBe(true);
    expect(isNextKey('done')).toBe(true);
    expect(isNextKey('sign-in')).toBe(false);
    expect(isNextKey('toString')).toBe(false);
    expect(isNextKey(undefined)).toBe(false);
  });
});
