"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { FlagImage } from "@/components/ui/flag-image";
import { MatchPredictionSheet } from "@/components/match/match-prediction-sheet";
import { predictionLabel } from "@/components/match/match-card";
import { computeFormByTeam } from "@/components/match/match-insights";
import { stageLabel, formatTimeUntil, formatKickoffTime, isTbdTeams } from "@/lib/utils";
import { getCountryFlagSrc } from "@/lib/countries";
import type { FeedMatch } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";

/** Home "next match" card: live countdown + opens the prediction sheet. */
export function NextMatchCard({
  match,
  standings = [],
  allMatches = [],
}: {
  match: FeedMatch;
  /** Group tables, for the prediction sheet's Form & table panel. */
  standings?: GroupStanding[];
  /** The full feed, to derive each team's results so far. */
  allMatches?: FeedMatch[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  const formByTeam = useMemo(() => computeFormByTeam(allMatches), [allMatches]);
  const standing = match.groupLabel
    ? standings.find((s) => s.group === match.groupLabel) ?? null
    : null;

  // Re-render every 30s so the countdown stays fresh.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const countdown = formatTimeUntil(match.kickoffUtc) ?? "kicking off";
  const predicted = match.prediction;
  const teamsTbd = isTbdTeams(match.homeCode, match.awayCode);

  return (
    <>
      <div className="rounded-2xl border border-border-s bg-surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-t3">
          {stageLabel(match.stage, match.groupLabel)} · {countdown}
        </p>
        <div className="my-4 flex items-center justify-center gap-5">
          <Team code={match.homeCode} flag={match.homeFlag} name={match.homeTeam} />
          <span className="font-condensed text-lg font-bold text-t3">vs</span>
          <Team code={match.awayCode} flag={match.awayFlag} name={match.awayTeam} />
        </div>
        {teamsTbd ? (
          <p className="rounded-xl border border-dashed border-border bg-s2/40 py-3 text-center text-sm text-t2">
            Teams to be decided — check back once the matchup is set.
          </p>
        ) : (
          <>
            {predicted && (
              <div className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-border bg-s2/60 py-2 text-sm font-semibold text-text">
                <PencilSquareIcon className="h-4 w-4 text-t2" />
                <span>{predictionLabel(match, predicted)}</span>
              </div>
            )}
            <Button fullWidth onClick={() => setOpen(true)}>
              {predicted ? "Edit prediction" : "Predict now"}
            </Button>
            <p className="mt-2 text-center text-xs text-t3">
              Locks at {formatKickoffTime(match.kickoffUtc)}
            </p>
          </>
        )}
      </div>

      <MatchPredictionSheet
        match={match}
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => router.refresh()}
        standing={standing}
        homeForm={formByTeam.get(match.homeCode) ?? []}
        awayForm={formByTeam.get(match.awayCode) ?? []}
      />
    </>
  );
}

function Team({ code, flag, name }: { code: string; flag: string; name: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <FlagImage src={flag || (getCountryFlagSrc(code) ?? "")} code={code} name={name} size={40} />
      <span className="font-condensed text-sm font-bold uppercase">{code}</span>
    </div>
  );
}
