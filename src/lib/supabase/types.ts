/**
 * Database types for Supabase.
 *
 * Hand-authored to match supabase/migrations/0001_init.sql so the app is type-safe
 * before a live project exists. Once a Supabase project is connected, regenerate with:
 *   npx supabase gen types typescript --project-id <id> > src/lib/supabase/types.ts
 */

export type Stage =
  | "group"
  | "r32"
  | "r16"
  | "qf"
  | "sf"
  | "third_place"
  | "final";

export type MatchStatus = "upcoming" | "live" | "finished";
export type PredictionMode = "quick" | "score";
export type PredictionResult = "home" | "draw" | "away";
/** Side that won a knockout penalty shootout (matches) / the user's shootout pick (predictions). */
export type PenWinner = "home" | "away";
export type AwardType =
  | "winner"
  | "best_player"
  | "golden_boot"
  | "top_assist"
  | "golden_glove"
  | "best_young";

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          auth_id: string | null;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          favorite_country: string;
          username_changed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          auth_id?: string | null;
          username: string;
          display_name?: string | null;
          avatar_url?: string | null;
          favorite_country: string;
          username_changed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
        Relationships: [];
      };
      matches: {
        Row: {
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
          home_score_90: number | null;
          away_score_90: number | null;
          home_score_120: number | null;
          away_score_120: number | null;
          went_to_extra_time: boolean;
          penalty_winner: PenWinner | null;
          live_minute: number | null;
          is_settled: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          api_id: number;
          home_team: string;
          home_code: string;
          home_flag: string;
          away_team: string;
          away_code: string;
          away_flag: string;
          kickoff_utc: string;
          stage: Stage;
          group_label?: string | null;
          venue?: string | null;
          city?: string | null;
          status?: MatchStatus;
          home_score?: number | null;
          away_score?: number | null;
          home_score_90?: number | null;
          away_score_90?: number | null;
          home_score_120?: number | null;
          away_score_120?: number | null;
          went_to_extra_time?: boolean;
          penalty_winner?: PenWinner | null;
          live_minute?: number | null;
          is_settled?: boolean;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["matches"]["Insert"]>;
        Relationships: [];
      };
      predictions: {
        Row: {
          id: string;
          user_id: string;
          match_id: string;
          mode: PredictionMode;
          predicted_result: PredictionResult | null;
          predicted_home: number | null;
          predicted_away: number | null;
          predicted_pen_winner: PenWinner | null;
          points_earned: number | null;
          result_correct: boolean | null;
          score_exact: boolean | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          match_id: string;
          mode: PredictionMode;
          predicted_result?: PredictionResult | null;
          predicted_home?: number | null;
          predicted_away?: number | null;
          predicted_pen_winner?: PenWinner | null;
          points_earned?: number | null;
          result_correct?: boolean | null;
          score_exact?: boolean | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["predictions"]["Insert"]>;
        Relationships: [];
      };
      award_predictions: {
        Row: {
          id: string;
          user_id: string;
          award_type: AwardType;
          predicted_value: string;
          points_earned: number;
          is_settled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          award_type: AwardType;
          predicted_value: string;
          points_earned?: number;
          is_settled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["award_predictions"]["Insert"]
        >;
        Relationships: [];
      };
      groups: {
        Row: {
          id: string;
          name: string;
          slug: string;
          invite_code: string;
          admin_id: string;
          is_public: boolean;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          invite_code?: string;
          admin_id: string;
          is_public?: boolean;
          description?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["groups"]["Insert"]>;
        Relationships: [];
      };
      group_members: {
        Row: {
          id: string;
          group_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["group_members"]["Insert"]
        >;
        Relationships: [];
      };
      leaderboard_cache: {
        Row: {
          user_id: string;
          total_points: number;
          match_points: number;
          award_points: number;
          predictions_made: number;
          correct_results: number;
          exact_scores: number;
          last_updated: string;
          previous_rank: number | null;
        };
        Insert: {
          user_id: string;
          total_points?: number;
          match_points?: number;
          award_points?: number;
          predictions_made?: number;
          correct_results?: number;
          exact_scores?: number;
          last_updated?: string;
          previous_rank?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["leaderboard_cache"]["Insert"]
        >;
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          value: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["app_settings"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_app_user_id: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

/** Convenience row aliases. */
export type UserRow = Database["public"]["Tables"]["users"]["Row"];
export type MatchRow = Database["public"]["Tables"]["matches"]["Row"];
export type PredictionRow = Database["public"]["Tables"]["predictions"]["Row"];
export type AwardPredictionRow =
  Database["public"]["Tables"]["award_predictions"]["Row"];
export type GroupRow = Database["public"]["Tables"]["groups"]["Row"];
export type GroupMemberRow =
  Database["public"]["Tables"]["group_members"]["Row"];
export type LeaderboardCacheRow =
  Database["public"]["Tables"]["leaderboard_cache"]["Row"];
