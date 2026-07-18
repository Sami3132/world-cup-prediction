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
  third_place: 2.0, // display only — actual scoring uses THIRD_PLACE_POINTS below
  final: 5.0,
};

/**
 * Hardcoded point values for the third-place play-off.
 * Overrides the multiplier system for this specific match.
 */
const THIRD_PLACE_POINTS = {
  exact: 50,
  quick: 24,
  outcome: 16,
  pen_bonus: 10,
} as const;

/** Base award points (group-stage / full value). */
export const AWARD_POINTS = {
  winner: 50,
  best_player: 50,
  golden_boot: 50,
  top_assist: 50,
  golden_glove: 25,
  best_young: 25,
} as const;

/**
 * Base points before the stage multiplier. Tuned so the Round of 32 (×1.5) shows
 * the headline values 6 / 15 / 4 / 5; deeper rounds keep scaling from there.
 */
const QUICK_CORRECT = 9; // Final ×5 → 45
const SCORE_EXACT = 20; // Final ×5 → 100
const SCORE_OUTCOME = 7; // Final ×5 → 35
/**
 * Knockout-only bonus: added on top when a user who predicted penalties (quick "draw",
 * or a level scoreline) also names the correct shootout winner. See spec §5.6.
 */
export const PEN_BONUS = 3; // Final ×5 → 15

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
  const actualResult: PredictionResult = penWinner
    ? "draw"
    : getResult(match.home_final, match.away_final);

  // Third-place play-off uses hardcoded point values.
  if (match.stage === "third_place") {
    const penBonus =
      actualResult === "draw" &&
      penWinner != null &&
      prediction.predicted_pen_winner === penWinner
        ? THIRD_PLACE_POINTS.pen_bonus
        : 0;

    if (prediction.mode === "quick") {
      const correct = prediction.predicted_result === actualResult;
      return {
        points: correct ? THIRD_PLACE_POINTS.quick + penBonus : 0,
        result_correct: correct,
        score_exact: false,
      };
    }
    const predHome = prediction.predicted_home as number;
    const predAway = prediction.predicted_away as number;
    const exactMatch = predHome === match.home_final && predAway === match.away_final;
    const resultCorrect = getResult(predHome, predAway) === actualResult;
    const bonus = resultCorrect ? penBonus : 0;
    if (exactMatch) return { points: THIRD_PLACE_POINTS.exact + bonus, result_correct: true, score_exact: true };
    if (resultCorrect) return { points: THIRD_PLACE_POINTS.outcome + bonus, result_correct: true, score_exact: false };
    return { points: 0, result_correct: false, score_exact: false };
  }

  // All other stages use the multiplier system.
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
  if (stage === "third_place") {
    return {
      exact: THIRD_PLACE_POINTS.exact,
      outcome: THIRD_PLACE_POINTS.outcome,
      quick: THIRD_PLACE_POINTS.quick,
      penBonus: THIRD_PLACE_POINTS.pen_bonus,
    };
  }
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
