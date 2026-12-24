"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, Check, ChevronDown } from "lucide-react";
import { SIX_TANGIBLE_LEAKS } from "./v2-data";

export default function SixLeaksPaperV2() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [mobileOpenIdx, setMobileOpenIdx] = useState<number>(0);

  const active = SIX_TANGIBLE_LEAKS[activeIdx];

  return (
    <section
      id="leaks"
      className="v2-paper border-t py-20 lg:py-24"
      style={{ borderColor: "var(--v2-rule)" }}
      aria-labelledby="leaks-heading"
    >
      <div className="wrap">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[62ch]">
            <h2
              id="leaks-heading"
              className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
              style={{ color: "var(--v2-text)" }}
            >
              Six places money disappears between dispatch and bank credit
            </h2>
            <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Hover or select any leak to inspect the exact evidence row and what PulseShelf flags.
            </p>
          </div>

          <span
            className="f-mono w-fit rounded border px-2.5 py-1 text-xs"
            style={{
              borderColor: "var(--v2-edge)",
              backgroundColor: "var(--v2-surface)",
              color: "var(--v2-muted)",
            }}
          >
            Sample data
          </span>
        </div>

        {/* DESKTOP: Master-detail ruled paper ledger */}
        <div className="mt-10 hidden gap-8 lg:grid lg:grid-cols-12 lg:items-start">
          <ul
            className="lg:col-span-5 border-t"
            style={{ borderColor: "var(--v2-edge)" }}
          >
            {SIX_TANGIBLE_LEAKS.map((leak, idx) => {
              const selected = idx === activeIdx;
              return (
                <li key={leak.id}>
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    onMouseEnter={() => {
                      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
                        setActiveIdx(idx);
                      }
                    }}
                    aria-pressed={selected}
                    className="flex min-h-[68px] w-full items-start justify-between gap-4 border-b border-l-3 px-4 py-4 text-left transition-colors cursor-pointer"
                    style={{
                      borderBottomColor: "var(--v2-rule)",
                      borderLeftColor: selected ? "var(--v2-amber)" : "transparent",
                      backgroundColor: selected ? "var(--v2-surface)" : "transparent",
                    }}
                  >
                    <div>
                      <span
                        className="f-display block text-base font-bold"
                        style={{ color: "var(--v2-text)" }}
                      >
                        {leak.name}
                      </span>
                      <span
                        className="mt-1 block text-xs leading-relaxed"
                        style={{ color: "var(--v2-muted)" }}
                      >
                        {leak.oneLiner}
                      </span>
                    </div>
                    <ArrowRight
                      size={16}
                      className="mt-1 shrink-0 transition-opacity"
                      style={{
                        color: selected ? "var(--v2-amber)" : "var(--v2-muted)",
                        opacity: selected ? 1 : 0.4,
                      }}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>

          <div
            className="lg:col-span-7 overflow-hidden rounded-xl border shadow-sm"
            style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-surface)" }}
            aria-live="polite"
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4"
              style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
            >
              <div>
                <p className="f-mono text-xs" style={{ color: "var(--v2-muted)" }}>
                  Evidence row · {active.platformSample}
                </p>
                <p className="f-mono mt-0.5 text-sm font-semibold" style={{ color: "var(--v2-text)" }}>
                  {active.poRef}
                </p>
              </div>
              <span
                className="f-mono rounded border px-2 py-0.5 text-[11px]"
                style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
              >
                Sample data
              </span>
            </div>

            <div className="v2-ruled px-6 py-2">
              {active.fields.map((field) => (
                <div
                  key={field.label}
                  className="flex h-16 items-center justify-between gap-4 border-b text-sm last:border-b-0"
                  style={{ borderColor: "var(--v2-rule)" }}
                >
                  <span style={{ color: "var(--v2-muted)" }}>{field.label}</span>
                  <span
                    className="f-mono text-right font-semibold"
                    style={{
                      color:
                        field.tone === "amber"
                          ? "var(--v2-amber)"
                          : field.tone === "mint"
                            ? "var(--v2-mint)"
                            : "var(--v2-text)",
                    }}
                  >
                    {field.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="space-y-3 border-t px-6 py-5"
              style={{ borderColor: "var(--v2-rule)" }}
            >
              <div
                data-state="gap"
                className="flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: "var(--v2-amber)",
                  backgroundColor: "var(--v2-amber-wash)",
                  color: "var(--v2-amber)",
                }}
              >
                <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="f-mono font-semibold">PulseShelf flags: {active.flagMessage}</span>
              </div>
              <div
                className="flex items-start gap-2 text-sm"
                style={{ color: "var(--v2-text)" }}
              >
                <Check
                  size={16}
                  className="mt-0.5 shrink-0"
                  style={{ color: "var(--v2-mint)" }}
                  aria-hidden="true"
                />
                <span>{active.nextAction}</span>
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE: Inline accessible accordion */}
        <div className="mt-8 border-t lg:hidden" style={{ borderColor: "var(--v2-edge)" }}>
          {SIX_TANGIBLE_LEAKS.map((leak, idx) => {
            const expanded = mobileOpenIdx === idx;
            return (
              <div key={leak.id} className="border-b" style={{ borderColor: "var(--v2-rule)" }}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setMobileOpenIdx(expanded ? -1 : idx)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 py-4 text-left cursor-pointer"
                >
                  <div>
                    <span className="f-display block text-base font-bold" style={{ color: "var(--v2-text)" }}>
                      {leak.name}
                    </span>
                    <span className="mt-0.5 block text-xs" style={{ color: "var(--v2-muted)" }}>
                      {leak.oneLiner}
                    </span>
                  </div>
                  <ChevronDown
                    size={18}
                    className="shrink-0 transition-transform"
                    style={{
                      color: "var(--v2-muted)",
                      transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                    }}
                    aria-hidden="true"
                  />
                </button>
                {expanded && (
                  <div
                    className="mb-4 rounded-lg border p-4 text-xs"
                    style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-surface)" }}
                  >
                    <p className="f-mono font-semibold" style={{ color: "var(--v2-text)" }}>
                      {leak.poRef} · {leak.platformSample}
                    </p>
                    <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: "var(--v2-rule)" }}>
                      {leak.fields.map((f) => (
                        <div key={f.label} className="flex justify-between gap-3">
                          <span style={{ color: "var(--v2-muted)" }}>{f.label}</span>
                          <span
                            className="f-mono text-right font-semibold"
                            style={{
                              color:
                                f.tone === "amber"
                                  ? "var(--v2-amber)"
                                  : f.tone === "mint"
                                    ? "var(--v2-mint)"
                                    : "var(--v2-text)",
                            }}
                          >
                            {f.value}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p
                      className="f-mono mt-3 rounded border px-2.5 py-2 font-semibold"
                      style={{
                        borderColor: "var(--v2-amber)",
                        backgroundColor: "var(--v2-amber-wash)",
                        color: "var(--v2-amber)",
                      }}
                    >
                      {leak.flagMessage}
                    </p>
                    <p className="mt-2.5 text-xs" style={{ color: "var(--v2-text)" }}>
                      {leak.nextAction}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
