import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/** Centered placeholder for empty lists / not-yet-available content. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-s2 text-t2">
          {icon}
        </div>
      )}
      <h3 className="font-condensed text-xl font-bold uppercase tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-[36ch] text-sm text-t2">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
