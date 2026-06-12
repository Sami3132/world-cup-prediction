import "server-only";
import { createAdminClient } from "./supabase/admin";
import { getLeaderboard } from "./leaderboard-read";

export interface ProfileStats {
  points: number;
  rank: number | null;
  predictionsMade: number;
  exactScores: number;
  correctResults: number;
}

/** A username may be changed at most once every 7 days. */
export const USERNAME_CHANGE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export interface UsernameChangeStatus {
  /** Whether the user may change their username right now. */
  canChange: boolean;
  /** When the next change becomes available (ISO), or null if available now. */
  availableAt: string | null;
}

/**
 * Whether a username change is allowed, given the last-changed timestamp.
 * A NULL timestamp means it has never been changed → the first change is free.
 */
export function usernameChangeStatus(
  usernameChangedAt: string | null,
  now: number = Date.now(),
): UsernameChangeStatus {
  if (!usernameChangedAt) return { canChange: true, availableAt: null };
  const nextAt = new Date(usernameChangedAt).getTime() + USERNAME_CHANGE_COOLDOWN_MS;
  if (now >= nextAt) return { canChange: true, availableAt: null };
  return { canChange: false, availableAt: new Date(nextAt).toISOString() };
}

/**
 * A user's headline stats for their profile. Rank + points + counts come from the
 * live leaderboard aggregation; correct-results is summed from settled predictions.
 */
export async function getProfileStats(userId: string): Promise<ProfileStats> {
  const admin = createAdminClient();
  const [board, { data: preds }] = await Promise.all([
    getLeaderboard({ viewerUserId: userId, limit: 1 }),
    admin
      .from("predictions")
      .select("result_correct")
      .eq("user_id", userId)
      .not("points_earned", "is", null),
  ]);

  const v = board.viewer;
  return {
    points: v?.totalPoints ?? 0,
    rank: v?.rank ?? null,
    predictionsMade: v?.predictionsMade ?? 0,
    exactScores: v?.exactScores ?? 0,
    correctResults: (preds ?? []).filter((p) => p.result_correct).length,
  };
}
