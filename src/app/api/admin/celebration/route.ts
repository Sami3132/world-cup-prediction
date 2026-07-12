import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { setCelebrationActive } from "@/lib/celebration";

const bodySchema = z.object({
  active: z.boolean(),
});

/** POST /api/admin/celebration — publish or unpublish the end-of-tournament celebration. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  await setCelebrationActive(parsed.data.active);

  revalidatePath("/home");
  revalidatePath("/leaderboard");

  return NextResponse.json({ ok: true, active: parsed.data.active });
}
