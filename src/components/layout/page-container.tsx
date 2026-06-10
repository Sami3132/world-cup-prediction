import { cn } from "@/lib/utils";

/** Centers content to the phone-column width with consistent horizontal padding. */
export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-content px-4", className)}>
      {children}
    </div>
  );
}
