import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidCountryCode } from "@/lib/countries";
import { usernameChangeStatus } from "@/lib/profile";
import type { Database } from "@/lib/supabase/types";

type UserUpdate = Database["public"]["Tables"]["users"]["Update"];

const bodySchema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_]{3,20}$/, "Invalid username")
      .optional(),
    favorite_country: z
      .string()
      .refine(isValidCountryCode, "Invalid country")
      .optional(),
  })
  .refine((b) => b.username !== undefined || b.favorite_country !== undefined, {
    message: "Nothing to update",
  });

/** PATCH /api/profile — update the current user's username and/or favorite country. */
export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const update: UserUpdate = {};

  if (parsed.data.favorite_country !== undefined) {
    update.favorite_country = parsed.data.favorite_country;
  }

  // Username changes are rate-limited to once a week (the first one is free).
  if (parsed.data.username !== undefined) {
    const nextUsername = parsed.data.username.trim();
    const changingName =
      nextUsername.toLowerCase() !== user.username.toLowerCase();

    if (changingName) {
      const status = usernameChangeStatus(user.username_changed_at);
      if (!status.canChange) {
        return NextResponse.json(
          {
            error: "You can only change your username once a week",
            availableAt: status.availableAt,
          },
          { status: 429 },
        );
      }
      update.username = nextUsername;
      update.username_changed_at = new Date().toISOString();
    } else if (nextUsername !== user.username) {
      // Same name, different casing — apply without spending the cooldown.
      update.username = nextUsername;
    }
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("users")
    .update(update)
    .eq("id", user.id);

  if (error) {
    const taken = (error as { code?: string }).code === "23505";
    return NextResponse.json(
      { error: taken ? "That username is taken" : "Could not save changes" },
      { status: taken ? 409 : 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
