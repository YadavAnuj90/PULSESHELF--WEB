"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { formatIstDateInput } from "@/lib/ui-v2";

const MONTHS = [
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

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseYmd(ymd: string): { y: number; m: number; d: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((ymd || "").trim());
  if (!m) {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function toYmd(y: number, m: number, d: number): string {
  const dt = new Date(y, m - 1, d);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function SingleDatePicker({
  value,
  defaultValue,
  onChange,
  name,
  ariaLabel = "Select date",
  disabled = false,
  className = "",
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (ymd: string) => void;
  name?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [internal, setInternal] = useState<string>(
    () => value ?? defaultValue ?? toYmd(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()),
  );
  const current = value !== undefined ? value : internal;
  const parsed = parseYmd(current);
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(parsed.y);
  const [viewM, setViewM] = useState(parsed.m);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value !== undefined) {
      const p = parseYmd(value);
      setViewY(p.y);
      setViewM(p.m);
    }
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

  function commit(nextYmd: string) {
    setInternal(nextYmd);
    onChange?.(nextYmd);
    setOpen(false);
  }

  function shiftDays(delta: number) {
    const base = parseYmd(current);
    commit(toYmd(base.y, base.m, base.d + delta));
  }

  const firstWeekday = new Date(viewY, viewM - 1, 1).getDay();
  const daysInMonth = new Date(viewY, viewM, 0).getDate();

  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="ui-control inline-flex items-center gap-2 px-2.5 text-[12px] font-medium"
        style={{ minHeight: "32px" }}
      >
        <CalendarDays size={13} style={{ color: "var(--ui-brand-text)" }} />
        <span className="ui-font-mono">{formatIstDateInput(current) || current}</span>
      </button>

      {open && (
        <div
          className="ui-pop-in absolute top-full left-0 z-50 mt-1.5 w-64 rounded-xl p-3 backdrop-blur-xl"
          style={{
            backgroundColor: "color-mix(in srgb, var(--ui-surface-1) 96%, transparent)",
            boxShadow: "var(--ui-shadow-pop)",
          }}
        >
          <div className="mb-2 flex items-center gap-1">
            {[
              ["Today", 0],
              ["+3d", 3],
              ["+7d", 7],
              ["+14d", 14],
            ].map(([lbl, d]) => (
              <button
                key={String(lbl)}
                type="button"
                onClick={() => {
                  const now = new Date();
                  commit(toYmd(now.getFullYear(), now.getMonth() + 1, now.getDate() + Number(d)));
                }}
                className="flex-1 rounded-md py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  color: "var(--ui-brand-text)",
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => {
                if (viewM === 1) {
                  setViewM(12);
                  setViewY((y) => y - 1);
                } else {
                  setViewM((m) => m - 1);
                }
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{ color: "var(--ui-text-muted)" }}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[12px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
              {MONTHS[viewM - 1]} {viewY}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => {
                if (viewM === 12) {
                  setViewM(1);
                  setViewY((y) => y + 1);
                } else {
                  setViewM((m) => m + 1);
                }
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md"
              style={{ color: "var(--ui-text-muted)" }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px]" style={{ color: "var(--ui-text-subtle)" }}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <span key={`e-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const ymd = toYmd(viewY, viewM, day);
              const sel = ymd === current;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => commit(ymd)}
                  className="ui-font-mono flex h-7 w-7 items-center justify-center rounded-md text-[11.5px] font-medium"
                  style={{
                    backgroundColor: sel ? "var(--ui-brand-bg)" : "transparent",
                    color: sel ? "var(--ui-on-brand)" : "var(--ui-text-primary)",
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t pt-2 text-[11px]" style={{ borderColor: "var(--ui-rule)" }}>
            <button
              type="button"
              onClick={() => shiftDays(-1)}
              style={{ color: "var(--ui-text-muted)" }}
            >
              −1 day
            </button>
            <button
              type="button"
              onClick={() => shiftDays(1)}
              style={{ color: "var(--ui-brand-text)" }}
            >
              +1 day
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
