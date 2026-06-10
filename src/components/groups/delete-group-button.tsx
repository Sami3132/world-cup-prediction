"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrashIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function DeleteGroupButton({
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
      const res = await fetch(`/api/groups/${slug}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? "Could not delete group");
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
      <Button variant="danger" fullWidth onClick={() => setOpen(true)}>
        <TrashIcon className="h-5 w-5" />
        Delete group
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => !loading && setOpen(false)}
        onConfirm={confirm}
        title="Delete group?"
        description={`"${groupName}" and all its members will be permanently removed. This can't be undone.`}
        confirmLabel="Delete"
        loading={loading}
        error={error}
      />
    </>
  );
}
