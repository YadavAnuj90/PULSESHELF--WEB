"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { formatIstDateInput } from "@/lib/ui-v2";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function istToday(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [y, m, d] = parts.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(base: Date, delta: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return d;
}

export interface DateRangeValue {
  from: string;
  to: string;
}

interface Preset {
  label: string;
  range: () => DateRangeValue;
}

function buildPresets(): Preset[] {
  const today = istToday();
  const y = today.getFullYear();
  const m = today.getMonth();
  const qStart = Math.floor(m / 3) * 3;
  const fyStartYear = m >= 3 ? y : y - 1;
  return [
    { label: "Today", range: () => ({ from: toYmd(today), to: toYmd(today) }) },
    { label: "Last 7d", range: () => ({ from: toYmd(addDays(today, -6)), to: toYmd(today) }) },
    { label: "Last 30d", range: () => ({ from: toYmd(addDays(today, -29)), to: toYmd(today) }) },
    {
      label: "This month",
      range: () => ({ from: toYmd(new Date(y, m, 1)), to: toYmd(today) }),
    },
    {
      label: "Last month",
      range: () => ({
        from: toYmd(new Date(y, m - 1, 1)),
        to: toYmd(new Date(y, m, 0)),
      }),
    },
    {
      label: "This quarter",
      range: () => ({ from: toYmd(new Date(y, qStart, 1)), to: toYmd(today) }),
    },
    {
      label: `FY ${fyStartYear}–${String((fyStartYear + 1) % 100).padStart(2, "0")}`,
      range: () => ({
        from: `${fyStartYear}-04-01`,
        to: `${fyStartYear + 1}-03-31`,
      }),
    },
    {
      label: `FY ${fyStartYear - 1}–${String(fyStartYear % 100).padStart(2, "0")}`,
      range: () => ({
        from: `${fyStartYear - 1}-04-01`,
        to: `${fyStartYear}-03-31`,
      }),
    },
  ];
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function DateRangePicker({
  label,
  from,
  to,
  onChange,
  placeholder = "All dates (IST)",
  className = "",
}: {
  label?: string;
  from: string;
  to: string;
  onChange: (next: DateRangeValue) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const base = from ? new Date(`${from}T00:00:00`) : istToday();
    return Number.isNaN(base.getTime()) ? istToday() : new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const presets = useMemo(() => buildPresets(), []);

  useEffect(() => {
    setDraftFrom(from);
    setDraftTo(to);
  }, [from, to]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const monthDays = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<string | null> = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(`${y}-${pad2(m + 1)}-${pad2(d)}`);
    return cells;
  }, [viewMonth]);

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(viewMonth);

  const summaryText =
    from || to
      ? `${from ? formatIstDateInput(from) : "Start"} → ${to ? formatIstDateInput(to) : "Today"}`
      : placeholder;

  function onPickDay(ymd: string) {
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(ymd);
      setDraftTo("");
    } else if (ymd < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(ymd);
    } else {
      setDraftTo(ymd);
    }
  }

  return (
    <div ref={wrapRef} className={`relative min-w-0 ${className}`}>
      {label && (
        <span
          className="mb-1 block text-[11.5px] font-medium"
          style={{ color: "var(--ui-text-muted)" }}
        >
          {label}
        </span>
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="ui-control flex w-full items-center justify-between gap-2 px-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays size={14} className="shrink-0" style={{ color: "var(--ui-text-muted)" }} />
          <span
            className="truncate text-[12.5px]"
            style={{ color: from || to ? "var(--ui-text-primary)" : "var(--ui-text-subtle)" }}
          >
            {summaryText}
          </span>
        </span>
        {(from || to) && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear dates"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ from: "", to: "" });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onChange({ from: "", to: "" });
              }
            }}
            className="rounded p-0.5"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            <X size={12} />
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose IST date range"
          className="absolute left-0 top-full z-50 mt-1.5 w-[min(92vw,440px)] overflow-hidden rounded-xl p-3 sm:left-auto sm:right-0"
          style={{
            backgroundColor: "var(--ui-surface-1)",
            boxShadow: "var(--ui-shadow-pop)",
          }}
        >
          <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
            <div
              className="flex flex-wrap gap-1 sm:flex-col sm:border-r sm:pr-2.5"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    const next = p.range();
                    setDraftFrom(next.from);
                    setDraftTo(next.to);
                    onChange(next);
                    setOpen(false);
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors"
                  style={{ color: "var(--ui-text-muted)" }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--ui-surface-2)";
                    e.currentTarget.style.color = "var(--ui-text-primary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                    e.currentTarget.style.color = "var(--ui-text-muted)";
                  }}
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDraftFrom("");
                  setDraftTo("");
                  onChange({ from: "", to: "" });
                  setOpen(false);
                }}
                className="rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium"
                style={{ color: "var(--ui-brand-text)" }}
              >
                All dates
              </button>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                  className="rounded-lg p-1"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="text-[12.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {monthLabel}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                  className="rounded-lg p-1"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
              <div className="mb-1 grid grid-cols-7 text-center text-[10.5px] font-medium" style={{ color: "var(--ui-text-subtle)" }}>
                {WEEKDAYS.map((w) => (
                  <span key={w} className="py-1">{w}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {monthDays.map((ymd, i) => {
                  if (!ymd) return <span key={`e-${i}`} />;
                  const isEdge = ymd === draftFrom || ymd === draftTo;
                  const inRange = Boolean(draftFrom && draftTo && ymd > draftFrom && ymd < draftTo);
                  return (
                    <button
                      key={ymd}
                      type="button"
                      onClick={() => onPickDay(ymd)}
                      className="rounded-md py-1.5 text-[12px] tabular-nums"
                      style={{
                        backgroundColor: isEdge
                          ? "var(--ui-brand-bg)"
                          : inRange
                            ? "var(--ui-brand-wash)"
                            : "transparent",
                        color: isEdge
                          ? "var(--ui-on-brand)"
                          : inRange
                            ? "var(--ui-brand-text)"
                            : "var(--ui-text-primary)",
                        fontWeight: isEdge ? 600 : 400,
                      }}
                    >
                      {Number(ymd.slice(8))}
                    </button>
                  );
                })}
              </div>

              <div
                className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <span className="truncate text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {draftFrom ? formatIstDateInput(draftFrom) : "Pick start"}{" "}
                  {draftTo ? `→ ${formatIstDateInput(draftTo)}` : ""} · IST
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ from: draftFrom, to: draftTo });
                    setOpen(false);
                  }}
                  className="ui-btn-primary px-3 text-[12px]"
                  style={{ minHeight: "30px" }}
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
