import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

/** GET /api/username-available?u=foo → { available: boolean } */
export async function GET(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u")?.trim() ?? "";
  if (!USERNAME_RE.test(u)) {
    return NextResponse.json({ available: false, reason: "invalid" });
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("id")
    .ilike("username", u)
    .maybeSingle();

  return NextResponse.json({ available: !data });
}
