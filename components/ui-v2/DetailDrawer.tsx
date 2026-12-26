"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export function DetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="fixed inset-0 border-0"
        style={{ backgroundColor: "var(--ui-backdrop)" }}
      />
      <aside
        className="relative z-10 flex h-full w-full max-w-[480px] flex-col border-l"
        style={{
          backgroundColor: "var(--ui-surface-1)",
          borderColor: "var(--ui-rule)",
          boxShadow: "var(--ui-shadow-pop)",
        }}
      >
        <header
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--ui-rule)" }}
        >
          <div className="min-w-0">
            <h2
              className="ui-font-display truncate text-[17px] font-semibold"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="ui-btn-secondary shrink-0 px-2"
            style={{ minHeight: "32px" }}
          >
            <X size={15} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <footer
            className="flex items-center justify-end gap-2 border-t px-5 py-3"
            style={{
              borderColor: "var(--ui-rule)",
              backgroundColor: "var(--ui-surface-2)",
            }}
          >
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );
}
