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

function TeamRow({ r }: { r: StandingRow }) {
  return (
    <tr className="border-t border-border">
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

function GroupTable({ standing }: { standing: GroupStanding }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border-s bg-surface">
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
            <TeamRow key={r.code} r={r} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function StandingsView({ groups }: { groups: GroupStanding[] }) {
  if (groups.length === 0) {
    return (
      <p className="mt-8 rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-10 text-center text-sm text-t2">
        Group fixtures haven&apos;t been loaded yet.
      </p>
    );
  }

  return (
    <>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-t2">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Advance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Best-third spot
        </span>
        <span className="text-t3">90-minute results · 3 pts win, 1 draw</span>
      </div>

      {/* Every group, stacked */}
      <div className="mt-4 space-y-4">
        {groups.map((g) => (
          <GroupTable key={g.group} standing={g} />
        ))}
      </div>
    </>
  );
}
