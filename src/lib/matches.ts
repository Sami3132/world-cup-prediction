import { createClient } from "./supabase/server";
import type {
  MatchStatus,
  PenWinner,
  PredictionMode,
  PredictionResult,
  Stage,
} from "./supabase/types";

/** A user's prediction on a match, in client-friendly shape. */
export interface FeedPrediction {
  mode: PredictionMode;
  predictedResult: PredictionResult | null;
  predictedHome: number | null;
  predictedAway: number | null;
  predictedPenWinner: PenWinner | null;
  pointsEarned: number | null;
  resultCorrect: boolean | null;
  scoreExact: boolean | null;
}

/** A match plus the current user's prediction (if any), ready for the feed UI. */
export interface FeedMatch {
  id: string;
  homeTeam: string;
  homeCode: string;
  homeFlag: string;
  awayTeam: string;
  awayCode: string;
  awayFlag: string;
  kickoffUtc: string;
  stage: Stage;
  groupLabel: string | null;
  venue: string | null;
  city: string | null;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  homeScore90: number | null;
  awayScore90: number | null;
  homeScore120: number | null;
  awayScore120: number | null;
  wentToExtraTime: boolean;
  penaltyWinner: PenWinner | null;
  liveMinute: number | null;
  isSettled: boolean;
  prediction: FeedPrediction | null;
}

/**
 * Build the predict feed: every match ordered by kickoff, each annotated with the
 * current user's prediction. Uses the RLS server client — matches are public-read
 * and the predictions SELECT policy auto-scopes rows to the signed-in user.
 */
export async function getPredictFeed(): Promise<FeedMatch[]> {
  const supabase = await createClient();

  const [{ data: matches }, { data: predictions }] = await Promise.all([
    supabase.from("matches").select("*").order("kickoff_utc", { ascending: true }),
    supabase.from("predictions").select("*"),
  ]);

  const byMatch = new Map<string, FeedPrediction>();
  for (const p of predictions ?? []) {
    byMatch.set(p.match_id, {
      mode: p.mode,
      predictedResult: p.predicted_result,
      predictedHome: p.predicted_home,
      predictedAway: p.predicted_away,
      predictedPenWinner: p.predicted_pen_winner,
      pointsEarned: p.points_earned,
      resultCorrect: p.result_correct,
      scoreExact: p.score_exact,
    });
  }

  return (matches ?? []).map((m) => ({
    id: m.id,
    homeTeam: m.home_team,
    homeCode: m.home_code,
    homeFlag: m.home_flag,
    awayTeam: m.away_team,
    awayCode: m.away_code,
    awayFlag: m.away_flag,
    kickoffUtc: m.kickoff_utc,
    stage: m.stage,
    groupLabel: m.group_label,
    venue: m.venue,
    city: m.city,
    status: m.status,
    homeScore: m.home_score,
    awayScore: m.away_score,
    homeScore90: m.home_score_90,
    awayScore90: m.away_score_90,
    homeScore120: m.home_score_120,
    awayScore120: m.away_score_120,
    wentToExtraTime: m.went_to_extra_time,
    penaltyWinner: m.penalty_winner,
    liveMinute: m.live_minute,
    isSettled: m.is_settled,
    prediction: byMatch.get(m.id) ?? null,
  }));
}
