export interface Airline {
  name: string;
  /** The 2-character IATA code that starts its flight numbers. */
  code: string;
}

/**
 * Airlines the form suggests, with their IATA codes. Compiled by hand,
 * covering the carriers that fly most guests to resorts in the Americas, plus
 * the large international ones. Guests can still type any airline that isn't
 * here.
 */
export const AIRLINES: readonly Airline[] = [
  // North America
  { name: 'Air Canada', code: 'AC' },
  { name: 'Air Canada Rouge', code: 'RV' },
  { name: 'Air Transat', code: 'TS' },
  { name: 'Alaska Airlines', code: 'AS' },
  { name: 'Allegiant Air', code: 'G4' },
  { name: 'American Airlines', code: 'AA' },
  { name: 'Avelo Airlines', code: 'XP' },
  { name: 'Breeze Airways', code: 'MX' },
  { name: 'Delta Air Lines', code: 'DL' },
  { name: 'Flair Airlines', code: 'F8' },
  { name: 'Frontier Airlines', code: 'F9' },
  { name: 'Hawaiian Airlines', code: 'HA' },
  { name: 'JetBlue', code: 'B6' },
  { name: 'Porter Airlines', code: 'PD' },
  { name: 'Southwest Airlines', code: 'WN' },
  { name: 'Spirit Airlines', code: 'NK' },
  { name: 'Sun Country Airlines', code: 'SY' },
  { name: 'United Airlines', code: 'UA' },
  { name: 'WestJet', code: 'WS' },

  // Mexico, the Caribbean, Central and South America
  { name: 'Aerolíneas Argentinas', code: 'AR' },
  { name: 'Aeroméxico', code: 'AM' },
  { name: 'Air Antilles', code: '3S' },
  { name: 'Air Caraïbes', code: 'TX' },
  { name: 'Arajet', code: 'DM' },
  { name: 'Avianca', code: 'AV' },
  { name: 'Azul', code: 'AD' },
  { name: 'Bahamasair', code: 'UP' },
  { name: 'Caribbean Airlines', code: 'BW' },
  { name: 'Cayman Airways', code: 'KX' },
  { name: 'Copa Airlines', code: 'CM' },
  { name: 'GOL', code: 'G3' },
  { name: 'interCaribbean Airways', code: 'JY' },
  { name: 'JetSMART', code: 'JA' },
  { name: 'LATAM Airlines', code: 'LA' },
  { name: 'Mexicana', code: 'XN' },
  { name: 'Sky Airline', code: 'H2' },
  { name: 'Viva Aerobus', code: 'VB' },
  { name: 'Volaris', code: 'Y4' },
  { name: 'Winair', code: 'WM' },
  { name: 'Wingo', code: 'P5' },

  // Europe
  { name: 'Aegean Airlines', code: 'A3' },
  { name: 'Aer Lingus', code: 'EI' },
  { name: 'Air Europa', code: 'UX' },
  { name: 'Air France', code: 'AF' },
  { name: 'airBaltic', code: 'BT' },
  { name: 'Austrian Airlines', code: 'OS' },
  { name: 'Azores Airlines', code: 'S4' },
  { name: 'British Airways', code: 'BA' },
  { name: 'Brussels Airlines', code: 'SN' },
  { name: 'Condor', code: 'DE' },
  { name: 'Corsair', code: 'SS' },
  { name: 'Discover Airlines', code: '4Y' },
  { name: 'easyJet', code: 'U2' },
  { name: 'Edelweiss Air', code: 'WK' },
  { name: 'Eurowings', code: 'EW' },
  { name: 'Finnair', code: 'AY' },
  { name: 'Iberia', code: 'IB' },
  { name: 'Iberojet', code: 'E9' },
  { name: 'Icelandair', code: 'FI' },
  { name: 'ITA Airways', code: 'AZ' },
  { name: 'Jet2', code: 'LS' },
  { name: 'KLM', code: 'KL' },
  { name: 'LOT Polish Airlines', code: 'LO' },
  { name: 'Lufthansa', code: 'LH' },
  { name: 'Neos', code: 'NO' },
  { name: 'Norwegian', code: 'DY' },
  { name: 'Pegasus Airlines', code: 'PC' },
  { name: 'Ryanair', code: 'FR' },
  { name: 'SAS Scandinavian Airlines', code: 'SK' },
  { name: 'SWISS', code: 'LX' },
  { name: 'TAP Air Portugal', code: 'TP' },
  { name: 'Transavia', code: 'HV' },
  { name: 'TUI Airways', code: 'BY' },
  { name: 'Turkish Airlines', code: 'TK' },
  { name: 'Virgin Atlantic', code: 'VS' },
  { name: 'Volotea', code: 'V7' },
  { name: 'Vueling', code: 'VY' },
  { name: 'Wizz Air', code: 'W6' },
  { name: 'World2fly', code: '2W' },

  // Middle East and Africa
  { name: 'Air Arabia', code: 'G9' },
  { name: 'EgyptAir', code: 'MS' },
  { name: 'El Al', code: 'LY' },
  { name: 'Emirates', code: 'EK' },
  { name: 'Ethiopian Airlines', code: 'ET' },
  { name: 'Etihad Airways', code: 'EY' },
  { name: 'flydubai', code: 'FZ' },
  { name: 'Gulf Air', code: 'GF' },
  { name: 'Kenya Airways', code: 'KQ' },
  { name: 'Oman Air', code: 'WY' },
  { name: 'Qatar Airways', code: 'QR' },
  { name: 'Royal Air Maroc', code: 'AT' },
  { name: 'Royal Jordanian', code: 'RJ' },
  { name: 'Saudia', code: 'SV' },
  { name: 'South African Airways', code: 'SA' },

  // Asia and the Pacific
  { name: 'Air China', code: 'CA' },
  { name: 'Air India', code: 'AI' },
  { name: 'Air New Zealand', code: 'NZ' },
  { name: 'Air Tahiti Nui', code: 'TN' },
  { name: 'AirAsia', code: 'AK' },
  { name: 'All Nippon Airways (ANA)', code: 'NH' },
  { name: 'Asiana Airlines', code: 'OZ' },
  { name: 'Cathay Pacific', code: 'CX' },
  { name: 'Cebu Pacific', code: '5J' },
  { name: 'China Airlines', code: 'CI' },
  { name: 'China Eastern Airlines', code: 'MU' },
  { name: 'China Southern Airlines', code: 'CZ' },
  { name: 'EVA Air', code: 'BR' },
  { name: 'Fiji Airways', code: 'FJ' },
  { name: 'Garuda Indonesia', code: 'GA' },
  { name: 'IndiGo', code: '6E' },
  { name: 'Japan Airlines', code: 'JL' },
  { name: 'Jetstar', code: 'JQ' },
  { name: 'Korean Air', code: 'KE' },
  { name: 'Malaysia Airlines', code: 'MH' },
  { name: 'Philippine Airlines', code: 'PR' },
  { name: 'Qantas', code: 'QF' },
  { name: 'Scoot', code: 'TR' },
  { name: 'Singapore Airlines', code: 'SQ' },
  { name: 'SriLankan Airlines', code: 'UL' },
  { name: 'Thai Airways', code: 'TG' },
  { name: 'Vietnam Airlines', code: 'VN' },
  { name: 'Virgin Australia', code: 'VA' },
];

/** Lowercase with accents removed, so "aeromexico" finds "Aeroméxico". */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

const SEARCHABLE = AIRLINES.map((airline) => {
  const name = simplify(airline.name);
  return { airline, name, words: name.split(/[^a-z0-9]+/), code: airline.code.toLowerCase() };
});

/**
 * Airlines matching what the guest typed, best first: an exact code, then
 * names starting with it, then names with a word starting with it.
 */
export function findAirlines(query: string, limit = 6): Airline[] {
  const typed = simplify(query);
  if (typed === '') {
    return [];
  }
  const ranked: { airline: Airline; rank: number }[] = [];
  for (const entry of SEARCHABLE) {
    const rank =
      entry.code === typed
        ? 0
        : entry.name.startsWith(typed)
          ? 1
          : entry.words.some((word) => word.startsWith(typed))
            ? 2
            : -1;
    if (rank >= 0) {
      ranked.push({ airline: entry.airline, rank });
    }
  }
  return ranked
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((match) => match.airline);
}

export function findAirlineByName(name: string): Airline | undefined {
  return AIRLINES.find((airline) => airline.name === name);
}
