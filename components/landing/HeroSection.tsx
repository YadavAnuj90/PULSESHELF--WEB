"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
} from "react";
import Link from "next/link";
import AuroraField from "./AuroraField";
import CountUp from "./CountUp";
import TiltFrame from "./TiltFrame";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Fingerprint,
  Landmark,
  Layers,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Timer,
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
    line1: "The operating system",
    line2Prefix: "from SKU to ",
    accentWord: "settlement.",
    subline:
      "Unify every SKU, purchase order, hub GRN, GST filing, and bank payout in one ledger.",
  },
  {
    line1: "Control every SKU batch,",
    line2Prefix: "PO, and ",
    accentWord: "fill-rate.",
    subline:
      "Catch unmapped catalog codes, shelf-life gate holds, and short PO deliveries before billing.",
  },
  {
    line1: "Turn blind debit notes",
    line2Prefix: "into verified ",
    accentWord: "bank UTRs.",
    subline:
      "Reconcile Outright & SOR invoices, claim deductions, and match NEFT/RTGS cash in bank.",
  },
  {
    line1: "Zero margin bleed.",
    line2Prefix: "Zero paise ",
    accentWord: "drift.",
    subline:
      "Protect true SKU-level net margin alongside GSTR-2B/8, Form 26AS, and TallyPrime XML.",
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

const HEADLINE_CYCLE_MS = 3800;
const SCENE_CYCLE_MS = 4200;

const HEADLINE_TABS = ["SKUs & Orders", "PO Fill-Rates", "Billing & UTRs", "Tax & Margin"] as const;

const HERO_STATS: readonly {
  Icon: ComponentType<{ size?: number; className?: string }>;
  label: string;
  to?: number;
  suffix?: string;
  text?: string;
}[] = [
  { Icon: Layers, to: 10, label: "Modules in one workspace" },
  { Icon: Landmark, to: 5, label: "Marketplaces, one ledger" },
  { Icon: Timer, to: 2, suffix: " min", label: "To your first leak report" },
  { Icon: Fingerprint, text: "0p", label: "Ledger drift · Dr == Cr" },
];

const TRACK_NODES = ["PO", "GRN", "PAYOUT", "BANK UTR"] as const;

/** Tweens the numeric part of an Indian-rupee string whenever it changes. */
function AnimatedAmount({ value, className }: { value: string; className?: string }) {
  const match = /^(₹)([\d,]+)(.*)$/.exec(value);
  const target = match ? Number(match[2].replaceAll(",", "")) : null;
  const [display, setDisplay] = useState<number | null>(target);

  useEffect(() => {
    if (target === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const duration = 950;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(target * (1 - Math.pow(1 - t, 4))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, value]);

  if (!match || target === null) return <span className={className}>{value}</span>;
  return (
    <span className={className}>
      {match[1]}
      {(display ?? target).toLocaleString("en-IN")}
      {match[3]}
    </span>
  );
}

/** PO → GRN → Payout → Bank UTR match track with a travelling signal pulse. */
function MatchTrack({ tone }: { tone: ChannelTelemetryScene["statusTone"] }) {
  const flagged = tone === "rose" ? 1 : tone === "amber" ? 2 : -1;
  const flagClass =
    tone === "rose"
      ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
      : "border-amber-400/50 bg-amber-500/15 text-amber-300";
  return (
    <div aria-hidden="true" className="relative mt-4 flex items-start justify-between px-1">
      <div className="absolute inset-x-5 top-3 h-px bg-white/10" />
      <div className="absolute inset-x-5 top-3 h-px overflow-hidden">
        <span className="ps-track-dot" />
      </div>
      {TRACK_NODES.map((node, i) => {
        const isFlag = i === flagged;
        return (
          <div key={node} className="relative z-10 flex flex-col items-center gap-1.5">
            <span
              className={`flex size-6 items-center justify-center rounded-full border bg-[#0A1218] ${
                isFlag ? flagClass : "border-emerald-400/40 text-emerald-300"
              }`}
            >
              {isFlag ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
            </span>
            <span className="font-mono text-[9px] font-semibold tracking-wider text-slate-400">
              {node}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function HeroSection() {
  const [headlineIdx, setHeadlineIdx] = useState<number>(0);
  const [headlinePaused, setHeadlinePaused] = useState<boolean>(false);
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const currentScene = TELEMETRY_SCENES[sceneIdx] ?? TELEMETRY_SCENES[0];

  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRaf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(spotlightRaf.current), []);

  function onHeroPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const el = sectionRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cancelAnimationFrame(spotlightRaf.current);
    spotlightRaf.current = requestAnimationFrame(() => {
      el.style.setProperty("--hx", `${x}px`);
      el.style.setProperty("--hy", `${y}px`);
    });
  }

  useEffect(() => {
    if (headlinePaused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const id = window.setInterval(() => {
      if (!reduced.matches && !document.hidden) {
        setHeadlineIdx((prev) => (prev + 1) % DYNAMIC_HEADLINES.length);
      }
    }, HEADLINE_CYCLE_MS);
    return () => window.clearInterval(id);
  }, [headlinePaused]);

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
    <section
      ref={sectionRef}
      onPointerMove={onHeroPointerMove}
      className="relative overflow-hidden bg-[#050B0F] pt-10 pb-14 text-white sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24"
    >
      {/* Cinematic Obsidian + Luminous Emerald Aurora Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_58%_68%_at_78%_38%,rgba(16,185,129,0.24),transparent_70%),radial-gradient(ellipse_46%_54%_at_16%_14%,rgba(5,150,105,0.16),transparent_68%)]"
      />
      <AuroraField />
      {/* Cursor-following emerald spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            "radial-gradient(540px circle at var(--hx, 72%) var(--hy, 34%), rgba(52,211,153,0.12), transparent 60%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,#000_50%,transparent_100%)] bg-[size:54px_54px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT COLUMN: Dynamic Morphing Power Headline & CTAs */}
          <div className="lg:col-span-6">
            <a href="#whats-new" className="ps-beam group inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 transition hover:border-emerald-300">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                What&rsquo;s new &middot; Explore 10 features
              </span>
              <ArrowRight size={14} className="text-emerald-300 motion-safe:transition-transform group-hover:translate-x-1" />
            </a>

            {/* Smooth Vertical Slot-Glide Headline (Zero Blink / Blur-Morph Track) */}
            <div
              onMouseEnter={() => setHeadlinePaused(true)}
              onMouseLeave={() => setHeadlinePaused(false)}
            >
              <div className="relative mt-6 grid overflow-hidden">
                {DYNAMIC_HEADLINES.map((item, idx) => {
                  const isActive = idx === headlineIdx;
                  const isPrev =
                    idx ===
                    (headlineIdx - 1 + DYNAMIC_HEADLINES.length) %
                      DYNAMIC_HEADLINES.length;
                  const motionClass = isActive
                    ? "translate-y-0 opacity-100 blur-0"
                    : isPrev
                      ? "-translate-y-5 opacity-0 blur-[4px] pointer-events-none select-none"
                      : "translate-y-5 opacity-0 blur-[4px] pointer-events-none select-none";

                  const HeadingTag = idx === 0 ? "h1" : "p";

                  return (
                    <HeadingTag
                      key={item.line1}
                      aria-hidden={!isActive}
                      className={`font-display col-start-1 row-start-1 text-4xl font-extrabold tracking-[-0.035em] text-white transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform text-balance sm:text-5xl lg:text-[4.1rem] lg:leading-[1.03] ${motionClass}`}
                    >
                      {item.line1}
                      <br />
                      {item.line2Prefix}
                      <em
                        style={{ fontFamily: "var(--editorial)" }}
                        className="ps-shimmer-text pr-1 font-normal italic [filter:drop-shadow(0_0_24px_rgba(52,211,153,0.35))]"
                      >
                        {item.accentWord}
                      </em>
                    </HeadingTag>
                  );
                })}
              </div>

              {/* Smooth Cross-Gliding Subline */}
              <div className="relative mt-3.5 grid overflow-hidden">
                {DYNAMIC_HEADLINES.map((item, idx) => {
                  const isActive = idx === headlineIdx;
                  const isPrev =
                    idx ===
                    (headlineIdx - 1 + DYNAMIC_HEADLINES.length) %
                      DYNAMIC_HEADLINES.length;
                  return (
                    <p
                      key={item.subline}
                      aria-hidden={!isActive}
                      className={`font-display col-start-1 row-start-1 text-base font-medium text-emerald-100/85 transition-all delay-75 duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:text-lg ${
                        isActive
                          ? "translate-y-0 opacity-100"
                          : isPrev
                            ? "-translate-y-3 opacity-0 pointer-events-none select-none"
                            : "translate-y-3 opacity-0 pointer-events-none select-none"
                      }`}
                    >
                      {item.subline}
                    </p>
                  );
                })}
              </div>

              {/* Editorial Chapter Selector Pills with Live Progress Track */}
              <div
                className="mt-4 flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Hero headline statements"
              >
                {DYNAMIC_HEADLINES.map((h, idx) => {
                  const active = idx === headlineIdx;
                  return (
                    <button
                      key={h.line1}
                      type="button"
                      aria-label={h.line1}
                      aria-selected={active}
                      onClick={() => setHeadlineIdx(idx)}
                      className={`relative cursor-pointer overflow-hidden rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide transition-all duration-300 ${
                        active
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                          : "border-white/10 bg-white/[0.025] text-slate-400 hover:border-white/25 hover:text-slate-200"
                      }`}
                    >
                      <span className="mr-1 opacity-60">0{idx + 1}</span>
                      {HEADLINE_TABS[idx]}
                      {active && !headlinePaused && (
                        <span
                          key={headlineIdx}
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#34D399]"
                          style={{
                            animation: `ps-tab-fill ${HEADLINE_CYCLE_MS}ms linear forwards`,
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Run your entire quick-commerce core—from SKU master catalogs, FEFO
              batches, and purchase orders to hub GRN billing, deduction recovery,
              GSTR-2B/8/26AS tax tie-outs, and verified bank UTR settlements.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#scanner"
                className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-[0_12px_40px_-10px_rgba(16,185,129,0.75)] transition-all hover:-translate-y-0.5 hover:bg-[#34D399]"
              >
                <span>Scan One CSV in 2 Mins</span>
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
            <p className="mt-3 font-mono text-[11px] font-medium text-emerald-300/90">
              Upload one CSV and see your leaks in 2 minutes — zero signup required.
            </p>

            {/* Live Product Proof Tiles */}
            <div className="mt-8 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-6 sm:grid-cols-4">
              {HERO_STATS.map(({ Icon, label, to, suffix, text }) => (
                <div
                  key={label}
                  className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-500/[0.06]"
                >
                  <Icon size={14} className="text-[#34D399]" />
                  <p className="mt-2 font-mono text-xl font-bold tracking-tight text-white tabular-nums">
                    {text ?? <CountUp to={to ?? 0} suffix={suffix} />}
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-tight font-medium text-slate-400">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: Clean Institutional FinOps Reconciliation Surface */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <TiltFrame max={4} className="relative">
              {/* Breathing emerald halo */}
              <div
                aria-hidden="true"
                className="ps-halo pointer-events-none absolute -inset-8 -z-10 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.3),transparent_68%)] blur-2xl"
              />
              {/* Floating proof chips */}
              <div
                aria-hidden="true"
                className="ps-float-y pointer-events-none absolute -top-5 right-5 z-20 hidden items-center gap-2 rounded-xl border border-emerald-400/30 bg-[#06141A]/90 px-3 py-2 font-mono text-[10px] font-semibold tracking-wide text-emerald-300 shadow-[0_12px_40px_-12px_rgba(16,185,129,0.6)] backdrop-blur-md sm:flex"
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
                </span>
                UTR-9021 VERIFIED
              </div>
              <div
                aria-hidden="true"
                className="ps-float-y-slow pointer-events-none absolute -bottom-5 left-6 z-20 hidden items-center gap-2 rounded-xl border border-white/15 bg-[#06141A]/90 px-3 py-2 font-mono text-[10px] font-semibold tracking-wide text-slate-200 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md sm:flex"
              >
                <ShieldCheck size={13} className="text-[#34D399]" />
                SHA-256 PROOF PACK READY
              </div>
              <div
                aria-hidden="true"
                className="ps-float-y pointer-events-none absolute top-1/2 -left-7 z-20 hidden items-center gap-2 rounded-xl border border-amber-400/30 bg-[#06141A]/90 px-3 py-2 font-mono text-[10px] font-semibold tracking-wide text-amber-300 shadow-[0_12px_40px_-12px_rgba(217,119,6,0.5)] backdrop-blur-md xl:flex"
              >
                <Fingerprint size={13} />
                0P DRIFT
              </div>
            <div className="ps-beam relative overflow-hidden rounded-2xl border border-white/[0.11] bg-[#0A1218]/95 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85),0_0_0_1px_rgba(16,185,129,0.08)] backdrop-blur-xl">
              {/* Top subtle ambient hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/55 to-transparent"
              />

              {/* Compact Product Header Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex size-2">
                    <span className="inline-flex size-2 rounded-full bg-[#10B981]" />
                  </span>
                  <span className="text-xs font-semibold tracking-tight text-white">
                    3-Way Reconciliation
                  </span>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300">
                    {currentScene.docRef}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? "Resume preview cycle" : "Pause preview cycle"}
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-white/25 hover:text-white"
                  >
                    {isPaused ? <Play size={11} /> : <Pause size={11} />}
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#34D399]">
                    Dr == Cr · 0p
                  </span>
                </div>
              </div>

              {/* Clean Segmented Channel Tabs */}
              <div className="grid grid-cols-4 border-b border-white/[0.08] bg-[#070E13]">
                {TELEMETRY_SCENES.map((scene, idx) => {
                  const active = idx === sceneIdx;
                  const shortName = scene.channel
                    .replace("Swiggy ", "")
                    .replace("Flipkart ", "");
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => {
                        setSceneIdx(idx);
                        setIsPaused(true);
                      }}
                      className={`relative cursor-pointer px-2 py-2.5 text-center text-xs font-medium transition-colors ${
                        active
                          ? "bg-white/[0.04] font-semibold text-white"
                          : "text-slate-400 hover:bg-white/[0.02] hover:text-slate-200"
                      }`}
                    >
                      <span className="block truncate">{shortName}</span>
                      {active && !isPaused && (
                        <span
                          key={`scene-progress-${sceneIdx}`}
                          style={progressStyle}
                          className="animate-progress-fill absolute inset-x-0 bottom-0 h-[2px] bg-[#10B981]"
                        />
                      )}
                      {active && isPaused && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#10B981]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Channel Financial Readout */}
              <div key={currentScene.id} className="animate-panel-in p-5 sm:p-6">
                {/* Channel Context + Exception Pill */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">
                      {currentScene.channel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[10px] tracking-wider uppercase">
                      {currentScene.track}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${badgeToneClass}`}
                  >
                    {currentScene.statusTone === "rose" ? (
                      <ShieldAlert size={11} />
                    ) : (
                      <CheckCircle2 size={11} />
                    )}
                    {currentScene.statusTag}
                  </span>
                </div>

                <MatchTrack tone={currentScene.statusTone} />

                {/* 3-Column Financial Metrics Strip */}
                <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#070E13]">
                  <div className="px-3.5 py-3">
                    <p className="truncate text-[11px] font-medium text-slate-400">
                      {currentScene.headlineMetricLabel}
                    </p>
                    <p className="font-mono mt-1 text-lg font-bold tracking-tight text-white tabular-nums sm:text-xl">
                      <AnimatedAmount value={currentScene.headlineMetricValue} />
                    </p>
                  </div>
                  <div className="px-3.5 py-3">
                    <p className="truncate text-[11px] font-medium text-slate-400">
                      Settled / Verified
                    </p>
                    <p className="font-mono mt-1 text-lg font-bold tracking-tight text-[#34D399] tabular-nums sm:text-xl">
                      <AnimatedAmount value={currentScene.recoveredValue} />
                    </p>
                  </div>
                  <div className="px-3.5 py-3">
                    <p className="truncate text-[11px] font-medium text-slate-400">
                      Open / Remaining
                    </p>
                    <p className="font-mono mt-1 text-lg font-bold tracking-tight text-slate-200 tabular-nums sm:text-xl">
                      <AnimatedAmount value={currentScene.openValue} />
                    </p>
                  </div>
                </div>

                {/* Proportional Settlement Bar */}
                <div className="mt-3.5">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span>SETTLEMENT PROGRESS</span>
                    <span className="font-semibold text-slate-200 tabular-nums">
                      {currentScene.recoveredPct}% cleared
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#059669] to-[#34D399] shadow-[0_0_14px_rgba(52,211,153,0.6)] transition-all duration-700"
                      style={{ width: `${currentScene.recoveredPct}%` }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                        style={{ animation: "ps-scan 2.4s linear infinite" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Clean Double-Entry Ledger Table */}
                <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#070E13]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] px-3.5 py-2 font-mono text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                    <span>Ledger Allocation</span>
                    <span>Value / Status</span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {currentScene.ledgerEntries.map((entry, rowIdx) => (
                      <div
                        key={`${currentScene.id}-${entry.code}`}
                        style={{ animationDelay: `${140 + rowIdx * 110}ms` }}
                        className={`ps-row-in flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                          entry.highlight ? "bg-emerald-500/[0.06]" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                              entry.side === "DR"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {entry.side}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-200">
                            {entry.code}
                          </span>
                          <span className="truncate text-slate-400">
                            {entry.label}
                          </span>
                        </div>
                        <span className="font-mono shrink-0 text-[11px] font-semibold text-white tabular-nums">
                          {entry.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clean Audit Proof Footer */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3 text-[11px] text-slate-400">
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <Activity size={12} className="shrink-0 text-[#34D399]" />
                    <span className="truncate text-slate-300">
                      {currentScene.proofNote}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold text-[#34D399]">
                    <FileCheck2 size={11} />
                    AUDITED
                  </span>
                </div>
              </div>
            </div>
            </TiltFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
