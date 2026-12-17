"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Layers,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface DynamicHeadline {
  line1: string;
  line2Prefix: string;
  accentWord: string;
  subline: string;
}

interface ChannelTelemetryScene {
  id: string;
  channel: string;
  track: string;
  docRef: string;
  headlineMetricLabel: string;
  headlineMetricValue: string;
  recoveredValue: string;
  openValue: string;
  recoveredPct: number;
  statusTag: string;
  statusTone: "emerald" | "amber" | "rose";
  ledgerEntries: readonly {
    side: "DR" | "CR";
    code: string;
    label: string;
    amount: string;
    highlight?: boolean;
  }[];
  proofNote: string;
}

const DYNAMIC_HEADLINES: readonly DynamicHeadline[] = [
  {
    line1: "The financial OS",
    line2Prefix: "for quick-commerce ",
    accentWord: "brands.",
    subline: "Every rupee shipped. Every rupee accounted for in integer paise.",
  },
  {
    line1: "Reconcile every payout.",
    line2Prefix: "Recover every ",
    accentWord: "rupee.",
    subline: "Audit PO, GRN, and RTV debit notes before dispute windows close.",
  },
  {
    line1: "Turn blind debit notes",
    line2Prefix: "into verified ",
    accentWord: "bank UTRs.",
    subline: "Separate portal 'Claim Approved' promises from actual cash in bank.",
  },
  {
    line1: "Zero margin bleed.",
    line2Prefix: "Zero paise ",
    accentWord: "drift.",
    subline: "Contract clause audits, FEFO gates, and TallyPrime XML in one ledger.",
  },
];

const TELEMETRY_SCENES: readonly ChannelTelemetryScene[] = [
  {
    id: "blinkit",
    channel: "Blinkit",
    track: "OUTRIGHT PO",
    docRef: "BL-PO-88412",
    headlineMetricLabel: "Duplicate RTV Flagged",
    headlineMetricValue: "₹1,48,500",
    recoveredValue: "₹1,08,500",
    openValue: "₹40,000",
    recoveredPct: 73,
    statusTag: "DN-4419 · DOUBLE RTV BLOCKED",
    statusTone: "rose",
    ledgerEntries: [
      {
        side: "DR",
        code: "SUSPENSE",
        label: "Claims Suspense · Duplicate RTV DN-4419",
        amount: "₹40,000.00",
        highlight: true,
      },
      {
        side: "CR",
        code: "UTR-9021",
        label: "HDFC NEFT Settled · CN-BL-8410",
        amount: "₹1,08,500.00",
      },
      {
        side: "CR",
        code: "PROOF ZIP",
        label: "Signed Hub POD + FEFO 74% QC Linked",
        amount: "SHA-256 ✓",
      },
    ],
    proofNote: "Proof Pack ZIP & .EML escalation ready · 14h SLA left",
  },
  {
    id: "zepto",
    channel: "Zepto",
    track: "OUTRIGHT + UTR",
    docRef: "ZP-PO-55901",
    headlineMetricLabel: "Bank UTR Cash Verified",
    headlineMetricValue: "₹94,200",
    recoveredValue: "₹94,200",
    openValue: "₹0",
    recoveredPct: 100,
    statusTag: "UTR-9021883412 · CASH IN BANK",
    statusTone: "emerald",
    ledgerEntries: [
      {
        side: "DR",
        code: "BANK CLR",
        label: "HDFC Bank Credit · UTR-9021883412",
        amount: "₹94,200.00",
        highlight: true,
      },
      {
        side: "CR",
        code: "CN-8457",
        label: "84-Unit GRN Short-Receipt Credit Note",
        amount: "₹94,200.00",
      },
      {
        side: "DR",
        code: "TALLY XML",
        label: "Multi-Slab GST Voucher · Dr == Cr",
        amount: "0p Drift ✓",
      },
    ],
    proofNote: "Claims Suspense cleared to Bank Clearing · Ready for TallyPrime",
  },
  {
    id: "instamart",
    channel: "Swiggy Instamart",
    track: "AGREEMENT AUDIT",
    docRef: "IM-SETTLE-Q3",
    headlineMetricLabel: "Take-Rate Drift Caught",
    headlineMetricValue: "₹38,400",
    recoveredValue: "₹24,000",
    openValue: "₹14,400",
    recoveredPct: 62,
    statusTag: "CLAUSE §4.2 · +2.0% OVERCHARGE",
    statusTone: "amber",
    ledgerEntries: [
      {
        side: "DR",
        code: "SLAB §4.2",
        label: "18.0% Billed vs. 16.0% Contracted Slab",
        amount: "₹38,400.00",
        highlight: true,
      },
      {
        side: "CR",
        code: "GSTR-2B",
        label: "18% ITC + 0.5% Sec 52 TCS Reconciled",
        amount: "0p Drift ✓",
      },
      {
        side: "CR",
        code: "COGS LOCK",
        label: "Server-Side COGS Masking Active (Ops)",
        amount: "RBAC ✓",
      },
    ],
    proofNote: "Evaluated against FY26-Q3 effective-dated commercial contract",
  },
  {
    id: "minutes",
    channel: "Flipkart Minutes",
    track: "SUPPLY + AD RADAR",
    docRef: "FM-HUB-MUM09",
    headlineMetricLabel: "OOS Ad-Waste Halted",
    headlineMetricValue: "₹3,600/d",
    recoveredValue: "76% Life",
    openValue: "0 Rejects",
    recoveredPct: 88,
    statusTag: "BL-MUM-09 · OOS AD-PAUSE TRIGGERED",
    statusTone: "emerald",
    ledgerEntries: [
      {
        side: "DR",
        code: "DOH ALERT",
        label: "Dark-Store OOS · Paused Sponsored Ads",
        amount: "₹3,600/day",
        highlight: true,
      },
      {
        side: "CR",
        code: "FEFO GATE",
        label: "Lot-2609 · 76% Shelf-Life > 65% Gate",
        amount: "ASN PASS ✓",
      },
      {
        side: "CR",
        code: "DOCK QC",
        label: "EAN-13 · FSSAI · MRP Verified Pre-Dispatch",
        amount: "1,200 Units",
      },
    ],
    proofNote: "Warehouse FEFO lot linked directly to ASN PDF & POD vault",
  },
];

const HEADLINE_CYCLE_MS = 2600;
const SCENE_CYCLE_MS = 4200;

export default function HeroSection() {
  const [headlineIdx, setHeadlineIdx] = useState<number>(0);
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const currentHeadline =
    DYNAMIC_HEADLINES[headlineIdx] ?? DYNAMIC_HEADLINES[0];
  const currentScene = TELEMETRY_SCENES[sceneIdx] ?? TELEMETRY_SCENES[0];

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeadlineIdx((prev) => (prev + 1) % DYNAMIC_HEADLINES.length);
    }, HEADLINE_CYCLE_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % TELEMETRY_SCENES.length);
    }, SCENE_CYCLE_MS);
    return () => window.clearInterval(id);
  }, [isPaused]);

  const progressStyle: CSSProperties = {
    ["--progress-duration" as string]: `${SCENE_CYCLE_MS}ms`,
  };

  const badgeToneClass =
    currentScene.statusTone === "rose"
      ? "border-rose-500/35 bg-rose-500/15 text-rose-300"
      : currentScene.statusTone === "amber"
        ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
        : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300";

  return (
    <section className="relative overflow-hidden bg-[#050B0F] pt-10 pb-14 text-white sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-20">
      {/* Cinematic Obsidian + Luminous Emerald Aurora Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_58%_68%_at_78%_38%,rgba(16,185,129,0.24),transparent_70%),radial-gradient(ellipse_46%_54%_at_16%_14%,rgba(5,150,105,0.16),transparent_68%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,#000_50%,transparent_100%)] bg-[size:54px_54px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT COLUMN: Dynamic Morphing Power Headline & CTAs */}
          <div className="lg:col-span-6">
            <a href="#whats-new" className="group inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 transition hover:border-emerald-300">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                What&rsquo;s new &middot; Explore 10 features
              </span>
              <ArrowRight size={14} className="text-emerald-300 motion-safe:transition-transform group-hover:translate-x-1" />
            </a>

            {/* Dynamic Morphing H1 Headline (cycles every 2.6s across 4 power lines) */}
            <div className="mt-6 min-h-[118px] sm:min-h-[136px] lg:min-h-[144px]">
              <h1
                key={currentHeadline.line1}
                className="animate-phrase-in font-display text-4xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.6rem] lg:leading-[1.06]"
              >
                {currentHeadline.line1}
                <br />
                {currentHeadline.line2Prefix}
                <em
                  style={{ fontFamily: "var(--editorial)" }}
                  className="font-normal italic text-[#34D399]"
                >
                  {currentHeadline.accentWord}
                </em>
              </h1>
            </div>

            {/* Dynamic Synced Sub-Slogan + Interactive Headline Step Dots */}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p
                key={currentHeadline.subline}
                className="animate-phrase-in font-display text-base font-semibold text-emerald-100/90 sm:text-lg"
              >
                {currentHeadline.subline}
              </p>
            </div>

            <div
              className="mt-3 flex items-center gap-1.5"
              role="tablist"
              aria-label="Hero headline statements"
            >
              {DYNAMIC_HEADLINES.map((h, idx) => (
                <button
                  key={h.line1}
                  type="button"
                  aria-label={h.line1}
                  aria-selected={idx === headlineIdx}
                  onClick={() => setHeadlineIdx(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                    idx === headlineIdx
                      ? "w-7 bg-[#10B981]"
                      : "w-2 bg-white/20 hover:bg-emerald-400/60"
                  }`}
                />
              ))}
            </div>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Reconcile every PO, GRN, RTV debit note, and payout in integer
              paise—audit deductions against commercial agreements, verify bank
              UTR cash recovery, and close TallyPrime &amp; Zoho books cleanly.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#scanner"
                className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-lg shadow-emerald-500/25 transition-all hover:bg-[#34D399]"
              >
                <span>Scan Your Files Free</span>
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </a>
              <Link
                href="/demo"
                className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:border-emerald-400/50 hover:bg-white/[0.08]"
              >
                <span>Book a Walkthrough</span>
                <ArrowRight
                  size={15}
                  className="text-emerald-400 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            {/* Institutional Engineering Proof Strip */}
            <div className="mt-8 border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  "0-PAISA DR == CR LEDGER",
                  "BANK-UTR VERIFIED",
                  "SHA-256 PROOF VAULT",
                  "COGS MASKED FOR OPS",
                ].map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-slate-300"
                  >
                    <ShieldCheck size={12} className="text-[#10B981]" />
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Next-Level Dark-Glass Live FinOps Command Terminal */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-[#091319]/95 shadow-[0_30px_100px_-20px_rgba(16,185,129,0.34)] backdrop-blur-xl">
              {/* Top Luminous Emerald Edge Refraction */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399]/80 to-transparent"
              />

              {/* Terminal Header Chrome */}
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2.5 rounded-full bg-rose-400/75" />
                    <span className="size-2.5 rounded-full bg-amber-400/75" />
                    <span className="size-2.5 rounded-full bg-emerald-400/85" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-white">
                    <Sparkles size={12} className="text-[#34D399]" />
                    PULSESHELF ENGINE
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? "Resume live stream" : "Pause live stream"}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300 transition-colors hover:border-emerald-400/50 hover:text-white"
                  >
                    {isPaused ? <Play size={9} /> : <Pause size={9} />}
                    <span>{isPaused ? "PAUSED" : "AUTO"}</span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#34D399]">
                    <span className="size-1.5 rounded-full bg-[#34D399]" />
                    Dr == Cr · 0p
                  </span>
                </div>
              </div>

              {/* Interactive Channel Switcher Tabs with Live Progress Bar */}
              <div className="grid grid-cols-4 border-b border-white/[0.08] bg-[#070F14]">
                {TELEMETRY_SCENES.map((scene, idx) => {
                  const active = idx === sceneIdx;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => {
                        setSceneIdx(idx);
                        setIsPaused(true);
                      }}
                      className={`relative cursor-pointer px-2 py-2.5 text-center font-mono text-[11px] font-semibold transition-colors ${
                        active
                          ? "bg-emerald-500/10 text-[#34D399]"
                          : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                      }`}
                    >
                      <span className="block truncate">{scene.channel}</span>
                      {active && !isPaused && (
                        <span
                          key={`scene-progress-${sceneIdx}`}
                          style={progressStyle}
                          className="animate-progress-fill absolute right-0 bottom-0 left-0 h-0.5 bg-[#10B981]"
                        />
                      )}
                      {active && isPaused && (
                        <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#10B981]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Animated SVG Signal Pipeline (PO -> Ledger Core -> Bank UTR) */}
              <div className="relative border-b border-white/[0.08] bg-[#071016] px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-slate-200">
                    <Layers size={11} className="text-[#34D399]" />
                    {currentScene.docRef}
                  </span>

                  {/* Live Animated Particle Connector */}
                  <div className="relative flex-1 px-1" aria-hidden="true">
                    <svg
                      viewBox="0 0 180 24"
                      className="h-6 w-full overflow-visible"
                      fill="none"
                    >
                      <path
                        id="hero-pipe-left"
                        d="M 4 12 L 86 12"
                        stroke="rgba(52,211,153,0.28)"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <path
                        id="hero-pipe-right"
                        d="M 94 12 L 176 12"
                        stroke="rgba(52,211,153,0.28)"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <circle r="3" fill="#34D399">
                        <animateMotion
                          dur="1.4s"
                          repeatCount="indefinite"
                          path="M 4 12 L 86 12"
                        />
                      </circle>
                      <circle r="3" fill="#10B981">
                        <animateMotion
                          dur="1.4s"
                          begin="0.5s"
                          repeatCount="indefinite"
                          path="M 94 12 L 176 12"
                        />
                      </circle>
                      <circle
                        cx="90"
                        cy="12"
                        r="8"
                        fill="#064E3B"
                        stroke="#34D399"
                        strokeWidth="1.5"
                      />
                      <circle cx="90" cy="12" r="3" fill="#34D399" />
                    </svg>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-bold text-[#34D399]">
                    <Landmark size={11} />
                    BANK UTR
                  </span>
                </div>
              </div>

              {/* Dynamic Channel Financial Readout */}
              <div key={currentScene.id} className="animate-panel-in p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {currentScene.channel} · {currentScene.track}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-300">
                      {currentScene.headlineMetricLabel}
                    </p>
                    <p className="mt-0.5 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                      {currentScene.headlineMetricValue}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold ${badgeToneClass}`}
                  >
                    {currentScene.statusTone === "rose" ? (
                      <ShieldAlert size={11} />
                    ) : (
                      <CheckCircle2 size={11} />
                    )}
                    {currentScene.statusTag}
                  </span>
                </div>

                {/* Live Recovery / Verification Progress Meter */}
                <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                    <span className="text-slate-400">
                      Settled / Cleared:{" "}
                      <strong className="text-[#34D399]">
                        {currentScene.recoveredValue}
                      </strong>
                    </span>
                    <span className="text-slate-400">
                      Open / Remaining:{" "}
                      <strong className="text-white">
                        {currentScene.openValue}
                      </strong>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#059669] to-[#34D399] transition-all duration-500"
                      style={{ width: `${currentScene.recoveredPct}%` }}
                    />
                  </div>
                </div>

                {/* Double-Entry Ledger Allocation Feed */}
                <div className="mt-4 space-y-2">
                  {currentScene.ledgerEntries.map((entry) => (
                    <div
                      key={`${currentScene.id}-${entry.code}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 font-mono text-[11px] transition-colors ${
                        entry.highlight
                          ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                          : "border-white/[0.07] bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            entry.side === "DR"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {entry.side}
                        </span>
                        <span className="shrink-0 font-bold text-slate-300">
                          {entry.code}
                        </span>
                        <span className="truncate text-slate-400">
                          {entry.label}
                        </span>
                      </div>
                      <span className="shrink-0 font-bold text-white tabular-nums">
                        {entry.amount}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bottom Live Audit Proof Footer */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3 font-mono text-[10px] text-slate-400">
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <Activity size={12} className="shrink-0 text-[#34D399]" />
                    <span className="truncate text-slate-300">
                      {currentScene.proofNote}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[#34D399]">
                    <FileCheck2 size={11} />
                    AUDITED
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
