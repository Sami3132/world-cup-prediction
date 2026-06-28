import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { settleMatch } from "@/lib/settle";

/** Read pages whose content is derived from settled match results. */
const RESULT_DRIVEN_PATHS = ["/table", "/home", "/leaderboard", "/predict"];

const bodySchema = z.object({
  home_score: z.number().int().min(0).max(99),
  away_score: z.number().int().min(0).max(99),
  // Knockout-only — ignored for the group stage.
  went_to_extra_time: z.boolean().optional(),
  home_score_120: z.number().int().min(0).max(99).nullish(),
  away_score_120: z.number().int().min(0).max(99).nullish(),
  penalty_winner: z.enum(["home", "away"]).nullish(),
});

/**
 * POST /api/admin/matches/[id]/result — admin enters a result; settles the match.
 * Group stage takes a 90-min score; knockout adds extra-time / penalty fields (spec §5.6).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid score" }, { status: 400 });
  }

  const result = await settleMatch(id, {
    home90: parsed.data.home_score,
    away90: parsed.data.away_score,
    wentToExtraTime: parsed.data.went_to_extra_time,
    home120: parsed.data.home_score_120 ?? null,
    away120: parsed.data.away_score_120 ?? null,
    penaltyWinner: parsed.data.penalty_winner ?? null,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  // Invalidate result-driven pages so navigation shows the new result/bracket
  // advancement without a hard refresh (clears Next's Router + full-route cache).
  for (const path of RESULT_DRIVEN_PATHS) revalidatePath(path);

  return NextResponse.json({ ok: true, scored: result.scored });
}
