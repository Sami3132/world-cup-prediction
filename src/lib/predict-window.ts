import type { MatchStatus, Stage } from "./supabase/types";

/**
 * Round-gating for knockout predictions: a round opens only once the *previous*
 * round has fully finished — no predicting the next round while the current one
 * is still in progress, even if a matchup's teams are already known.
 *
 * The map gives the round that must complete first. Stages absent here (group and
 * r32) are never round-gated; they still lock individually at each match kickoff.
 * R32 is intentionally not gated behind the group stage so the first knockout
 * round stays open as the tournament's current round.
 */
const PREV_ROUND: Partial<Record<Stage, Stage>> = {
  r16: "r32",
  qf: "r16",
  sf: "qf",
  third_place: "sf",
  final: "sf",
};

/** The round that must finish before `stage` opens, or null if `stage` isn't gated. */
export function roundGateStage(stage: Stage): Stage | null {
  return PREV_ROUND[stage] ?? null;
}

/**
 * Whether predictions for `stage` are open. True unless it's a gated knockout
 * round whose previous round still has unfinished (or zero) matches. `matches`
 * is any list carrying { stage, status } — pass the full feed or just the
 * previous round's rows.
 */
export function isRoundOpen(
  stage: Stage,
  matches: ReadonlyArray<{ stage: Stage; status: MatchStatus }>,
): boolean {
  const prev = PREV_ROUND[stage];
  if (!prev) return true;
  let seen = 0;
  for (const m of matches) {
    if (m.stage !== prev) continue;
    if (m.status !== "finished") return false;
    seen++;
  }
  return seen > 0;
}
