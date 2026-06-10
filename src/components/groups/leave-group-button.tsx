"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightStartOnRectangleIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function LeaveGroupButton({
  slug,
  groupName,
}: {
  slug: string;
  groupName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/groups/${slug}/leave`, { method: "POST" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Could not leave group");
        setLoading(false);
        return;
      }
      router.replace("/groups");
    } catch {
      setError("Network error — try again");
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="ghost" fullWidth onClick={() => setOpen(true)}>
        <ArrowRightStartOnRectangleIcon className="h-5 w-5" />
        Leave group
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => !loading && setOpen(false)}
        onConfirm={confirm}
        title="Leave group?"
        description={`You'll be removed from "${groupName}". You can rejoin later with an invite link.`}
        confirmLabel="Leave"
        loading={loading}
        error={error}
      />
    </>
  );
}
