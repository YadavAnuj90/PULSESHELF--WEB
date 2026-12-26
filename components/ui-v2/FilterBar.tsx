"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

export function FilterBar({
  children,
  activeCount = 0,
  onClear,
  primaryAction,
  className = "",
}: {
  children: React.ReactNode;
  activeCount?: number;
  onClear?: () => void;
  primaryAction?: React.ReactNode;
  className?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={`min-w-0 ${className}`}>
      {/* Mobile compact toggle */}
      <div className="flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="ui-btn-secondary flex-1 justify-between"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal size={13} />
            Filters{activeCount > 0 ? ` (${activeCount})` : ""}
          </span>
          {mobileOpen ? <X size={13} /> : null}
        </button>
        {primaryAction}
      </div>

      {/* Filters body: always visible on sm+, toggled on mobile */}
      <div
        className={`${mobileOpen ? "mt-2 grid" : "hidden"} gap-2.5 sm:flex sm:flex-wrap sm:items-end`}
      >
        <div className="grid flex-1 gap-2.5 sm:flex sm:flex-wrap sm:items-end">
          {children}
        </div>
        <div className="flex items-center gap-2">
          {onClear && activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg px-2.5 py-2 text-[12px] font-medium"
              style={{ color: "var(--ui-brand-text)" }}
            >
              Clear
            </button>
          )}
          <div className="hidden sm:flex sm:items-center sm:gap-2">{primaryAction}</div>
        </div>
      </div>
    </div>
  );
}
