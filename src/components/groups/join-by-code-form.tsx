"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Compact "join with a code" control for the groups list. Accepts either a raw
 * invite code or a pasted invite URL (we extract the ?code= or trailing segment).
 */
export function JoinByCodeForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function extractCode(input: string): string {
    const trimmed = input.trim();
    // Pasted a URL? Pull ?code=… first, else the last path segment.
    try {
      const url = new URL(trimmed);
      const q = url.searchParams.get("code");
      if (q) return q;
      const seg = url.pathname.split("/").filter(Boolean).pop();
      if (seg) return seg;
    } catch {
      /* not a URL — treat as a raw code */
    }
    return trimmed;
  }

  async function submit() {
    const code = extractCode(value);
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not join");
        setLoading(false);
        return;
      }
      router.replace(`/groups/${json.slug}`);
    } catch {
      setError("Network error — try again");
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      <div className="flex-1">
        <Input
          placeholder="Invite code or link"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error ?? undefined}
        />
      </div>
      <Button
        variant="ghost"
        loading={loading}
        disabled={!value.trim()}
        onClick={submit}
        className="h-[46px] self-start"
      >
        Join
      </Button>
    </div>
  );
}
