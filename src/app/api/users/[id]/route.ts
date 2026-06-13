import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserDetail } from "@/lib/user-detail";

/** GET /api/users/[id] — full profile detail for the leaderboard tap-through sheet. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { id } = await params;
  const detail = await getUserDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(detail);
}
