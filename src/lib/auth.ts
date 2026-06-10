import { createClient } from "./supabase/server";
import type { UserRow } from "./supabase/types";

/**
 * Get the current authenticated auth user (or null) — server-side.
 * Uses getUser() which revalidates the token with Supabase.
 */
export async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/**
 * Get the current user's app profile row (public.users), or null if either
 * unauthenticated or not yet onboarded (no profile created).
 */
export async function getCurrentUser(): Promise<UserRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
