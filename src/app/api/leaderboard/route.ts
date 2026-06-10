import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getLeaderboard,
  type LeaderboardStage,
} from "@/lib/leaderboard-read";

const STAGES: LeaderboardStage[] = [
  "all",
  "group",
  "r32",
  "r16",
  "qf",
  "sf",
  "final",
];

/** GET /api/leaderboard?stage=&limit=&offset= — ranked board + the viewer's rank. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const stageParam = sp.get("stage");
  const stage: LeaderboardStage =
    stageParam && STAGES.includes(stageParam as LeaderboardStage)
      ? (stageParam as LeaderboardStage)
      : "all";
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 50));
  const offset = Math.max(0, Number(sp.get("offset")) || 0);

  const page = await getLeaderboard({
    viewerUserId: user.id,
    stage,
    limit,
    offset,
  });
  return NextResponse.json(page);
}
