"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { HERO_SAMPLE_LEDGERS, formatInr } from "./ledger-data";

export default function HeroLiveLedger() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [revealedCount, setRevealedCount] = useState<number>(HERO_SAMPLE_LEDGERS[0].rows.length);
  const [displayTotal, setDisplayTotal] = useState<number>(HERO_SAMPLE_LEDGERS[0].totalGapInr);
  const [reducedMotion, setReducedMotion] = useState(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const ledger = HERO_SAMPLE_LEDGERS[activeIndex];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setRevealedCount(ledger.rows.length);
      setDisplayTotal(ledger.totalGapInr);
      return;
    }

    setRevealedCount(0);
    setDisplayTotal(0);

    const timers: number[] = [];
    let rafId = 0;
    const totalMs = 1520;
    const startMs = performance.now();

    ledger.rows.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setRevealedCount(idx + 1);
      }, 240 + idx * 255);
      timers.push(t);
    });

    // Cumulative rupee counter climbs cleanly in sync with gap rows
    const stepMilestones = ledger.rows.reduce<Array<{ at: number; sum: number }>>(
      (acc, row, idx) => {
        const prev = acc.length ? acc[acc.length - 1].sum : 0;
        acc.push({ at: 240 + idx * 255, sum: prev + row.gapInr });
        return acc;
      },
      [],
    );

    const tick = (now: number) => {
      const elapsed = now - startMs;
      let target = 0;
      for (const m of stepMilestones) {
        if (elapsed >= m.at) target = m.sum;
      }
      if (elapsed >= totalMs) {
        setDisplayTotal(ledger.totalGapInr);
        return;
      }
      setDisplayTotal((curr) => {
        if (curr >= target) return curr;
        const delta = Math.max(1200, Math.ceil((target - curr) * 0.24));
        return Math.min(target, curr + delta);
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.cancelAnimationFrame(rafId);
    };
  }, [activeIndex, runKey, reducedMotion, ledger]);

  function selectPlatform(index: number) {
    setActiveIndex(index);
    setRunKey((k) => k + 1);
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    const count = HERO_SAMPLE_LEDGERS.length;
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % count;
    else if (e.key === "ArrowLeft") next = (idx - 1 + count) % count;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = count - 1;
    else return;
    e.preventDefault();
    selectPlatform(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="ledger-sheet" aria-label="Sample payout reconciliation ledger">
      {/* Top bar: platform tabs + Sample data disclosure */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
        style={{ borderColor: "var(--rule)" }}
      >
        <div role="tablist" aria-label="Sample platform ledgers" className="flex items-center gap-1">
          {HERO_SAMPLE_LEDGERS.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`ledger-tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`ledger-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectPlatform(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="min-h-[44px] rounded px-3 text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]"
                style={{
                  backgroundColor: selected ? "var(--brand-bg)" : "transparent",
                  color: selected ? "var(--brand)" : "var(--text-muted)",
                  border: selected ? "1px solid var(--brand)" : "1px solid transparent",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span
          className="ledger-mono rounded-sm border px-2 py-1 text-[11px] font-medium"
          style={{
            borderColor: "var(--rule)",
            color: "var(--text-muted)",
          }}
        >
          Sample data
        </span>
      </div>

      {/* Live counter summary bar */}
      <div
        className="flex flex-wrap items-baseline justify-between gap-3 border-b px-4 py-3.5"
        style={{
          borderColor: "var(--rule)",
          backgroundColor: "var(--surface-raised)",
        }}
      >
        <div>
          <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Found so far · {ledger.label} ({ledger.period})
          </p>
          <p
            className="ledger-display ledger-num mt-0.5 text-2xl font-bold sm:text-[28px]"
            style={{ color: "var(--amber)" }}
            aria-live="polite"
            aria-atomic="true"
          >
            {formatInr(displayTotal)}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className="inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-medium"
            style={{
              borderColor: "var(--amber)",
              backgroundColor: "var(--amber-bg)",
              color: "var(--amber)",
            }}
          >
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{ledger.gapCount} gaps flagged</span>
          </span>
        </div>
      </div>

      {/* Scroll-safe ledger table with single-pass light beam */}
      <div
        id={`ledger-panel-${ledger.id}`}
        role="tabpanel"
        aria-labelledby={`ledger-tab-${ledger.id}`}
        className="ledger-beam-stage"
      >
        {!reducedMotion && <div key={`${ledger.id}-${runKey}`} className="ledger-beam" aria-hidden="true" />}

        <div className="min-w-[560px]">
          <div
            className="grid grid-cols-[1.1fr_0.85fr_0.85fr_1.5fr] items-center px-4 py-2 text-[11px] font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            <span>PO / SKU</span>
            <span className="text-right">Expected</span>
            <span className="text-right">Bank credit</span>
            <span className="text-right">Status</span>
          </div>

          <div>
            {ledger.rows.map((row, idx) => {
              const revealed = idx < revealedCount;
              const stateAttr = !revealed ? "pending" : row.status;

              return (
                <div
                  key={row.id}
                  data-state={stateAttr}
                  className="ledger-row grid grid-cols-[1.1fr_0.85fr_0.85fr_1.5fr] items-center gap-2 px-4 text-xs"
                >
                  <div className="min-w-0">
                    <p className="ledger-mono truncate font-medium" style={{ color: "var(--text)" }}>
                      {row.poRef}
                    </p>
                    <p className="ledger-mono truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {row.sku} · {row.utrRef}
                    </p>
                  </div>

                  <span className="ledger-num text-right font-medium" style={{ color: "var(--text)" }}>
                    {formatInr(row.expectedInr)}
                  </span>

                  <span
                    className="ledger-num text-right font-medium"
                    style={{
                      color:
                        revealed && row.status === "gap" ? "var(--amber)" : "var(--text-muted)",
                    }}
                  >
                    {row.creditedInr !== null ? formatInr(row.creditedInr) : "Pending"}
                  </span>

                  <div className="flex items-center justify-end gap-1.5 text-right">
                    {!revealed ? (
                      <span className="ledger-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Checking…
                      </span>
                    ) : row.status === "matched" ? (
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: "var(--mint)" }}
                      >
                        <Check size={13} aria-hidden="true" />
                        <span>Matched</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 whitespace-nowrap font-medium"
                        style={{ color: "var(--amber)" }}
                      >
                        <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
                        <span className="ledger-num">
                          −{formatInr(row.gapInr)} · {row.reason}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer status & replay */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs"
        style={{
          borderColor: "var(--rule)",
          color: "var(--text-muted)",
        }}
      >
        <span className="ledger-mono text-[11px]">Integer paise · Dr = Cr · Traceable to UTR</span>
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-2 text-xs font-medium transition-colors cursor-pointer"
          style={{ color: "var(--brand)" }}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Replay scan</span>
        </button>
      </div>
    </div>
  );
}
