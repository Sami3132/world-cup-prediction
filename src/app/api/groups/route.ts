import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createGroup } from "@/lib/groups";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().max(200).optional().or(z.literal("")),
  is_public: z.boolean().default(false),
});

/** POST /api/groups — create a group; the creator becomes admin + first member. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { name, description, is_public } = parsed.data;

  const result = await createGroup(user.id, {
    name,
    description: description ? description : null,
    isPublic: is_public,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    slug: result.slug,
    invite_code: result.inviteCode,
  });
}
