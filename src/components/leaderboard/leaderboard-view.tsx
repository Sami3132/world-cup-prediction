"use client";

import { useState } from "react";
import { FlagImage } from "@/components/ui/flag-image";
import { Button } from "@/components/ui/button";
import { UserDetailSheet } from "@/components/leaderboard/user-detail-sheet";
import { Podium } from "@/components/leaderboard/podium";
import { getCountryFlagSrc } from "@/lib/countries";
import type {
  LeaderboardRow,
  LeaderboardStage,
} from "@/lib/leaderboard-read";

const PAGE_SIZE = 50;

// Medal accents for ranks 1–3, used on list rows and the pinned your-rank card
// (the podium covers the top 3 on full boards; these cover small boards + the
// viewer card). Static strings so Tailwind generates the classes.
const MEDAL_TEXT: Record<number, string> = {
  1: "text-gold",
  2: "text-silver",
  3: "text-bronze",
};
const MEDAL_ROW: Record<number, string> = {
  1: "border-l-2 border-gold bg-gold-dim/30",
  2: "border-l-2 border-silver bg-silver-dim/30",
  3: "border-l-2 border-bronze bg-bronze-dim/30",
};
const MEDAL_CARD: Record<number, string> = {
  1: "border-gold/50 bg-gold-dim/40",
  2: "border-silver/50 bg-silver-dim/40",
  3: "border-bronze/50 bg-bronze-dim/40",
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

  // Show the podium only on a full board viewed from the top (rank 1 present).
  // Small boards (< 3) fall back to medal-styled rows instead.
  const showPodium = rows.length >= 3 && rows[0]?.rank === 1;
  const podiumRows = showPodium ? rows.slice(0, 3) : [];
  const listRows = showPodium ? rows.filter((r) => r.rank > 3) : rows;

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

      {/* Top-3 podium */}
      {showPodium && <Podium rows={podiumRows} onSelect={setSelected} />}

      {/* Pinned your-rank card — medal-tinted if you're top 3 */}
      {viewer && (
        <div
          className={`mt-4 rounded-2xl border p-4 ${
            MEDAL_CARD[viewer.rank] ?? "border-accent/40 bg-accent-dim/40"
          }`}
        >
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-text">
              You · <span className="font-condensed">#{viewer.rank}</span>
            </span>
            <span
              className={`font-condensed text-xl font-bold ${
                MEDAL_TEXT[viewer.rank] ?? "text-accent"
              }`}
            >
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
        {listRows.map((r) => (
          <li key={r.userId}>
            <button
              type="button"
              onClick={() => setSelected(r)}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-s2 active:bg-s3 ${
                r.isViewer
                  ? "bg-accent-dim/40"
                  : MEDAL_ROW[r.rank] ?? ""
              }`}
            >
              <span
                className={`w-8 shrink-0 text-center font-condensed text-lg font-bold tabular-nums ${
                  MEDAL_TEXT[r.rank] ?? "text-t2"
                }`}
              >
                {r.rank}
              </span>
              <FlagImage
                src={getCountryFlagSrc(r.favoriteCountry) ?? ""}
                code={r.favoriteCountry}
                name={r.favoriteCountry}
                size={22}
              />
              <span className="min-w-0 flex-1 truncate">
                <span className="block truncate text-sm font-medium text-text">
                  @{r.username}
                  {r.isViewer && (
                    <span className="ml-1 text-xs text-accent">you</span>
                  )}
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
