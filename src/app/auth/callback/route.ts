import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth / magic-link callback. Exchanges the `code` for a session, then sends the
 * user to onboarding (if they have no profile row yet) or to their intended page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const redirectParam = searchParams.get("redirect");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  // New user (no profile) → onboarding. Existing → intended page or /home.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const safeRedirect =
    redirectParam && redirectParam.startsWith("/") ? redirectParam : null;
  let destination = safeRedirect ?? "/home";

  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("id")
      .eq("auth_id", user.id)
      .maybeSingle();
    if (!profile) {
      // New user: send to onboarding, carrying the intended destination through.
      const onboarding = new URL("/onboarding", origin);
      if (safeRedirect) onboarding.searchParams.set("redirect", safeRedirect);
      return NextResponse.redirect(onboarding);
    }
  }

  return NextResponse.redirect(`${origin}${destination}`);
}
