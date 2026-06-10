import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isValidCountryCode } from "@/lib/countries";
import type { Database } from "@/lib/supabase/types";

type UserInsert = Database["public"]["Tables"]["users"]["Insert"];

const bodySchema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,20}$/),
  favorite_country: z.string().refine(isValidCountryCode, "Invalid country"),
});

/** POST /api/onboarding — create the current user's profile row. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { username, favorite_country } = parsed.data;

  // Already onboarded? Treat as success (idempotent).
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("auth_id", user.id)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ ok: true });
  }

  const payload: UserInsert = {
    auth_id: user.id,
    username,
    favorite_country,
    display_name: username,
    avatar_url: user.user_metadata?.avatar_url ?? null,
  };
  const { error } = await supabase.from("users").insert([payload]);

  if (error) {
    // 23505 = unique violation (username taken between check and submit).
    const taken = (error as { code?: string }).code === "23505";
    return NextResponse.json(
      { error: taken ? "Username already taken" : "Could not create profile" },
      { status: taken ? 409 : 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
