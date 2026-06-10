import type {
  AwardType,
  MatchStatus,
  PredictionMode,
  PredictionResult,
  Stage,
} from "@/lib/supabase/types";

/** Match row enriched with the current user's prediction (GET /api/matches). */
export interface MatchWithPrediction {
  id: string;
  api_id: number;
  home_team: string;
  home_code: string;
  home_flag: string;
  away_team: string;
  away_code: string;
  away_flag: string;
  kickoff_utc: string;
  stage: Stage;
  group_label: string | null;
  venue: string | null;
  city: string | null;
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  live_minute: number | null;
  is_settled: boolean;
  user_prediction: UserPrediction | null;
}

export interface UserPrediction {
  id: string;
  mode: PredictionMode;
  predicted_result: PredictionResult | null;
  predicted_home: number | null;
  predicted_away: number | null;
  points_earned: number | null;
}

/** A ranked leaderboard entry (GET /api/leaderboard). */
export interface LeaderboardEntry {
  rank: number;
  user: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    favorite_country: string;
  };
  total_points: number;
  match_points: number;
  award_points: number;
  predictions_made: number;
  correct_results: number;
  exact_scores: number;
}

/** Standard API envelope. */
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export type { AwardType, MatchStatus, PredictionMode, PredictionResult, Stage };
