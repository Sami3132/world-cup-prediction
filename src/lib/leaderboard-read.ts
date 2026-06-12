import "server-only";
import { createAdminClient } from "./supabase/admin";

/** Leaderboard stage filter. "final" includes the third-place match. */
export type LeaderboardStage =
  | "all"
  | "group"
  | "r32"
  | "r16"
  | "qf"
  | "sf"
  | "final";

const STAGE_GROUPS: Record<Exclude<LeaderboardStage, "all">, string[]> = {
  group: ["group"],
  r32: ["r32"],
  r16: ["r16"],
  qf: ["qf"],
  sf: ["sf"],
  final: ["final", "third_place"],
};

export interface LeaderboardRow {
  rank: number;
  userId: string;
  username: string;
  favoriteCountry: string;
  totalPoints: number;
  predictionsMade: number;
  exactScores: number;
  isViewer: boolean;
}

export interface LeaderboardPage {
  rows: LeaderboardRow[];
  totalCount: number;
  viewer: LeaderboardRow | null;
}

interface GetLeaderboardOpts {
  viewerUserId: string;
  stage?: LeaderboardStage;
  limit?: number;
  offset?: number;
}

/**
 * Ranked leaderboard, computed live from predictions (admin client — predictions
 * across all users aren't RLS-readable). Every user appears (0 points by default),
 * so the board is populated from day one. `stage` restricts to one round's matches.
 *
 * Aggregation is O(users + predictions) — fine at MVP scale (see PROJECT_SUMMARY §12).
 */
export async function getLeaderboard({
  viewerUserId,
  stage = "all",
  limit = 50,
  offset = 0,
}: GetLeaderboardOpts): Promise<LeaderboardPage> {
  const admin = createAdminClient();

  const [{ data: users }, { data: matches }, { data: preds }] =
    await Promise.all([
      admin.from("users").select("id, username, favorite_country"),
      admin.from("matches").select("id, stage"),
      admin
        .from("predictions")
        .select("user_id, match_id, points_earned, score_exact"),
    ]);

  // Which match ids count for this filter.
  const allowStages = stage === "all" ? null : STAGE_GROUPS[stage];
  const stageById = new Map((matches ?? []).map((m) => [m.id, m.stage]));
  const matchAllowed = (matchId: string) => {
    if (!allowStages) return true;
    const s = stageById.get(matchId);
    return s != null && allowStages.includes(s);
  };

  // Aggregate per user.
  interface Agg { points: number; made: number; exact: number }
  const agg = new Map<string, Agg>();
  for (const p of preds ?? []) {
    if (!matchAllowed(p.match_id)) continue;
    const a = agg.get(p.user_id) ?? { points: 0, made: 0, exact: 0 };
    a.points += p.points_earned ?? 0;
    a.made += 1;
    if (p.score_exact) a.exact += 1;
    agg.set(p.user_id, a);
  }

  const ranked = (users ?? [])
    .map((u) => {
      const a = agg.get(u.id) ?? { points: 0, made: 0, exact: 0 };
      return {
        userId: u.id,
        username: u.username,
        favoriteCountry: u.favorite_country,
        totalPoints: Math.round(a.points * 10) / 10,
        predictionsMade: a.made,
        exactScores: a.exact,
        isViewer: u.id === viewerUserId,
      };
    })
    .sort(
      (x, y) =>
        y.totalPoints - x.totalPoints ||
        x.username.localeCompare(y.username),
    )
    .map((r, i) => ({ ...r, rank: i + 1 }));

  const viewer = ranked.find((r) => r.isViewer) ?? null;
  return {
    rows: ranked.slice(offset, offset + limit),
    totalCount: ranked.length,
    viewer,
  };
}

/**
 * Group-scoped leaderboard — same as global but filtered to group members only.
 */
export async function getGroupLeaderboard({
  memberIds,
  viewerUserId,
  stage = "all",
  limit = 50,
  offset = 0,
}: {
  memberIds: string[];
  viewerUserId: string;
  stage?: LeaderboardStage;
  limit?: number;
  offset?: number;
}): Promise<LeaderboardPage> {
  const admin = createAdminClient();

  const memberIdSet = new Set(memberIds);

  const [{ data: users }, { data: matches }, { data: preds }] =
    await Promise.all([
      admin.from("users").select("id, username, favorite_country"),
      admin.from("matches").select("id, stage"),
      admin
        .from("predictions")
        .select("user_id, match_id, points_earned, score_exact"),
    ]);

  // Filter users to group members only
  const groupUsers = (users ?? []).filter((u) => memberIdSet.has(u.id));

  // Which match ids count for this filter.
  const allowStages = stage === "all" ? null : STAGE_GROUPS[stage];
  const stageById = new Map((matches ?? []).map((m) => [m.id, m.stage]));
  const matchAllowed = (matchId: string) => {
    if (!allowStages) return true;
    const s = stageById.get(matchId);
    return s != null && allowStages.includes(s);
  };

  // Aggregate per user
  interface Agg { points: number; made: number; exact: number }
  const agg = new Map<string, Agg>();
  for (const p of preds ?? []) {
    if (!memberIdSet.has(p.user_id) || !matchAllowed(p.match_id)) continue;
    const a = agg.get(p.user_id) ?? { points: 0, made: 0, exact: 0 };
    a.points += p.points_earned ?? 0;
    a.made += 1;
    if (p.score_exact) a.exact += 1;
    agg.set(p.user_id, a);
  }

  const ranked = groupUsers
    .map((u) => {
      const a = agg.get(u.id) ?? { points: 0, made: 0, exact: 0 };
      return {
        userId: u.id,
        username: u.username,
        favoriteCountry: u.favorite_country,
        totalPoints: Math.round(a.points * 10) / 10,
        predictionsMade: a.made,
        exactScores: a.exact,
        isViewer: u.id === viewerUserId,
      };
    })
    .sort(
      (x, y) =>
        y.totalPoints - x.totalPoints ||
        x.username.localeCompare(y.username),
    )
    .map((r, i) => ({ ...r, rank: i + 1 }));

  const viewer = ranked.find((r) => r.isViewer) ?? null;
  return {
    rows: ranked.slice(offset, offset + limit),
    totalCount: ranked.length,
    viewer,
  };
}
