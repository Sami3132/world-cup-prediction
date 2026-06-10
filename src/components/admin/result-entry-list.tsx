"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { stageLabel, formatKickoffDate, formatKickoffTime } from "@/lib/utils";

export interface AdminMatch {
  id: string;
  stage: string;
  groupLabel: string | null;
  homeCode: string;
  awayCode: string;
  homeTeam: string;
  awayTeam: string;
  kickoffUtc: string;
  status: string;
  homeScore90: number | null;
  awayScore90: number | null;
}

export function ResultEntryList({ matches }: { matches: AdminMatch[] }) {
  const [hideSettled, setHideSettled] = useState(false);
  const visible = hideSettled
    ? matches.filter((m) => m.status !== "finished")
    : matches;

  return (
    <div>
      <label className="mb-3 flex items-center gap-2 text-sm text-t2">
        <input
          type="checkbox"
          checked={hideSettled}
          onChange={(e) => setHideSettled(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-accent)]"
        />
        Hide settled matches
      </label>

      <div className="space-y-2">
        {visible.map((m) => (
          <ResultRow key={m.id} match={m} />
        ))}
      </div>
    </div>
  );
}

function ResultRow({ match }: { match: AdminMatch }) {
  const router = useRouter();
  const [home, setHome] = useState(match.homeScore90?.toString() ?? "");
  const [away, setAway] = useState(match.awayScore90?.toString() ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const settled = match.status === "finished";
  const valid = home !== "" && away !== "";

  const clamp = (v: string) => v.replace(/\D/g, "").slice(0, 2);

  async function save() {
    if (!valid) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/matches/${match.id}/result`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          home_score: parseInt(home, 10),
          away_score: parseInt(away, 10),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Failed");
        setSaving(false);
        return;
      }
      setSaved(true);
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error");
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border-s bg-surface p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-t3">
        <span className="uppercase tracking-wide">
          {stageLabel(match.stage, match.groupLabel)}
        </span>
        <span>
          {formatKickoffDate(match.kickoffUtc)} · {formatKickoffTime(match.kickoffUtc)}
          {settled && (
            <Badge variant="accent" className="ml-2">
              Settled
            </Badge>
          )}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-14 text-right font-condensed text-sm font-bold uppercase">
          {match.homeCode}
        </span>
        <input
          inputMode="numeric"
          value={home}
          onChange={(e) => setHome(clamp(e.target.value))}
          placeholder="–"
          aria-label={`${match.homeTeam} score`}
          className="h-10 w-12 rounded-lg border border-border-s bg-s3 text-center font-condensed text-lg font-bold tabular-nums text-text focus:border-accent focus:outline-none"
        />
        <span className="text-t3">–</span>
        <input
          inputMode="numeric"
          value={away}
          onChange={(e) => setAway(clamp(e.target.value))}
          placeholder="–"
          aria-label={`${match.awayTeam} score`}
          className="h-10 w-12 rounded-lg border border-border-s bg-s3 text-center font-condensed text-lg font-bold tabular-nums text-text focus:border-accent focus:outline-none"
        />
        <span className="w-14 font-condensed text-sm font-bold uppercase">
          {match.awayCode}
        </span>
        <div className="ml-auto">
          <Button size="sm" loading={saving} disabled={!valid} onClick={save}>
            {saved ? "Saved" : settled ? "Update" : "Settle"}
          </Button>
        </div>
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
