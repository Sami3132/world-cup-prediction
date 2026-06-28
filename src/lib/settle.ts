import "server-only";
import { createAdminClient } from "./supabase/admin";
import { rebuildLeaderboardCache } from "./leaderboard";
import { getAllTimeRanks } from "./leaderboard-read";
import { calculatePredictionPoints, isKnockout } from "./scoring";
import {
  KNOCKOUT_SELECT,
  resolveBracketTeams,
  type KnockoutRow,
} from "./bracket";
import { TBD_CODE } from "./utils";
import type { Database, PenWinner } from "./supabase/types";

/** Placeholder team written into a knockout slot whose participant isn't decided. */
const TBD_TEAM = { code: TBD_CODE, name: "To be determined", flag: "" };

/**
 * Persist bracket advancement: derive each knockout slot's teams from current
 * results and write them into the next-round rows. Base round (R32, ≤88) is the
 * source and never rewritten. A slot whose feeders aren't both settled reverts to
 * TBD, so corrections cascade. Filling a slot's real teams is what opens it for
 * prediction (see `isTbdTeams` gate in upsertPrediction).
 */
async function propagateKnockout(
  admin: ReturnType<typeof createAdminClient>,
): Promise<void> {
  const { data } = await admin
    .from("matches")
    .select(KNOCKOUT_SELECT)
    .neq("stage", "group");
  const rows = (data ?? []) as KnockoutRow[];
  const byId = new Map(rows.map((r) => [r.api_id, r]));

  for (const [matchNo, teams] of resolveBracketTeams(rows)) {
    if (matchNo <= 88) continue; // base round — never rewritten
    const row = byId.get(matchNo);
    if (!row) continue; // slot not seeded yet
    const home = teams.home ?? TBD_TEAM;
    const away = teams.away ?? TBD_TEAM;
    if (row.home_code === home.code && row.away_code === away.code) continue; // unchanged
    await admin
      .from("matches")
      .update({
        home_team: home.name,
        home_code: home.code,
        home_flag: home.flag,
        away_team: away.name,
        away_code: away.code,
        away_flag: away.flag,
        updated_at: new Date().toISOString(),
      })
      .eq("api_id", matchNo);
  }
}

export type SettleResult =
  | { ok: true; scored: number }
  | { ok: false; error: string; status: number };

/** Admin-entered result for a match. Knockout fields are ignored for the group stage. */
export interface SettleInput {
  /** Score at 90 minutes. For the group stage this is the final score. */
  home90: number;
  away90: number;
  /** Knockout only — did the match go to extra time? */
  wentToExtraTime?: boolean;
  /** Knockout + extra time only — score after 120 minutes (the final non-penalty score). */
  home120?: number | null;
  away120?: number | null;
  /** Knockout only — shootout winner, required iff the final non-penalty score is level. */
  penaltyWinner?: PenWinner | null;
}

const isNonNegInt = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) >= 0;

/**
 * Manually settle a match (no live API).
 *
 * Group stage: judged on the 90-minute score, exactly as before. Knockout (R32 onward):
 * judged on the final non-penalty score — 120' if extra time was played, else 90' — with an
 * optional penalty-shootout winner. Records the result, scores every prediction via
 * `calculatePredictionPoints`, then rebuilds the leaderboard. Idempotent. Admin client only.
 */
export async function settleMatch(
  matchId: string,
  input: SettleInput,
): Promise<SettleResult> {
  const { home90, away90 } = input;
  if (!isNonNegInt(home90) || !isNonNegInt(away90)) {
    return { ok: false, error: "Scores must be non-negative integers", status: 400 };
  }

  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("id, stage")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return { ok: false, error: "Match not found", status: 404 };

  const knockout = isKnockout(match.stage);

  // Resolve the final non-penalty score + shootout result.
  let wentToExtraTime = false;
  let home120: number | null = null;
  let away120: number | null = null;
  let homeFinal = home90;
  let awayFinal = away90;
  let penaltyWinner: PenWinner | null = null;

  if (knockout) {
    wentToExtraTime = !!input.wentToExtraTime;
    if (wentToExtraTime) {
      if (!isNonNegInt(input.home120) || !isNonNegInt(input.away120)) {
        return {
          ok: false,
          error: "Enter the 120-minute score for an extra-time match",
          status: 400,
        };
      }
      home120 = input.home120 as number;
      away120 = input.away120 as number;
      homeFinal = home120;
      awayFinal = away120;
    }

    const level = homeFinal === awayFinal;
    if (level) {
      if (input.penaltyWinner !== "home" && input.penaltyWinner !== "away") {
        return {
          ok: false,
          error: "A level knockout match needs a penalty-shootout winner",
          status: 400,
        };
      }
      penaltyWinner = input.penaltyWinner;
    } else if (input.penaltyWinner) {
      return {
        ok: false,
        error: "A decisive result cannot have a penalty-shootout winner",
        status: 400,
      };
    }
  }

  // Snapshot ranks *before* this result is scored, so the board can show movement arrows.
  const previousRanks = await getAllTimeRanks();

  // home_score / away_score hold the final non-penalty score (what the card shows).
  const matchUpdate: Database["public"]["Tables"]["matches"]["Update"] = {
    home_score: homeFinal,
    away_score: awayFinal,
    home_score_90: home90,
    away_score_90: away90,
    home_score_120: home120,
    away_score_120: away120,
    went_to_extra_time: wentToExtraTime,
    penalty_winner: penaltyWinner,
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

  // Score every prediction on this match against the resolved final score.
  const { data: preds } = await admin
    .from("predictions")
    .select("id, mode, predicted_result, predicted_home, predicted_away, predicted_pen_winner")
    .eq("match_id", matchId);

  for (const p of preds ?? []) {
    const scored = calculatePredictionPoints(
      {
        mode: p.mode,
        predicted_result: p.predicted_result,
        predicted_home: p.predicted_home,
        predicted_away: p.predicted_away,
        predicted_pen_winner: p.predicted_pen_winner,
      },
      {
        stage: match.stage,
        home_final: homeFinal,
        away_final: awayFinal,
        penalty_winner: penaltyWinner,
      },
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

  // Knockout: advance winners into the next-round slots so the bracket persists
  // and a next-round match becomes predictable once both its feeders are settled.
  if (knockout) {
    await propagateKnockout(admin);
  }

  await rebuildLeaderboardCache(admin, previousRanks);

  return { ok: true, scored: preds?.length ?? 0 };
}
