import type { MatchStatus, Stage } from "./supabase/types";
import type { Database } from "./supabase/types";

// API-Football has two access routes with an IDENTICAL /v3 response schema:
//   • Direct (API-Sports): base https://v3.football.api-sports.io, header x-apisports-key
//   • RapidAPI:            base .../v3,                            headers x-rapidapi-key + host
// We prefer the direct route when APISPORTS_KEY is set (free 100/day, no card), else RapidAPI.
const APISPORTS_KEY = process.env.APISPORTS_KEY;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;

const USE_DIRECT = !!APISPORTS_KEY;

const BASE = USE_DIRECT
  ? "https://v3.football.api-sports.io"
  : "https://api-football-v1.p.rapidapi.com/v3";

const HEADERS: Record<string, string> = USE_DIRECT
  ? { "x-apisports-key": APISPORTS_KEY! }
  : {
      "X-RapidAPI-Key": RAPIDAPI_KEY ?? "",
      "X-RapidAPI-Host": "api-football-v1.p.rapidapi.com",
    };

// World Cup: league 1 (FIFA World Cup). Season is env-configurable so dev can use
// 2022 (accessible on the API-Sports Free plan) and prod can use 2026 (paid plan).
export const WC_LEAGUE_ID = 1;
export const WC_SEASON = Number(process.env.WC_SEASON ?? 2026);

export async function fetchAllFixtures() {
  const res = await fetch(
    `${BASE}/fixtures?league=${WC_LEAGUE_ID}&season=${WC_SEASON}`,
    { headers: HEADERS },
  );
  return res.json();
}

export async function fetchLiveFixtures() {
  const res = await fetch(
    `${BASE}/fixtures?league=${WC_LEAGUE_ID}&season=${WC_SEASON}&status=1H-HT-2H-ET-P`,
    { headers: HEADERS, next: { revalidate: 0 } },
  );
  return res.json();
}

export async function fetchFixtureById(apiId: number) {
  const res = await fetch(`${BASE}/fixtures?id=${apiId}`, { headers: HEADERS });
  return res.json();
}

// API-Football status codes:
//   TBD, NS                  → upcoming
//   1H, HT, 2H               → live
//   ET, BT, P, INT           → extra time / penalties (still live; score_90 stays at 90' value)
//   FT, AET, PEN, WO, AWD    → finished (use score.fulltime for the 90' score)

export function mapStatus(apiStatus: string): MatchStatus {
  if (["TBD", "NS"].includes(apiStatus)) return "upcoming";
  if (["FT", "AET", "PEN", "WO", "AWD"].includes(apiStatus)) return "finished";
  return "live";
}

export function mapRound(round: string): Stage {
  if (round.includes("Group Stage")) return "group";
  if (round.includes("Round of 32")) return "r32";
  if (round.includes("Round of 16")) return "r16";
  if (round.includes("Quarter-finals") || round.includes("Quarter Finals"))
    return "qf";
  if (round.includes("Semi-finals") || round.includes("Semi Finals"))
    return "sf";
  if (round.includes("3rd Place") || round.includes("Third Place"))
    return "third_place";
  if (
    round.includes("Final") &&
    !round.includes("Semi") &&
    !round.includes("Quarter") &&
    !round.includes("3rd")
  )
    return "final";
  return "group";
}

type MatchInsert = Database["public"]["Tables"]["matches"]["Insert"];

/** Map a raw API-Football fixture object to a matches-table insert row. */
export function mapFixtureToMatch(fixture: {
  fixture: {
    id: number;
    date: string;
    status: { short: string; elapsed: number | null };
    venue?: { name?: string | null; city?: string | null };
  };
  teams: {
    home: { name: string; code?: string | null; logo: string };
    away: { name: string; code?: string | null; logo: string };
  };
  goals: { home: number | null; away: number | null };
  score: { fulltime: { home: number | null; away: number | null } };
  league: { round: string };
}): MatchInsert {
  const f = fixture.fixture;
  const { home, away } = fixture.teams;
  const round = fixture.league.round;

  return {
    api_id: f.id,
    home_team: home.name,
    home_code: home.code ?? home.name.slice(0, 3).toUpperCase(),
    home_flag: home.logo,
    away_team: away.name,
    away_code: away.code ?? away.name.slice(0, 3).toUpperCase(),
    away_flag: away.logo,
    kickoff_utc: f.date,
    stage: mapRound(round),
    group_label: round.includes("Group")
      ? round.replace("Group Stage - Group ", "")
      : null,
    venue: f.venue?.name ?? null,
    city: f.venue?.city ?? null,
    status: mapStatus(f.status.short),
    home_score: fixture.goals.home,
    away_score: fixture.goals.away,
    home_score_90: fixture.score.fulltime.home,
    away_score_90: fixture.score.fulltime.away,
    live_minute: f.status.elapsed ?? null,
  };
}
