import "server-only";
import { createAdminClient } from "./supabase/admin";
import { rebuildLeaderboardCache } from "./leaderboard";
import { getAllTimeRanks } from "./leaderboard-read";
import { calculatePredictionPoints } from "./scoring";
import type { Database } from "./supabase/types";

export type SettleResult =
  | { ok: true; scored: number }
  | { ok: false; error: string; status: number };

/**
 * Manually settle a match on a final 90-minute score (no live API).
 *
 * Sets the result + marks the match finished/settled, scores every prediction on it
 * via `calculatePredictionPoints` (90-min score only), then rebuilds the leaderboard.
 * Idempotent — re-running with a corrected score re-scores cleanly. Admin client only.
 */
export async function settleMatch(
  matchId: string,
  home90: number,
  away90: number,
): Promise<SettleResult> {
  if (
    !Number.isInteger(home90) ||
    !Number.isInteger(away90) ||
    home90 < 0 ||
    away90 < 0
  ) {
    return { ok: false, error: "Scores must be non-negative integers", status: 400 };
  }

  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("id, stage")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return { ok: false, error: "Match not found", status: 404 };

  // Snapshot ranks as they stand *before* this result is scored, so the board can
  // show how the result moved each user (the mover arrows). Captured here, before
  // any prediction points change below.
  const previousRanks = await getAllTimeRanks();

  // Record the result. For group stage the 90-min score is the final score.
  const matchUpdate: Database["public"]["Tables"]["matches"]["Update"] = {
    home_score: home90,
    away_score: away90,
    home_score_90: home90,
    away_score_90: away90,
    status: "finished",
    is_settled: true,
    live_minute: null,
    updated_at: new Date().toISOString(),
  };
  const { error: matchErr } = await admin
    .from("matches")
    .update(matchUpdate)
    .eq("id", matchId);
  if (matchErr) {
    return { ok: false, error: "Could not update match", status: 500 };
  }

  // Score every prediction on this match.
  const { data: preds } = await admin
    .from("predictions")
    .select("id, mode, predicted_result, predicted_home, predicted_away")
    .eq("match_id", matchId);

  for (const p of preds ?? []) {
    const scored = calculatePredictionPoints(
      {
        mode: p.mode,
        predicted_result: p.predicted_result,
        predicted_home: p.predicted_home,
        predicted_away: p.predicted_away,
      },
      { stage: match.stage, home_score_90: home90, away_score_90: away90 },
    );
    await admin
      .from("predictions")
      .update({
        points_earned: scored.points,
        result_correct: scored.result_correct,
        score_exact: scored.score_exact,
      })
      .eq("id", p.id);
  }

  await rebuildLeaderboardCache(admin, previousRanks);

  return { ok: true, scored: preds?.length ?? 0 };
}
