import playersData from "./wc-players.json";

export interface Player {
  /** Display name, as it appears on the squad list. */
  name: string;
  /** FIFA 3-letter country code (matches WC_2026_COUNTRIES). */
  code: string;
  /** Field position: GK, DF, MF, or FW. */
  pos: "GK" | "DF" | "MF" | "FW";
  /** Year of birth. */
  year: number;
  /** Club name. */
  club: string;
}

/**
 * Every 2026 World Cup squad player, sorted by country then name.
 * Generated from wc2026_squads.xlsx (48 squads, ~1.3k players).
 */
export const WC_2026_PLAYERS = playersData as Player[];

/**
 * Which players are eligible for a given player award:
 *  - golden_glove → goalkeepers only
 *  - best_young   → born 2005 or later (spec §5.1)
 *  - everyone else → the full squad list
 */
export type PlayerAwardFilter = "all" | "gk" | "young";

export function playersForFilter(filter: PlayerAwardFilter): Player[] {
  switch (filter) {
    case "gk":
      return WC_2026_PLAYERS.filter((p) => p.pos === "GK");
    case "young":
      return WC_2026_PLAYERS.filter((p) => p.year >= 2005);
    default:
      return WC_2026_PLAYERS;
  }
}

/** True if `name` is a real squad player (used to validate award picks). */
const PLAYER_NAMES = new Set(WC_2026_PLAYERS.map((p) => p.name));

export function isValidPlayerName(name: string): boolean {
  return PLAYER_NAMES.has(name.trim());
}

const COUNTRY_BY_PLAYER = new Map(
  WC_2026_PLAYERS.map((p) => [p.name, p.code]),
);

/** FIFA country code for a squad player, or null if the name isn't recognised. */
export function getPlayerCountryCode(name: string): string | null {
  return COUNTRY_BY_PLAYER.get(name.trim()) ?? null;
}
