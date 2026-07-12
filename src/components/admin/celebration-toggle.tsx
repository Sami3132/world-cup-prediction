"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function CelebrationToggle({ active }: { active: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/celebration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !active }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Failed");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border-s bg-surface p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
            <SparklesIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-text">
              Celebration {active ? "is live" : "not published"}
            </p>
            <p className="text-xs text-t3">
              {active
                ? "Users who joined before publish see confetti + winner."
                : "Publish after all matches and awards are settled."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {active && (
            <Badge variant="accent">Live</Badge>
          )}
          <Button
            size="sm"
            loading={loading}
            onClick={toggle}
            className={active ? "bg-danger text-white hover:bg-danger/90" : ""}
          >
            {active ? "Unpublish" : "🎉 Publish"}
          </Button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
