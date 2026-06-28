import { createClient } from "./supabase/server";
import { isKnockout } from "./scoring";
import { isTbdTeams } from "./utils";
import { isRoundOpen, roundGateStage } from "./predict-window";
import { STAGE_LABELS } from "./countries";
import type {
  PenWinner,
  PredictionMode,
  PredictionResult,
} from "./supabase/types";

export interface PredictionInput {
  matchId: string;
  mode: PredictionMode;
  predictedResult?: PredictionResult | null;
  predictedHome?: number | null;
  predictedAway?: number | null;
  /** Knockout-only shootout pick; persisted only when the prediction means "penalties". */
  predictedPenWinner?: PenWinner | null;
}

const normPenWinner = (v: unknown): PenWinner | null =>
  v === "home" || v === "away" ? v : null;

export type PredictionResultType =
  | { ok: true }
  | { ok: false; error: string; code: string; status: number };

const SCORE_MIN = 0;
const SCORE_MAX = 20;

/**
 * Upsert the current user's prediction for a match, enforcing the lock server-side.
 * One prediction per (user, match) — editing re-upserts on that constraint.
 *
 * Never trusts the client for the lock: re-reads the match and rejects if it isn't
 * upcoming or kickoff has passed (spec §9 — 409 prediction_window_closed).
 */
export async function upsertPrediction(
  userId: string,
  input: PredictionInput,
): Promise<PredictionResultType> {
  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select("id, status, kickoff_utc, stage, home_code, away_code")
    .eq("id", input.matchId)
    .maybeSingle();

  if (!match) {
    return { ok: false, error: "Match not found", code: "not_found", status: 404 };
  }
  // Knockout placeholders (teams not yet decided) can't be predicted.
  if (isTbdTeams(match.home_code, match.away_code)) {
    return {
      ok: false,
      error: "Teams aren't decided yet — you can't predict this match",
      code: "teams_tbd",
      status: 409,
    };
  }
  // Round gating: a knockout round opens only once the previous round is fully
  // settled — no concurrent predictions across rounds (even if teams are known).
  const gate = roundGateStage(match.stage);
  if (gate) {
    const { data: prevMatches } = await supabase
      .from("matches")
      .select("stage, status")
      .eq("stage", gate);
    if (!isRoundOpen(match.stage, prevMatches ?? [])) {
      return {
        ok: false,
        error: `Predictions open once the ${STAGE_LABELS[gate]} is finished`,
        code: "round_locked",
        status: 409,
      };
    }
  }
  if (match.status !== "upcoming" || new Date(match.kickoff_utc) <= new Date()) {
    return {
      ok: false,
      error: "This match has kicked off — predictions are locked",
      code: "prediction_window_closed",
      status: 409,
    };
  }

  const knockout = isKnockout(match.stage);
  const penPick = normPenWinner(input.predictedPenWinner);

  // Normalize fields to satisfy the DB CHECK (quick → result only; score → scores only).
  let row: {
    user_id: string;
    match_id: string;
    mode: PredictionMode;
    predicted_result: PredictionResult | null;
    predicted_home: number | null;
    predicted_away: number | null;
    predicted_pen_winner: PenWinner | null;
  };

  if (input.mode === "quick") {
    if (
      input.predictedResult !== "home" &&
      input.predictedResult !== "draw" &&
      input.predictedResult !== "away"
    ) {
      return { ok: false, error: "Pick an outcome", code: "invalid", status: 400 };
    }
    // "draw" on a knockout match means "goes to penalties" — the only case a pen pick sticks.
    const isPenalties = knockout && input.predictedResult === "draw";
    row = {
      user_id: userId,
      match_id: input.matchId,
      mode: "quick",
      predicted_result: input.predictedResult,
      predicted_home: null,
      predicted_away: null,
      predicted_pen_winner: isPenalties ? penPick : null,
    };
  } else {
    const h = input.predictedHome;
    const a = input.predictedAway;
    if (
      !Number.isInteger(h) ||
      !Number.isInteger(a) ||
      (h as number) < SCORE_MIN ||
      (h as number) > SCORE_MAX ||
      (a as number) < SCORE_MIN ||
      (a as number) > SCORE_MAX
    ) {
      return {
        ok: false,
        error: "Enter a score between 0 and 20",
        code: "invalid",
        status: 400,
      };
    }
    // A level scoreline on a knockout match implies penalties — the only case a pen pick sticks.
    const isPenalties = knockout && (h as number) === (a as number);
    row = {
      user_id: userId,
      match_id: input.matchId,
      mode: "score",
      predicted_result: null,
      predicted_home: h as number,
      predicted_away: a as number,
      predicted_pen_winner: isPenalties ? penPick : null,
    };
  }

  const { error } = await supabase
    .from("predictions")
    .upsert(row, { onConflict: "user_id,match_id" });

  if (error) {
    return {
      ok: false,
      error: "Could not save prediction",
      code: "write_failed",
      status: 500,
    };
  }
  return { ok: true };
}
