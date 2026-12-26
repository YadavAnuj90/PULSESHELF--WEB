"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  busy = false,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ui-confirm-title"
      aria-describedby="ui-confirm-desc"
    >
      <button
        type="button"
        aria-label="Cancel"
        disabled={busy}
        onClick={onCancel}
        className="fixed inset-0 border-0"
        style={{ backgroundColor: "var(--ui-backdrop)" }}
      />
      <div
        className="relative z-10 w-full max-w-md rounded-2xl p-6"
        style={{
          backgroundColor: "var(--ui-surface-1)",
          boxShadow: "var(--ui-shadow-pop)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: destructive ? "var(--ui-coral-wash)" : "var(--ui-brand-wash)",
              color: destructive ? "var(--ui-coral-text)" : "var(--ui-brand-text)",
            }}
          >
            <AlertTriangle size={18} />
          </span>
          <button
            type="button"
            aria-label="Close dialog"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg p-1.5"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            <X size={16} />
          </button>
        </div>

        <h2
          id="ui-confirm-title"
          className="ui-font-display mt-4 text-[18px] font-semibold"
          style={{ color: "var(--ui-text-primary)" }}
        >
          {title}
        </h2>
        <p
          id="ui-confirm-desc"
          className="mt-1.5 text-[13px] leading-5"
          style={{ color: "var(--ui-text-muted)" }}
        >
          {description}
        </p>

        {children && <div className="mt-4">{children}</div>}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="ui-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="ui-btn-primary"
            style={
              destructive
                ? {
                    backgroundColor: "var(--ui-coral-text)",
                    color: "var(--ui-surface-1)",
                  }
                : undefined
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
