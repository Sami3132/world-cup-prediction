import type { PredictionMode, PredictionResult, Stage } from "./supabase/types";

/** Knockout points scale by stage. group ×1 → final ×5. */
export const STAGE_MULTIPLIERS: Record<Stage, number> = {
  group: 1.0,
  r32: 1.5,
  r16: 2.0,
  qf: 3.0,
  sf: 4.0,
  third_place: 2.0,
  final: 5.0,
};

/** Fixed award points (settled in app logic, not the DB). */
export const AWARD_POINTS = {
  winner: 50,
  golden_boot: 25,
  top_assist: 20,
  golden_glove: 15,
  best_young: 15,
} as const;

/** Base points before the stage multiplier. */
const QUICK_CORRECT = 3;
const SCORE_EXACT = 10;
const SCORE_OUTCOME = 2;

export function getResult(home: number, away: number): PredictionResult {
  if (home > away) return "home";
  if (home < away) return "away";
  return "draw";
}

/** Round to one decimal (e.g. 3 × 1.5 = 4.5). */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export interface ScoredPrediction {
  points: number;
  result_correct: boolean;
  score_exact: boolean;
}

/**
 * Calculate points for a single prediction.
 * IMPORTANT: judged on the 90-minute score only (extra time / penalties ignored).
 */
export function calculatePredictionPoints(
  prediction: {
    mode: PredictionMode;
    predicted_result?: PredictionResult | null;
    predicted_home?: number | null;
    predicted_away?: number | null;
  },
  match: {
    stage: Stage;
    home_score_90: number;
    away_score_90: number;
  },
): ScoredPrediction {
  const multiplier = STAGE_MULTIPLIERS[match.stage] ?? 1;
  const actualResult = getResult(match.home_score_90, match.away_score_90);

  if (prediction.mode === "quick") {
    const correct = prediction.predicted_result === actualResult;
    return {
      points: correct ? round1(QUICK_CORRECT * multiplier) : 0,
      result_correct: correct,
      score_exact: false,
    };
  }

  // Score mode — both scores guaranteed present by the DB constraint.
  const predHome = prediction.predicted_home as number;
  const predAway = prediction.predicted_away as number;
  const exactMatch =
    predHome === match.home_score_90 && predAway === match.away_score_90;
  const resultCorrect = getResult(predHome, predAway) === actualResult;

  if (exactMatch) {
    return {
      points: round1(SCORE_EXACT * multiplier),
      result_correct: true,
      score_exact: true,
    };
  }
  if (resultCorrect) {
    return {
      points: round1(SCORE_OUTCOME * multiplier),
      result_correct: true,
      score_exact: false,
    };
  }
  return { points: 0, result_correct: false, score_exact: false };
}

/**
 * Per-stage point tiers for the live estimate shown in the prediction sheet.
 * The sheet picks which tier to display based on the user's current input.
 */
export function pointTiers(stage: Stage): {
  exact: number;
  outcome: number;
  quick: number;
} {
  const m = STAGE_MULTIPLIERS[stage] ?? 1;
  return {
    exact: round1(SCORE_EXACT * m),
    outcome: round1(SCORE_OUTCOME * m),
    quick: round1(QUICK_CORRECT * m),
  };
}
