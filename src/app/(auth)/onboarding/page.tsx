"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { FlagImage } from "@/components/ui/flag-image";
import { DevCredit } from "@/components/ui/dev-credit";
import { WC_2026_COUNTRIES, getCountryFlagSrc } from "@/lib/countries";
import { CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";

type Availability = "idle" | "checking" | "available" | "taken" | "invalid";
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState("");
  const [availability, setAvailability] = useState<Availability>("idle");
  const [country, setCountry] = useState<string>("");
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounced availability check.
  useEffect(() => {
    if (!username) return setAvailability("idle");
    if (!USERNAME_RE.test(username)) return setAvailability("invalid");

    setAvailability("checking");
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/username-available?u=${encodeURIComponent(username)}`,
          { signal: ctrl.signal },
        );
        const json = await res.json();
        setAvailability(json.available ? "available" : "taken");
      } catch {
        /* aborted */
      }
    }, 400);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [username]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WC_2026_COUNTRIES;
    return WC_2026_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, favorite_country: country }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Something went wrong");
        setSubmitting(false);
        return;
      }
      // Honor an invite (or other) return path carried through sign-in.
      const redirect = new URLSearchParams(window.location.search).get(
        "redirect",
      );
      router.replace(redirect && redirect.startsWith("/") ? redirect : "/home");
    } catch {
      setError("Network error — try again");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-content flex-col px-5 pb-10 pt-safe">
      {/* Progress */}
      <div className="mt-6 flex gap-2">
        {[1, 2].map((s) => (
          <span
            key={s}
            className={`h-1 flex-1 rounded-full ${
              s <= step ? "bg-accent" : "bg-s3"
            }`}
          />
        ))}
      </div>

      {step === 1 ? (
        <div className="flex flex-1 flex-col pt-10">
          <h1 className="font-condensed text-4xl font-extrabold uppercase tracking-tight">
            Pick a username
          </h1>
          <p className="mt-1.5 text-sm text-t2">
            This is how friends find you on the leaderboard.
          </p>

          <div className="mt-8">
            <Input
              label="Username"
              autoFocus
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="habtamu"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
              hint="3–20 characters · letters, numbers, underscores"
              error={
                availability === "invalid"
                  ? "Only letters, numbers and underscores (3–20)"
                  : availability === "taken"
                    ? "That username is taken"
                    : undefined
              }
              rightSlot={<AvailabilityIcon state={availability} />}
            />
          </div>

          <div className="mt-auto pt-8">
            <Button
              fullWidth
              disabled={availability !== "available"}
              onClick={() => setStep(2)}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col pt-10">
          <h1 className="font-condensed text-4xl font-extrabold uppercase tracking-tight">
            Who do you support?
          </h1>
          <p className="mt-1.5 text-sm text-t2">
            Pick your nation — you can filter the leaderboard by fellow fans.
          </p>

          <div className="mt-6">
            <Input
              placeholder="Search countries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="-mx-1 mt-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 gap-2 px-1">
              {filteredCountries.map((c) => {
                const selected = country === c.code;
                return (
                  <button
                    key={c.code}
                    onClick={() => setCountry(c.code)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? "border-accent bg-accent-dim text-text"
                        : "border-border bg-surface text-t2 hover:bg-s2"
                    }`}
                  >
                    <FlagImage
                      src={getCountryFlagSrc(c.code) ?? ""}
                      code={c.code}
                      name={c.name}
                      size={28}
                      className="rounded-md"
                    />
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-center text-sm text-danger">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-2 pt-2">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              fullWidth
              disabled={!country}
              loading={submitting}
              onClick={submit}
            >
              Start predicting
            </Button>
          </div>
        </div>
      )}

      {/* Escape hatch: you're signed in but not onboarded yet. Without this, the
          app would keep bouncing you here with no way to switch accounts. */}
      <form
        action="/auth/signout?next=/login"
        method="post"
        className="mt-6 text-center"
      >
        <button
          type="submit"
          className="text-sm font-medium text-t2 underline-offset-4 hover:text-text hover:underline"
        >
          Wrong account? Sign out
        </button>
      </form>

      <DevCredit className="mt-6" />
    </div>
  );
}

function AvailabilityIcon({ state }: { state: Availability }) {
  if (state === "checking") return <Spinner size={18} className="text-t2" />;
  if (state === "available")
    return <CheckCircleIcon className="h-5 w-5 text-accent" />;
  if (state === "taken" || state === "invalid")
    return <XCircleIcon className="h-5 w-5 text-danger" />;
  return null;
}
