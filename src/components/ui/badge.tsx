import { cn } from "@/lib/utils";

type Variant =
  | "neutral"
  | "accent"
  | "gold"
  | "danger"
  | "live"
  | "warning";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
}

const VARIANTS: Record<Variant, string> = {
  neutral: "bg-s3 text-t2",
  accent: "bg-accent-dim text-accent",
  gold: "bg-gold-dim text-gold",
  danger: "bg-danger-dim text-danger",
  warning: "bg-warning-dim text-warning",
  live: "bg-danger-dim text-live",
};

/** Small uppercase pill. Use for stage labels, points tiers, statuses. */
export function Badge({
  variant = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide",
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/** Pulsing red dot for live matches. */
export function LiveDot() {
  return <span className="h-1.5 w-1.5 rounded-full bg-live animate-live-pulse" />;
}
