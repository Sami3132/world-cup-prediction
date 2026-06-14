import { cn } from "@/lib/utils";

/**
 * A pulsing placeholder block for loading states. Used by route `loading.tsx`
 * skeletons so navigations show instant feedback while the server renders.
 * Respects `prefers-reduced-motion` (the pulse is dropped for those users).
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-md bg-s2 motion-reduce:animate-none",
        className,
      )}
    />
  );
}
