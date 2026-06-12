"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface JoinGroupButtonProps {
  code: string;
  /** Whether a signed-in, onboarded user is viewing. */
  isAuthed: boolean;
  /** Where to send signed-out visitors (login, with a return path). */
  loginHref: string;
}

export function JoinGroupButton({
  code,
  isAuthed,
  loginHref,
}: JoinGroupButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    if (!isAuthed) {
      router.push(loginHref);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(loginHref);
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Could not join");
        setLoading(false);
        return;
      }
      router.replace(`/groups/${json.slug}`);
      // If already on the group page (joining from its detail view), replace to
      // the same path is a no-op — refresh to re-render the RSC as a member.
      router.refresh();
    } catch {
      setError("Network error — try again");
      setLoading(false);
    }
  }

  return (
    <div>
      <Button fullWidth loading={loading} onClick={join}>
        {isAuthed ? "Join group" : "Sign in to join"}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
