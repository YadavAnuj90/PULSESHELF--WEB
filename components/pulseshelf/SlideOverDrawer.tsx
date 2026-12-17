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
      className={`fixed inset-0 z-50 flex items-stretch justify-end bg-[#0B0F14]/55 backdrop-blur-[3px] ${
        closing ? "ps-drawer-backdrop-exit" : "ps-drawer-backdrop-enter"
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`flex h-dvh w-full flex-col overflow-hidden bg-white text-[#0B0F14] shadow-[0_24px_64px_-12px_rgba(11,15,20,0.34),0_4px_16px_-4px_rgba(11,15,20,0.12)] sm:my-3 sm:mr-3 sm:h-[calc(100dvh-1.5rem)] ${maxWidthClass} sm:rounded-2xl sm:border sm:border-slate-200/90 ${
          closing ? "ps-drawer-sheet-exit" : "ps-drawer-sheet-enter"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-50 text-emerald-700">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                  {eyebrow}
                </p>
              )}
              <h2 className="font-display truncate text-[15px] font-bold tracking-tight text-[#0B0F14]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline-block">
              ESC
            </kbd>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close drawer"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-[#0B0F14]"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {children}
        </div>

        {footer && (
          <footer className="shrink-0 border-t border-slate-200/80 bg-slate-50/90 px-6 py-3.5 backdrop-blur-sm">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
