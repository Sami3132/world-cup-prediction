import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { upsertPrediction } from "@/lib/predictions";

const bodySchema = z.object({
  match_id: z.string().uuid(),
  mode: z.enum(["quick", "score"]),
  predicted_result: z.enum(["home", "draw", "away"]).nullish(),
  predicted_home: z.number().int().min(0).max(20).nullish(),
  predicted_away: z.number().int().min(0).max(20).nullish(),
  predicted_pen_winner: z.enum(["home", "away"]).nullish(),
});

/** POST /api/predictions — create or update the user's prediction (upsert). */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = await upsertPrediction(user.id, {
    matchId: parsed.data.match_id,
    mode: parsed.data.mode,
    predictedResult: parsed.data.predicted_result ?? null,
    predictedHome: parsed.data.predicted_home ?? null,
    predictedAway: parsed.data.predicted_away ?? null,
    predictedPenWinner: parsed.data.predicted_pen_winner ?? null,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: result.status },
    );
  }
  return NextResponse.json({ ok: true });
}
