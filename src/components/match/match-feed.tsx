"use client";

import { useMemo, useState } from "react";
import {
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { EmptyState } from "@/components/ui/empty-state";
import { MatchCard } from "./match-card";
import { MatchPredictionSheet } from "./match-prediction-sheet";
import { ResultsSheet } from "./results-sheet";
import {
  StageFilter,
  matchesStageFilter,
  type StageFilterKey,
} from "./stage-filter";
import { computeFormByTeam } from "./match-insights";
import { formatKickoffDate } from "@/lib/utils";
import type { FeedMatch, FeedPrediction } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";

interface MatchFeedProps {
  initialMatches: FeedMatch[];
  standings: GroupStanding[];
}

interface DayGroup {
  label: string;
  matches: FeedMatch[];
}

export function MatchFeed({ initialMatches, standings }: MatchFeedProps) {
  const [matches, setMatches] = useState(initialMatches);
  const [filter, setFilter] = useState<StageFilterKey>("all");
  const [selected, setSelected] = useState<FeedMatch | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);

  // Insights context — group table + each team's results so far (from the feed).
  const standingsByGroup = useMemo(
    () => new Map(standings.map((s) => [s.group, s])),
    [standings],
  );
  const formByTeam = useMemo(() => computeFormByTeam(matches), [matches]);

  function insightsFor(m: FeedMatch) {
    return {
      standing: m.groupLabel
        ? standingsByGroup.get(m.groupLabel) ?? null
        : null,
      homeForm: formByTeam.get(m.homeCode) ?? [],
      awayForm: formByTeam.get(m.awayCode) ?? [],
    };
  }

  // Finished matches live in the Results sheet; the feed keeps only what's still
  // relevant (upcoming + live), so it stops growing endlessly as games settle.
  const finished = useMemo<FeedMatch[]>(
    () =>
      matches
        .filter(
          (m) =>
            m.status === "finished" && matchesStageFilter(filter, m.stage),
        )
        .sort(
          (a, b) =>
            new Date(b.kickoffUtc).getTime() -
            new Date(a.kickoffUtc).getTime(),
        ),
    [matches, filter],
  );

  const days = useMemo<DayGroup[]>(() => {
    const filtered = matches.filter(
      (m) =>
        m.status !== "finished" && matchesStageFilter(filter, m.stage),
    );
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

      {finished.length > 0 && (
        <button
          onClick={() => setResultsOpen(true)}
          className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-border-s bg-surface p-3.5 text-left transition-colors hover:bg-s2 active:scale-[0.99]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-dim text-accent">
            <ClipboardDocumentCheckIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-text">
              Results
            </span>
            <span className="block text-xs text-t2">
              {finished.length} match{finished.length === 1 ? "" : "es"} played
              — tap to view
            </span>
          </span>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-t3" />
        </button>
      )}

      {days.length === 0 ? (
        <p className="py-12 text-center text-sm text-t2">
          {finished.length > 0
            ? "No upcoming matches in this stage — see Results above."
            : "No matches in this stage."}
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
                  <MatchCard
                    key={m.id}
                    match={m}
                    onPredict={openSheet}
                    {...insightsFor(m)}
                  />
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
        {...(selected
          ? insightsFor(selected)
          : { standing: null, homeForm: [], awayForm: [] })}
      />

      <ResultsSheet
        open={resultsOpen}
        onClose={() => setResultsOpen(false)}
        matches={finished}
      />
    </>
  );
}
