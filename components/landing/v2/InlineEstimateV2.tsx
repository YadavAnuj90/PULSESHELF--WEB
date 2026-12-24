"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatInr } from "./v2-data";

const MIN_PAYOUT = 500_000; // ₹5 lakh
const MAX_PAYOUT = 500_000_000; // ₹50 crore

function sliderToPayout(val: number): number {
  const ratio = val / 100;
  const raw = MIN_PAYOUT * Math.pow(MAX_PAYOUT / MIN_PAYOUT, ratio);
  if (raw < 2_000_000) return Math.round(raw / 100_000) * 100_000;
  if (raw < 50_000_000) return Math.round(raw / 500_000) * 500_000;
  return Math.round(raw / 5_000_000) * 5_000_000;
}

function payoutToSlider(inr: number): number {
  return Math.round((Math.log(inr / MIN_PAYOUT) / Math.log(MAX_PAYOUT / MIN_PAYOUT)) * 100);
}

export default function InlineEstimateV2() {
  const [sliderVal, setSliderVal] = useState<number>(() => payoutToSlider(5_000_000));
  const [leakPctText, setLeakPctText] = useState("1.0");

  const monthlyPayout = sliderToPayout(sliderVal);
  const parsedPct = Number(leakPctText);
  const validPct = leakPctText.trim() !== "" && Number.isFinite(parsedPct) && parsedPct >= 0 && parsedPct <= 25;
  const monthlyEstimate = validPct ? Math.round((monthlyPayout * parsedPct) / 100) : 0;
  const annualEstimate = monthlyEstimate * 12;

  return (
    <section
      aria-labelledby="estimate-heading"
      className="border-y py-14"
      style={{
        borderColor: "var(--v2-rule)",
        backgroundColor: "var(--v2-violet-wash)",
      }}
    >
      <div className="wrap grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <h2 id="estimate-heading" className="f-display text-2xl font-bold" style={{ color: "var(--v2-text)" }}>
            Quick sanity check using your own assumption
          </h2>

          <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_160px] sm:items-end">
            <label className="block">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium" style={{ color: "var(--v2-text)" }}>
                  Monthly payout value
                </span>
                <span className="f-mono font-bold" style={{ color: "var(--v2-violet)" }}>
                  {formatInr(monthlyPayout)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={sliderVal}
                onChange={(e) => setSliderVal(Number(e.target.value))}
                aria-label="Monthly payout value"
                className="mt-3 h-11 w-full cursor-pointer accent-[#6A45FF]"
              />
              <div className="f-mono flex justify-between text-[11px]" style={{ color: "var(--v2-muted)" }}>
                <span>₹5 L</span>
                <span>₹50 Cr</span>
              </div>
            </label>

            <label className="block">
              <span className="block text-sm font-medium" style={{ color: "var(--v2-text)" }}>
                Assumed leakage %
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={25}
                step={0.1}
                value={leakPctText}
                onChange={(e) => setLeakPctText(e.target.value)}
                className="f-mono mt-2 h-11 w-full rounded-lg border px-3 text-base font-semibold"
                style={{
                  borderColor: validPct ? "var(--v2-edge)" : "var(--v2-amber)",
                  backgroundColor: "var(--v2-surface)",
                  color: "var(--v2-text)",
                }}
              />
            </label>
          </div>
        </div>

        <div
          className="rounded-xl border p-6 lg:col-span-5"
          style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-surface)" }}
          aria-live="polite"
        >
          <p className="f-mono text-xs font-medium" style={{ color: "var(--v2-muted)" }}>
            ESTIMATE · YOUR TWO INPUTS
          </p>
          {validPct ? (
            <>
              <p className="f-mono mt-2 text-3xl font-bold" style={{ color: "var(--v2-text)" }}>
                {formatInr(monthlyEstimate)}{" "}
                <span className="text-sm font-normal" style={{ color: "var(--v2-muted)" }}>
                  / month
                </span>
              </p>
              <p className="f-mono mt-1 text-sm font-semibold" style={{ color: "var(--v2-violet)" }}>
                {formatInr(annualEstimate)} / year
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm font-medium" style={{ color: "var(--v2-amber)" }}>
              Enter a percentage between 0 and 25.
            </p>
          )}
          <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--v2-muted)" }}>
            Arithmetic on your two inputs only—not a statistic about PulseShelf customers and not a
            promise of recovery.
          </p>
          <Link
            href="/calculator"
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold underline underline-offset-4"
            style={{ color: "var(--v2-violet)" }}
          >
            <span>Open full calculator</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
