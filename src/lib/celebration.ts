import "server-only";
import { createAdminClient } from "./supabase/admin";
import { AWARD_DEFS } from "./award-defs";
import { getCountryName } from "./countries";
import type { AwardType } from "./supabase/types";

export const CELEBRATION_KEY = "celebration_active";

export interface CelebrationWinner {
  userId: string;
  username: string;
  totalPoints: number;
}

export interface CelebrationData {
  active: boolean;
  publishedAt: string | null;
  winners: CelebrationWinner[];
}

export interface MatchPredictionDetail {
  matchId: string;
  stage: string;
  homeTeam: string;
  homeCode: string;
  awayTeam: string;
  awayCode: string;
  /** Actual final score */
  actualHome: number;
  actualAway: number;
  /** What the user predicted */
  predictedHome: number | null;
  predictedAway: number | null;
  predictedResult: string | null;
  mode: "quick" | "score";
  pointsEarned: number;
  scoreExact: boolean;
  resultCorrect: boolean;
}

export interface AwardPredictionDetail {
  awardType: AwardType;
  label: string;
  predictedValue: string;
  /** Display name — country name for winner, player name for others */
  displayValue: string;
  pointsEarned: number;
  correct: boolean;
  isSettled: boolean;
}

export interface StageBreakdown {
  stage: string;
  label: string;
  predictions: number;
  correct: number;
  exact: number;
  points: number;
}

export interface UserCelebrationStats {
  rank: number;
  totalPoints: number;
  matchPoints: number;
  awardPoints: number;
  predictionsMade: number;
  correctResults: number;
  exactScores: number;
  totalPlayers: number;
  /** Best single match points */
  bestMatchPoints: number;
  /** Breakdown by stage */
  stageBreakdown: StageBreakdown[];
  /** All exact score predictions, sorted by points desc */
  exactPredictions: MatchPredictionDetail[];
  /** All correct result predictions (non-exact), sorted by points desc */
  correctPredictions: MatchPredictionDetail[];
  /** Award prediction details */
  awardDetails: AwardPredictionDetail[];
}

const STAGE_LABELS: Record<string, string> = {
  group: "Group Stage",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarter Finals",
  sf: "Semi Finals",
  third_place: "Third Place",
  final: "Final",
};

const STAGE_ORDER = ["group", "r32", "r16", "qf", "sf", "third_place", "final"];

export async function getCelebrationData(): Promise<CelebrationData> {
  const admin = createAdminClient();

  const { data: setting } = await admin
    .from("app_settings")
    .select("value, updated_at")
    .eq("key", CELEBRATION_KEY)
    .maybeSingle();

  if (!setting || setting.value !== "true") {
    return { active: false, publishedAt: null, winners: [] };
  }

  const { data: cache } = await admin
    .from("leaderboard_cache")
    .select("user_id, total_points")
    .order("total_points", { ascending: false });

  if (!cache || cache.length === 0) {
    return { active: true, publishedAt: setting.updated_at, winners: [] };
  }

  const topPoints = cache[0].total_points;
  const topUserIds = cache
    .filter((r) => r.total_points === topPoints)
    .map((r) => r.user_id);

  const { data: users } = await admin
    .from("users")
    .select("id, username")
    .in("id", topUserIds);

  const winners: CelebrationWinner[] = (users ?? []).map((u) => ({
    userId: u.id,
    username: u.username,
    totalPoints: topPoints,
  }));

  return { active: true, publishedAt: setting.updated_at, winners };
}

export async function getUserCelebrationStats(
  userId: string,
): Promise<UserCelebrationStats | null> {
  const admin = createAdminClient();

  // Parallel fetch everything needed
  const [cacheRes, predsRes, matchesRes, awardsRes] = await Promise.all([
    admin
      .from("leaderboard_cache")
      .select("user_id, total_points, match_points, award_points, predictions_made, correct_results, exact_scores")
      .order("total_points", { ascending: false }),
    admin
      .from("predictions")
      .select("match_id, mode, predicted_result, predicted_home, predicted_away, predicted_pen_winner, points_earned, result_correct, score_exact")
      .eq("user_id", userId)
      .not("points_earned", "is", null),
    admin
      .from("matches")
      .select("id, stage, home_team, home_code, away_team, away_code, home_score, away_score, home_score_90, away_score_90, is_settled")
      .eq("is_settled", true),
    admin
      .from("award_predictions")
      .select("award_type, predicted_value, points_earned, is_settled")
      .eq("user_id", userId),
  ]);

  const cache = cacheRes.data;
  if (!cache || cache.length === 0) return null;

  const totalPlayers = cache.length;
  const myIndex = cache.findIndex((r) => r.user_id === userId);
  if (myIndex === -1) return null;
  const me = cache[myIndex];

  // Build match lookup
  const matchById = new Map(
    (matchesRes.data ?? []).map((m) => [m.id, m]),
  );

  // Process predictions
  const exactPredictions: MatchPredictionDetail[] = [];
  const correctPredictions: MatchPredictionDetail[] = [];
  const stageMap = new Map<string, StageBreakdown>();
  let bestMatchPoints = 0;

  for (const pred of predsRes.data ?? []) {
    const match = matchById.get(pred.match_id);
    if (!match) continue;

    const points = pred.points_earned ?? 0;
    if (points > bestMatchPoints) bestMatchPoints = points;

    const actualHome = match.home_score ?? match.home_score_90 ?? 0;
    const actualAway = match.away_score ?? match.away_score_90 ?? 0;

    const detail: MatchPredictionDetail = {
      matchId: pred.match_id,
      stage: match.stage,
      homeTeam: match.home_team,
      homeCode: match.home_code,
      awayTeam: match.away_team,
      awayCode: match.away_code,
      actualHome,
      actualAway,
      predictedHome: pred.predicted_home,
      predictedAway: pred.predicted_away,
      predictedResult: pred.predicted_result,
      mode: pred.mode,
      pointsEarned: points,
      scoreExact: pred.score_exact ?? false,
      resultCorrect: pred.result_correct ?? false,
    };

    if (pred.score_exact) {
      exactPredictions.push(detail);
    } else if (pred.result_correct) {
      correctPredictions.push(detail);
    }

    // Stage breakdown
    const existing = stageMap.get(match.stage) ?? {
      stage: match.stage,
      label: STAGE_LABELS[match.stage] ?? match.stage,
      predictions: 0,
      correct: 0,
      exact: 0,
      points: 0,
    };
    existing.predictions++;
    if (pred.result_correct) existing.correct++;
    if (pred.score_exact) existing.exact++;
    existing.points += points;
    stageMap.set(match.stage, existing);
  }

  // Sort by points desc
  exactPredictions.sort((a, b) => b.pointsEarned - a.pointsEarned);
  correctPredictions.sort((a, b) => b.pointsEarned - a.pointsEarned);

  // Stage breakdown in tournament order
  const stageBreakdown = STAGE_ORDER
    .filter((s) => stageMap.has(s))
    .map((s) => stageMap.get(s)!);

  // Award details
  const awardDetails: AwardPredictionDetail[] = (awardsRes.data ?? []).map((a) => {
    const def = AWARD_DEFS.find((d) => d.type === a.award_type);
    const displayValue =
      def?.kind === "country" ? getCountryName(a.predicted_value) : a.predicted_value;
    return {
      awardType: a.award_type as AwardType,
      label: def?.label ?? a.award_type,
      predictedValue: a.predicted_value,
      displayValue,
      pointsEarned: a.points_earned ?? 0,
      correct: (a.points_earned ?? 0) > 0,
      isSettled: a.is_settled,
    };
  });
  // Sort: correct first, then by award order
  awardDetails.sort((a, b) => {
    if (a.correct !== b.correct) return a.correct ? -1 : 1;
    return AWARD_DEFS.findIndex((d) => d.type === a.awardType) -
      AWARD_DEFS.findIndex((d) => d.type === b.awardType);
  });

  return {
    rank: myIndex + 1,
    totalPoints: me.total_points,
    matchPoints: me.match_points,
    awardPoints: me.award_points,
    predictionsMade: me.predictions_made,
    correctResults: me.correct_results,
    exactScores: me.exact_scores,
    totalPlayers,
    bestMatchPoints,
    stageBreakdown,
    exactPredictions,
    correctPredictions,
    awardDetails,
  };
}

export async function setCelebrationActive(active: boolean): Promise<void> {
  const admin = createAdminClient();
  await admin.from("app_settings").upsert({
    key: CELEBRATION_KEY,
    value: active ? "true" : "false",
    updated_at: new Date().toISOString(),
  });
}
