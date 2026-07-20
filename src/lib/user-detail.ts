import "server-only";
import { createAdminClient } from "./supabase/admin";
import { getProfileStats, type ProfileStats } from "./profile";
import { AWARD_DEFS } from "./awards";
import { getPlayerCountryCode } from "./players";
import type {
  AwardType,
  MatchStatus,
  PenWinner,
  PredictionMode,
  PredictionResult,
  Stage,
} from "./supabase/types";

/** One of a user's predictions on a match that has already kicked off. */
export interface UserPredictionDetail {
  matchId: string;
  homeTeam: string;
  homeCode: string;
  homeFlag: string;
  awayTeam: string;
  awayCode: string;
  awayFlag: string;
  kickoffUtc: string;
  stage: Stage;
  groupLabel: string | null;
  status: MatchStatus;
  /** Actual scoreline (current for live, final non-penalty for finished). */
  homeScore: number | null;
  awayScore: number | null;
  /** Knockout shootout winner of the match (null for group / decisive). */
  penaltyWinner: PenWinner | null;
  liveMinute: number | null;
  isSettled: boolean;
  // The user's pick.
  mode: PredictionMode;
  predictedResult: PredictionResult | null;
  predictedHome: number | null;
  predictedAway: number | null;
  predictedPenWinner: PenWinner | null;
  pointsEarned: number | null;
  resultCorrect: boolean | null;
  scoreExact: boolean | null;
}

/** One of a user's five tournament award picks. */
export interface UserAwardPick {
  type: AwardType;
  label: string;
  points: number;
  kind: "country" | "player";
  value: string;
  flagCode: string | null;
  /** Points actually earned after the award is settled (null until then). */
  pointsEarned: number | null;
  /** Whether the admin has settled this award. */
  isSettled: boolean;
}

/** Everything shown when you tap a user on a leaderboard. */
export interface UserDetail {
  userId: string;
  username: string;
  favoriteCountry: string;
  joinedAt: string | null;
  stats: ProfileStats;
  /** Predictions on matches that have kicked off (locked), newest kickoff first. */
  predictions: UserPredictionDetail[];
  /** Award picks — always public per product decision. */
  awards: UserAwardPick[];
}

/**
 * Full detail for another user, shown in the leaderboard tap-through sheet.
 *
 * Spoiler control: only predictions on matches that have already **kicked off**
 * are returned — picks on upcoming matches stay hidden so they can't be copied.
 * Award picks are always included. Reads go through the admin client because
 * other users' predictions aren't RLS-readable.
 *
 * Returns null if the user doesn't exist.
 */
export async function getUserDetail(
  targetUserId: string,
): Promise<UserDetail | null> {
  const admin = createAdminClient();

  const { data: user } = await admin
    .from("users")
    .select("id, username, favorite_country, created_at")
    .eq("id", targetUserId)
    .maybeSingle();

  if (!user) return null;

  const [stats, { data: matches }, { data: preds }, { data: awardRows }] =
    await Promise.all([
      getProfileStats(user.id),
      admin
        .from("matches")
        .select(
          "id, home_team, home_code, home_flag, away_team, away_code, away_flag, kickoff_utc, stage, group_label, status, home_score, away_score, home_score_90, away_score_90, penalty_winner, live_minute, is_settled",
        ),
      admin.from("predictions").select("*").eq("user_id", user.id),
      admin
        .from("award_predictions")
        .select("award_type, predicted_value, points_earned, is_settled")
        .eq("user_id", user.id),
    ]);

  const now = Date.now();
  const matchById = new Map((matches ?? []).map((m) => [m.id, m]));

  const predictions: UserPredictionDetail[] = [];
  for (const p of preds ?? []) {
    const m = matchById.get(p.match_id);
    if (!m) continue;
    // Locked = the match has kicked off. Hide everything still upcoming.
    if (new Date(m.kickoff_utc).getTime() > now) continue;

    const finished = m.status === "finished";
    predictions.push({
      matchId: m.id,
      homeTeam: m.home_team,
      homeCode: m.home_code,
      homeFlag: m.home_flag,
      awayTeam: m.away_team,
      awayCode: m.away_code,
      awayFlag: m.away_flag,
      kickoffUtc: m.kickoff_utc,
      stage: m.stage,
      groupLabel: m.group_label,
      status: m.status,
      // Finished: prefer the final non-penalty score (settle writes it to home_score).
      homeScore: finished ? m.home_score ?? m.home_score_90 : m.home_score,
      awayScore: finished ? m.away_score ?? m.away_score_90 : m.away_score,
      penaltyWinner: m.penalty_winner,
      liveMinute: m.live_minute,
      isSettled: m.is_settled ?? false,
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

  // Newest kickoff first.
  predictions.sort(
    (a, b) =>
      new Date(b.kickoffUtc).getTime() - new Date(a.kickoffUtc).getTime(),
  );

  const pickByType = new Map(
    (awardRows ?? []).map((r) => [r.award_type, r]),
  );
  const awards: UserAwardPick[] = [];
  for (const def of AWARD_DEFS) {
    const row = pickByType.get(def.type);
    if (!row) continue;
    awards.push({
      type: def.type,
      label: def.label,
      points: def.points,
      kind: def.kind,
      value: row.predicted_value,
      flagCode:
        def.kind === "country" ? row.predicted_value : getPlayerCountryCode(row.predicted_value),
      pointsEarned: row.points_earned ?? null,
      isSettled: row.is_settled ?? false,
    });
  }

  return {
    userId: user.id,
    username: user.username,
    favoriteCountry: user.favorite_country,
    joinedAt: user.created_at,
    stats,
    predictions,
    awards,
  };
}
