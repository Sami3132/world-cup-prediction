import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

type Variant = "primary" | "ghost" | "danger" | "gold";
type Size = "md" | "sm";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  loading?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-bg font-bold shadow-glow-green hover:bg-accent-strong",
  gold: "bg-gold text-bg font-bold shadow-glow-gold hover:bg-gold-strong",
  ghost:
    "bg-transparent border border-border-s text-text font-medium hover:bg-s2",
  danger: "bg-danger text-bg font-bold hover:opacity-90",
};

const SIZES: Record<Size, string> = {
  md: "py-3.5 px-5 rounded-xl text-base",
  sm: "py-2 px-3.5 rounded-lg text-sm min-h-[44px]",
};

/** Primary interactive button. 44px+ targets, press scale, focus ring, loading state. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      fullWidth,
      loading,
      disabled,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center gap-2 text-center transition-transform",
          "active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          "disabled:opacity-50 disabled:pointer-events-none",
          VARIANTS[variant],
          SIZES[size],
          fullWidth && "w-full",
          className,
        )}
        {...props}
      >
        {loading && <Spinner size={size === "sm" ? 16 : 18} />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
