import "server-only";
import { createAdminClient } from "./supabase/admin";

/**
 * Fetch every row of a query, paging past PostgREST's per-request cap (1000 rows
 * by default). A single unpaginated `.select()` silently truncates at the cap —
 * which quietly corrupts full-table aggregates (e.g. the leaderboard) once a
 * table grows beyond it. Pages in chunks of 1000 until a short page is returned.
 */
async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null }>,
): Promise<T[]> {
  const SIZE = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += SIZE) {
    const { data } = await page(from, from + SIZE - 1);
    if (!data || data.length === 0) break;
    rows.push(...data);
    if (data.length < SIZE) break;
  }
  return rows;
}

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

/**
 * How a user's rank changed since the last result was settled. "none" (a neutral
 * dash in the UI) covers: no baseline yet, a 0-point user, or a genuinely
 * unchanged rank — see computeMovement.
 */
export interface RankMovement {
  dir: "up" | "down" | "none";
  /** Absolute number of places moved; 0 when dir is "none". */
  places: number;
}

const NEUTRAL: RankMovement = { dir: "none", places: 0 };

/**
 * Diff a user's current rank against their snapshot. Up = climbed (lower number).
 * 0-point users and users without a baseline always read neutral, so a new
 * sign-up or an alphabetical reshuffle among 0-point ties never shows an arrow.
 */
function computeMovement(
  totalPoints: number,
  currentRank: number,
  previousRank: number | null | undefined,
): RankMovement {
  if (totalPoints <= 0 || previousRank == null) return NEUTRAL;
  const delta = previousRank - currentRank;
  if (delta > 0) return { dir: "up", places: delta };
  if (delta < 0) return { dir: "down", places: -delta };
  return NEUTRAL;
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  username: string;
  favoriteCountry: string;
  totalPoints: number;
  predictionsMade: number;
  exactScores: number;
  isViewer: boolean;
  /** Mover indicator vs the pre-settle snapshot. Always "none" off the all-time board. */
  movement: RankMovement;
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
 * Leaderboard ordering, shared by every board + the mover-arrow baseline so they
 * never disagree: most points first; ties broken by more exact scores, then by
 * fewer predictions made (reward efficiency), then username for a stable order.
 */
interface Rankable {
  totalPoints: number;
  exactScores: number;
  predictionsMade: number;
  username: string;
}
function byRank(x: Rankable, y: Rankable): number {
  return (
    y.totalPoints - x.totalPoints ||
    y.exactScores - x.exactScores ||
    x.predictionsMade - y.predictionsMade ||
    x.username.localeCompare(y.username)
  );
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

  // Paginated reads — these full-table scans must not hit the 1000-row cap, or
  // totals silently drop predictions and the leaderboard goes stale.
  const [users, matches, preds, awardPreds] = await Promise.all([
    fetchAll((from, to) =>
      admin.from("users").select("id, username, favorite_country").range(from, to),
    ),
    fetchAll((from, to) =>
      admin.from("matches").select("id, stage").range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("predictions")
        .select("user_id, match_id, points_earned, score_exact")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("award_predictions")
        .select("user_id, points_earned")
        .range(from, to),
    ),
  ]);

  // Award points per user (only included in the all-time board, not stage filters).
  const awardPointsByUser = new Map<string, number>();
  if (stage === "all") {
    for (const a of awardPreds) {
      awardPointsByUser.set(
        a.user_id,
        (awardPointsByUser.get(a.user_id) ?? 0) + (a.points_earned ?? 0),
      );
    }
  }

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
      const awardPts = awardPointsByUser.get(u.id) ?? 0;
      return {
        userId: u.id,
        username: u.username,
        favoriteCountry: u.favorite_country,
        totalPoints: Math.round((a.points + awardPts) * 10) / 10,
        predictionsMade: a.made,
        exactScores: a.exact,
        isViewer: u.id === viewerUserId,
      };
    })
    .sort(byRank)
    .map((r, i) => ({ ...r, rank: i + 1 }));

  // Mover arrows only on the all-time board (per product decision). Diff current
  // ranks against the pre-settle snapshot held in leaderboard_cache.previous_rank.
  let prevByUser = new Map<string, number | null>();
  if (stage === "all") {
    const cacheRows = await fetchAll<{ user_id: string; previous_rank: number | null }>(
      (from, to) =>
        admin
          .from("leaderboard_cache")
          .select("user_id, previous_rank")
          .range(from, to),
    );
    prevByUser = new Map(cacheRows.map((c) => [c.user_id, c.previous_rank]));
  }

  const withMovement: LeaderboardRow[] = ranked.map((r) => ({
    ...r,
    movement:
      stage === "all"
        ? computeMovement(r.totalPoints, r.rank, prevByUser.get(r.userId))
        : NEUTRAL,
  }));

  const viewer = withMovement.find((r) => r.isViewer) ?? null;
  return {
    rows: withMovement.slice(offset, offset + limit),
    totalCount: withMovement.length,
    viewer,
  };
}

/**
 * Every user's current all-time rank (userId → rank). Used to snapshot ranks
 * just before a match settles, so the board can show how that result moved
 * people. Uses the same ordering as getLeaderboard (byRank) so the baseline and
 * the live board never disagree on ties.
 */
export async function getAllTimeRanks(): Promise<Map<string, number>> {
  const admin = createAdminClient();

  const [users, preds, awardPreds] = await Promise.all([
    fetchAll((from, to) =>
      admin.from("users").select("id, username").range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("predictions")
        .select("user_id, points_earned, score_exact")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("award_predictions")
        .select("user_id, points_earned")
        .range(from, to),
    ),
  ]);

  interface Agg { points: number; made: number; exact: number }
  const agg = new Map<string, Agg>();
  for (const p of preds) {
    const a = agg.get(p.user_id) ?? { points: 0, made: 0, exact: 0 };
    a.points += p.points_earned ?? 0;
    a.made += 1;
    if (p.score_exact) a.exact += 1;
    agg.set(p.user_id, a);
  }

  const awardPointsByUser = new Map<string, number>();
  for (const a of awardPreds) {
    awardPointsByUser.set(
      a.user_id,
      (awardPointsByUser.get(a.user_id) ?? 0) + (a.points_earned ?? 0),
    );
  }

  const ranks = new Map<string, number>();
  users
    .map((u) => {
      const a = agg.get(u.id) ?? { points: 0, made: 0, exact: 0 };
      const awardPts = awardPointsByUser.get(u.id) ?? 0;
      return {
        userId: u.id,
        username: u.username,
        totalPoints: Math.round((a.points + awardPts) * 10) / 10,
        predictionsMade: a.made,
        exactScores: a.exact,
      };
    })
    .sort(byRank)
    .forEach((r, i) => ranks.set(r.userId, i + 1));

  return ranks;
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

  // Paginated reads — avoid the 1000-row cap (see getLeaderboard / fetchAll).
  const [users, matches, preds, awardPreds] = await Promise.all([
    fetchAll((from, to) =>
      admin.from("users").select("id, username, favorite_country").range(from, to),
    ),
    fetchAll((from, to) =>
      admin.from("matches").select("id, stage").range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("predictions")
        .select("user_id, match_id, points_earned, score_exact")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      admin
        .from("award_predictions")
        .select("user_id, points_earned")
        .range(from, to),
    ),
  ]);

  // Award points per user (all-time board only).
  const awardPointsByUser = new Map<string, number>();
  if (stage === "all") {
    for (const a of awardPreds) {
      if (!memberIdSet.has(a.user_id)) continue;
      awardPointsByUser.set(
        a.user_id,
        (awardPointsByUser.get(a.user_id) ?? 0) + (a.points_earned ?? 0),
      );
    }
  }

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

  const ranked: LeaderboardRow[] = groupUsers
    .map((u) => {
      const a = agg.get(u.id) ?? { points: 0, made: 0, exact: 0 };
      const awardPts = awardPointsByUser.get(u.id) ?? 0;
      return {
        userId: u.id,
        username: u.username,
        favoriteCountry: u.favorite_country,
        totalPoints: Math.round((a.points + awardPts) * 10) / 10,
        predictionsMade: a.made,
        exactScores: a.exact,
        isViewer: u.id === viewerUserId,
        movement: NEUTRAL,
      };
    })
    .sort(byRank)
    .map((r, i) => ({ ...r, rank: i + 1 }));

  const viewer = ranked.find((r) => r.isViewer) ?? null;
  return {
    rows: ranked.slice(offset, offset + limit),
    totalCount: ranked.length,
    viewer,
  };
}
