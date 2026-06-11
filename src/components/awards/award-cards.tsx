"use client";

import { useMemo, useState } from "react";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { WC_2026_COUNTRIES, getCountryName } from "@/lib/countries";
import type { AwardDef } from "@/lib/awards";

type SaveState = "idle" | "saving" | "saved" | "error";

async function saveAward(
  awardType: string,
  value: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("/api/awards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ award_type: awardType, predicted_value: value }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      return { ok: false, error: json.error ?? "Could not save" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

function CardShell({
  def,
  children,
}: {
  def: AwardDef;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border-s bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-condensed text-lg font-bold uppercase tracking-tight">
          {def.label}
        </h2>
        <span className="font-condensed text-sm font-bold text-gold">
          {def.points} pts
        </span>
      </div>
      <p className="mt-0.5 text-xs text-t2">{def.hint}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function StatusLine({ state, error }: { state: SaveState; error: string | null }) {
  if (state === "saving")
    return (
      <span className="flex items-center gap-1.5 text-xs text-t3">
        <Spinner size={12} /> Saving…
      </span>
    );
  if (state === "saved")
    return (
      <span className="flex items-center gap-1.5 text-xs text-accent">
        <CheckCircleIcon className="h-3.5 w-3.5" /> Saved
      </span>
    );
  if (state === "error")
    return <span className="text-xs text-danger">{error}</span>;
  return null;
}

/** Tournament Winner — country picker (compact, bottom-sheet search). */
export function CountryAwardCard({
  def,
  initialValue,
  locked,
}: {
  def: AwardDef;
  initialValue: string;
  locked: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WC_2026_COUNTRIES;
    return WC_2026_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  async function pick(code: string) {
    setOpen(false);
    setValue(code);
    setState("saving");
    setError(null);
    const r = await saveAward(def.type, code);
    if (r.ok) {
      setState("saved");
    } else {
      setState("error");
      setError(r.error ?? "Could not save");
    }
  }

  return (
    <CardShell def={def}>
      {locked ? (
        <p className="text-sm font-semibold text-text">
          {value ? getCountryName(value) : "No pick"}
        </p>
      ) : (
        <>
          <button
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
          >
            <span className="flex items-center gap-2">
              {value ? (
                <>
                  <span className="grid h-6 w-8 place-items-center rounded bg-s2 font-condensed text-[11px] font-bold text-text">
                    {value}
                  </span>
                  <span className="text-sm text-text">{getCountryName(value)}</span>
                </>
              ) : (
                <span className="text-sm text-t3">Choose a team</span>
              )}
            </span>
            <ChevronRightIcon className="h-4 w-4 text-t3" />
          </button>
          <div className="mt-2 min-h-[1rem]">
            <StatusLine state={state} error={error} />
          </div>
        </>
      )}

      <BottomSheet open={open} onClose={() => setOpen(false)} ariaLabel="Pick the winner">
        <div className="pb-2">
          <h3 className="mb-3 font-condensed text-xl font-bold uppercase">
            Tournament Winner
          </h3>
          <Input
            placeholder="Search teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <div className="mt-3 max-h-[50vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              {filtered.map((c) => (
                <button
                  key={c.code}
                  onClick={() => pick(c.code)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${
                    value === c.code
                      ? "border-accent bg-accent-dim text-text"
                      : "border-border bg-surface text-t2 hover:bg-s2"
                  }`}
                >
                  <span className="grid h-6 w-8 shrink-0 place-items-center rounded bg-s3 text-[10px] font-bold text-text">
                    {c.code}
                  </span>
                  <span className="truncate">{getCountryName(c.code)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </CardShell>
  );
}

/** Player awards — free-text name, auto-saved on blur. */
export function PlayerAwardCard({
  def,
  initialValue,
  locked,
}: {
  def: AwardDef;
  initialValue: string;
  locked: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  async function commit() {
    const trimmed = value.trim();
    if (trimmed === initialValue || trimmed === "") {
      setState("idle");
      return;
    }
    setState("saving");
    setError(null);
    const r = await saveAward(def.type, trimmed);
    if (r.ok) {
      setState("saved");
    } else {
      setState("error");
      setError(r.error ?? "Could not save");
    }
  }

  if (locked) {
    return (
      <CardShell def={def}>
        <p className="text-sm font-semibold text-text">{value || "No pick"}</p>
      </CardShell>
    );
  }

  return (
    <CardShell def={def}>
      <Input
        placeholder="Player name"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setState("idle");
        }}
        onBlur={commit}
        autoComplete="off"
        rightSlot={
          state === "saving" ? (
            <Spinner size={16} className="text-t2" />
          ) : state === "saved" ? (
            <CheckCircleIcon className="h-5 w-5 text-accent" />
          ) : value ? (
            <PencilSquareIcon className="h-4 w-4 text-t3" />
          ) : null
        }
      />
      <div className="mt-2 min-h-[1rem]">
        {state === "error" && <StatusLine state={state} error={error} />}
      </div>
    </CardShell>
  );
}
