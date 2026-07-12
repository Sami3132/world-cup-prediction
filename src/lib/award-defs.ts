/**
 * Award definitions — client-safe (no server imports).
 * Both the client UI and server award logic import from here.
 */
import { AWARD_POINTS } from "./scoring";
import type { AwardType } from "./supabase/types";
import type { PlayerAwardFilter } from "./players";

export interface AwardDef {
  type: AwardType;
  label: string;
  points: number;
  kind: "country" | "player";
  filter?: PlayerAwardFilter;
  hint: string;
}

export const AWARD_DEFS: AwardDef[] = [
  { type: "winner",       label: "Tournament Winner",   points: AWARD_POINTS.winner,       kind: "country",                hint: "Who lifts the trophy?" },
  { type: "best_player",  label: "Best Player",         points: AWARD_POINTS.best_player,  kind: "player", filter: "all",  hint: "Player of the tournament (Golden Ball)" },
  { type: "golden_boot",  label: "Golden Boot",         points: AWARD_POINTS.golden_boot,  kind: "player", filter: "all",  hint: "Top goalscorer" },
  { type: "top_assist",   label: "Top Assister",        points: AWARD_POINTS.top_assist,   kind: "player", filter: "all",  hint: "Most assists" },
  { type: "golden_glove", label: "Golden Glove",        points: AWARD_POINTS.golden_glove, kind: "player", filter: "gk",   hint: "Best goalkeeper" },
  { type: "best_young",   label: "Best Young Player",   points: AWARD_POINTS.best_young,   kind: "player", filter: "young",hint: "Best player born 2005 or later" },
];
