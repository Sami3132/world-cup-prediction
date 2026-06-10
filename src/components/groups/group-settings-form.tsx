"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LockClosedIcon, GlobeAltIcon } from "@heroicons/react/24/outline";

interface GroupSettingsFormProps {
  slug: string;
  initialName: string;
  initialDescription: string;
  initialIsPublic: boolean;
}

export function GroupSettingsForm({
  slug,
  initialName,
  initialDescription,
  initialIsPublic,
}: GroupSettingsFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const nameValid = name.trim().length >= 2 && name.trim().length <= 40;
  const dirty =
    name.trim() !== initialName ||
    description.trim() !== initialDescription ||
    isPublic !== initialIsPublic;

  async function save() {
    if (!nameValid || !dirty) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/groups/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          is_public: isPublic,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not save");
        setSaving(false);
        return;
      }
      setSaved(true);
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error — try again");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Input
        label="Group name"
        maxLength={40}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setSaved(false);
        }}
        hint="2–40 characters"
      />
      <Input
        label="Description"
        maxLength={200}
        placeholder="Optional"
        value={description}
        onChange={(e) => {
          setDescription(e.target.value);
          setSaved(false);
        }}
      />

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-t2">
          Visibility
        </legend>
        <div className="space-y-2">
          <VisibilityOption
            selected={!isPublic}
            onSelect={() => {
              setIsPublic(false);
              setSaved(false);
            }}
            icon={<LockClosedIcon className="h-5 w-5" />}
            title="Private"
            subtitle="Invite only — join via link"
          />
          <VisibilityOption
            selected={isPublic}
            onSelect={() => {
              setIsPublic(true);
              setSaved(false);
            }}
            icon={<GlobeAltIcon className="h-5 w-5" />}
            title="Public"
            subtitle="Anyone can discover and join"
          />
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <Button
        fullWidth
        loading={saving}
        disabled={!nameValid || !dirty}
        onClick={save}
      >
        {saved && !dirty ? "Saved" : "Save changes"}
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
