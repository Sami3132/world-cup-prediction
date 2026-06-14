import { NextResponse, type NextRequest } from "next/server";
import { getLeaderboard } from "@/lib/leaderboard-read";

/**
 * GET /api/leaderboard/top?limit=3 — public top-N rows for the landing-page peek.
 * No auth: it exposes only public leaderboard data (username, country, points).
 */
export async function GET(request: NextRequest) {
  const limit = Math.min(
    10,
    Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 3),
  );
  const page = await getLeaderboard({ viewerUserId: "", limit, offset: 0 });
  return NextResponse.json({
    rows: page.rows.map((r) => ({
      rank: r.rank,
      username: r.username,
      favoriteCountry: r.favoriteCountry,
      totalPoints: r.totalPoints,
    })),
  });
}
