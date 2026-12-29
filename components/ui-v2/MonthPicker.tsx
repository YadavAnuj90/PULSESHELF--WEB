"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseYm(ym: string): { y: number; m: number } {
  const m = /^(\d{4})-(\d{2})$/.exec((ym || "").trim());
  if (!m) {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1 };
  }
  return { y: Number(m[1]), m: Math.min(12, Math.max(1, Number(m[2]))) };
}

function formatYm(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, "0")}`;
}

export function MonthPicker({
  value,
  onChange,
  ariaLabel = "Select month",
  disabled = false,
  max,
  className = "",
}: {
  value: string;
  onChange: (ym: string) => void;
  ariaLabel?: string;
  disabled?: boolean;
  max?: string;
  className?: string;
}) {
  const parsed = parseYm(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed.y);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setViewYear(parseYm(value).y);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  function stepMonth(delta: number) {
    let nextM = parsed.m + delta;
    let nextY = parsed.y;
    if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    } else if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    const candidate = formatYm(nextY, nextM);
    if (max && candidate > max) return;
    onChange(candidate);
  }

  return (
    <div ref={wrapRef} className={`relative inline-flex items-center ${className}`}>
      <div
        className="inline-flex items-center rounded-lg border p-0.5"
        style={{
          borderColor: "var(--ui-rule)",
          backgroundColor: "var(--ui-surface-1)",
        }}
      >
        <button
          type="button"
          disabled={disabled}
          aria-label="Previous month"
          onClick={() => stepMonth(-1)}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors"
          style={{ color: "var(--ui-text-muted)" }}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12.5px] font-semibold"
          style={{ color: "var(--ui-text-primary)" }}
        >
          <CalendarDays size={13.5} style={{ color: "var(--ui-brand-text)" }} />
          <span>
            {MONTHS_FULL[parsed.m - 1]} {parsed.y}
          </span>
        </button>
        <button
          type="button"
          disabled={disabled || Boolean(max && formatYm(parsed.m === 12 ? parsed.y + 1 : parsed.y, parsed.m === 12 ? 1 : parsed.m + 1) > max)}
          aria-label="Next month"
          onClick={() => stepMonth(1)}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-40"
          style={{ color: "var(--ui-text-muted)" }}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {open && (
        <div
          className="ui-pop-in absolute top-full left-0 z-50 mt-2 w-60 rounded-xl p-3 backdrop-blur-xl"
          style={{
            backgroundColor: "color-mix(in srgb, var(--ui-surface-1) 96%, transparent)",
            boxShadow: "var(--ui-shadow-pop)",
          }}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => setViewYear((y) => y - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{ color: "var(--ui-text-muted)" }}
            >
              <ChevronLeft size={14} />
            </button>
            <span
              className="ui-font-mono text-[12.5px] font-bold"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {viewYear}
            </span>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => setViewYear((y) => y + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{ color: "var(--ui-text-muted)" }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS_SHORT.map((lbl, idx) => {
              const ym = formatYm(viewYear, idx + 1);
              const isSelected = ym === formatYm(parsed.y, parsed.m);
              const isBlocked = Boolean(max && ym > max);
              return (
                <button
                  key={lbl}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => {
                    onChange(ym);
                    setOpen(false);
                  }}
                  className="rounded-lg py-1.5 text-[12px] font-semibold transition-colors disabled:opacity-35"
                  style={{
                    backgroundColor: isSelected
                      ? "var(--ui-brand-bg)"
                      : "var(--ui-surface-2)",
                    color: isSelected
                      ? "var(--ui-on-brand)"
                      : "var(--ui-text-primary)",
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
