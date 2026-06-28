import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { upsertAward, AWARD_DEFS } from "@/lib/awards";

// Derive valid award types from the single source of truth so adding an award
// (e.g. best_player) can't silently fail validation here.
const AWARD_TYPES = AWARD_DEFS.map((d) => d.type) as [string, ...string[]];

const bodySchema = z.object({
  award_type: z.enum(AWARD_TYPES),
  predicted_value: z.string().trim().min(1).max(80),
});

/** POST /api/awards — create or replace one of the user's award picks (upsert). */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = await upsertAward(
    user.id,
    parsed.data.award_type,
    parsed.data.predicted_value,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    ok: true,
    stage: result.stage,
    points: result.points,
  });
}
