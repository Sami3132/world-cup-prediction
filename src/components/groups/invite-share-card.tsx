"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CheckIcon,
  ClipboardIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";

interface InviteShareCardProps {
  groupName: string;
  /** Full, shareable invite URL (includes ?code=). */
  inviteUrl: string;
  /** The short code, shown in monospace as the human-facing link. */
  displayPath: string;
}

/**
 * Invite link card: tap-to-copy monospace link + Copy / Share actions.
 * Share uses the Web Share API where available (iOS Safari, Android Chrome),
 * falling back to clipboard copy everywhere else.
 */
export function InviteShareCard({
  groupName,
  inviteUrl,
  displayPath,
}: InviteShareCardProps) {
  const [copied, setCopied] = useState(false);
  const [canShare] = useState(
    () => typeof navigator !== "undefined" && "share" in navigator,
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the link is still selectable above */
    }
  }

  async function share() {
    const payload = {
      title: `Join ${groupName} on WC Predictor`,
      text: `Join my World Cup 2026 prediction group "${groupName}".`,
      url: inviteUrl,
    };
    try {
      if (canShare) await navigator.share(payload);
      else await copy();
    } catch {
      /* user dismissed the share sheet — no-op */
    }
  }

  return (
    <section className="rounded-2xl border border-border-s bg-surface p-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-t3">
        Invite link
      </h2>

      <button
        onClick={copy}
        title="Tap to copy"
        className="mt-2 flex w-full items-center justify-between gap-3 rounded-xl bg-s3 px-3 py-2.5 text-left"
      >
        <span className="truncate font-mono text-sm text-text">
          {displayPath}
        </span>
        {copied ? (
          <CheckIcon className="h-4 w-4 shrink-0 text-accent" />
        ) : (
          <ClipboardIcon className="h-4 w-4 shrink-0 text-t2" />
        )}
      </button>

      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="ghost" fullWidth onClick={copy}>
          {copied ? (
            <>
              <CheckIcon className="h-4 w-4" /> Copied
            </>
          ) : (
            <>
              <ClipboardIcon className="h-4 w-4" /> Copy link
            </>
          )}
        </Button>
        <Button size="sm" fullWidth onClick={share}>
          <ShareIcon className="h-4 w-4" />
          Share
        </Button>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-t3">
        Anyone with this link can join {groupName}.
      </p>
    </section>
  );
}
