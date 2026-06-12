"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FlagImage } from "@/components/ui/flag-image";
import { WC_2026_COUNTRIES, getCountryFlagSrc } from "@/lib/countries";

type Availability = "idle" | "checking" | "available" | "taken" | "invalid";
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

interface ProfileEditorProps {
  initialUsername: string;
  initialCountry: string;
  /** Whether a username change is currently allowed (cooldown elapsed). */
  canChangeUsername: boolean;
  /** Human-readable date the next change unlocks (when on cooldown). */
  usernameAvailableLabel: string | null;
}

export function ProfileEditor({
  initialUsername,
  initialCountry,
  canChangeUsername,
  usernameAvailableLabel,
}: ProfileEditorProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [username, setUsername] = useState(initialUsername);
  const [availability, setAvailability] = useState<Availability>("idle");
  const [country, setCountry] = useState(initialCountry);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usernameChanged =
    username.trim().toLowerCase() !== initialUsername.toLowerCase();
  const countryChanged = country !== initialCountry;

  // Debounced availability check — only when the name actually changed.
  useEffect(() => {
    if (!open || !canChangeUsername) return;
    if (!usernameChanged) return setAvailability("idle");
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
  }, [username, usernameChanged, open, canChangeUsername]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WC_2026_COUNTRIES;
    return WC_2026_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  function reset() {
    setUsername(initialUsername);
    setCountry(initialCountry);
    setQuery("");
    setAvailability("idle");
    setError(null);
  }

  function close() {
    if (saving) return;
    reset();
    setOpen(false);
  }

  const usernameBlocksSave =
    usernameChanged && (!canChangeUsername || availability !== "available");
  const canSave =
    (usernameChanged || countryChanged) && !usernameBlocksSave && !saving;

  async function save() {
    setSaving(true);
    setError(null);
    const body: Record<string, string> = {};
    if (usernameChanged && canChangeUsername) body.username = username.trim();
    if (countryChanged) body.favorite_country = country;

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Could not save changes");
        setSaving(false);
        return;
      }
      setOpen(false);
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error — try again");
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="ghost" fullWidth onClick={() => setOpen(true)}>
        <PencilSquareIcon className="h-5 w-5" />
        Edit profile
      </Button>

      <BottomSheet open={open} onClose={close} ariaLabel="Edit your profile">
        <div className="max-h-[80vh] overflow-y-auto pb-2">
          <h3 className="mb-4 font-condensed text-2xl font-bold uppercase tracking-tight">
            Edit profile
          </h3>

          {/* Username */}
          <Input
            label="Username"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            value={username}
            disabled={!canChangeUsername}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
            hint={
              canChangeUsername
                ? "3–20 characters · letters, numbers, underscores · changeable once a week"
                : `You can change your username again on ${usernameAvailableLabel}`
            }
            error={
              usernameChanged && availability === "invalid"
                ? "Only letters, numbers and underscores (3–20)"
                : usernameChanged && availability === "taken"
                  ? "That username is taken"
                  : undefined
            }
            rightSlot={
              usernameChanged ? (
                <AvailabilityIcon state={availability} />
              ) : null
            }
          />

          {/* Favorite country */}
          <div className="mt-6">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-t2">
              Favorite country
            </p>
            <Input
              placeholder="Search countries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <div className="mt-3 max-h-[40vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-2">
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
                        size={26}
                        className="shrink-0 rounded-md"
                      />
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 text-center text-sm text-danger">
              {error}
            </p>
          )}

          <div className="mt-5 flex gap-2">
            <Button variant="ghost" onClick={close} disabled={saving}>
              Cancel
            </Button>
            <Button fullWidth onClick={save} loading={saving} disabled={!canSave}>
              Save changes
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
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
