"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryName } from "@/lib/countries";

export interface MemberListItem {
  userId: string;
  username: string;
  favoriteCountry: string;
  isAdmin: boolean;
}

interface MemberListProps {
  slug: string;
  members: MemberListItem[];
  /** Whether the viewer is the group admin (shows remove controls). */
  canManage: boolean;
}

export function MemberList({ slug, members, canManage }: MemberListProps) {
  const router = useRouter();
  const [target, setTarget] = useState<MemberListItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/groups/${slug}/members/${target.userId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Could not remove member");
        setLoading(false);
        return;
      }
      setTarget(null);
      setLoading(false);
      router.refresh();
    } catch {
      setError("Network error — try again");
      setLoading(false);
    }
  }

  return (
    <>
      <ul className="divide-y divide-border rounded-2xl border border-border-s bg-surface">
        {members.map((m) => (
          <li key={m.userId} className="flex items-center gap-3 px-4 py-3">
            {m.favoriteCountry ? (
              <FlagImage
                src={`/2026-world-cup-qualifiers-country-flags/${getCountryName(m.favoriteCountry)}.jpg`}
                code={m.favoriteCountry}
                name={getCountryName(m.favoriteCountry)}
                size={32}
                className="shrink-0 rounded"
              />
            ) : (
              <span className="grid h-8 w-10 shrink-0 place-items-center rounded bg-s3 font-condensed text-[11px] font-bold text-text">
                —
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-sm text-text">
              {m.username}
            </span>
            {m.isAdmin && <Badge variant="accent">Admin</Badge>}
            {canManage && !m.isAdmin && (
              <button
                onClick={() => {
                  setError(null);
                  setTarget(m);
                }}
                aria-label={`Remove ${m.username}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-t3 hover:bg-s2 hover:text-danger"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!target}
        onClose={() => !loading && setTarget(null)}
        onConfirm={remove}
        title="Remove member?"
        description={
          target
            ? `${target.username} will be removed from the group. They can rejoin with an invite link.`
            : undefined
        }
        confirmLabel="Remove"
        loading={loading}
        error={error}
      />
    </>
  );
}
