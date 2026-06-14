"use client";

import { TrophyIcon } from "@heroicons/react/24/solid";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import type { LeaderboardRow } from "@/lib/leaderboard-read";

interface PodiumProps {
  /** The top rows (ranks 1–3, in any order). */
  rows: LeaderboardRow[];
  onSelect: (row: LeaderboardRow) => void;
}

// Static class strings per place so Tailwind can see them (no dynamic concat).
const MEDAL = {
  1: {
    ring: "ring-gold",
    text: "text-gold",
    badge: "bg-gold",
    ped: "bg-gold-dim border-gold/40",
    pedH: "h-16",
    flag: 60,
  },
  2: {
    ring: "ring-silver",
    text: "text-silver",
    badge: "bg-silver",
    ped: "bg-silver-dim border-silver/40",
    pedH: "h-11",
    flag: 48,
  },
  3: {
    ring: "ring-bronze",
    text: "text-bronze",
    badge: "bg-bronze",
    ped: "bg-bronze-dim border-bronze/40",
    pedH: "h-8",
    flag: 48,
  },
} as const;

function Spot({
  row,
  onSelect,
}: {
  row: LeaderboardRow;
  onSelect: (r: LeaderboardRow) => void;
}) {
  const place = (row.rank === 1 || row.rank === 2 ? row.rank : 3) as 1 | 2 | 3;
  const m = MEDAL[place];

  return (
    <button
      type="button"
      onClick={() => onSelect(row)}
      className="flex min-w-0 flex-col items-center text-center transition-transform active:scale-[0.97]"
    >
      {place === 1 && <TrophyIcon className="mb-1 h-5 w-5 text-gold" />}

      {/* Avatar + rank badge */}
      <div className={`relative rounded-full bg-surface p-0.5 ring-2 ${m.ring}`}>
        <FlagImage
          src={getCountryFlagSrc(row.favoriteCountry) ?? ""}
          code={row.favoriteCountry}
          name={row.favoriteCountry}
          size={m.flag}
          className="rounded-full"
        />
        <span
          className={`absolute -bottom-1 left-1/2 grid h-5 w-5 -translate-x-1/2 place-items-center rounded-full text-[11px] font-bold text-bg ${m.badge}`}
        >
          {place}
        </span>
      </div>

      {/* Name + points */}
      <span className="mt-2.5 max-w-full truncate text-xs font-medium text-text">
        @{row.username}
        {row.isViewer && <span className="ml-0.5 text-accent">you</span>}
      </span>
      <span
        className={`font-condensed text-lg font-bold tabular-nums ${m.text}`}
      >
        {row.totalPoints}
      </span>

      {/* Pedestal — the staircase that makes #1 sit highest */}
      <div
        className={`mt-1.5 flex w-full justify-center rounded-t-lg border-x border-t pt-1 ${m.ped} ${m.pedH}`}
      >
        <span
          className={`font-condensed text-xl font-extrabold opacity-70 ${m.text}`}
        >
          {place}
        </span>
      </div>
    </button>
  );
}

/**
 * Top-3 podium for the leaderboard: #2 left, #1 centre (raised), #3 right.
 * Columns are bottom-aligned, so the taller #1 pedestal lifts the winner up.
 */
export function Podium({ rows, onSelect }: PodiumProps) {
  const byRank = new Map(rows.map((r) => [r.rank, r]));
  const first = byRank.get(1);
  const second = byRank.get(2);
  const third = byRank.get(3);
  if (!first) return null;

  return (
    <div className="mt-4 rounded-3xl border border-gold/20 bg-gradient-to-b from-gold-dim/30 to-surface p-4 shadow-glow-gold">
      <div className="grid grid-cols-3 items-end gap-2">
        <div>{second && <Spot row={second} onSelect={onSelect} />}</div>
        <div>{first && <Spot row={first} onSelect={onSelect} />}</div>
        <div>{third && <Spot row={third} onSelect={onSelect} />}</div>
      </div>
    </div>
  );
}
