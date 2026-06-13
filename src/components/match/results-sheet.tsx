"use client";

import { useMemo } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { MatchCard } from "./match-card";
import { formatKickoffDate } from "@/lib/utils";
import type { FeedMatch } from "@/lib/matches";

interface ResultsSheetProps {
  open: boolean;
  onClose: () => void;
  /** Finished matches, already stage-filtered and sorted newest-first. */
  matches: FeedMatch[];
}

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * Bottom sheet listing finished matches (results), grouped by date newest-first.
 * Keeps settled games out of the main predict feed so it stays focused on what's
 * still predictable. Reuses MatchCard, which renders all finished states.
 */
export function ResultsSheet({ open, onClose, matches }: ResultsSheetProps) {
  const days = useMemo(() => {
    const groups: { label: string; matches: FeedMatch[] }[] = [];
    for (const m of matches) {
      const label = formatKickoffDate(m.kickoffUtc);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.matches.push(m);
      else groups.push({ label, matches: [m] });
    }
    return groups;
  }, [matches]);

  const earned = matches.reduce(
    (s, m) => s + (m.prediction?.pointsEarned ?? 0),
    0,
  );

  return (
    <BottomSheet open={open} onClose={onClose} ariaLabel="Match results">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-condensed text-xl font-bold uppercase tracking-tight text-text">
          Results
        </h2>
        <span className="shrink-0 text-xs text-t2">
          {matches.length} played ·{" "}
          <span className="font-semibold text-accent">+{pts(earned)} pts</span>
        </span>
      </div>

      <div className="-mx-4 mt-3 max-h-[72vh] overflow-y-auto px-4 pb-2">
        {days.length === 0 ? (
          <p className="py-10 text-center text-sm text-t2">No results yet.</p>
        ) : (
          <div className="space-y-5">
            {days.map((day) => (
              <section key={day.label}>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
                  {day.label}
                </h3>
                <div className="space-y-2.5">
                  {day.matches.map((m) => (
                    <MatchCard key={m.id} match={m} onPredict={() => {}} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
