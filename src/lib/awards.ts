import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { AWARD_POINTS } from "./scoring";
import {
  awardPointsAtStage,
  type PickStage,
} from "./award-scoring";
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

/** The six tournament awards, in display order (spec §5.1 / §10.10). */
export const AWARD_DEFS: AwardDef[] = [
  { type: "winner", label: "Tournament Winner", points: AWARD_POINTS.winner, kind: "country", hint: "Who lifts the trophy?" },
  { type: "best_player", label: "Best Player", points: AWARD_POINTS.best_player, kind: "player", filter: "all", hint: "Player of the tournament (Golden Ball)" },
  { type: "golden_boot", label: "Golden Boot", points: AWARD_POINTS.golden_boot, kind: "player", filter: "all", hint: "Top goalscorer" },
  { type: "top_assist", label: "Top Assister", points: AWARD_POINTS.top_assist, kind: "player", filter: "all", hint: "Most assists" },
  { type: "golden_glove", label: "Golden Glove", points: AWARD_POINTS.golden_glove, kind: "player", filter: "gk", hint: "Best goalkeeper" },
  { type: "best_young", label: "Best Young Player", points: AWARD_POINTS.best_young, kind: "player", filter: "young", hint: "Best player born 2005 or later" },
];

const AWARD_TYPES = new Set(AWARD_DEFS.map((d) => d.type));

/** One award pick, with the tier (and thus point value) it's locked at. */
export interface AwardPick {
  value: string;
  stage: PickStage;
  points: number;
}

export interface AwardsState {
  picks: Record<string, AwardPick>; // award_type → pick
  /** The tier a pick made/changed *right now* would lock at. */
  currentStage: PickStage;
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

/** Earliest kickoff (ms) of the R32 and R16 rounds — the tier boundaries. */
interface StageBoundaries {
  r32: number | null;
  r16: number | null;
}

async function getStageBoundaries(): Promise<StageBoundaries> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("matches")
    .select("stage, kickoff_utc")
    .in("stage", ["r32", "r16"]);

  let r32: number | null = null;
  let r16: number | null = null;
  for (const m of data ?? []) {
    const t = new Date(m.kickoff_utc).getTime();
    if (m.stage === "r32") r32 = r32 === null ? t : Math.min(r32, t);
    else if (m.stage === "r16") r16 = r16 === null ? t : Math.min(r16, t);
  }
  return { r32, r16 };
}

/** Which tier an instant falls in — by when the knockout rounds kick off. */
function stageAt(atMs: number, b: StageBoundaries): PickStage {
  if (b.r16 !== null && atMs >= b.r16) return "r16";
  if (b.r32 !== null && atMs >= b.r32) return "r32";
  return "group";
}

/** The current user's award picks (each with its locked tier) + window state. */
export async function getAwards(): Promise<AwardsState> {
  const supabase = await createClient();
  const [{ data: rows }, locked, boundaries] = await Promise.all([
    supabase
      .from("award_predictions")
      .select("award_type, predicted_value, updated_at"),
    areAwardsLocked(),
    getStageBoundaries(),
  ]);

  const currentStage = stageAt(Date.now(), boundaries);

  const picks: Record<string, AwardPick> = {};
  for (const r of rows ?? []) {
    // The tier is frozen at the pick's last *change* (its updated_at). settle
    // must never write updated_at on these rows or it would re-tier the pick.
    const stage = stageAt(new Date(r.updated_at).getTime(), boundaries);
    picks[r.award_type] = {
      value: r.predicted_value,
      stage,
      points: awardPointsAtStage(r.award_type, stage),
    };
  }
  return { picks, currentStage, locked };
}

export type AwardResult =
  | { ok: true; stage: PickStage; points: number }
  | { ok: false; error: string; status: number };

/**
 * Create/replace one award pick. Rejects once awards are locked. The pick's
 * value tier is set by the current round (group/r32/r16) at write time — and an
 * unchanged re-save is a no-op so revisiting the page never lowers your tier.
 */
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
  const boundaries = await getStageBoundaries();

  // No-op an unchanged re-save: keep the existing tier (don't bump updated_at).
  const { data: existing } = await supabase
    .from("award_predictions")
    .select("predicted_value, updated_at")
    .eq("user_id", userId)
    .eq("award_type", awardType as AwardType)
    .maybeSingle();

  if (existing && existing.predicted_value === trimmed) {
    const stage = stageAt(new Date(existing.updated_at).getTime(), boundaries);
    return {
      ok: true,
      stage,
      points: awardPointsAtStage(awardType as AwardType, stage),
    };
  }

  const nowMs = Date.now();
  const { error } = await supabase.from("award_predictions").upsert(
    {
      user_id: userId,
      award_type: awardType as AwardType,
      predicted_value: trimmed,
      updated_at: new Date(nowMs).toISOString(),
    },
    { onConflict: "user_id,award_type" },
  );

  if (error) {
    return { ok: false, error: "Could not save pick", status: 500 };
  }

  const stage = stageAt(nowMs, boundaries);
  return {
    ok: true,
    stage,
    points: awardPointsAtStage(awardType as AwardType, stage),
  };
}
