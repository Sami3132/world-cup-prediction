import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { joinByInviteCode } from "@/lib/groups";

const bodySchema = z.object({
  code: z.string().trim().min(1),
});

/** POST /api/groups/join — add the current user to the group for an invite code. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    // Not onboarded / signed out — the client routes these to /login.
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = await joinByInviteCode(user.id, parsed.data.code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    slug: result.slug,
    name: result.name,
    already_member: result.alreadyMember,
  });
}
