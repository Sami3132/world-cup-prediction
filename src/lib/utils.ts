import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, differenceInMinutes } from "date-fns";

/** Merge Tailwind classes safely (clsx + tailwind-merge). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format points with one decimal place: "20.0 pts", "4.5 pts" (spec §14). */
export function formatPoints(points: number): string {
  return `${points.toFixed(1)} pts`;
}

/** Local kickoff time, e.g. "15:00". */
export function formatKickoffTime(kickoffUtc: string): string {
  return format(new Date(kickoffUtc), "HH:mm");
}

/** Local date separator, e.g. "WED, 11 JUN". */
export function formatKickoffDate(kickoffUtc: string): string {
  return format(new Date(kickoffUtc), "EEE, d MMM").toUpperCase();
}

/**
 * Compact "time until kickoff" label, e.g. "in 2h 15m", "in 3d 4h", "in 45m".
 * Returns null once kickoff has passed (prediction window closed).
 */
export function formatTimeUntil(kickoffUtc: string): string | null {
  const mins = differenceInMinutes(new Date(kickoffUtc), new Date());
  if (mins <= 0) return null;
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const minutes = mins % 60;
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${minutes}m`;
  return `in ${minutes}m`;
}

/** Whether the prediction window is still open for a match. */
export function isPredictionOpen(kickoffUtc: string): boolean {
  return new Date(kickoffUtc).getTime() > Date.now();
}

/** URL-safe slug from a group name + a short random suffix. */
export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "group"}-${suffix}`;
}

/**
 * Normalize a user-facing invite code into a URL-safe path segment.
 * Unlike `slugify`, this is deterministic so users can customize their link.
 */
export function normalizeInviteCode(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

const STAGE_NAMES: Record<string, string> = {
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarter Final",
  sf: "Semi Final",
  third_place: "Third Place",
  final: "Final",
};

/**
 * Human stage label per spec §3.6. Group stage becomes "Group A" using the
 * match's group_label; knockout stages use their fixed names.
 */
export function stageLabel(stage: string, groupLabel?: string | null): string {
  if (stage === "group") {
    return groupLabel ? `Group ${groupLabel}` : "Group Stage";
  }
  return STAGE_NAMES[stage] ?? stage;
}

/** Placeholder team code for knockout fixtures whose teams aren't decided yet. */
export const TBD_CODE = "TBD";

/**
 * A match whose teams aren't known yet (a knockout bracket placeholder).
 * These can't be predicted until the prior round resolves the matchup.
 */
export function isTbdTeams(
  homeCode?: string | null,
  awayCode?: string | null,
): boolean {
  return homeCode === TBD_CODE || awayCode === TBD_CODE;
}

/** Compact result line for a finished match, e.g. "BRA 2–1 USA" (en-dash). */
export function scoreLine(
  homeCode: string,
  home: number,
  away: number,
  awayCode: string,
): string {
  return `${homeCode} ${home}–${away} ${awayCode}`;
}
