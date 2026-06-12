import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { AWARD_POINTS } from "./scoring";
import { isValidCountryCode } from "./countries";
import { isValidPlayerName, type PlayerAwardFilter } from "./players";
import type { AwardType } from "./supabase/types";

export interface AwardDef {
  type: AwardType;
  label: string;
  points: number;
  /** "country" → pick from the WC nations; "player" → pick from the squads. */
  kind: "country" | "player";
  /** For player awards, which slice of the squad lists is eligible. */
  filter?: PlayerAwardFilter;
  hint: string;
}

/** The five tournament awards, in display order (spec §5.1 / §10.10). */
export const AWARD_DEFS: AwardDef[] = [
  { type: "winner", label: "Tournament Winner", points: AWARD_POINTS.winner, kind: "country", hint: "Who lifts the trophy?" },
  { type: "golden_boot", label: "Golden Boot", points: AWARD_POINTS.golden_boot, kind: "player", filter: "all", hint: "Top goalscorer" },
  { type: "top_assist", label: "Top Assister", points: AWARD_POINTS.top_assist, kind: "player", filter: "all", hint: "Most assists" },
  { type: "golden_glove", label: "Golden Glove", points: AWARD_POINTS.golden_glove, kind: "player", filter: "gk", hint: "Best goalkeeper" },
  { type: "best_young", label: "Best Young Player", points: AWARD_POINTS.best_young, kind: "player", filter: "young", hint: "Best player born 2005 or later" },
];

const AWARD_TYPES = new Set(AWARD_DEFS.map((d) => d.type));

export interface AwardsState {
  picks: Record<string, string>; // award_type → predicted_value
  locked: boolean;
}

/**
 * Award predictions lock when every Round-of-16 match is finished (spec §5.4).
 * Returns false if there are no R16 matches yet (nothing to lock against).
 */
export async function areAwardsLocked(): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin.from("matches").select("status").eq("stage", "r16");
  if (!data || data.length === 0) return false;
  return data.every((m) => m.status === "finished");
}

/** The current user's award picks + whether the window is locked. */
export async function getAwards(): Promise<AwardsState> {
  const supabase = await createClient();
  const [{ data: rows }, locked] = await Promise.all([
    supabase.from("award_predictions").select("award_type, predicted_value"),
    areAwardsLocked(),
  ]);

  const picks: Record<string, string> = {};
  for (const r of rows ?? []) picks[r.award_type] = r.predicted_value;
  return { picks, locked };
}

export type AwardResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

/** Create/replace one award pick. Rejects once awards are locked. */
export async function upsertAward(
  userId: string,
  awardType: string,
  value: string,
): Promise<AwardResult> {
  if (!AWARD_TYPES.has(awardType as AwardType)) {
    return { ok: false, error: "Unknown award", status: 400 };
  }
  if (await areAwardsLocked()) {
    return { ok: false, error: "Award predictions are closed", status: 409 };
  }

  const def = AWARD_DEFS.find((d) => d.type === awardType)!;
  const trimmed = value.trim();

  if (def.kind === "country") {
    if (!isValidCountryCode(trimmed)) {
      return { ok: false, error: "Pick a valid team", status: 400 };
    }
  } else if (!isValidPlayerName(trimmed)) {
    return { ok: false, error: "Pick a player from the squads", status: 400 };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("award_predictions")
    .upsert(
      { user_id: userId, award_type: awardType as AwardType, predicted_value: trimmed },
      { onConflict: "user_id,award_type" },
    );

  if (error) {
    return { ok: false, error: "Could not save pick", status: 500 };
  }
  return { ok: true };
}
