import { AIRLINES, findAirlines } from './airlines';

const names = (query: string) => findAirlines(query).map((airline) => airline.name);

describe('findAirlines', () => {
  it('finds an airline by its code', () => {
    expect(names('b6')[0]).toBe('JetBlue');
  });

  it('lists names that start with the typed text first', () => {
    expect(names('jet')).toEqual(['JetBlue', 'JetSMART', 'Jet2', 'Jetstar']);
  });

  it('ignores accents', () => {
    expect(names('aeromex')).toEqual(['Aeroméxico']);
  });

  it('finds any word in a name', () => {
    expect(names('ana')).toContain('All Nippon Airways (ANA)');
    expect(names('pacific')).toEqual(['Cathay Pacific', 'Cebu Pacific']);
  });

  it('suggests nothing before the guest types', () => {
    expect(names('  ')).toEqual([]);
  });

  it('lists each code once', () => {
    const codes = AIRLINES.map((airline) => airline.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
