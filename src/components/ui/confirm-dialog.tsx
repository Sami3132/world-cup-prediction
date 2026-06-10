"use client";

import { BottomSheet } from "./bottom-sheet";
import { Button, type ButtonProps } from "./button";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonProps["variant"];
  loading?: boolean;
  error?: string | null;
}

/** Destructive-action confirmation in a bottom sheet. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  loading,
  error,
}: ConfirmDialogProps) {
  return (
    <BottomSheet open={open} onClose={onClose} ariaLabel={title}>
      <div className="pb-2">
        <h2 className="font-condensed text-2xl font-bold uppercase tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm text-t2">{description}</p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-5 flex gap-2">
          <Button variant="ghost" fullWidth onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            fullWidth
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
