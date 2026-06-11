"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FlagImage } from "@/components/ui/flag-image";
import { MatchPredictionSheet } from "@/components/match/match-prediction-sheet";
import { stageLabel, formatTimeUntil, formatKickoffTime } from "@/lib/utils";
import { getCountryFlagSrc } from "@/lib/countries";
import type { FeedMatch } from "@/lib/matches";

/** Home "next match" card: live countdown + opens the prediction sheet. */
export function NextMatchCard({ match }: { match: FeedMatch }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  // Re-render every 30s so the countdown stays fresh.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const countdown = formatTimeUntil(match.kickoffUtc) ?? "kicking off";
  const predicted = match.prediction;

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
        <Button fullWidth onClick={() => setOpen(true)}>
          {predicted ? "Edit prediction" : "Predict now"}
        </Button>
        <p className="mt-2 text-center text-xs text-t3">
          Locks at {formatKickoffTime(match.kickoffUtc)}
        </p>
      </div>

      <MatchPredictionSheet
        match={match}
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => router.refresh()}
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
