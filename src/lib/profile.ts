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
