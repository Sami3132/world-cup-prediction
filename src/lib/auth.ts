import { createClient } from "./supabase/server";
import type { UserRow } from "./supabase/types";

/**
 * Get the current authenticated auth user (or null) — server-side.
 *
 * Uses getSession() (a local cookie read, no network) rather than getUser().
 * middleware.ts already calls getUser() on every request, which revalidates the
 * token against Supabase and refreshes the cookie; downstream code can trust that
 * freshly-validated cookie, so re-validating over the network on every page/layout
 * render just adds latency to navigations.
 */
export async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user ?? null;
}

/**
 * Get the current user's app profile row (public.users), or null if either
 * unauthenticated or not yet onboarded (no profile created).
 *
 * Like getAuthUser(), reads the session from cookies (no network) — middleware
 * is the token validator. See getAuthUser() above.
 */
export async function getCurrentUser(): Promise<UserRow | null> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("auth_id", user.id)
    .maybeSingle();

  return profile;
}

/**
 * Is this user a site admin (allowed to enter match results)? Admins are listed by
 * username in the `ADMIN_USERNAMES` env var (comma-separated, case-insensitive).
 */
export function isAdmin(user: { username: string } | null): boolean {
  if (!user) return false;
  const allow = (process.env.ADMIN_USERNAMES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(user.username.toLowerCase());
}
