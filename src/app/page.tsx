"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, LiveDot } from "@/components/ui/badge";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";

/* World Cup 2026 opening match (approx). Drives the live countdown. */
const KICKOFF = new Date("2026-06-11T19:00:00Z");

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
        <HowItWorks />
        <DemoMatchCard />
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
    <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-accent-dim shadow-glow-green">
      <Image
        src="/FIFA-2026-World-Cup-White-Logo.png"
        alt="World Cup logo"
        width={32}
        height={32}
        className="h-full w-full object-contain"
        priority
      />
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
          Get started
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
    ["01", "Predict", "Call the result or the exact scoreline before kickoff"],
    ["02", "Score", "Earn points — stage multipliers stack toward the Final"],
    ["03", "Compete", "Top the global board, or just your group chat"],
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

type PeekRow = {
  rank: number;
  username: string;
  favoriteCountry: string;
  totalPoints: number;
};

// Shown until the real top 3 load (or if the board is still empty).
const DEMO_PEEK: PeekRow[] = [
  { rank: 1, username: "habtamu", favoriteCountry: "ETH", totalPoints: 2140 },
  { rank: 2, username: "ibrahim_k", favoriteCountry: "MAR", totalPoints: 1980 },
  { rank: 3, username: "abebe_wc", favoriteCountry: "BRA", totalPoints: 1755 },
];

// Medal circle for the rank number: gold → silver → bronze.
const MEDAL: Record<number, string> = {
  1: "bg-gold text-bg",
  2: "bg-silver text-bg",
  3: "bg-bronze text-bg",
};

function fmtPts(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

function LeaderboardPeek() {
  const [rows, setRows] = useState<PeekRow[]>(DEMO_PEEK);

  useEffect(() => {
    let active = true;
    fetch("/api/leaderboard/top?limit=3")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.rows?.length) setRows(json.rows.slice(0, 3));
      })
      .catch(() => {
        /* keep the demo rows */
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mt-14">
      <SectionLabel>The board</SectionLabel>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {rows.map((r, i) => (
          <div
            key={r.username}
            className={`flex items-center gap-3 px-4 py-3 ${
              i !== rows.length - 1 ? "border-b border-border" : ""
            }`}
          >
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-score text-sm font-extrabold tabular-nums ${
                MEDAL[r.rank] ?? "text-t2"
              }`}
            >
              {r.rank}
            </span>
            <FlagImage
              src={getCountryFlagSrc(r.favoriteCountry) ?? ""}
              code={r.favoriteCountry}
              name={r.favoriteCountry}
              size={24}
              className="rounded"
            />
            <span className="flex-1 truncate text-sm font-medium">
              @{r.username}
            </span>
            <span className="font-score text-lg font-extrabold tabular-nums text-accent">
              {fmtPts(r.totalPoints)}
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
        Join free and predict the opening match today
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
