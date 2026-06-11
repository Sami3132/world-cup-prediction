"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeInviteCode } from "@/lib/utils";
import { LockClosedIcon, GlobeAltIcon } from "@heroicons/react/24/outline";

type Visibility = "private" | "public";

export function CreateGroupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [inviteTouched, setInviteTouched] = useState(false);
  const [inviteAvailable, setInviteAvailable] = useState<boolean | null>(null);
  const [inviteChecking, setInviteChecking] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameValid = name.trim().length >= 2 && name.trim().length <= 40;
  const normalizedInviteCode = normalizeInviteCode(inviteCodeInput);

  useEffect(() => {
    if (!inviteTouched) {
      setInviteCodeInput(normalizeInviteCode(name));
    }
  }, [inviteTouched, name]);

  useEffect(() => {
    const code = normalizedInviteCode;
    if (!code) {
      setInviteAvailable(null);
      setInviteChecking(false);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setInviteChecking(true);
      try {
        const res = await fetch(
          `/api/groups/invite-code-available?code=${encodeURIComponent(code)}`,
        );
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        setInviteAvailable(!!json.available);
      } catch {
        if (!active) return;
        setInviteAvailable(null);
      } finally {
        if (active) setInviteChecking(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [normalizedInviteCode]);

  const inviteValid = normalizedInviteCode.length >= 3;
  const inviteInteracted = inviteTouched || inviteCodeInput.trim().length > 0;
  const inviteError =
    inviteInteracted && inviteValid && inviteAvailable === false
      ? "Invite link already taken"
      : inviteInteracted && inviteValid
        ? null
        : inviteInteracted
          ? "Use 3-32 characters: lowercase letters, numbers, and hyphens"
          : null;

  const canSubmit =
    nameValid &&
    inviteValid &&
    inviteAvailable === true &&
    !inviteChecking &&
    !submitting;

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          is_public: visibility === "public",
          invite_code: normalizedInviteCode,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Something went wrong");
        setSubmitting(false);
        return;
      }
      // Straight to the new group — its invite link is shown immediately.
      router.replace(`/groups/${json.slug}`);
    } catch {
      setError("Network error — try again");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Input
        label="Group name"
        autoFocus
        maxLength={40}
        placeholder="Office Picks"
        value={name}
        onChange={(e) => setName(e.target.value)}
        hint="2–40 characters"
      />

      <Input
        label="Description (optional)"
        maxLength={200}
        placeholder="Bragging rights on the line"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <Input
        label="Invite link"
        maxLength={32}
        placeholder="dormies"
        value={inviteCodeInput}
        onChange={(e) => {
          setInviteTouched(true);
          setInviteCodeInput(e.target.value.toLowerCase());
        }}
        onBlur={() => setInviteCodeInput(normalizeInviteCode(inviteCodeInput))}
        error={inviteError}
        hint={
          inviteChecking
            ? "Checking availability..."
            : `Your link will be /g/${normalizedInviteCode || "your-link"}`
        }
      />

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-t2">
          Visibility
        </legend>
        <div className="space-y-2">
          <VisibilityOption
            selected={visibility === "private"}
            onSelect={() => setVisibility("private")}
            icon={<LockClosedIcon className="h-5 w-5" />}
            title="Private"
            subtitle="Invite only — join via link"
          />
          <VisibilityOption
            selected={visibility === "public"}
            onSelect={() => setVisibility("public")}
            icon={<GlobeAltIcon className="h-5 w-5" />}
            title="Public"
            subtitle="Anyone can discover and join"
          />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}

      <Button
        fullWidth
        loading={submitting}
        disabled={!canSubmit}
        onClick={submit}
      >
        Create group
      </Button>
    </div>
  );
}

function VisibilityOption({
  selected,
  onSelect,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
        selected
          ? "border-accent bg-accent-dim"
          : "border-border bg-surface hover:bg-s2"
      }`}
    >
      <span className={selected ? "text-accent" : "text-t2"}>{icon}</span>
      <span className="flex-1">
        <span className="block text-sm font-semibold text-text">{title}</span>
        <span className="block text-xs text-t2">{subtitle}</span>
      </span>
      <span
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
          selected ? "border-accent" : "border-border-s"
        }`}
      >
        {selected && <span className="h-2.5 w-2.5 rounded-full bg-accent" />}
      </span>
    </button>
  );
}
