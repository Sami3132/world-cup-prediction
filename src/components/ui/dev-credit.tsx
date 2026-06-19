import { cn } from "@/lib/utils";

/** The developer's Telegram. */
const TELEGRAM_URL = "https://t.me/samiguish";

/**
 * "Developed by @samiguish" credit — the handle links to Telegram (new tab).
 * Reused across the about modal, auth/onboarding, invite landing, and profile.
 */
export function DevCredit({ className }: { className?: string }) {
  return (
    <p className={cn("text-center text-md text-t3", className)}>
      Developed by{" "}
      <a
        href={TELEGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-accent underline-offset-2 hover:underline"
      >
        @samiguish
      </a>
    </p>
  );
}
