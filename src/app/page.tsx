"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, LiveDot } from "@/components/ui/badge";
import { FlagImage } from "@/components/ui/flag-image";

/* World Cup 2026 opening match (approx). Drives the live countdown. */
const KICKOFF = new Date("2026-06-11T16:00:00Z");

type Remaining = { days: number; hours: number; mins: number; secs: number };

function getRemaining(): Remaining {
  const diff = Math.max(0, KICKOFF.getTime() - Date.now());
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    mins: Math.floor((s % 3600) / 60),
    secs: s % 60,
  };
}

export default function Home() {
  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto w-full max-w-content px-4 pb-24">
        <Hero />
        <DemoMatchCard />
        <HowItWorks />
        <LeaderboardPeek />
        <FinalCta />
      </main>
      <footer className="mx-auto max-w-content px-4 pb-10 text-center text-xs text-t3">
        World Cup Predictor 2026 · Built for the group chat
      </footer>
    </div>
  );
}

/* ───────────────────────── Header ───────────────────────── */
function Header() {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-[52px] max-w-content items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <LogoMark />
          <span className="font-condensed text-lg font-extrabold uppercase tracking-tight">
            WC Predictor
          </span>
        </div>
        <Button size="sm" variant="ghost" onClick={() => router.push("/home")}>
          Sign in
        </Button>
      </div>
    </header>
  );
}

function LogoMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-dim shadow-glow-green">
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-accent" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7l2.5 1.8-1 3h-3l-1-3L12 7z" fill="currentColor" />
      </svg>
    </span>
  );
}

/* ───────────────────────── Hero ───────────────────────── */
function Hero() {
  const router = useRouter();
  const [t, setT] = useState<Remaining | null>(null);

  useEffect(() => {
    setT(getRemaining());
    const id = setInterval(() => setT(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="pt-10">
      {/* <Badge variant="gold">
        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
        Kicks off June 2026
      </Badge> */}

      <h1 className="mt-4 font-condensed text-[52px] font-extrabold uppercase leading-[0.92] tracking-tight text-balance">
        Predict the
        <br />
        <span className="bg-gradient-to-r from-accent to-gold bg-clip-text text-transparent">
          World Cup
        </span>
        <br />
        2026
      </h1>

      <p className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-t2">
        Call every scoreline, lock your award picks, and settle it once and for
        all on the leaderboard.
      </p>

      <div className="mt-6 grid grid-cols-4 gap-2">
        {(
          [
            ["Days", t?.days],
            ["Hrs", t?.hours],
            ["Min", t?.mins],
            ["Sec", t?.secs],
          ] as const
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-border bg-surface px-2 py-3 text-center shadow-soft"
          >
            <div className="font-score text-3xl font-extrabold tabular-nums text-gold">
              {value === undefined ? "--" : String(value).padStart(2, "0")}
            </div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-t2">
              {label}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-2.5">
        <Button fullWidth onClick={() => router.push("/home")}>
          Get started — it&apos;s free
        </Button>
        <Button fullWidth variant="ghost" onClick={() => router.push("/home")}>
          I already have an account
        </Button>
      </div>
    </section>
  );
}

/* ─────────────────── Demo match card ─────────────────── */
function DemoMatchCard() {
  const router = useRouter();
  return (
    <section className="mt-12">
      <SectionLabel>Live right now</SectionLabel>
      <div className="rounded-3xl border border-border-s bg-surface p-4 shadow-glow-green">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-widest text-t2">
            Group A
          </span>
          <Badge variant="live">
            <LiveDot />
            Live 67&apos;
          </Badge>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <Team code="BRA" name="Brazil" />
          <div className="font-score text-5xl font-extrabold tabular-nums">
            <span className="text-text">2</span>
            <span className="mx-2 text-t3">—</span>
            <span className="text-text">1</span>
          </div>
          <Team code="USA" name="United States" align="right" />
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-s2 px-3 py-2.5">
          <span className="text-xs text-t2">
            Your pick: <span className="font-semibold text-text">2 – 1</span>
          </span>
          <Badge variant="accent">+20.0 pts</Badge>
        </div>
      </div>

      <div className="mt-3 rounded-3xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-widest text-t2">
            Group C · in 2h 15m
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <Team code="ARG" name="Argentina" />
          <span className="font-score text-2xl font-bold text-t3">vs</span>
          <Team code="FRA" name="France" align="right" />
        </div>
        <div className="mt-4">
          <Button fullWidth onClick={() => router.push("/predict")}>
            Predict
          </Button>
        </div>
      </div>
    </section>
  );
}

function Team({
  code,
  name,
  align = "left",
}: {
  code: string;
  name: string;
  align?: "left" | "right";
}) {
  return (
    <div
      className={`flex w-20 flex-col ${align === "right" ? "items-end" : "items-start"}`}
    >
      <FlagImage src="" code={code} name={name} size={36} />
      <span className="mt-1.5 truncate text-[11px] text-t2">{name}</span>
    </div>
  );
}

/* ─────────────────── How it works ─────────────────── */
function HowItWorks() {
  const steps = [
    ["01", "Predict", "Call the result or the exact scoreline before kickoff."],
    ["02", "Score", "Earn points — stage multipliers stack toward the Final."],
    ["03", "Compete", "Top the global board, or just your group chat."],
  ] as const;

  return (
    <section className="mt-14">
      <SectionLabel>How it works</SectionLabel>
      <div className="space-y-3">
        {steps.map(([n, title, body]) => (
          <div
            key={n}
            className="flex gap-4 rounded-2xl border border-border bg-surface p-4"
          >
            <span className="font-score text-3xl font-extrabold tabular-nums text-accent">
              {n}
            </span>
            <div>
              <h3 className="font-condensed text-lg font-bold uppercase tracking-tight">
                {title}
              </h3>
              <p className="mt-0.5 text-sm leading-relaxed text-t2">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────── Leaderboard peek ─────────────────── */
function LeaderboardPeek() {
  const rows = [
    [1, "habtamu", "2,140", true],
    [2, "ibrahim_k", "1,980", false],
    [3, "sami_wc", "1,755", false],
  ] as const;

  return (
    <section className="mt-14">
      <SectionLabel>The board</SectionLabel>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {rows.map(([rank, user, pts, top], i) => (
          <div
            key={user}
            className={`flex items-center gap-3 px-4 py-3 ${
              i !== rows.length - 1 ? "border-b border-border" : ""
            } ${top ? "bg-gold-dim" : ""}`}
          >
            <span
              className={`w-7 font-score text-lg font-extrabold tabular-nums ${
                top ? "text-gold" : "text-t2"
              }`}
            >
              {rank}
            </span>
            <span className="grid h-6 w-6 place-items-center rounded bg-s3 text-[10px] font-bold text-t2">
              {user.slice(0, 2).toUpperCase()}
            </span>
            <span className="flex-1 text-sm font-medium">@{user}</span>
            <span
              className={`font-score text-lg font-extrabold tabular-nums ${
                top ? "text-gold" : "text-accent"
              }`}
            >
              {pts}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────── Final CTA ─────────────────── */
function FinalCta() {
  const router = useRouter();
  return (
    <section className="mt-14 rounded-3xl border border-border-s bg-s2 p-6 text-center shadow-soft">
      <h2 className="font-condensed text-3xl font-extrabold uppercase tracking-tight">
        Your bracket is calling
      </h2>
      <p className="mx-auto mt-2 max-w-[32ch] text-sm text-t2">
        Join free and predict the opening match today.
      </p>
      <div className="mt-5">
        <Button fullWidth onClick={() => router.push("/home")}>
          Sign up free
        </Button>
      </div>
    </section>
  );
}

/* ─────────────────── Shared ─────────────────── */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-t2">
      {children}
    </h2>
  );
}
