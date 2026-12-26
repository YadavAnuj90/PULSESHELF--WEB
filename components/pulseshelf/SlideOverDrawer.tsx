"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  eyebrow,
  icon,
  maxWidthClass = "sm:w-[520px]",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 170);
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      setClosing(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, handleClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-stretch justify-end backdrop-blur-[2px] ${
        closing ? "ps-drawer-backdrop-exit" : "ps-drawer-backdrop-enter"
      }`}
      style={{ backgroundColor: "var(--ui-backdrop)" }}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`flex h-dvh w-full flex-col overflow-hidden sm:my-3 sm:mr-3 sm:h-[calc(100dvh-1.5rem)] ${maxWidthClass} sm:rounded-2xl sm:border ${
          closing ? "ps-drawer-sheet-exit" : "ps-drawer-sheet-enter"
        }`}
        style={{
          backgroundColor: "var(--ui-surface-1)",
          color: "var(--ui-text-primary)",
          borderColor: "var(--ui-rule)",
          boxShadow: "var(--ui-shadow-pop)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className="flex shrink-0 items-start justify-between gap-3 border-b px-6 py-4"
          style={{
            backgroundColor: "var(--ui-surface-1)",
            borderColor: "var(--ui-rule)",
          }}
        >
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <div
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-brand-wash)",
                  color: "var(--ui-brand-text)",
                }}
              >
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p
                  className="text-[11px] font-medium"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  {eyebrow}
                </p>
              )}
              <h2
                className="ui-font-display truncate text-[16px] font-semibold tracking-tight"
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
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <kbd
              className="ui-font-mono hidden rounded-md border px-1.5 py-0.5 text-[10px] font-medium sm:inline-block"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
                color: "var(--ui-text-subtle)",
              }}
            >
              Esc
            </kbd>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close drawer"
              className="ui-btn-secondary px-2"
              style={{ minHeight: "32px" }}
            >
              <X size={15} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {children}
        </div>

        {footer && (
          <footer
            className="shrink-0 border-t px-6 py-3.5"
            style={{
              backgroundColor: "var(--ui-surface-2)",
              borderColor: "var(--ui-rule)",
            }}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
