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
import { formatKickoffDate, stageLabel } from "@/lib/utils";
import { isRoundOpen } from "@/lib/predict-window";
import type { FeedMatch, FeedPrediction } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";
import type { Stage } from "@/lib/supabase/types";

interface MatchFeedProps {
  initialMatches: FeedMatch[];
  standings: GroupStanding[];
}

interface DayGroup {
  label: string;
  stage: Stage;
  /** Show a big stage banner above this day (first day of a knockout stage). */
  showStageBanner: boolean;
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

  // Which gated knockout rounds are open (previous round fully finished). Other
  // stages aren't round-gated, so they default to open.
  const roundOpenByStage = useMemo(() => {
    const gated: Stage[] = ["r16", "qf", "sf", "third_place", "final"];
    return new Map<Stage, boolean>(
      gated.map((s) => [s, isRoundOpen(s, matches)]),
    );
  }, [matches]);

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
      // Split on stage too: a single calendar day can hold both leftover group
      // games and the first knockout match, and they must not share a group (or
      // the knockout banner would attach to the wrong day).
      if (last && last.label === label && last.stage === m.stage)
        last.matches.push(m);
      else
        groups.push({
          label,
          stage: m.stage,
          showStageBanner: false,
          matches: [m],
        });
    }
    // Banner the first day of each knockout stage, so the knockout rounds are
    // clearly separated from the group ("round") stage above. Group stays bare.
    let lastStage: Stage | null = null;
    for (const g of groups) {
      g.showStageBanner = g.stage !== lastStage && g.stage !== "group";
      lastStage = g.stage;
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
            <section key={`${day.label}-${day.stage}`}>
              {day.showStageBanner && <StageBanner stage={day.stage} />}
              <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
                {day.label}
              </h2>
              <div className="space-y-2.5">
                {day.matches.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    onPredict={openSheet}
                    roundOpen={roundOpenByStage.get(m.stage) ?? true}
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

/** Big bold banner marking the start of a knockout stage in the feed. */
function StageBanner({ stage }: { stage: Stage }) {
  return (
    <div className="mb-3 mt-1">
      <h2 className="font-condensed text-4xl font-extrabold uppercase leading-none tracking-tight text-accent">
        {stageLabel(stage)}
      </h2>
      {/* <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-t3">
        Knockout · win or go home
      </p> */}
      <div className="mt-2 h-px w-full bg-border-s" />
    </div>
  );
}
