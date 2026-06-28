import { createClient } from "./supabase/server";
import { TBD_CODE } from "./utils";
import type { MatchStatus, PenWinner, Stage } from "./supabase/types";

/**
 * Knockout bracket model for the Tables page.
 *
 * The `matches` table has no bracket-linking columns, so the tree adjacency is
 * defined here. The 2026 World Cup runs a *fixed* bracket (no redraws). R32 rows
 * carry their real FIFA match numbers (73–88) but the published bracket pairs
 * them in a non-consecutive order (e.g. M73 meets M75, M74 meets M77), captured
 * by R32_ORDER + PAIRINGS below. The R16–Final slots (89–104) are our own
 * placeholder keys numbered top→bottom of the tree: R16 89–96, QF 97–100,
 * SF 101–102, third place 103, final 104.
 *
 * Only the Round of 32 is seeded with real teams today; later rounds are filled
 * in two ways: (1) by overlaying any real later-round row whose `api_id` matches
 * the slot, and (2) by propagating winners of *settled* matches into their child
 * slot, so the tree fills progressively as results come in.
 */

/** Match number of the third-place play-off (losers of the two semi-finals). */
const THIRD_PLACE_NO = 103;
/** Match number of the final. */
const FINAL_NO = 104;

/**
 * [parent, homeFeeder, awayFeeder] — the winners of `homeFeeder`/`awayFeeder`
 * advance into the home/away sides of `parent`. Ordered round by round so a
 * single forward pass propagates results correctly. The R16 feeders follow the
 * official (non-consecutive) 2026 bracket; QF onward are adjacent winners.
 */
const PAIRINGS: ReadonlyArray<readonly [number, number, number]> = [
  // Round of 16 ← Round of 32 (published pairings, top → bottom)
  [89, 74, 77], [90, 73, 75], [91, 83, 84], [92, 81, 82],
  [93, 76, 78], [94, 79, 80], [95, 86, 88], [96, 85, 87],
  // Quarter-finals ← Round of 16
  [97, 89, 90], [98, 91, 92], [99, 93, 94], [100, 95, 96],
  // Semi-finals ← Quarter-finals
  [101, 97, 98], [102, 99, 100],
  // Final ← Semi-finals (winners)
  [FINAL_NO, 101, 102],
];

/** R32 leaf order, top → bottom of the tree (FIFA match numbers). */
const R32_ORDER = [74, 77, 73, 75, 83, 84, 81, 82, 76, 78, 79, 80, 86, 88, 85, 87];

/** Range helper (inclusive). */
const range = (lo: number, hi: number): number[] =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** Columns of the tree, left → right. The third-place node is rendered apart. */
export const BRACKET_ROUNDS: ReadonlyArray<{ stage: Stage; matchNos: number[] }> = [
  { stage: "r32", matchNos: R32_ORDER },
  { stage: "r16", matchNos: range(89, 96) },
  { stage: "qf", matchNos: range(97, 100) },
  { stage: "sf", matchNos: [101, 102] },
  { stage: "final", matchNos: [FINAL_NO] },
];

/** Stage each match number belongs to. */
function stageOf(matchNo: number): Stage {
  if (matchNo <= 88) return "r32";
  if (matchNo <= 96) return "r16";
  if (matchNo <= 100) return "qf";
  if (matchNo <= 102) return "sf";
  if (matchNo === THIRD_PLACE_NO) return "third_place";
  return "final";
}

export interface BracketTeam {
  code: string;
  name: string;
  flag: string;
}

export interface BracketNode {
  matchNo: number;
  stage: Stage;
  home: BracketTeam | null;
  away: BracketTeam | null;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  /** Which side won (decisive score or penalties); null if not finished. */
  winnerSide: "home" | "away" | null;
  penaltyWinner: PenWinner | null;
}

export interface Bracket {
  rounds: { stage: Stage; nodes: BracketNode[] }[];
  thirdPlace: BracketNode;
}

/** Highest match number of the base knockout round (R32). Deeper slots are derived. */
const BASE_ROUND_MAX = 88;

/** Columns selected from a knockout `matches` row, for both reading and resolving. */
export const KNOCKOUT_SELECT =
  "api_id, status, home_team, home_code, home_flag, away_team, away_code, away_flag, home_score, away_score, penalty_winner";

/** Minimal shape of a knockout `matches` row we read. */
export interface KnockoutRow {
  api_id: number;
  status: MatchStatus;
  home_team: string;
  home_code: string;
  home_flag: string;
  away_team: string;
  away_code: string;
  away_flag: string;
  home_score: number | null;
  away_score: number | null;
  penalty_winner: PenWinner | null;
}

function emptyNode(matchNo: number): BracketNode {
  return {
    matchNo,
    stage: stageOf(matchNo),
    home: null,
    away: null,
    homeScore: null,
    awayScore: null,
    status: "upcoming",
    winnerSide: null,
    penaltyWinner: null,
  };
}

/** Resolve the winning side of a finished node (decisive score, else penalties). */
function decideWinner(n: BracketNode): "home" | "away" | null {
  if (n.status !== "finished" || n.homeScore == null || n.awayScore == null) {
    return null;
  }
  if (n.homeScore > n.awayScore) return "home";
  if (n.awayScore > n.homeScore) return "away";
  return n.penaltyWinner; // level → shootout decides
}

/** Winner/loser teams of a finished node, or null if undecided/incomplete. */
function winnerLoser(
  n: BracketNode,
): { winner: BracketTeam; loser: BracketTeam } | null {
  const side = decideWinner(n);
  if (!side || !n.home || !n.away) return null;
  return side === "home"
    ? { winner: n.home, loser: n.away }
    : { winner: n.away, loser: n.home };
}

/** Fill one side of a parent slot from a feeder, without overwriting a real team. */
function applyFeeder(
  parent: BracketNode | undefined,
  side: "home" | "away",
  feeder: BracketNode | undefined,
  takeLoser: boolean,
): void {
  if (!parent || !feeder || parent[side]) return;
  const wl = winnerLoser(feeder);
  if (!wl) return;
  parent[side] = takeLoser ? wl.loser : wl.winner;
}

/** A team from a row side, or null when the side is still a TBD placeholder. */
function teamOrNull(
  code: string,
  name: string,
  flag: string,
): BracketTeam | null {
  return code === TBD_CODE || code === "" ? null : { code, name, flag };
}

/**
 * Build every bracket slot from current match data. The base round (R32) takes
 * its teams straight from the real rows; **deeper slots derive their teams from
 * their feeders' results, never from their own stored teams** — so corrections
 * cascade and a slot reverts to TBD if a feeder is un-settled. Scores/status of
 * every slot come from its own row.
 */
function buildNodes(rows: KnockoutRow[]): Map<number, BracketNode> {
  const nodes = new Map<number, BracketNode>();
  for (const round of BRACKET_ROUNDS) {
    for (const no of round.matchNos) nodes.set(no, emptyNode(no));
  }
  nodes.set(THIRD_PLACE_NO, emptyNode(THIRD_PLACE_NO));

  for (const row of rows) {
    const node = nodes.get(row.api_id);
    if (!node) continue;
    node.homeScore = row.home_score;
    node.awayScore = row.away_score;
    node.status = row.status;
    node.penaltyWinner = row.penalty_winner;
    // Only the base round seeds its teams directly; deeper rounds are derived.
    if (node.matchNo <= BASE_ROUND_MAX) {
      node.home = teamOrNull(row.home_code, row.home_team, row.home_flag);
      node.away = teamOrNull(row.away_code, row.away_team, row.away_flag);
    }
  }

  // Forward pass: settled winners advance; semi-final losers feed third place.
  for (const [parent, hf, af] of PAIRINGS) {
    applyFeeder(nodes.get(parent), "home", nodes.get(hf), false);
    applyFeeder(nodes.get(parent), "away", nodes.get(af), false);
  }
  applyFeeder(nodes.get(THIRD_PLACE_NO), "home", nodes.get(101), true);
  applyFeeder(nodes.get(THIRD_PLACE_NO), "away", nodes.get(102), true);

  // Stamp the winning side for finished nodes (after teams are resolved).
  for (const node of nodes.values()) node.winnerSide = decideWinner(node);

  return nodes;
}

/**
 * Resolve each knockout slot's home/away team from current match data. Returns a
 * map keyed by FIFA match number; a side is null when its team isn't decided yet.
 * Shared by the bracket view and the settle-time propagation (single source of
 * truth for advancement).
 */
export function resolveBracketTeams(
  rows: KnockoutRow[],
): Map<number, { home: BracketTeam | null; away: BracketTeam | null }> {
  const nodes = buildNodes(rows);
  const out = new Map<number, { home: BracketTeam | null; away: BracketTeam | null }>();
  for (const [no, n] of nodes) out.set(no, { home: n.home, away: n.away });
  return out;
}

/** Build the knockout bracket for display from current match data. */
export async function getBracket(): Promise<Bracket> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("matches")
    .select(KNOCKOUT_SELECT)
    .neq("stage", "group");

  const nodes = buildNodes((data ?? []) as KnockoutRow[]);

  return {
    rounds: BRACKET_ROUNDS.map((r) => ({
      stage: r.stage,
      nodes: r.matchNos.map((no) => nodes.get(no)!),
    })),
    thirdPlace: nodes.get(THIRD_PLACE_NO)!,
  };
}
