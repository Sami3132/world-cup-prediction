import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  rightSlot?: React.ReactNode;
}

/** Text input with optional label, hint, inline error, and a right-aligned slot. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, rightSlot, className, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const describedBy = error
      ? `${inputId}-error`
      : hint
        ? `${inputId}-hint`
        : undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-t2"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            className={cn(
              "min-h-[44px] w-full rounded-xl border bg-s3 px-4 py-3 text-text placeholder-t3",
              "focus:outline-none focus:ring-2 focus:ring-accent/40",
              error
                ? "border-danger focus:border-danger focus:ring-danger/30"
                : "border-border-s focus:border-accent",
              rightSlot && "pr-11",
              className,
            )}
            {...props}
          />
          {rightSlot && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              {rightSlot}
            </span>
          )}
        </div>
        {error ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="mt-1.5 text-xs text-danger"
          >
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-t2">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";
