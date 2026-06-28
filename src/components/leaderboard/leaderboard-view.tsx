"use client";

import { useState } from "react";
import { MinusIcon } from "@heroicons/react/24/solid";
import { FlagImage } from "@/components/ui/flag-image";
import { Button } from "@/components/ui/button";
import { UserDetailSheet } from "@/components/leaderboard/user-detail-sheet";
import { getCountryFlagSrc } from "@/lib/countries";
import type {
  LeaderboardRow,
  LeaderboardStage,
  RankMovement,
} from "@/lib/leaderboard-read";

/**
 * Solid up/down triangle (filled), the conventional mover glyph. The paths are
 * positioned so the triangle's *centroid* (its visual center, not its bounding
 * box) sits at the viewBox's vertical center — otherwise an up-triangle reads
 * bottom-heavy and a down-triangle top-heavy, misaligning them next to the count.
 */
function Triangle({ up, className }: { up: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden
      fill="currentColor"
      className={className}
    >
      <path d={up ? "M6 1 L10.5 8.5 L1.5 8.5 Z" : "M6 11 L1.5 3.5 L10.5 3.5 Z"} />
    </svg>
  );
}

/**
 * Mover indicator shown left of the rank: places moved + a filled green up-
 * triangle when a user climbed since the last result, places + a red down-
 * triangle when they dropped, and a muted dash when unchanged / 0 points / no
 * baseline yet. Counter sits to the left of the triangle.
 */
function MovementIndicator({ m }: { m: RankMovement }) {
  if (m.dir === "none") {
    return (
      <span
        className="flex w-7 shrink-0 items-center justify-center text-t3"
        aria-label="No change"
      >
        <MinusIcon className="h-3.5 w-3.5" />
      </span>
    );
  }
  const up = m.dir === "up";
  return (
    <span
      className={`flex w-7 shrink-0 items-center justify-center gap-0.5 font-condensed text-xs font-bold leading-none tabular-nums ${
        up ? "text-accent" : "text-danger"
      }`}
      aria-label={up ? `Up ${m.places}` : `Down ${m.places}`}
    >
      {m.places}
      <Triangle up={up} className="h-2.5 w-2.5" />
    </span>
  );
}

const PAGE_SIZE = 50;

// Medal circle for the rank number of the top 3: gold → silver → bronze.
const MEDAL: Record<number, string> = {
  1: "bg-gold text-bg",
  2: "bg-silver text-bg",
  3: "bg-bronze text-bg",
};

const FILTERS: { key: LeaderboardStage; label: string }[] = [
  { key: "all", label: "All time" },
  { key: "group", label: "Group stage" },
  { key: "r32", label: "R32" },
  { key: "r16", label: "R16" },
  { key: "qf", label: "QF" },
  { key: "sf", label: "SF" },
  { key: "final", label: "Final" },
];

interface LeaderboardViewProps {
  initialRows: LeaderboardRow[];
  initialViewer: LeaderboardRow | null;
  totalCount: number;
  /** API path that returns a LeaderboardPage. Defaults to the global board. */
  endpoint?: string;
}

export function LeaderboardView({
  initialRows,
  initialViewer,
  totalCount,
  endpoint = "/api/leaderboard",
}: LeaderboardViewProps) {
  const [stage, setStage] = useState<LeaderboardStage>("all");
  const [rows, setRows] = useState(initialRows);
  const [viewer, setViewer] = useState(initialViewer);
  const [total, setTotal] = useState(totalCount);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<LeaderboardRow | null>(null);

  async function load(nextStage: LeaderboardStage, offset: number) {
    setLoading(true);
    try {
      const res = await fetch(
        `${endpoint}?stage=${nextStage}&limit=${PAGE_SIZE}&offset=${offset}`,
      );
      const json = await res.json();
      setViewer(json.viewer ?? null);
      setTotal(json.totalCount ?? 0);
      setRows((prev) =>
        offset === 0 ? json.rows : [...prev, ...json.rows],
      );
    } finally {
      setLoading(false);
    }
  }

  function changeStage(next: LeaderboardStage) {
    if (next === stage) return;
    setStage(next);
    setRows([]);
    load(next, 0);
  }

  return (
    <>
      {/* Filter chips */}
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-2">
          {FILTERS.map((f) => {
            const active = f.key === stage;
            return (
              <button
                key={f.key}
                onClick={() => changeStage(f.key)}
                aria-pressed={active}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "border border-accent bg-accent-dim text-accent"
                    : "border border-transparent bg-s2 text-t2 hover:bg-s3"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pinned your-rank card */}
      {viewer && (
        <div className="mt-4 rounded-2xl border border-accent/40 bg-accent-dim/40 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-text">
              You · <span className="font-condensed">#{viewer.rank}</span>
            </span>
            <span className="font-condensed text-xl font-bold text-accent">
              {viewer.totalPoints} pts
            </span>
          </div>
          <p className="mt-0.5 text-xs text-t2">
            {viewer.predictionsMade} predicted · {viewer.exactScores} exact
          </p>
        </div>
      )}

      {/* List */}
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border-s bg-surface">
        {rows.map((r) => (
          <li key={r.userId}>
            <button
              type="button"
              onClick={() => setSelected(r)}
              className={`flex w-full items-center gap-3 border-l-[3px] px-3 py-2.5 text-left transition-colors ${
                r.isViewer
                  ? "border-accent bg-accent-dim hover:bg-accent-dim/80"
                  : "border-transparent hover:bg-s2 active:bg-s3"
              }`}
            >
              <span className="flex shrink-0 items-center gap-1">
                <MovementIndicator m={r.movement} />
                {MEDAL[r.rank] ? (
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-condensed text-sm font-bold tabular-nums ${MEDAL[r.rank]}`}
                  >
                    {r.rank}
                  </span>
                ) : (
                  <span className="grid h-7 w-7 shrink-0 place-items-center font-condensed text-lg font-bold tabular-nums text-t2">
                    {r.rank}
                  </span>
                )}
              </span>
              <FlagImage
                src={getCountryFlagSrc(r.favoriteCountry) ?? ""}
                code={r.favoriteCountry}
                name={r.favoriteCountry}
                size={22}
              />
              <span className="min-w-0 flex-1 truncate">
                <span
                  className={`block truncate text-sm ${
                    r.isViewer
                      ? "font-bold text-accent"
                      : "font-medium text-text"
                  }`}
                >
                  {r.username}
                </span>
                <span className="block text-xs text-t2">
                  {r.predictionsMade} predicted · {r.exactScores} exact
                </span>
              </span>
              <span className="shrink-0 font-condensed text-lg font-bold tabular-nums text-accent">
                {r.totalPoints}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {rows.length < total && (
        <div className="mt-4">
          <Button
            variant="ghost"
            fullWidth
            loading={loading}
            onClick={() => load(stage, rows.length)}
          >
            Load more
          </Button>
        </div>
      )}

      <UserDetailSheet
        userId={selected?.userId ?? null}
        username={selected?.username}
        favoriteCountry={selected?.favoriteCountry}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
