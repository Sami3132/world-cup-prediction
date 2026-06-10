"use client";

import { useMemo, useState } from "react";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { EmptyState } from "@/components/ui/empty-state";
import { MatchCard } from "./match-card";
import { MatchPredictionSheet } from "./match-prediction-sheet";
import {
  StageFilter,
  matchesStageFilter,
  type StageFilterKey,
} from "./stage-filter";
import { formatKickoffDate } from "@/lib/utils";
import type { FeedMatch, FeedPrediction } from "@/lib/matches";

interface MatchFeedProps {
  initialMatches: FeedMatch[];
}

interface DayGroup {
  label: string;
  matches: FeedMatch[];
}

export function MatchFeed({ initialMatches }: MatchFeedProps) {
  const [matches, setMatches] = useState(initialMatches);
  const [filter, setFilter] = useState<StageFilterKey>("all");
  const [selected, setSelected] = useState<FeedMatch | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const days = useMemo<DayGroup[]>(() => {
    const filtered = matches.filter((m) => matchesStageFilter(filter, m.stage));
    const groups: DayGroup[] = [];
    for (const m of filtered) {
      const label = formatKickoffDate(m.kickoffUtc);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.matches.push(m);
      else groups.push({ label, matches: [m] });
    }
    return groups;
  }, [matches, filter]);

  function openSheet(match: FeedMatch) {
    setSelected(match);
    setSheetOpen(true);
  }

  function handleSaved(matchId: string, prediction: FeedPrediction) {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, prediction } : m)),
    );
  }

  if (matches.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDaysIcon className="h-7 w-7" />}
        title="No fixtures yet"
        description="World Cup fixtures will appear here as soon as they're published."
      />
    );
  }

  return (
    <>
      <div className="sticky top-[52px] z-30 -mx-4 bg-bg/80 px-4 py-3 backdrop-blur-md pt-safe">
        <StageFilter value={filter} onChange={setFilter} />
      </div>

      {days.length === 0 ? (
        <p className="py-12 text-center text-sm text-t2">
          No matches in this stage.
        </p>
      ) : (
        <div className="space-y-6 pb-4">
          {days.map((day) => (
            <section key={day.label}>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
                {day.label}
              </h2>
              <div className="space-y-2.5">
                {day.matches.map((m) => (
                  <MatchCard key={m.id} match={m} onPredict={openSheet} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <MatchPredictionSheet
        match={selected}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSaved={handleSaved}
      />
    </>
  );
}
