"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDownIcon, ChartBarIcon } from "@heroicons/react/24/outline";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import type { FeedMatch } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";

/** One already-played result for a team, newest-first. */
export interface FormResult {
  matchId: string;
  opponentCode: string;
  scoreFor: number;
  scoreAgainst: number;
  outcome: "W" | "D" | "L";
  kickoffUtc: string;
}

/**
 * Build each team's results-so-far from the feed's finished matches. Pure +
 * client-side — the predict feed already carries every match, so no extra fetch.
 */
export function computeFormByTeam(
  matches: FeedMatch[],
): Map<string, FormResult[]> {
  const map = new Map<string, FormResult[]>();
  const add = (code: string, r: FormResult) => {
    const list = map.get(code) ?? [];
    list.push(r);
    map.set(code, list);
  };

  for (const m of matches) {
    if (m.status !== "finished") continue;
    const hg = m.homeScore90 ?? m.homeScore;
    const ag = m.awayScore90 ?? m.awayScore;
    if (hg == null || ag == null) continue;

    add(m.homeCode, {
      matchId: m.id,
      opponentCode: m.awayCode,
      scoreFor: hg,
      scoreAgainst: ag,
      outcome: hg > ag ? "W" : hg === ag ? "D" : "L",
      kickoffUtc: m.kickoffUtc,
    });
    add(m.awayCode, {
      matchId: m.id,
      opponentCode: m.homeCode,
      scoreFor: ag,
      scoreAgainst: hg,
      outcome: ag > hg ? "W" : ag === hg ? "D" : "L",
      kickoffUtc: m.kickoffUtc,
    });
  }

  for (const list of map.values()) {
    list.sort(
      (a, b) =>
        new Date(b.kickoffUtc).getTime() - new Date(a.kickoffUtc).getTime(),
    );
  }
  return map;
}

interface MatchInsightsProps {
  homeCode: string;
  homeTeam: string;
  awayCode: string;
  awayTeam: string;
  /** The match's group table, or null for knockout matches. */
  standing: GroupStanding | null;
  homeForm: FormResult[];
  awayForm: FormResult[];
}

/** True when there's anything worth a "Form & table" toggle for this match. */
export function hasInsights({
  standing,
  homeForm,
  awayForm,
}: Pick<MatchInsightsProps, "standing" | "homeForm" | "awayForm">): boolean {
  return !!standing || homeForm.length > 0 || awayForm.length > 0;
}

/**
 * Collapsible "Form & table" panel for a match: the group standings (with the two
 * playing teams highlighted) and each team's results so far. Reused on the
 * predict card and inside the prediction sheet.
 */
export function MatchInsights({
  homeCode,
  homeTeam,
  awayCode,
  awayTeam,
  standing,
  homeForm,
  awayForm,
}: MatchInsightsProps) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const highlight = new Set([homeCode, awayCode]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-xs font-semibold text-t2 transition-colors hover:text-text"
      >
        <span className="flex items-center gap-1.5">
          <ChartBarIcon className="h-4 w-4" />
          Form &amp; table
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="insights"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : { height: { duration: 0.26, ease: [0.16, 1, 0.3, 1] }, opacity: { duration: 0.2 } }
            }
            className="overflow-hidden"
          >
            <div className="space-y-4 pb-3">
              {standing && <MiniTable standing={standing} highlight={highlight} />}
              <div>
                <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-t3">
                  Results so far
                </h4>
                <div className="space-y-2">
                  <TeamForm code={homeCode} team={homeTeam} form={homeForm} />
                  <TeamForm code={awayCode} team={awayTeam} form={awayForm} />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniTable({
  standing,
  highlight,
}: {
  standing: GroupStanding;
  highlight: Set<string>;
}) {
  return (
    <div>
      <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-t3">
        Group {standing.group}
      </h4>
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-s2/50 text-[10px] uppercase tracking-wide text-t3">
              <th className="py-1.5 pl-2 text-left font-bold" colSpan={2}>
                Team
              </th>
              <th className="px-1 py-1.5 text-center font-bold">P</th>
              <th className="px-1 py-1.5 text-center font-bold">GD</th>
              <th className="px-1.5 py-1.5 text-center font-bold">Pts</th>
            </tr>
          </thead>
          <tbody>
            {standing.rows.map((r) => {
              const hi = highlight.has(r.code);
              return (
                <tr
                  key={r.code}
                  className={`border-t border-border ${hi ? "bg-accent-dim/30" : ""}`}
                >
                  <td className="w-5 py-1.5 pl-2 text-center font-condensed font-bold tabular-nums text-t2">
                    {r.position}
                  </td>
                  <td className="py-1.5 pl-1 pr-1">
                    <span className="flex items-center gap-1.5">
                      <FlagImage
                        src={r.flag || (getCountryFlagSrc(r.code) ?? "")}
                        code={r.code}
                        name={r.team}
                        size={16}
                        className="shrink-0 rounded-sm"
                      />
                      <span
                        className={`font-medium ${hi ? "text-text" : "text-t2"}`}
                      >
                        {r.code}
                      </span>
                    </span>
                  </td>
                  <td className="px-1 py-1.5 text-center tabular-nums text-t2">
                    {r.played}
                  </td>
                  <td className="px-1 py-1.5 text-center tabular-nums text-t2">
                    {r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}
                  </td>
                  <td className="px-1.5 py-1.5 text-center font-bold tabular-nums text-text">
                    {r.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeamForm({
  code,
  team,
  form,
}: {
  code: string;
  team: string;
  form: FormResult[];
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex w-14 shrink-0 items-center gap-1.5">
        <FlagImage
          src={getCountryFlagSrc(code) ?? ""}
          code={code}
          name={team}
          size={16}
          className="shrink-0 rounded-sm"
        />
        <span className="text-xs font-medium text-text">{code}</span>
      </span>
      {form.length === 0 ? (
        <span className="text-xs text-t3">No matches yet</span>
      ) : (
        <span className="flex flex-wrap gap-1">
          {form.map((f) => (
            <FormChip key={f.matchId} f={f} />
          ))}
        </span>
      )}
    </div>
  );
}

function FormChip({ f }: { f: FormResult }) {
  const tone =
    f.outcome === "W"
      ? "text-accent"
      : f.outcome === "D"
        ? "text-t2"
        : "text-danger";
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-s2 px-1.5 py-0.5 text-[11px] tabular-nums">
      <span className={`font-bold ${tone}`}>{f.outcome}</span>
      <span className="text-text">
        {f.scoreFor}–{f.scoreAgainst}
      </span>
      <span className="text-t3">{f.opponentCode}</span>
    </span>
  );
}
