"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Accessible label for the dialog. */
  ariaLabel?: string;
  /** Extra classes for the dialog card (e.g. a glow or max-width override). */
  className?: string;
}

/**
 * Centered modal dialog: fades/zooms in over a dimmed page. Portals to <body>
 * (so the fixed overlay escapes any transformed ancestor), locks background
 * scroll, closes on Escape or backdrop tap, and respects reduced motion.
 *
 * The bottom-anchored counterpart is `BottomSheet`.
 */
export function Modal({
  open,
  onClose,
  children,
  ariaLabel = "Dialog",
  className,
}: ModalProps) {
  const reduce = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Scrim */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          {/* Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={cn(
              "relative z-10 max-h-[88dvh] w-full max-w-[440px] overflow-y-auto overscroll-contain rounded-3xl border border-border-s bg-surface shadow-soft",
              className,
            )}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={
              reduce
                ? { duration: 0.15 }
                : { type: "spring", damping: 28, stiffness: 340 }
            }
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
