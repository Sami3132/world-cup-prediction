import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeInviteCode } from "@/lib/utils";

/** GET /api/groups/invite-code-available?code=dormies → { available: boolean } */
export async function GET(request: NextRequest) {
  const rawCode = request.nextUrl.searchParams.get("code")?.trim() ?? "";
  const code = normalizeInviteCode(rawCode);

  if (!code) {
    return NextResponse.json({ available: false, reason: "invalid" });
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("groups")
    .select("id")
    .eq("invite_code", code)
    .maybeSingle();

  return NextResponse.json({ available: !data, code });
}