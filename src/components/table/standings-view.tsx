"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import type { GroupStanding, StandingRow } from "@/lib/standings";

/**
 * Qualification band for a group position in the 48-team format: the top two go
 * through, the third enters best-third contention, the fourth is out. Drives the
 * colored rail on the left of each row.
 */
function band(position: number): "through" | "third" | "out" {
  if (position <= 2) return "through";
  if (position === 3) return "third";
  return "out";
}

const RAIL: Record<ReturnType<typeof band>, string> = {
  through: "bg-accent",
  third: "bg-gold",
  out: "bg-transparent",
};

function StatCell({
  children,
  strong,
  className,
}: {
  children: React.ReactNode;
  strong?: boolean;
  className?: string;
}) {
  return (
    <td
      className={`px-1 py-2 text-center tabular-nums ${
        strong ? "font-bold text-text" : "text-t2"
      } ${className ?? ""}`}
    >
      {children}
    </td>
  );
}

function TeamRow({ r, hit }: { r: StandingRow; hit?: boolean }) {
  return (
    <tr className={`border-t border-border ${hit ? "bg-accent-dim/30" : ""}`}>
      {/* Position + qualification rail */}
      <td className="relative py-2 pl-3 pr-1">
        <span
          className={`absolute inset-y-0 left-0 w-1 ${RAIL[band(r.position)]}`}
          aria-hidden
        />
        <span className="font-condensed text-sm font-bold tabular-nums text-t2">
          {r.position}
        </span>
      </td>
      {/* Team */}
      <td className="py-2 pr-1">
        <span className="flex items-center gap-2">
          <FlagImage
            src={r.flag || (getCountryFlagSrc(r.code) ?? "")}
            code={r.code}
            name={r.team}
            size={20}
            className="shrink-0 rounded"
          />
          <span className="text-sm font-medium text-text">{r.code}</span>
        </span>
      </td>
      <StatCell>{r.played}</StatCell>
      <StatCell>{r.won}</StatCell>
      <StatCell>{r.drawn}</StatCell>
      <StatCell>{r.lost}</StatCell>
      <StatCell className="whitespace-nowrap">
        {r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}
      </StatCell>
      <StatCell strong>{r.points}</StatCell>
    </tr>
  );
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-1 py-2 text-center text-[11px] font-bold uppercase tracking-wide text-t3">
      {children}
    </th>
  );
}

function GroupTable({
  standing,
  id,
  matched,
}: {
  standing: GroupStanding;
  id: string;
  /** Codes matching the current search, highlighted; null = no active search. */
  matched: Set<string> | null;
}) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded-2xl border border-border-s bg-surface scroll-mt-[176px]"
    >
      <div className="px-3 py-2.5">
        <h2 className="font-condensed text-lg font-bold uppercase tracking-tight">
          Group {standing.group}
        </h2>
      </div>
      <table className="w-full">
        <thead>
          <tr className="bg-s2/50">
            <HeaderCell>#</HeaderCell>
            <th className="py-2 pl-1 text-left text-[11px] font-bold uppercase tracking-wide text-t3">
              Team
            </th>
            <HeaderCell>P</HeaderCell>
            <HeaderCell>W</HeaderCell>
            <HeaderCell>D</HeaderCell>
            <HeaderCell>L</HeaderCell>
            <HeaderCell>GD</HeaderCell>
            <HeaderCell>Pts</HeaderCell>
          </tr>
        </thead>
        <tbody>
          {standing.rows.map((r) => (
            <TeamRow key={r.code} r={r} hit={matched?.has(r.code)} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

const groupDomId = (group: string) => `group-${group}`;

export function StandingsView({ groups }: { groups: GroupStanding[] }) {
  const [query, setQuery] = useState("");

  // Search: match by team name/code or group letter. Returns the groups to show
  // and, within each, which team codes matched (for row highlighting).
  const q = query.trim().toLowerCase();
  const { visible, matchedByGroup } = useMemo(() => {
    if (!q) {
      return {
        visible: groups,
        matchedByGroup: new Map<string, Set<string>>(),
      };
    }
    const matched = new Map<string, Set<string>>();
    const vis: GroupStanding[] = [];
    for (const g of groups) {
      const groupHit = `group ${g.group}`.includes(q) || g.group.toLowerCase() === q;
      const codes = new Set<string>();
      for (const r of g.rows) {
        if (
          r.team.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q)
        ) {
          codes.add(r.code);
        }
      }
      if (groupHit || codes.size > 0) {
        vis.push(g);
        matched.set(g.group, codes);
      }
    }
    return { visible: vis, matchedByGroup: matched };
  }, [groups, q]);

  function jumpTo(group: string) {
    document
      .getElementById(groupDomId(group))
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (groups.length === 0) {
    return (
      <p className="mt-8 rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-10 text-center text-sm text-t2">
        Group fixtures haven&apos;t been loaded yet.
      </p>
    );
  }

  return (
    <>
      {/* Sticky controls: group selector + search. Offset sits below the
          Groups|Bracket toggle bar (which is sticky at top-[52px]). */}
      <div className="sticky top-[108px] z-20 -mx-4 space-y-2.5 bg-bg/80 px-4 py-2.5 backdrop-blur-md">
        {/* Group selector — instant scroll to a group */}
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max gap-2">
            {groups.map((g) => (
              <button
                key={g.group}
                onClick={() => jumpTo(g.group)}
                className="h-8 w-8 shrink-0 rounded-full border border-transparent bg-s2 font-condensed text-sm font-bold text-t2 transition-colors hover:bg-s3 hover:text-text"
              >
                {g.group}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team or group"
            autoComplete="off"
            className="h-10 w-full rounded-xl border border-border-s bg-surface pl-9 pr-3 text-sm text-text placeholder-t3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-t2">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Advance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Best-third spot
        </span>
        <span className="text-t3">90-minute results · 3 pts win, 1 draw</span>
      </div>

      {/* Groups (filtered by search), stacked */}
      {visible.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-10 text-center text-sm text-t2">
          No teams or groups match “{query}”.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {visible.map((g) => (
            <GroupTable
              key={g.group}
              id={groupDomId(g.group)}
              standing={g}
              matched={q ? matchedByGroup.get(g.group) ?? null : null}
            />
          ))}
        </div>
      )}
    </>
  );
}
