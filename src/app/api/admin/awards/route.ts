import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { settleAward } from "@/lib/awards";
import { AWARD_DEFS } from "@/lib/awards";

const AWARD_TYPES = AWARD_DEFS.map((d) => d.type) as [string, ...string[]];

const bodySchema = z.object({
  award_type: z.enum(AWARD_TYPES),
  /** One or more winning values (country code or player name). */
  winners: z.array(z.string().trim().min(1).max(80)).min(1).max(5),
});

const RESULT_DRIVEN_PATHS = ["/leaderboard", "/predict", "/home"];

/**
 * POST /api/admin/awards — settle one award category.
 * Accepts multiple winners for shared awards (e.g. co-Golden Boot holders).
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = await settleAward(parsed.data.award_type, parsed.data.winners);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  for (const path of RESULT_DRIVEN_PATHS) revalidatePath(path);

  return NextResponse.json({ ok: true, settled: result.settled });
}
