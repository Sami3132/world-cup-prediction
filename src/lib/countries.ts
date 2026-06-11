import type { Stage } from "./supabase/types";

export interface Country {
  code: string; // FIFA 3-letter code
  name: string;
}

/**
 * WC 2026 nations for the onboarding + award country pickers.
 * NOTE: the full 48-team list was not confirmed at spec time — this is a partial
 * static list. The `sync-fixtures` cron is the source of truth; populate the rest
 * from API-Football (league 1, season 2026) once fixtures are published.
 */
export const WC_2026_COUNTRIES: Country[] = [
  { code: "ALG", name: "Algeria" },
  { code: "ARG", name: "Argentina" },
  { code: "AUS", name: "Australia" },
  { code: "AUT", name: "Austria" },
  { code: "BEL", name: "Belgium" },
  { code: "BIH", name: "Bosnia and Herzegovina" },
  { code: "BRA", name: "Brazil" },
  { code: "CAN", name: "Canada" },
  { code: "CPV", name: "Cape Verde or Cabo Verde" },
  { code: "CHI", name: "Chile" },
  { code: "COL", name: "Colombia" },
  { code: "COD", name: "Democratic Republic of the Congo or DR Congo" },
  { code: "CRC", name: "Costa Rica" },
  { code: "CRO", name: "Croatia" },
  { code: "CUW", name: "Curaçao" },
  { code: "CZE", name: "Czech Republic or Czechia" },
  { code: "CIV", name: "Côte d'Ivoire or Ivory Coast" },
  { code: "DEN", name: "Denmark" },
  { code: "ECU", name: "Ecuador" },
  { code: "EGY", name: "Egypt" },
  { code: "ENG", name: "England" },
  { code: "ETH", name: "Ethiopia" },
  { code: "FRA", name: "France" },
  { code: "GER", name: "Germany" },
  { code: "GHA", name: "Ghana" },
  { code: "HAI", name: "Haiti" },
  { code: "IRN", name: "Iran" },
  { code: "IRQ", name: "Iraq" },
  { code: "ITA", name: "Italy" },
  { code: "JAP", name: "Japan" },
  { code: "JOR", name: "Jordan" },
  { code: "KOR", name: "South Korea" },
  { code: "MAR", name: "Morocco" },
  { code: "MEX", name: "Mexico" },
  { code: "NED", name: "Netherlands" },
  { code: "NZL", name: "New Zealand" },
  { code: "NGA", name: "Nigeria" },
  { code: "NOR", name: "Norway" },
  { code: "PAN", name: "Panama" },
  { code: "PAR", name: "Paraguay" },
  { code: "POR", name: "Portugal" },
  { code: "QAT", name: "Qatar" },
  { code: "RSA", name: "South Africa" },
  { code: "SCO", name: "Scotland" },
  { code: "SAU", name: "Saudi Arabia" },
  { code: "SEN", name: "Senegal" },
  { code: "ESP", name: "Spain" },
  { code: "SWE", name: "Sweden" },
  { code: "SUI", name: "Switzerland" },
  { code: "TUN", name: "Tunisia" },
  { code: "TUR", name: "Türkiye or Turkey" },
  { code: "UKR", name: "Ukraine" },
  { code: "URU", name: "Uruguay" },
  { code: "USA", name: "United States of America" },
  { code: "UZB", name: "Uzbekistan" },
];

const COUNTRY_BY_CODE = new Map(
  WC_2026_COUNTRIES.map((c) => [c.code, c.name]),
);

export function getCountryName(code: string): string {
  return COUNTRY_BY_CODE.get(code) ?? code;
}

/** Public flag asset for a country code, or null if no image exists. */
export function getCountryFlagSrc(code: string): string | null {
  const countryName = COUNTRY_BY_CODE.get(code);
  if (!countryName) return null;
  return `/2026-world-cup-qualifiers-country-flags/${encodeURIComponent(countryName)}.jpg`;
}

export function isValidCountryCode(code: string): boolean {
  return COUNTRY_BY_CODE.has(code);
}

/** Human-readable stage labels (spec §3.6). */
export const STAGE_LABELS: Record<Stage, string> = {
  group: "Group",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarter Final",
  sf: "Semi Final",
  third_place: "Third Place",
  final: "Final",
};

/** Full stage label, including the group letter when present. */
export function stageLabel(stage: Stage, groupLabel?: string | null): string {
  if (stage === "group" && groupLabel) return `Group ${groupLabel}`;
  return STAGE_LABELS[stage];
}
