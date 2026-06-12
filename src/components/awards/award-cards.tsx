"use client";

import { useMemo, useState } from "react";
import {
  CheckCircleIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FlagImage } from "@/components/ui/flag-image";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  WC_2026_COUNTRIES,
  getCountryName,
  getCountryFlagSrc,
} from "@/lib/countries";
import { playersForFilter, type Player } from "@/lib/players";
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
                  <FlagImage
                    src={getCountryFlagSrc(value) ?? ""}
                    code={value}
                    name={getCountryName(value)}
                    size={24}
                    className="shrink-0 rounded"
                  />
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
                  <FlagImage
                    src={getCountryFlagSrc(c.code) ?? ""}
                    code={c.code}
                    name={getCountryName(c.code)}
                    size={24}
                    className="shrink-0 rounded"
                  />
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

function PlayerRow({ p }: { p: Player }) {
  return (
    <span className="flex items-center gap-2">
      <FlagImage
        src={getCountryFlagSrc(p.code) ?? ""}
        code={p.code}
        name={getCountryName(p.code)}
        size={22}
        className="shrink-0 rounded"
      />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm text-text">{p.name}</span>
        <span className="truncate text-[11px] text-t3">
          {p.pos} · {p.club}
        </span>
      </span>
    </span>
  );
}

/** Player awards — pick from the eligible squad list (bottom-sheet search). */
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
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  const pool = useMemo(
    () => playersForFilter(def.filter ?? "all"),
    [def.filter],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? pool.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.club.toLowerCase().includes(q) ||
            getCountryName(p.code).toLowerCase().includes(q),
        )
      : pool;
    // Cap the rendered list — the full pool can be ~1.3k rows.
    return list.slice(0, 100);
  }, [query, pool]);

  const selected = useMemo(
    () => pool.find((p) => p.name === value),
    [pool, value],
  );

  async function pick(name: string) {
    setOpen(false);
    setQuery("");
    setValue(name);
    setState("saving");
    setError(null);
    const r = await saveAward(def.type, name);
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
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
      >
        {selected ? (
          <PlayerRow p={selected} />
        ) : value ? (
          // Pre-existing free-text pick from before the picker existed.
          <span className="text-sm text-text">{value}</span>
        ) : (
          <span className="text-sm text-t3">Choose a player</span>
        )}
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-t3" />
      </button>
      <div className="mt-2 min-h-[1rem]">
        <StatusLine state={state} error={error} />
      </div>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel={`Pick the ${def.label}`}
      >
        <div className="pb-2">
          <h3 className="mb-3 font-condensed text-xl font-bold uppercase">
            {def.label}
          </h3>
          <Input
            placeholder="Search players, clubs, teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <div className="mt-3 max-h-[55vh] space-y-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-t3">
                No players found
              </p>
            ) : (
              filtered.map((p) => (
                <button
                  key={`${p.code}-${p.name}`}
                  onClick={() => pick(p.name)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left ${
                    value === p.name
                      ? "border-accent bg-accent-dim"
                      : "border-border bg-surface hover:bg-s2"
                  }`}
                >
                  <PlayerRow p={p} />
                  {value === p.name && (
                    <CheckCircleIcon className="h-5 w-5 shrink-0 text-accent" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </BottomSheet>
    </CardShell>
  );
}
