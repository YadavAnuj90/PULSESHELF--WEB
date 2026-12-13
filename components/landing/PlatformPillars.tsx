"use client";

import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import {
  BarChart3,
  CheckCircle2,
  FileArchive,
  FileText,
  Landmark,
  Pause,
  Play,
  Radar,
  ShieldCheck,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

type PillarId =
  | "ledger"
  | "agreements"
  | "claims"
  | "supply"
  | "profitability";

interface PillarSpec {
  id: PillarId;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  bullets: readonly string[];
}

const PILLARS: readonly PillarSpec[] = [
  {
    id: "ledger",
    shortLabel: "01 · Ledger & Bank UTRs",
    title: "Permanent Financial Ledger & Bank UTR Verification",
    subtitle:
      "Every discrepancy, partial credit note, write-off, and bank credit is posted as an append-only integer-paisa allocation entry—never overwritten in place.",
    icon: Landmark,
    bullets: [
      "Integer-paisa arithmetic eliminates floating-point rounding drift across multi-slab GST vouchers",
      "N-to-M partial recovery ledger links PO ↔ GRN ↔ Credit Note ↔ Bank NEFT/RTGS UTR",
      "Separates portal-accepted claims from cash actually credited in HDFC, ICICI, or Axis statements",
      "Hard Dr == Cr balance assertion enforced before emitting TallyPrime XML or Zoho Books journals",
    ],
  },
  {
    id: "agreements",
    shortLabel: "02 · Agreement Audit",
    title: "Commercial Agreement Intelligence",
    subtitle:
      "Evaluate every payout line against the exact effective-dated vendor contract active on the transaction date—catching silent take-rate and fee drift.",
    icon: FileText,
    bullets: [
      "Effective-date rate-card versioning (effectiveFrom / effectiveTo) prevents false drift on historical POs",
      "Compares contracted vs. deducted commission, handling, logistics, and festival promo co-op slabs",
      "Flags clause-level variances (e.g., §4.2 take-rate overcharge or §7.1 shelf-life threshold) with rupee impact",
      "Rejects overlapping contract slabs so historical re-audits remain deterministic",
    ],
  },
  {
    id: "claims",
    shortLabel: "03 · Claims & Proof ZIPs",
    title: "Evidence-Backed Claims & Recovery",
    subtitle:
      "Move disputes through a strict state machine from detection to bank-verified recovery with Maker-Checker governance and cryptographic proof bundles.",
    icon: FileArchive,
    bullets: [
      "Full lifecycle tracking: Created → Approved → Submitted → Accepted → Bank Verified",
      "1-click SHA-256 Proof Pack ZIPs bundling Tax Invoice, signed POD, FEFO batch QC, and Debit Note PDF",
      "Blocks duplicate RTV debit notes when a prior deduction or credit note already settled the return",
      "SLA countdown timers surface disputes approaching 7–15 day marketplace claim windows",
    ],
  },
  {
    id: "supply",
    shortLabel: "04 · Supply & Ad-Waste Radar",
    title: "Supply-to-Settlement & Ad-Waste Radar",
    subtitle:
      "Connect pre-dispatch warehouse compliance and dark-store stock health directly to downstream financial deductions and ad spend.",
    icon: Radar,
    bullets: [
      "60–75% Pre-Dispatch Shelf-Life Gate prevents expiry gate-rejections before cartons leave the dock",
      "Dock QC checklist verifies EAN-13 barcodes, FSSAI license print, and MRP stickers prior to ASN export",
      "Dark-store DOH circuit breaker flags OOS and low-cover hubs still burning daily marketplace ad budgets",
      "14-day DRR replenishment planner generates hub-wise warehouse pick-list CSVs",
    ],
  },
  {
    id: "profitability",
    shortLabel: "05 · SKU P&L & CA Tax",
    title: "CFO Profitability & Statutory Tax Tie-Out",
    subtitle:
      "Compute reproducible SKU-level contribution margin after commissions, ads, leakage, and COGS—paired with statutory GST and TDS reconciliation.",
    icon: BarChart3,
    bullets: [
      "True SKU P&L waterfall: Gross Sales → Commissions → Ad Spend → GRN/RTV Leakage → Landed COGS",
      "Breakeven ACOS & minimum ROAS guardrails per SKU with historical calculation reproducibility",
      "Automated books-vs-portal tie-out for GSTR-2B (18% ITC), GSTR-8 (0.5% Sec 52 TCS), and Form 26AS (0.1% 194-O TDS)",
      "Exports 5-sheet Excel CA Audit Workbooks with period-locking to protect filed returns",
    ],
  },
];

const PILLAR_CYCLE_MS = 5600;

export default function PlatformPillars() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const active = PILLARS[activeIndex] ?? PILLARS[0];

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PILLARS.length);
    }, PILLAR_CYCLE_MS);
    return () => window.clearInterval(id);
  }, [isPaused]);

  const progressStyle: CSSProperties = {
    ["--progress-duration" as string]: `${PILLAR_CYCLE_MS}ms`,
  };

  return (
    <section
      id="platform"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_25%_20%,rgba(16,185,129,0.11),transparent_70%)]"
      />
      <div
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <ScrollReveal>
          <SectionHeader
            eyebrow="Core Platform Capabilities"
            title="Five financial engines."
            highlight="One permanent record."
            description="Built for finance teams and Chartered Accountants who require deterministic integer-paisa accounting, source-document traceability, and reproducible margin math."
          />
        </ScrollReveal>

        {/* Horizontal Pillar Selector Pills with Auto-Cycle Progress */}
        <div className="mt-12 flex flex-col items-center gap-3">
          <div
            role="tablist"
            aria-label="Platform capabilities"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {PILLARS.map((p, idx) => {
              const Icon = p.icon;
              const selected = idx === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPaused(true);
                  }}
                  className={`relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full border px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                    selected
                      ? "border-[#10B981] bg-[#10B981] text-[#041210] shadow-md shadow-emerald-500/20"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-emerald-500/40 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <Icon size={15} />
                  <span>{p.shortLabel}</span>
                  {selected && !isPaused && (
                    <span
                      key={`pillar-progress-${activeIndex}`}
                      style={progressStyle}
                      className="animate-progress-fill absolute right-0 bottom-0 left-0 h-0.5 bg-[#041210]/45"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase transition-colors hover:text-[#34D399]"
          >
            {isPaused ? <Play size={10} /> : <Pause size={10} />}
            <span>
              {isPaused
                ? "Auto-tour paused · Click to resume"
                : "Auto-touring 5 engines · Hover or click any pill to inspect"}
            </span>
          </button>
        </div>

        {/* Active Pillar Split Showcase */}
        <div
          key={active.id}
          className="animate-panel-in mt-8 grid items-center gap-8 rounded-3xl border border-white/[0.08] bg-[#0B151C]/95 p-6 shadow-2xl sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10"
        >
          {/* Left: Editorial Copy & Checklist */}
          <div className="lg:col-span-6">
            <span className="font-mono text-xs font-bold tracking-wider text-[#34D399] uppercase">
              {active.shortLabel}
            </span>
            <h3 className="font-display mt-2 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              {active.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {active.subtitle}
            </p>

            <ul className="mt-6 space-y-3">
              {active.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200"
                >
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-[#34D399]"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Bespoke Dark-Glass Interactive UI Mockup */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#060E13] shadow-lg">
              {active.id === "ledger" && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-slate-400">
                        ALLOCATION LEDGER · ZP-PO-55901
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        Append-Only Integer-Paisa Entries
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#34D399]">
                      0 PAISE VARIANCE
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 font-mono text-xs">
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
                      <span className="text-slate-300">
                        1. GRN Short-Receipt Claim Opened
                      </span>
                      <span className="font-bold text-white tabular-nums">
                        94,20,000p (₹94,200.00)
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.08] px-3.5 py-2.5">
                      <span className="text-[#34D399]">
                        2. Credit Note CN-8457 Applied
                      </span>
                      <span className="font-bold text-[#34D399] tabular-nums">
                        −60,00,000p (₹60,000.00)
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2.5">
                      <span className="text-[#34D399]">
                        3. HDFC Bank UTR-9021 Settled
                      </span>
                      <span className="font-bold text-[#34D399] tabular-nums">
                        −34,20,000p (₹34,200.00)
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2.5 text-white">
                      <span>Remaining Open Suspense</span>
                      <span className="font-bold text-[#34D399] tabular-nums">
                        0p (₹0.00) · RECOVERED
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {active.id === "agreements" && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-slate-400">
                        EFFECTIVE-DATE RATE-CARD ENGINE
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        Blinkit · SKU NP-BAR-PRO60
                      </p>
                    </div>
                    <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
                      DRIFT FLAGGED
                    </span>
                  </div>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <span className="font-mono text-[10px] text-slate-400">
                          SLAB A · SEP 2026
                        </span>
                        <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                          15.0% Agreed
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#34D399]">
                          Sep POs audited @ 15.0%
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <span className="font-mono text-[10px] text-slate-400">
                          SLAB B · OCT 2026+
                        </span>
                        <p className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                          16.5% Agreed
                        </p>
                        <p className="mt-0.5 text-[11px] text-amber-300">
                          Portal deducted 18.5% (+2.0%)
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 font-mono text-xs text-amber-200">
                      Clause §4.2 Variance: ₹38,400 excess commission across Oct
                      settlement batch · Ready for Debit Reversal Claim
                    </div>
                  </div>
                </div>
              )}

              {active.id === "claims" && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-slate-400">
                        CLAIM TICKET · CLM-BL-4419
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        Maker-Checker &amp; SHA-256 Proof Bundle
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#34D399]">
                      ZIP READY
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold">
                    {[
                      "CREATED",
                      "APPROVED",
                      "SUBMITTED",
                      "ACCEPTED",
                      "BANK VERIFIED",
                    ].map((step, i) => (
                      <span
                        key={step}
                        className={`rounded-md px-2 py-1 ${
                          i <= 2
                            ? "bg-[#10B981] text-[#041210]"
                            : "border border-white/10 bg-white/[0.04] text-slate-400"
                        }`}
                      >
                        {step}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Tax_Invoice_88412.pdf</span>
                      <span className="text-[#34D399]">SHA-256: 9f4c…e21a</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Signed_Hub_POD_Scan.jpg</span>
                      <span className="text-[#34D399]">SHA-256: 41b8…09cd</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">FEFO_Lot_74pct_QC.csv</span>
                      <span className="text-[#34D399]">Maker ≠ Checker ✓</span>
                    </div>
                  </div>
                </div>
              )}

              {active.id === "supply" && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-slate-400">
                        DARK-STORE DOH &amp; DOCK QC GATE
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        Pre-Dispatch Compliance &amp; Ad-Waste Breaker
                      </p>
                    </div>
                    <span className="rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-300">
                      1 OOS HUB PAUSED
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                      <div>
                        <p className="font-mono font-bold text-white">
                          BL-MUM-09 · Cold Brew 250ml
                        </p>
                        <p className="text-[11px] text-rose-300">
                          0 units on hand · Burning ₹3,600/day sponsored ads
                        </p>
                      </div>
                      <span className="rounded-lg bg-rose-500 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                        PAUSE ADS
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                      <div>
                        <p className="font-mono font-bold text-white">
                          LOT-FEFO-2609 · Protein Bar 60g
                        </p>
                        <p className="text-[11px] text-[#34D399]">
                          76% shelf-life remaining · EAN-13 &amp; FSSAI verified
                        </p>
                      </div>
                      <span className="rounded-lg bg-[#10B981] px-2.5 py-1 font-mono text-[10px] font-bold text-[#041210]">
                        ASN CLEARED
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {active.id === "profitability" && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-slate-400">
                        SKU P&amp;L &amp; STATUTORY TAX TIE-OUT
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        Reproducible Margin + GSTR-2B / 8 / 26AS
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#34D399]">
                      <ShieldCheck size={12} /> PERIOD LOCKED
                    </span>
                  </div>
                  <div className="mt-4 space-y-2 font-mono text-xs">
                    <div className="flex justify-between text-white">
                      <span>Gross Q-Comm Sales</span>
                      <span className="font-bold tabular-nums">₹19,40,000</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>− Marketplace Commissions &amp; Ads</span>
                      <span className="tabular-nums">−₹5,62,600</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span>− Unresolved GRN / RTV Leakage</span>
                      <span className="tabular-nums">−₹48,500</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>− Landed COGS (Founder/CA Only)</span>
                      <span className="tabular-nums">−₹4,94,400</span>
                    </div>
                    <div className="flex justify-between border-t border-white/[0.08] pt-2 text-sm font-bold text-[#34D399]">
                      <span>True Net Contribution (43.0%)</span>
                      <span className="tabular-nums">₹8,34,500</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
