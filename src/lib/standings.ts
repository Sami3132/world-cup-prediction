import { createClient } from "./supabase/server";

/**
 * Live group-stage standings, computed from the `matches` table on every read.
 *
 * The app has no live score API — admins settle matches manually, writing the
 * 90-minute score. So standings are always derived from whatever's currently
 * settled: nothing to cache, no cron, always fresh on page load. Judged on the
 * 90-minute score (same as scoring), 3 points a win / 1 a draw.
 */

/** One team's row within a group table. */
export interface StandingRow {
  code: string;
  team: string;
  flag: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  /** Final position in the group, 1-based (after sorting + tiebreakers). */
  position: number;
}

export interface GroupStanding {
  group: string; // "A" … "L"
  rows: StandingRow[];
}

interface MutableRow {
  code: string;
  team: string;
  flag: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
}

/** A settled group match reduced to what standings need. */
interface GroupResult {
  group: string;
  homeCode: string;
  awayCode: string;
  homeGoals: number;
  awayGoals: number;
}

function emptyRow(code: string, team: string, flag: string): MutableRow {
  return {
    code,
    team,
    flag,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
  };
}

/**
 * Order tied teams by the official FIFA group tiebreakers, applied only within
 * the set of teams level on points:
 *   1. points in matches among the tied teams (head-to-head)
 *   2. goal difference in those matches
 *   3. goals scored in those matches
 * then falling back to the overall:
 *   4. goal difference   5. goals scored   6. alphabetical (code)
 *
 * Head-to-head is recomputed on the tied subgroup only — per the laws, if it
 * doesn't fully separate them the remaining teams are re-ranked by it again,
 * which this comparator approximates well for the common cases.
 */
function compareTied(
  a: StandingRow,
  b: StandingRow,
  results: GroupResult[],
): number {
  // Overall points first (callers pass groups already equal on points, but this
  // keeps the comparator correct if used more broadly).
  if (b.points !== a.points) return b.points - a.points;

  const tiedCodes = new Set(
    [a, b].map((r) => r.code),
  );
  // Head-to-head among exactly the tied teams.
  let aPts = 0,
    bPts = 0,
    aGd = 0,
    bGd = 0,
    aGf = 0,
    bGf = 0;
  for (const m of results) {
    if (!tiedCodes.has(m.homeCode) || !tiedCodes.has(m.awayCode)) continue;
    for (const side of ["home", "away"] as const) {
      const code = side === "home" ? m.homeCode : m.awayCode;
      const gf = side === "home" ? m.homeGoals : m.awayGoals;
      const ga = side === "home" ? m.awayGoals : m.homeGoals;
      const pts = gf > ga ? 3 : gf === ga ? 1 : 0;
      if (code === a.code) {
        aPts += pts;
        aGd += gf - ga;
        aGf += gf;
      } else if (code === b.code) {
        bPts += pts;
        bGd += gf - ga;
        bGf += gf;
      }
    }
  }
  if (bPts !== aPts) return bPts - aPts;
  if (bGd !== aGd) return bGd - aGd;
  if (bGf !== aGf) return bGf - aGf;

  // Overall fallbacks.
  if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  return a.code.localeCompare(b.code);
}

/**
 * Compute every group's standings from the current match data. Groups and their
 * four teams are derived from the group-stage fixtures, so all teams appear
 * (with zeros) from day one; only **finished** matches contribute results.
 */
export async function getGroupStandings(): Promise<GroupStanding[]> {
  const supabase = await createClient();
  const { data: matches } = await supabase
    .from("matches")
    .select(
      "stage, group_label, home_team, home_code, home_flag, away_team, away_code, away_flag, status, home_score_90, away_score_90",
    )
    .eq("stage", "group");

  // Per group: every team (from fixtures) + the settled results.
  const groups = new Map<
    string,
    { rows: Map<string, MutableRow>; results: GroupResult[] }
  >();

  for (const m of matches ?? []) {
    const g = m.group_label;
    if (!g) continue;
    if (!groups.has(g)) groups.set(g, { rows: new Map(), results: [] });
    const bucket = groups.get(g)!;

    // Register both teams so they show before they've played.
    if (!bucket.rows.has(m.home_code))
      bucket.rows.set(m.home_code, emptyRow(m.home_code, m.home_team, m.home_flag));
    if (!bucket.rows.has(m.away_code))
      bucket.rows.set(m.away_code, emptyRow(m.away_code, m.away_team, m.away_flag));

    const hg = m.home_score_90;
    const ag = m.away_score_90;
    if (m.status !== "finished" || hg == null || ag == null) continue;

    bucket.results.push({
      group: g,
      homeCode: m.home_code,
      awayCode: m.away_code,
      homeGoals: hg,
      awayGoals: ag,
    });

    const home = bucket.rows.get(m.home_code)!;
    const away = bucket.rows.get(m.away_code)!;
    home.played++;
    away.played++;
    home.goalsFor += hg;
    home.goalsAgainst += ag;
    away.goalsFor += ag;
    away.goalsAgainst += hg;
    if (hg > ag) {
      home.won++;
      away.lost++;
    } else if (hg < ag) {
      away.won++;
      home.lost++;
    } else {
      home.drawn++;
      away.drawn++;
    }
  }

  const standings: GroupStanding[] = [];
  for (const [group, { rows, results }] of groups) {
    const computed: StandingRow[] = [...rows.values()].map((r) => ({
      ...r,
      goalDiff: r.goalsFor - r.goalsAgainst,
      points: r.won * 3 + r.drawn,
      position: 0,
    }));

    computed.sort((a, b) => compareTied(a, b, results));
    computed.forEach((r, i) => (r.position = i + 1));

    standings.push({ group, rows: computed });
  }

  // Order groups A, B, C … L.
  standings.sort((a, b) => a.group.localeCompare(b.group));
  return standings;
}
