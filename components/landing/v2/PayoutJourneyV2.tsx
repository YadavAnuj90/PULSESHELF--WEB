"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, IndianRupee, X } from "lucide-react";
import { JOURNEY_SCENARIOS, formatInr } from "./v2-data";

export default function PayoutJourneyV2() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [progress, setProgress] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [manualLock, setManualLock] = useState(false);

  const scenario = JOURNEY_SCENARIOS[scenarioIdx];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setProgress(1);
        stageRef.current?.style.setProperty("--p", "1");
      }
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    let active = false;
    let rafId = 0;

    const computeProgress = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      const p = manualLock ? 1 : raw;
      stage.style.setProperty("--p", p.toFixed(4));
      setProgress(p);
    };

    const onScroll = () => {
      if (!active || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeProgress();
      });
    };

    const obs = new IntersectionObserver(
      (entries) => {
        active = entries.some((e) => e.isIntersecting);
        if (active) {
          computeProgress();
          window.addEventListener("scroll", onScroll, { passive: true });
        } else {
          window.removeEventListener("scroll", onScroll);
        }
      },
      { rootMargin: "120px 0px" },
    );
    obs.observe(section);
    computeProgress();

    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, manualLock]);

  function selectScenario(idx: number) {
    setScenarioIdx(idx);
    setManualLock(true);
    setProgress(1);
    stageRef.current?.style.setProperty("--p", "1");
  }

  const breakReached = reducedMotion || progress >= 0.56;
  const travelRatio = Math.min(1, progress / 0.6);
  const packetLeftPct = Math.round(travelRatio * scenario.breakFraction * 1000) / 10;

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="v2-dark journey-section relative border-t lg:h-[220vh]"
      style={{ borderColor: "var(--v2-rule)" }}
      aria-labelledby="journey-heading"
    >
      <div
        ref={stageRef}
        className="journey-stage journey-sticky flex flex-col justify-center py-16 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:py-10"
        style={{ ["--break" as string]: String(scenario.breakFraction) }}
      >
        <div className="wrap">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[60ch]">
              <h2
                id="journey-heading"
                className="f-display text-[clamp(1.875rem,3.4vw,2.75rem)] font-bold leading-[1.08]"
              >
                A payout&apos;s journey—and the exact point money disappears
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Follow one purchase order from dispatch to bank credit. Scroll to watch the money
                travel, or pick a break reason below.
              </p>
            </div>

            <span
              className="f-mono inline-flex w-fit items-center rounded border px-2.5 py-1 text-xs"
              style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
            >
              Sample data
            </span>
          </div>

          {/* Interactive reason selector */}
          <div
            role="tablist"
            aria-label="Choose a payout break scenario"
            className="mt-7 flex flex-wrap gap-2"
          >
            {JOURNEY_SCENARIOS.map((item, idx) => {
              const selected = idx === scenarioIdx;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls="journey-evidence-card"
                  onClick={() => selectScenario(idx)}
                  className="f-mono min-h-[44px] rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer sm:text-[13px]"
                  style={{
                    borderColor: selected ? "var(--v2-amber)" : "var(--v2-edge)",
                    backgroundColor: selected ? "var(--v2-amber-wash)" : "transparent",
                    color: selected ? "var(--v2-amber)" : "var(--v2-text)",
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* DESKTOP: Horizontal Scroll-Driven Track */}
          <div className="mt-12 hidden lg:block">
            <div className="relative pt-10 pb-6">
              {/* Base rail */}
              <div
                className="relative h-1.5 w-full rounded-full"
                style={{ backgroundColor: "var(--v2-rule)" }}
              >
                {/* Mint verified progress up to break point */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${packetLeftPct}%`,
                    backgroundColor: "var(--v2-mint)",
                  }}
                />

                {/* Dashed amber shortfall rail after break */}
                <div
                  className="absolute inset-y-0 right-0 transition-opacity duration-300"
                  style={{
                    left: `${scenario.breakFraction * 100}%`,
                    opacity: breakReached ? 1 : 0.22,
                    backgroundImage:
                      "repeating-linear-gradient(to right, var(--v2-amber) 0, var(--v2-amber) 8px, transparent 8px, transparent 14px)",
                  }}
                />

                {/* Travelling money packet */}
                <div
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${Math.max(4, packetLeftPct)}%` }}
                >
                  <div
                    className="f-mono flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold shadow-lg"
                    style={{
                      borderColor: breakReached ? "var(--v2-amber)" : "var(--v2-mint)",
                      backgroundColor: "#05040A",
                      color: breakReached ? "var(--v2-amber)" : "var(--v2-mint)",
                      boxShadow: breakReached
                        ? "0 0 22px -4px var(--v2-amber)"
                        : "0 0 18px -4px var(--v2-mint)",
                    }}
                  >
                    {breakReached ? (
                      <X size={13} aria-hidden="true" />
                    ) : (
                      <IndianRupee size={13} aria-hidden="true" />
                    )}
                    <span>{breakReached ? `−${formatInr(scenario.shortfallInr)}` : scenario.nodes[0].amountLabel}</span>
                  </div>
                </div>
              </div>

              {/* 4 stage nodes */}
              <div className="mt-8 grid grid-cols-4 gap-5">
                {scenario.nodes.map((node, idx) => {
                  const nodeOk = node.ok;
                  const isBreakNode = idx === scenario.breakIndex;
                  const state =
                    !breakReached && idx >= scenario.breakIndex
                      ? "pending"
                      : nodeOk
                        ? "matched"
                        : "gap";
                  return (
                    <div
                      key={`${scenario.id}-${node.stage}-${state}`}
                      data-state={isBreakNode && breakReached ? "gap" : undefined}
                      className="rounded-lg border p-4"
                      style={{
                        borderColor:
                          isBreakNode && breakReached
                            ? "var(--v2-amber)"
                            : nodeOk
                              ? "var(--v2-rule)"
                              : "var(--v2-edge)",
                        backgroundColor: "var(--v2-surface)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold" style={{ color: "var(--v2-text)" }}>
                          {node.stage}
                        </span>
                        {nodeOk ? (
                          <span
                            className="f-mono inline-flex items-center gap-1 text-[11px] font-semibold"
                            style={{ color: "var(--v2-mint)" }}
                          >
                            <Check size={12} aria-hidden="true" />
                            <span>OK</span>
                          </span>
                        ) : (
                          <span
                            className="f-mono inline-flex items-center gap-1 text-[11px] font-semibold"
                            style={{ color: breakReached ? "var(--v2-amber)" : "var(--v2-muted)" }}
                          >
                            <AlertTriangle size={12} aria-hidden="true" />
                            <span>{breakReached ? "Gap" : "Wait"}</span>
                          </span>
                        )}
                      </div>
                      <p className="f-mono mt-3 text-lg font-bold" style={{ color: "var(--v2-text)" }}>
                        {node.amountLabel}
                      </p>
                      <p className="f-mono mt-1 text-xs" style={{ color: "var(--v2-muted)" }}>
                        {node.docRef}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* MOBILE: Vertical stacked timeline (no sticky scroll hijack) */}
          <ol className="mt-8 space-y-3 lg:hidden">
            {scenario.nodes.map((node, idx) => {
              const isBreak = idx === scenario.breakIndex;
              return (
                <li
                  key={`${scenario.id}-m-${node.stage}`}
                  className="relative flex items-start gap-3.5"
                >
                  <div className="flex flex-col items-center pt-1">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full border"
                      style={{
                        borderColor: node.ok ? "var(--v2-mint)" : "var(--v2-amber)",
                        backgroundColor: node.ok ? "var(--v2-mint-wash)" : "var(--v2-amber-wash)",
                        color: node.ok ? "var(--v2-mint)" : "var(--v2-amber)",
                      }}
                    >
                      {node.ok ? <Check size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                    </span>
                    {idx < scenario.nodes.length - 1 && (
                      <span
                        className="mt-1 h-9 w-0.5"
                        style={{
                          backgroundColor: node.ok ? "var(--v2-mint)" : "var(--v2-amber)",
                        }}
                      />
                    )}
                  </div>
                  <div
                    data-state={isBreak ? "gap" : undefined}
                    className="flex-1 rounded-lg border px-3.5 py-3"
                    style={{
                      borderColor: isBreak ? "var(--v2-amber)" : "var(--v2-rule)",
                      backgroundColor: "var(--v2-surface)",
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold" style={{ color: "var(--v2-text)" }}>
                        {node.stage}
                      </span>
                      <span
                        className="f-mono text-sm font-bold"
                        style={{ color: node.ok ? "var(--v2-text)" : "var(--v2-amber)" }}
                      >
                        {node.amountLabel}
                      </span>
                    </div>
                    <p className="f-mono mt-0.5 text-xs" style={{ color: "var(--v2-muted)" }}>
                      {node.docRef}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Shortfall reason readout card */}
          <div
            id="journey-evidence-card"
            data-state={breakReached ? "gap" : undefined}
            className="mt-6 rounded-xl border p-5 sm:flex sm:items-center sm:justify-between sm:gap-6"
            style={{
              borderColor: breakReached ? "var(--v2-amber)" : "var(--v2-rule)",
              backgroundColor: "var(--v2-surface)",
            }}
            aria-live="polite"
          >
            <div>
              <p
                className="f-mono inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: "var(--v2-amber)" }}
              >
                <AlertTriangle size={14} aria-hidden="true" />
                <span>
                  {scenario.label} · Shortfall {formatInr(scenario.shortfallInr)}
                </span>
              </p>
              <p className="f-display mt-1.5 text-lg font-bold" style={{ color: "var(--v2-text)" }}>
                {scenario.headline}
              </p>
              <p className="mt-1 max-w-[68ch] text-sm" style={{ color: "var(--v2-muted)" }}>
                {scenario.evidenceLine}
              </p>
            </div>
            <div className="mt-4 shrink-0 sm:mt-0 sm:text-right">
              <span className="f-mono block text-xs" style={{ color: "var(--v2-muted)" }}>
                PulseShelf variance
              </span>
              <span className="f-mono text-2xl font-bold" style={{ color: "var(--v2-amber)" }}>
                −{formatInr(scenario.shortfallInr)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
