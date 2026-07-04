import type {
  PenWinner,
  PredictionMode,
  PredictionResult,
  Stage,
} from "./supabase/types";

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
  best_player: 50,
  golden_boot: 25,
  top_assist: 20,
  golden_glove: 15,
  best_young: 15,
} as const;

/**
 * Base points before the stage multiplier. Tuned so the Round of 32 (×1.5) shows
 * the headline values 6 / 15 / 4 / 5; deeper rounds keep scaling from there.
 */
const QUICK_CORRECT = 9 / 2; // R32 ×1.5 → 6
const SCORE_EXACT = 10; // R32 ×1.5 → 15
const SCORE_OUTCOME = 3; // R32 ×1.5 → 4
/**
 * Knockout-only bonus: added on top when a user who predicted penalties (quick "draw",
 * or a level scoreline) also names the correct shootout winner. See spec §5.6.
 */
export const PEN_BONUS = 10 / 3; // R32 ×1.5 → 5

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
 *
 * Judged on the **final non-penalty score** the caller resolves and passes as
 * `home_final` / `away_final` — for the group stage that is the 90-minute score; for
 * knockout it is the 120-minute score when extra time was played, else 90 minutes.
 * `penalty_winner` is non-null only for a knockout match that went to a shootout (the
 * final non-penalty score was level); it makes the "draw" outcome mean "penalties" and
 * unlocks the `PEN_BONUS` for predictors who also named the right winner. See spec §5.6.
 */
export function calculatePredictionPoints(
  prediction: {
    mode: PredictionMode;
    predicted_result?: PredictionResult | null;
    predicted_home?: number | null;
    predicted_away?: number | null;
    predicted_pen_winner?: PenWinner | null;
  },
  match: {
    stage: Stage;
    home_final: number;
    away_final: number;
    penalty_winner?: PenWinner | null;
  },
): ScoredPrediction {
  const multiplier = STAGE_MULTIPLIERS[match.stage] ?? 1;
  const penWinner = match.penalty_winner ?? null;
  // For a shootout the regulation+ET score is level → "draw" stands in for "penalties".
  const actualResult: PredictionResult = penWinner
    ? "draw"
    : getResult(match.home_final, match.away_final);

  // Bonus only when the user correctly called penalties (outcomeRight) AND named the winner.
  const penBonus = (outcomeRight: boolean): number =>
    outcomeRight &&
    actualResult === "draw" &&
    penWinner != null &&
    prediction.predicted_pen_winner === penWinner
      ? PEN_BONUS
      : 0;

  if (prediction.mode === "quick") {
    const correct = prediction.predicted_result === actualResult;
    return {
      points: correct ? round1((QUICK_CORRECT + penBonus(correct)) * multiplier) : 0,
      result_correct: correct,
      score_exact: false,
    };
  }

  // Score mode — both scores guaranteed present by the DB constraint.
  const predHome = prediction.predicted_home as number;
  const predAway = prediction.predicted_away as number;
  const exactMatch =
    predHome === match.home_final && predAway === match.away_final;
  const resultCorrect = getResult(predHome, predAway) === actualResult;
  const bonus = penBonus(resultCorrect);

  if (exactMatch) {
    return {
      points: round1((SCORE_EXACT + bonus) * multiplier),
      result_correct: true,
      score_exact: true,
    };
  }
  if (resultCorrect) {
    return {
      points: round1((SCORE_OUTCOME + bonus) * multiplier),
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
  penBonus: number;
} {
  const m = STAGE_MULTIPLIERS[stage] ?? 1;
  return {
    exact: round1(SCORE_EXACT * m),
    outcome: round1(SCORE_OUTCOME * m),
    quick: round1(QUICK_CORRECT * m),
    penBonus: round1(PEN_BONUS * m),
  };
}

/** Knockout = every stage except the group stage (extra time / penalties possible). */
export function isKnockout(stage: Stage): boolean {
  return stage !== "group";
}
