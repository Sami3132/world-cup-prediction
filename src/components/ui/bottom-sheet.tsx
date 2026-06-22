"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Accessible label for the dialog. */
  ariaLabel?: string;
  /**
   * Height utility for the sheet. Defaults to content-driven (`max-h-[92dvh]`).
   * Pass a fixed height (e.g. "h-[82dvh]") to keep the sheet's top edge stable
   * when inner content expands/collapses.
   */
  height?: string;
}

/**
 * Mobile bottom sheet: slides up, drag-down or backdrop-tap to dismiss.
 * Respects prefers-reduced-motion. Locks body scroll while open.
 */
export function BottomSheet({
  open,
  onClose,
  children,
  ariaLabel = "Dialog",
  height,
}: BottomSheetProps) {
  const reduce = useReducedMotion();

  // Portal to <body> so the fixed overlay is positioned against the viewport.
  // Rendering inline would otherwise be trapped by any ancestor with a
  // transform/filter/backdrop-filter (e.g. the blurred TopBar), which becomes
  // the containing block for `position: fixed` children.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Lock background scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]">
          {/* Scrim */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={cn(
              "absolute inset-x-0 bottom-0 mx-auto flex max-w-content flex-col rounded-t-3xl border-t border-border-s bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] shadow-soft",
              height ?? "max-h-[92dvh]",
            )}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={
              reduce
                ? { duration: 0.15 }
                : { type: "spring", damping: 32, stiffness: 360 }
            }
            drag={reduce ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={handleDragEnd}
          >
            {/* Drag handle (fixed; the body below scrolls) */}
            <div className="flex shrink-0 justify-center pt-3 pb-1">
              <span className="h-1.5 w-10 rounded-full bg-s3" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
