"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { HERO_LEDGERS, formatInr } from "./v2-data";

export default function HeroScanV2() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [revealedCount, setRevealedCount] = useState<number>(HERO_LEDGERS[0].rows.length);
  const [displayTotal, setDisplayTotal] = useState<number>(HERO_LEDGERS[0].totalGapInr);
  const [scanComplete, setScanComplete] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const ledger = HERO_LEDGERS[activeIndex];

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
      setScanComplete(true);
      return;
    }

    setRevealedCount(0);
    setDisplayTotal(0);
    setScanComplete(false);

    const timers: number[] = [];
    let rafId = 0;
    const totalMs = 1580;
    const startMs = performance.now();

    ledger.rows.forEach((_, idx) => {
      timers.push(
        window.setTimeout(() => {
          setRevealedCount(idx + 1);
        }, 230 + idx * 260),
      );
    });

    const milestones = ledger.rows.reduce<Array<{ at: number; sum: number }>>((acc, row, idx) => {
      const prev = acc.length ? acc[acc.length - 1].sum : 0;
      acc.push({ at: 230 + idx * 260, sum: prev + row.gapInr });
      return acc;
    }, []);

    const tick = (now: number) => {
      const elapsed = now - startMs;
      let target = 0;
      for (const m of milestones) {
        if (elapsed >= m.at) target = m.sum;
      }
      if (elapsed >= totalMs) {
        setDisplayTotal(ledger.totalGapInr);
        setScanComplete(true);
        return;
      }
      setDisplayTotal((curr) => {
        if (curr >= target) return curr;
        const step = Math.max(1400, Math.ceil((target - curr) * 0.25));
        return Math.min(target, curr + step);
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.cancelAnimationFrame(rafId);
    };
  }, [activeIndex, runKey, reducedMotion, ledger]);

  function selectPlatform(idx: number) {
    setActiveIndex(idx);
    setRunKey((k) => k + 1);
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    const count = HERO_LEDGERS.length;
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
    <div
      className="relative overflow-hidden rounded-xl border shadow-2xl"
      style={{
        borderColor: "var(--v2-edge)",
        backgroundColor: "var(--v2-surface)",
      }}
      aria-label="Sample payout reconciliation ledger"
    >
      {/* Top tab header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
      >
        <div role="tablist" aria-label="Sample platform ledgers" className="flex items-center gap-1">
          {HERO_LEDGERS.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`v2-hero-tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`v2-hero-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectPlatform(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="min-h-[44px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]"
                style={{
                  backgroundColor: selected ? "var(--v2-violet-wash)" : "transparent",
                  color: selected ? "var(--v2-violet)" : "var(--v2-muted)",
                  border: selected ? "1px solid var(--v2-violet)" : "1px solid transparent",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span
          className="f-mono rounded border px-2 py-1 text-[11px]"
          style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
        >
          Sample data
        </span>
      </div>

      {/* Live rupee counter strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5"
        style={{ borderColor: "var(--v2-rule)" }}
      >
        <div>
          <p className="text-xs font-medium" style={{ color: "var(--v2-muted)" }}>
            Found so far · {ledger.label} ({ledger.period})
          </p>
          <p
            className="f-mono mt-0.5 text-2xl font-bold tracking-tight sm:text-[28px]"
            style={{ color: "var(--v2-amber)" }}
          >
            {formatInr(displayTotal)}
          </p>
          <span className="sr-only" aria-live="polite">
            {scanComplete
              ? `${ledger.label} sample shortfall found: ${formatInr(ledger.totalGapInr)} across ${ledger.gapCount} gaps.`
              : ""}
          </span>
        </div>

        <span
          className="f-mono inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold"
          style={{
            borderColor: "var(--v2-amber)",
            backgroundColor: "var(--v2-amber-wash)",
            color: "var(--v2-amber)",
          }}
        >
          <AlertTriangle size={13} aria-hidden="true" />
          <span>{ledger.gapCount} gaps flagged</span>
        </span>
      </div>

      {/* Scrollable ledger table with single-pass beam */}
      <div
        id={`v2-hero-panel-${ledger.id}`}
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`v2-hero-tab-${ledger.id}`}
        className="relative overflow-x-auto"
        style={{ ["--sweep" as string]: "296px", ["--beam-ms" as string]: "1620ms" }}
      >
        {!reducedMotion && <div key={`${ledger.id}-${runKey}`} className="beam" aria-hidden="true" />}

        <div className="min-w-[580px]">
          <div
            className="grid grid-cols-[1.08fr_0.78fr_0.78fr_1.56fr] items-center gap-3 px-4 py-2 text-[11px] font-medium"
            style={{ color: "var(--v2-muted)" }}
          >
            <span>PO / SKU</span>
            <span className="text-right">Expected</span>
            <span className="text-right">Bank credit</span>
            <span className="text-right">Status</span>
          </div>

          <div>
            {ledger.rows.map((row, idx) => {
              const revealed = idx < revealedCount;
              const rowState = !revealed ? "pending" : row.status;

              return (
                <div
                  key={`${row.id}-${revealed ? "on" : "wait"}`}
                  data-state={rowState}
                  className="grid h-[52px] grid-cols-[1.08fr_0.78fr_0.78fr_1.56fr] items-center gap-3 border-t px-4 text-xs"
                  style={{ borderColor: "var(--v2-rule)" }}
                >
                  <div className="min-w-0">
                    <p className="f-mono truncate font-semibold" style={{ color: "var(--v2-text)" }}>
                      {row.poRef}
                    </p>
                    <p className="f-mono truncate text-[11px]" style={{ color: "var(--v2-muted)" }}>
                      {row.sku} · {row.utrRef}
                    </p>
                  </div>

                  <span className="f-mono text-right font-medium" style={{ color: "var(--v2-text)" }}>
                    {formatInr(row.expectedInr)}
                  </span>

                  <span
                    className="f-mono text-right font-medium"
                    style={{
                      color: revealed && row.status === "gap" ? "var(--v2-amber)" : "var(--v2-muted)",
                    }}
                  >
                    {row.creditedInr !== null ? formatInr(row.creditedInr) : "Pending"}
                  </span>

                  <div className="flex items-center justify-end gap-1.5 text-right">
                    {!revealed ? (
                      <span className="f-mono text-[11px]" style={{ color: "var(--v2-muted)" }}>
                        Scanning…
                      </span>
                    ) : row.status === "matched" ? (
                      <span
                        className="f-mono inline-flex items-center gap-1 whitespace-nowrap font-semibold"
                        style={{ color: "var(--v2-mint)" }}
                      >
                        <Check size={13} className="shrink-0" aria-hidden="true" />
                        <span>Matched</span>
                      </span>
                    ) : (
                      <span
                        className="f-mono inline-flex items-center gap-1 whitespace-nowrap font-semibold"
                        style={{ color: "var(--v2-amber)" }}
                      >
                        <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
                        <span>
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

      {/* Footer replay control */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs"
        style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
      >
        <span className="f-mono text-[11px]">Integer paise · Dr = Cr · Traceable to UTR</span>
        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer"
          style={{ color: "var(--v2-violet)" }}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Replay scan</span>
        </button>
      </div>
    </div>
  );
}
