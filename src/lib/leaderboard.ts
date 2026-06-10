import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/types";

type Admin = SupabaseClient<Database>;

/**
 * Rebuild leaderboard_cache for all users. Called after any match settles.
 * O(users) queries — fine for MVP scale (see PROJECT_SUMMARY §12).
 */
export async function rebuildLeaderboardCache(supabaseAdmin: Admin) {
  const { data: users } = await supabaseAdmin.from("users").select("id");

  for (const user of users ?? []) {
    const { data: preds } = await supabaseAdmin
      .from("predictions")
      .select("points_earned, result_correct, score_exact")
      .eq("user_id", user.id)
      .not("points_earned", "is", null);

    const { data: awards } = await supabaseAdmin
      .from("award_predictions")
      .select("points_earned")
      .eq("user_id", user.id);

    const matchPoints =
      preds?.reduce((s, p) => s + (p.points_earned ?? 0), 0) ?? 0;
    const awardPoints =
      awards?.reduce((s, a) => s + (a.points_earned ?? 0), 0) ?? 0;

    await supabaseAdmin.from("leaderboard_cache").upsert({
      user_id: user.id,
      total_points: matchPoints + awardPoints,
      match_points: matchPoints,
      award_points: awardPoints,
      predictions_made: preds?.length ?? 0,
      correct_results: preds?.filter((p) => p.result_correct).length ?? 0,
      exact_scores: preds?.filter((p) => p.score_exact).length ?? 0,
      last_updated: new Date().toISOString(),
    });
  }
}
