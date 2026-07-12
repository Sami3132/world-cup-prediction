import type { AwardType } from "./supabase/types";

/**
 * Award picks decay in value the later you commit to them — early callers are
 * rewarded for conviction. The tier is fixed by *when you last picked/changed*:
 * during the group stage (full value), Round of 32, or Round of 16. Picks lock
 * entirely when the Round of 16 ends.
 *
 * This module is intentionally pure (no server/DB imports) so both the server
 * data layer (lib/awards.ts) and the client awards UI can share the math.
 */
export type PickStage = "group" | "r32" | "r16";

/** Human label for the tier a pick is locked at. */
export const PICK_STAGE_LABEL: Record<PickStage, string> = {
  group: "Group stage",
  r32: "Round of 32",
  r16: "Round of 16",
};

/**
 * Explicit whole-number points table per award × stage.
 * No multipliers — values are exact so the UI never shows decimals.
 *
 *  winner / best_player / golden_boot / top_assist: 50 → 35 → 25
 *  golden_glove / best_young:                       25 → 15 → 10
 */
export const AWARD_STAGE_POINTS: Record<AwardType, Record<PickStage, number>> = {
  winner:       { group: 50, r32: 35, r16: 25 },
  best_player:  { group: 50, r32: 35, r16: 25 },
  golden_boot:  { group: 50, r32: 35, r16: 25 },
  top_assist:   { group: 50, r32: 35, r16: 25 },
  golden_glove: { group: 25, r32: 15, r16: 10 },
  best_young:   { group: 25, r32: 15, r16: 10 },
};

/** Max points this award can earn for a pick locked at the given tier. */
export function awardPointsAtStage(type: AwardType, stage: PickStage): number {
  return AWARD_STAGE_POINTS[type]?.[stage] ?? 0;
}
