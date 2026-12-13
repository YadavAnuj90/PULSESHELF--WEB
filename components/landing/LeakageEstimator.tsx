"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator, Check, SlidersHorizontal } from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

type ChannelKey = "blinkit" | "zepto" | "instamart" | "minutes";
type TrackModel = "outright" | "sor" | "hybrid";

interface ChannelOption {
  key: ChannelKey;
  label: string;
  weight: number;
}

const CHANNELS: readonly ChannelOption[] = [
  { key: "blinkit", label: "Blinkit", weight: 0.0025 },
  { key: "zepto", label: "Zepto", weight: 0.0022 },
  { key: "instamart", label: "Swiggy Instamart", weight: 0.002 },
  { key: "minutes", label: "Flipkart Minutes", weight: 0.0018 },
];

const TRACK_MODELS: readonly {
  id: TrackModel;
  label: string;
  multiplier: number;
  desc: string;
}[] = [
  {
    id: "outright",
    label: "Outright PO",
    multiplier: 1.0,
    desc: "PO ↔ GRN ↔ RTV & payout reconciliation",
  },
  {
    id: "sor",
    label: "SOR Consignment",
    multiplier: 1.18,
    desc: "Dark-store shrinkage & closing stock audits",
  },
  {
    id: "hybrid",
    label: "Hybrid (Outright + SOR)",
    multiplier: 1.26,
    desc: "Dual-track ledger across both commercial models",
  },
];

function formatInrCompact(amountInr: number): string {
  if (amountInr >= 10_000_000) {
    return `₹${(amountInr / 10_000_000).toFixed(2)} Cr`;
  }
  if (amountInr >= 100_000) {
    return `₹${(amountInr / 100_000).toFixed(2)} L`;
  }
  return `₹${Math.round(amountInr).toLocaleString("en-IN")}`;
}

export default function LeakageEstimator() {
  const [gmvLakhs, setGmvLakhs] = useState<number>(150);
  const [selectedChannels, setSelectedChannels] = useState<readonly ChannelKey[]>([
    "blinkit",
    "zepto",
    "instamart",
  ]);
  const [trackModel, setTrackModel] = useState<TrackModel>("hybrid");

  const toggleChannel = (key: ChannelKey) => {
    setSelectedChannels((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== key);
      }
      return [...prev, key];
    });
  };

  const monthlyGmvInr = gmvLakhs * 100_000;
  const channelAdditive = selectedChannels.reduce((acc, k) => {
    const found = CHANNELS.find((c) => c.key === k);
    return acc + (found ? found.weight : 0);
  }, 0);
  const modelMult =
    TRACK_MODELS.find((m) => m.id === trackModel)?.multiplier ?? 1.0;

  const leakagePct = Math.min(0.038, (0.018 + channelAdditive) * modelMult);
  const monthlyLeakageInr = Math.round(monthlyGmvInr * leakagePct);
  const annualLeakageInr = monthlyLeakageInr * 12;
  const monthlyAdWasteInr = Math.round(
    monthlyGmvInr * (0.0045 + selectedChannels.length * 0.0012),
  );
  const monthlyCloseHoursSaved = Math.round(
    18 + selectedChannels.length * 9 + (gmvLakhs / 100) * 4,
  );

  return (
    <section
      id="simulator"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#050B0F] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_80%_40%,rgba(16,185,129,0.12),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Interactive Margin Simulator"
            title="Estimate what silent deductions"
            highlight="cost your brand every month."
            description="Adjust your monthly quick-commerce GMV, active channels, and commercial model to model typical deduction, shrinkage, and OOS ad-waste exposure."
          />
        </ScrollReveal>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Left: Interactive Dark-Glass Controls */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#0B151C]/90 p-6 shadow-xl sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-[#34D399]" />
                <span className="font-mono text-xs font-bold tracking-wider text-white uppercase">
                  Configure Your Q-Comm Footprint
                </span>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#34D399]">
                LIVE MODEL
              </span>
            </div>

            {/* GMV Slider */}
            <div className="mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="gmv-slider"
                  className="text-sm font-semibold text-white"
                >
                  Monthly Quick-Commerce GMV
                </label>
                <span className="font-mono text-2xl font-extrabold text-[#34D399] tabular-nums">
                  {formatInrCompact(monthlyGmvInr)}
                  <span className="ml-1 text-xs font-medium text-slate-400">
                    / month
                  </span>
                </span>
              </div>

              <input
                id="gmv-slider"
                type="range"
                min={20}
                max={1000}
                step={10}
                value={gmvLakhs}
                onChange={(e) => setGmvLakhs(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#10B981]"
              />
              <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                <span>₹20L</span>
                <span>₹1.5 Cr</span>
                <span>₹5 Cr</span>
                <span>₹10 Cr</span>
              </div>
            </div>

            {/* Active Channels */}
            <div className="mt-7">
              <p className="text-sm font-semibold text-white">
                Active Quick-Commerce Channels
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {CHANNELS.map((ch) => {
                  const active = selectedChannels.includes(ch.key);
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChannel(ch.key)}
                      className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                        active
                          ? "border-emerald-500/50 bg-emerald-500/15 text-[#34D399]"
                          : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      <span className="truncate">{ch.label}</span>
                      <span
                        className={`flex size-4 shrink-0 items-center justify-center rounded-full ${
                          active
                            ? "bg-[#10B981] text-[#041210]"
                            : "border border-white/25 bg-transparent"
                        }`}
                      >
                        {active && <Check size={10} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Commercial Track Model */}
            <div className="mt-7">
              <p className="text-sm font-semibold text-white">
                Commercial Supply Model
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {TRACK_MODELS.map((m) => {
                  const active = trackModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTrackModel(m.id)}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-emerald-500/60 bg-emerald-500/15 text-white shadow-sm"
                          : "border-white/[0.08] bg-white/[0.03] text-slate-200 hover:border-emerald-500/35"
                      }`}
                    >
                      <p className="text-xs font-bold">{m.label}</p>
                      <p
                        className={`mt-1 text-[11px] leading-snug ${
                          active ? "text-emerald-100/80" : "text-slate-400"
                        }`}
                      >
                        {m.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Dynamic Live Output Terminal */}
          <div className="flex flex-col justify-between rounded-3xl border border-emerald-500/25 bg-[#091319] p-6 text-white shadow-[0_24px_80px_-20px_rgba(16,185,129,0.22)] sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
                  <Calculator size={13} />
                  Illustrative Exposure Readout
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#34D399] tabular-nums">
                  {(leakagePct * 100).toFixed(1)}% EST. BAND
                </span>
              </div>

              <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#060E13] p-5">
                <p className="text-xs font-medium text-slate-400">
                  Estimated Annual Deduction &amp; Variance Exposure
                </p>
                <p className="mt-1.5 font-mono text-4xl font-extrabold tracking-tight text-[#34D399] tabular-nums">
                  {formatInrCompact(annualLeakageInr)}
                </p>
                <p className="mt-1.5 font-mono text-xs text-slate-300 tabular-nums">
                  ≈ {formatInrCompact(monthlyLeakageInr)} / month across{" "}
                  {selectedChannels.length}{" "}
                  {selectedChannels.length === 1 ? "channel" : "channels"}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <p className="text-[11px] font-medium text-slate-400">
                    OOS Ad-Waste Risk
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                    {formatInrCompact(monthlyAdWasteInr)}
                    <span className="text-[10px] font-normal text-slate-400">
                      /mo
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <p className="text-[11px] font-medium text-slate-400">
                    CA &amp; Ops Close Effort
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                    {monthlyCloseHoursSaved} hrs
                    <span className="text-[10px] font-normal text-slate-400">
                      /mo
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/[0.08] pt-5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href="#scanner"
                  className="btn-sheen inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-3 text-xs font-bold text-[#041210] transition-colors hover:bg-[#34D399]"
                >
                  <span>Scan Your Real Files</span>
                  <ArrowRight size={14} />
                </a>
                <Link
                  href="/demo"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.08]"
                >
                  Book Walkthrough
                </Link>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Illustrative benchmark model only—actual recoverable variance
                depends on your commercial agreements, GRN history, and bank UTRs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
