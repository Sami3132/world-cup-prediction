import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Sign out and redirect. Defaults to the landing page, but accepts a safe in-app
 * `?next=/path` target (e.g. onboarding's "use a different account" → /login).
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const next = request.nextUrl.searchParams.get("next");
  const dest = next && next.startsWith("/") ? next : "/";
  return NextResponse.redirect(new URL(dest, request.url), { status: 303 });
}
