import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGroupForViewer } from "@/lib/groups";
import {
  getGroupLeaderboard,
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

/**
 * GET /api/groups/[slug]/leaderboard?stage=&limit=&offset=
 * Ranked board filtered to the group's members, plus the viewer's rank.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Reuses the detail read so visibility (private + not a member) is enforced.
  const group = await getGroupForViewer(slug, user.id);
  if (!group) {
    return NextResponse.json({ error: "Group not found" }, { status: 404 });
  }

  const sp = request.nextUrl.searchParams;
  const stageParam = sp.get("stage");
  const stage: LeaderboardStage =
    stageParam && STAGES.includes(stageParam as LeaderboardStage)
      ? (stageParam as LeaderboardStage)
      : "all";
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 50));
  const offset = Math.max(0, Number(sp.get("offset")) || 0);

  const page = await getGroupLeaderboard({
    memberIds: group.members.map((m) => m.userId),
    viewerUserId: user.id,
    stage,
    limit,
    offset,
  });
  return NextResponse.json(page);
}
