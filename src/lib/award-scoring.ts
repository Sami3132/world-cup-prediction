import { AWARD_POINTS } from "./scoring";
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

/** Gentle decay curve: group 100%, R32 75%, R16 50%. */
export const PICK_STAGE_MULTIPLIER: Record<PickStage, number> = {
  group: 1.0,
  r32: 0.75,
  r16: 0.5,
};

/** Human label for the tier a pick is locked at. */
export const PICK_STAGE_LABEL: Record<PickStage, string> = {
  group: "Group stage",
  r32: "Round of 32",
  r16: "Round of 16",
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Max points this award can earn for a pick locked at the given tier. */
export function awardPointsAtStage(type: AwardType, stage: PickStage): number {
  return round1(AWARD_POINTS[type] * PICK_STAGE_MULTIPLIER[stage]);
}
