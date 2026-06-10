/**
 * 2026 FIFA World Cup — group stage fixtures (source of truth).
 *
 * The free API tiers don't cover the 2026 tournament, so the publicly-known group
 * schedule is hand-stored here and loaded into the `matches` table via
 * `scripts/load-fixtures.mjs`. Compiled from the official per-group schedules
 * (Wikipedia, June 2026). 12 groups (A–L) × 6 = 72 matches.
 *
 * Kickoffs are stored in **UTC** (the app renders them in the viewer's local time).
 * They were converted from the venue-local times + the UTC offset each source listed
 * (e.g. "1:00 p.m. UTC−6" → 19:00:00Z). Knockout rounds are intentionally not here —
 * those stay as TBD placeholders until the group stage decides them.
 *
 * `code` is the 3-letter FIFA country code (also used as the flag fallback chip).
 */

export interface WcFixture {
  /** Synthetic stable id (groupIndex*100 + matchNo) used as matches.api_id. */
  matchNo: number;
  group: string;
  homeName: string;
  homeCode: string;
  awayName: string;
  awayCode: string;
  /** ISO 8601 UTC kickoff. */
  kickoffUtc: string;
  venue: string;
  city: string;
}

export const WC2026_GROUP_FIXTURES: WcFixture[] = [
  // ─── Group A ───────────────────────────────────────────────
  { matchNo: 101, group: "A", homeName: "Mexico", homeCode: "MEX", awayName: "South Africa", awayCode: "RSA", kickoffUtc: "2026-06-11T19:00:00Z", venue: "Estadio Azteca", city: "Mexico City" },
  { matchNo: 102, group: "A", homeName: "South Korea", homeCode: "KOR", awayName: "Czechia", awayCode: "CZE", kickoffUtc: "2026-06-12T02:00:00Z", venue: "Estadio Akron", city: "Zapopan" },
  { matchNo: 103, group: "A", homeName: "Czechia", homeCode: "CZE", awayName: "South Africa", awayCode: "RSA", kickoffUtc: "2026-06-18T16:00:00Z", venue: "Mercedes-Benz Stadium", city: "Atlanta" },
  { matchNo: 104, group: "A", homeName: "Mexico", homeCode: "MEX", awayName: "South Korea", awayCode: "KOR", kickoffUtc: "2026-06-19T01:00:00Z", venue: "Estadio Akron", city: "Zapopan" },
  { matchNo: 105, group: "A", homeName: "Czechia", homeCode: "CZE", awayName: "Mexico", awayCode: "MEX", kickoffUtc: "2026-06-25T01:00:00Z", venue: "Estadio Azteca", city: "Mexico City" },
  { matchNo: 106, group: "A", homeName: "South Africa", homeCode: "RSA", awayName: "South Korea", awayCode: "KOR", kickoffUtc: "2026-06-25T01:00:00Z", venue: "Estadio BBVA", city: "Guadalupe" },

  // ─── Group B ───────────────────────────────────────────────
  { matchNo: 201, group: "B", homeName: "Canada", homeCode: "CAN", awayName: "Bosnia and Herzegovina", awayCode: "BIH", kickoffUtc: "2026-06-12T19:00:00Z", venue: "BMO Field", city: "Toronto" },
  { matchNo: 202, group: "B", homeName: "Qatar", homeCode: "QAT", awayName: "Switzerland", awayCode: "SUI", kickoffUtc: "2026-06-13T19:00:00Z", venue: "Levi's Stadium", city: "Santa Clara" },
  { matchNo: 203, group: "B", homeName: "Switzerland", homeCode: "SUI", awayName: "Bosnia and Herzegovina", awayCode: "BIH", kickoffUtc: "2026-06-18T19:00:00Z", venue: "SoFi Stadium", city: "Inglewood" },
  { matchNo: 204, group: "B", homeName: "Canada", homeCode: "CAN", awayName: "Qatar", awayCode: "QAT", kickoffUtc: "2026-06-18T22:00:00Z", venue: "BC Place", city: "Vancouver" },
  { matchNo: 205, group: "B", homeName: "Switzerland", homeCode: "SUI", awayName: "Canada", awayCode: "CAN", kickoffUtc: "2026-06-24T19:00:00Z", venue: "BC Place", city: "Vancouver" },
  { matchNo: 206, group: "B", homeName: "Bosnia and Herzegovina", homeCode: "BIH", awayName: "Qatar", awayCode: "QAT", kickoffUtc: "2026-06-24T19:00:00Z", venue: "Lumen Field", city: "Seattle" },

  // ─── Group C ───────────────────────────────────────────────
  { matchNo: 301, group: "C", homeName: "Brazil", homeCode: "BRA", awayName: "Morocco", awayCode: "MAR", kickoffUtc: "2026-06-13T22:00:00Z", venue: "MetLife Stadium", city: "East Rutherford" },
  { matchNo: 302, group: "C", homeName: "Haiti", homeCode: "HAI", awayName: "Scotland", awayCode: "SCO", kickoffUtc: "2026-06-14T01:00:00Z", venue: "Gillette Stadium", city: "Foxborough" },
  { matchNo: 303, group: "C", homeName: "Scotland", homeCode: "SCO", awayName: "Morocco", awayCode: "MAR", kickoffUtc: "2026-06-19T22:00:00Z", venue: "Gillette Stadium", city: "Foxborough" },
  { matchNo: 304, group: "C", homeName: "Brazil", homeCode: "BRA", awayName: "Haiti", awayCode: "HAI", kickoffUtc: "2026-06-20T00:30:00Z", venue: "Lincoln Financial Field", city: "Philadelphia" },
  { matchNo: 305, group: "C", homeName: "Scotland", homeCode: "SCO", awayName: "Brazil", awayCode: "BRA", kickoffUtc: "2026-06-24T22:00:00Z", venue: "Hard Rock Stadium", city: "Miami Gardens" },
  { matchNo: 306, group: "C", homeName: "Morocco", homeCode: "MAR", awayName: "Haiti", awayCode: "HAI", kickoffUtc: "2026-06-24T22:00:00Z", venue: "Mercedes-Benz Stadium", city: "Atlanta" },

  // ─── Group D ───────────────────────────────────────────────
  { matchNo: 401, group: "D", homeName: "United States", homeCode: "USA", awayName: "Paraguay", awayCode: "PAR", kickoffUtc: "2026-06-13T01:00:00Z", venue: "SoFi Stadium", city: "Inglewood" },
  { matchNo: 402, group: "D", homeName: "Australia", homeCode: "AUS", awayName: "Turkey", awayCode: "TUR", kickoffUtc: "2026-06-14T04:00:00Z", venue: "BC Place", city: "Vancouver" },
  { matchNo: 403, group: "D", homeName: "United States", homeCode: "USA", awayName: "Australia", awayCode: "AUS", kickoffUtc: "2026-06-19T19:00:00Z", venue: "Lumen Field", city: "Seattle" },
  { matchNo: 404, group: "D", homeName: "Turkey", homeCode: "TUR", awayName: "Paraguay", awayCode: "PAR", kickoffUtc: "2026-06-20T03:00:00Z", venue: "Levi's Stadium", city: "Santa Clara" },
  { matchNo: 405, group: "D", homeName: "Turkey", homeCode: "TUR", awayName: "United States", awayCode: "USA", kickoffUtc: "2026-06-26T02:00:00Z", venue: "SoFi Stadium", city: "Inglewood" },
  { matchNo: 406, group: "D", homeName: "Paraguay", homeCode: "PAR", awayName: "Australia", awayCode: "AUS", kickoffUtc: "2026-06-26T02:00:00Z", venue: "Levi's Stadium", city: "Santa Clara" },

  // ─── Group E ───────────────────────────────────────────────
  { matchNo: 501, group: "E", homeName: "Germany", homeCode: "GER", awayName: "Curaçao", awayCode: "CUW", kickoffUtc: "2026-06-14T17:00:00Z", venue: "NRG Stadium", city: "Houston" },
  { matchNo: 502, group: "E", homeName: "Ivory Coast", homeCode: "CIV", awayName: "Ecuador", awayCode: "ECU", kickoffUtc: "2026-06-14T23:00:00Z", venue: "Lincoln Financial Field", city: "Philadelphia" },
  { matchNo: 503, group: "E", homeName: "Germany", homeCode: "GER", awayName: "Ivory Coast", awayCode: "CIV", kickoffUtc: "2026-06-20T20:00:00Z", venue: "BMO Field", city: "Toronto" },
  { matchNo: 504, group: "E", homeName: "Ecuador", homeCode: "ECU", awayName: "Curaçao", awayCode: "CUW", kickoffUtc: "2026-06-21T00:00:00Z", venue: "Arrowhead Stadium", city: "Kansas City" },
  { matchNo: 505, group: "E", homeName: "Curaçao", homeCode: "CUW", awayName: "Ivory Coast", awayCode: "CIV", kickoffUtc: "2026-06-25T20:00:00Z", venue: "Lincoln Financial Field", city: "Philadelphia" },
  { matchNo: 506, group: "E", homeName: "Ecuador", homeCode: "ECU", awayName: "Germany", awayCode: "GER", kickoffUtc: "2026-06-25T20:00:00Z", venue: "MetLife Stadium", city: "East Rutherford" },

  // ─── Group F ───────────────────────────────────────────────
  { matchNo: 601, group: "F", homeName: "Netherlands", homeCode: "NED", awayName: "Japan", awayCode: "JPN", kickoffUtc: "2026-06-14T20:00:00Z", venue: "AT&T Stadium", city: "Arlington" },
  { matchNo: 602, group: "F", homeName: "Sweden", homeCode: "SWE", awayName: "Tunisia", awayCode: "TUN", kickoffUtc: "2026-06-15T02:00:00Z", venue: "Estadio BBVA", city: "Guadalupe" },
  { matchNo: 603, group: "F", homeName: "Netherlands", homeCode: "NED", awayName: "Sweden", awayCode: "SWE", kickoffUtc: "2026-06-20T17:00:00Z", venue: "NRG Stadium", city: "Houston" },
  { matchNo: 604, group: "F", homeName: "Tunisia", homeCode: "TUN", awayName: "Japan", awayCode: "JPN", kickoffUtc: "2026-06-21T04:00:00Z", venue: "Estadio BBVA", city: "Guadalupe" },
  { matchNo: 605, group: "F", homeName: "Japan", homeCode: "JPN", awayName: "Sweden", awayCode: "SWE", kickoffUtc: "2026-06-25T23:00:00Z", venue: "AT&T Stadium", city: "Arlington" },
  { matchNo: 606, group: "F", homeName: "Tunisia", homeCode: "TUN", awayName: "Netherlands", awayCode: "NED", kickoffUtc: "2026-06-25T23:00:00Z", venue: "Arrowhead Stadium", city: "Kansas City" },

  // ─── Group G ───────────────────────────────────────────────
  { matchNo: 701, group: "G", homeName: "Belgium", homeCode: "BEL", awayName: "Egypt", awayCode: "EGY", kickoffUtc: "2026-06-15T19:00:00Z", venue: "Lumen Field", city: "Seattle" },
  { matchNo: 702, group: "G", homeName: "Iran", homeCode: "IRN", awayName: "New Zealand", awayCode: "NZL", kickoffUtc: "2026-06-16T01:00:00Z", venue: "SoFi Stadium", city: "Inglewood" },
  { matchNo: 703, group: "G", homeName: "Belgium", homeCode: "BEL", awayName: "Iran", awayCode: "IRN", kickoffUtc: "2026-06-21T19:00:00Z", venue: "SoFi Stadium", city: "Inglewood" },
  { matchNo: 704, group: "G", homeName: "New Zealand", homeCode: "NZL", awayName: "Egypt", awayCode: "EGY", kickoffUtc: "2026-06-22T01:00:00Z", venue: "BC Place", city: "Vancouver" },
  { matchNo: 705, group: "G", homeName: "Egypt", homeCode: "EGY", awayName: "Iran", awayCode: "IRN", kickoffUtc: "2026-06-27T03:00:00Z", venue: "Lumen Field", city: "Seattle" },
  { matchNo: 706, group: "G", homeName: "New Zealand", homeCode: "NZL", awayName: "Belgium", awayCode: "BEL", kickoffUtc: "2026-06-27T03:00:00Z", venue: "BC Place", city: "Vancouver" },

  // ─── Group H ───────────────────────────────────────────────
  { matchNo: 801, group: "H", homeName: "Spain", homeCode: "ESP", awayName: "Cape Verde", awayCode: "CPV", kickoffUtc: "2026-06-15T16:00:00Z", venue: "Mercedes-Benz Stadium", city: "Atlanta" },
  { matchNo: 802, group: "H", homeName: "Saudi Arabia", homeCode: "KSA", awayName: "Uruguay", awayCode: "URU", kickoffUtc: "2026-06-15T22:00:00Z", venue: "Hard Rock Stadium", city: "Miami Gardens" },
  { matchNo: 803, group: "H", homeName: "Spain", homeCode: "ESP", awayName: "Saudi Arabia", awayCode: "KSA", kickoffUtc: "2026-06-21T16:00:00Z", venue: "Mercedes-Benz Stadium", city: "Atlanta" },
  { matchNo: 804, group: "H", homeName: "Uruguay", homeCode: "URU", awayName: "Cape Verde", awayCode: "CPV", kickoffUtc: "2026-06-21T22:00:00Z", venue: "Hard Rock Stadium", city: "Miami Gardens" },
  { matchNo: 805, group: "H", homeName: "Cape Verde", homeCode: "CPV", awayName: "Saudi Arabia", awayCode: "KSA", kickoffUtc: "2026-06-27T00:00:00Z", venue: "NRG Stadium", city: "Houston" },
  { matchNo: 806, group: "H", homeName: "Uruguay", homeCode: "URU", awayName: "Spain", awayCode: "ESP", kickoffUtc: "2026-06-27T00:00:00Z", venue: "Estadio Akron", city: "Zapopan" },

  // ─── Group I ───────────────────────────────────────────────
  { matchNo: 901, group: "I", homeName: "France", homeCode: "FRA", awayName: "Senegal", awayCode: "SEN", kickoffUtc: "2026-06-16T19:00:00Z", venue: "MetLife Stadium", city: "East Rutherford" },
  { matchNo: 902, group: "I", homeName: "Iraq", homeCode: "IRQ", awayName: "Norway", awayCode: "NOR", kickoffUtc: "2026-06-16T22:00:00Z", venue: "Gillette Stadium", city: "Foxborough" },
  { matchNo: 903, group: "I", homeName: "France", homeCode: "FRA", awayName: "Iraq", awayCode: "IRQ", kickoffUtc: "2026-06-22T21:00:00Z", venue: "Lincoln Financial Field", city: "Philadelphia" },
  { matchNo: 904, group: "I", homeName: "Norway", homeCode: "NOR", awayName: "Senegal", awayCode: "SEN", kickoffUtc: "2026-06-23T00:00:00Z", venue: "MetLife Stadium", city: "East Rutherford" },
  { matchNo: 905, group: "I", homeName: "Norway", homeCode: "NOR", awayName: "France", awayCode: "FRA", kickoffUtc: "2026-06-26T19:00:00Z", venue: "Gillette Stadium", city: "Foxborough" },
  { matchNo: 906, group: "I", homeName: "Senegal", homeCode: "SEN", awayName: "Iraq", awayCode: "IRQ", kickoffUtc: "2026-06-26T19:00:00Z", venue: "BMO Field", city: "Toronto" },

  // ─── Group J ───────────────────────────────────────────────
  { matchNo: 1001, group: "J", homeName: "Argentina", homeCode: "ARG", awayName: "Algeria", awayCode: "ALG", kickoffUtc: "2026-06-17T01:00:00Z", venue: "Arrowhead Stadium", city: "Kansas City" },
  { matchNo: 1002, group: "J", homeName: "Austria", homeCode: "AUT", awayName: "Jordan", awayCode: "JOR", kickoffUtc: "2026-06-17T04:00:00Z", venue: "Levi's Stadium", city: "Santa Clara" },
  { matchNo: 1003, group: "J", homeName: "Argentina", homeCode: "ARG", awayName: "Austria", awayCode: "AUT", kickoffUtc: "2026-06-22T17:00:00Z", venue: "AT&T Stadium", city: "Arlington" },
  { matchNo: 1004, group: "J", homeName: "Jordan", homeCode: "JOR", awayName: "Algeria", awayCode: "ALG", kickoffUtc: "2026-06-23T03:00:00Z", venue: "Levi's Stadium", city: "Santa Clara" },
  { matchNo: 1005, group: "J", homeName: "Algeria", homeCode: "ALG", awayName: "Austria", awayCode: "AUT", kickoffUtc: "2026-06-28T02:00:00Z", venue: "Arrowhead Stadium", city: "Kansas City" },
  { matchNo: 1006, group: "J", homeName: "Jordan", homeCode: "JOR", awayName: "Argentina", awayCode: "ARG", kickoffUtc: "2026-06-28T02:00:00Z", venue: "AT&T Stadium", city: "Arlington" },

  // ─── Group K ───────────────────────────────────────────────
  { matchNo: 1101, group: "K", homeName: "Portugal", homeCode: "POR", awayName: "DR Congo", awayCode: "COD", kickoffUtc: "2026-06-17T17:00:00Z", venue: "NRG Stadium", city: "Houston" },
  { matchNo: 1102, group: "K", homeName: "Uzbekistan", homeCode: "UZB", awayName: "Colombia", awayCode: "COL", kickoffUtc: "2026-06-18T02:00:00Z", venue: "Estadio Azteca", city: "Mexico City" },
  { matchNo: 1103, group: "K", homeName: "Portugal", homeCode: "POR", awayName: "Uzbekistan", awayCode: "UZB", kickoffUtc: "2026-06-23T17:00:00Z", venue: "NRG Stadium", city: "Houston" },
  { matchNo: 1104, group: "K", homeName: "Colombia", homeCode: "COL", awayName: "DR Congo", awayCode: "COD", kickoffUtc: "2026-06-24T02:00:00Z", venue: "Estadio Akron", city: "Zapopan" },
  { matchNo: 1105, group: "K", homeName: "Colombia", homeCode: "COL", awayName: "Portugal", awayCode: "POR", kickoffUtc: "2026-06-27T23:30:00Z", venue: "Hard Rock Stadium", city: "Miami Gardens" },
  { matchNo: 1106, group: "K", homeName: "DR Congo", homeCode: "COD", awayName: "Uzbekistan", awayCode: "UZB", kickoffUtc: "2026-06-27T23:30:00Z", venue: "Mercedes-Benz Stadium", city: "Atlanta" },

  // ─── Group L ───────────────────────────────────────────────
  { matchNo: 1201, group: "L", homeName: "England", homeCode: "ENG", awayName: "Croatia", awayCode: "CRO", kickoffUtc: "2026-06-17T20:00:00Z", venue: "AT&T Stadium", city: "Arlington" },
  { matchNo: 1202, group: "L", homeName: "Ghana", homeCode: "GHA", awayName: "Panama", awayCode: "PAN", kickoffUtc: "2026-06-17T23:00:00Z", venue: "BMO Field", city: "Toronto" },
  { matchNo: 1203, group: "L", homeName: "England", homeCode: "ENG", awayName: "Ghana", awayCode: "GHA", kickoffUtc: "2026-06-23T20:00:00Z", venue: "Gillette Stadium", city: "Foxborough" },
  { matchNo: 1204, group: "L", homeName: "Panama", homeCode: "PAN", awayName: "Croatia", awayCode: "CRO", kickoffUtc: "2026-06-23T23:00:00Z", venue: "BMO Field", city: "Toronto" },
  { matchNo: 1205, group: "L", homeName: "Panama", homeCode: "PAN", awayName: "England", awayCode: "ENG", kickoffUtc: "2026-06-27T21:00:00Z", venue: "MetLife Stadium", city: "East Rutherford" },
  { matchNo: 1206, group: "L", homeName: "Croatia", homeCode: "CRO", awayName: "Ghana", awayCode: "GHA", kickoffUtc: "2026-06-27T21:00:00Z", venue: "Lincoln Financial Field", city: "Philadelphia" },
];
