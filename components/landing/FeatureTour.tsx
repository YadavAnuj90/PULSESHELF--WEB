"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileCheck2,
  MapPin,
  PackageOpen,
  Pause,
  Play,
  ScanSearch,
  Sparkles,
  Store,
  Workflow,
} from "lucide-react";
import AuroraField from "./AuroraField";
import SpotlightCard from "./SpotlightCard";

const features = [
  {
    icon: ScanSearch,
    label: "Revenue checks",
    title: "Catch repeat deductions.",
    copy: "Trace unusual charges back to the invoice and flag duplicate debit notes for review.",
    metric: "Charges under review",
    value: "₹24,000",
    rows: [
      ["Duplicate notes", "₹12,000", 50],
      ["Short deliveries", "₹8,400", 35],
      ["Other fees", "₹3,600", 15],
    ],
  },
  {
    icon: Sparkles,
    label: "Finance copilot",
    title: "Ask why a payout fell short.",
    copy: "Ask a question in plain English, inspect the records behind the answer and review suggested actions before approval.",
    metric: "Why is this payout short?",
    value: "₹15,000 gap",
    rows: [
      ["Expected payout", "₹1,00,000", 100],
      ["Bank credit", "₹85,000", 85],
      ["Pending claim", "₹15,000", 15],
    ],
  },
  {
    icon: MapPin,
    label: "Store coverage",
    title: "Find gaps on the shelf.",
    copy: "Compare SKU availability across dark stores by PIN code. Check when each observation was collected before acting.",
    metric: "Stores stocking the SKU",
    value: "21 of 30",
    rows: [
      ["Bengaluru · 560001", "9 / 10", 90],
      ["Mumbai · 400001", "8 / 10", 80],
      ["Delhi · 110001", "4 / 10", 40],
    ],
  },
  {
    icon: PackageOpen,
    label: "Demand planning",
    title: "Plan the next replenishment.",
    copy: "Forecast demand by SKU and location. Factor in promotions and festival peaks before allocating stock.",
    metric: "Next week’s forecast",
    value: "1,200 units",
    rows: [
      ["Bengaluru", "600 units", 50],
      ["Mumbai", "420 units", 35],
      ["Delhi", "180 units", 15],
    ],
  },
  {
    icon: ChartNoAxesCombined,
    label: "Benchmarks",
    title: "Put your fees in context.",
    copy: "Compare commission rates with eligible category peers when enough anonymised data is available.",
    metric: "Above category median",
    value: "2 percentage points",
    rows: [
      ["Your commission", "14%", 70],
      ["Category median", "12%", 60],
      ["Upper quartile", "16%", 80],
    ],
  },
  {
    icon: Store,
    label: "More channels",
    title: "Follow sales across India.",
    copy: "Review quick commerce, marketplaces and direct sales together. Track cash on delivery, returns and trade promotions.",
    metric: "Sales by channel",
    value: "₹5,00,000",
    rows: [
      ["Quick commerce", "₹2,50,000", 50],
      ["Marketplaces", "₹1,50,000", 30],
      ["Direct sales", "₹1,00,000", 20],
    ],
  },
  {
    icon: Workflow,
    label: "Data imports",
    title: "See which reports arrived.",
    copy: "Track uploaded files and scheduled imports from configured sources. Spot missing reports before reconciliation.",
    metric: "Reports received",
    value: "9 of 12",
    rows: [
      ["Purchase orders", "4 / 4", 100],
      ["Goods receipts", "3 / 4", 75],
      ["Settlements", "2 / 4", 50],
    ],
  },
  {
    icon: FileCheck2,
    label: "Ledger checks",
    title: "Trace a claim to the paise.",
    copy: "Follow partial recoveries and write-offs back to ledger entries. See exactly how much remains open.",
    metric: "Original claim",
    value: "₹10,000.00",
    rows: [
      ["Recovered", "₹6,500.50", 65.005],
      ["Written off", "₹499.50", 4.995],
      ["Outstanding", "₹3,000.00", 30],
    ],
  },
  {
    icon: Blocks,
    label: "Group reporting",
    title: "Bring multiple GSTINs together.",
    copy: "Review consolidated trial balances across brands and subsidiaries, then inspect the figures for each entity.",
    metric: "Group receivables",
    value: "₹8,00,000",
    rows: [
      ["Karnataka", "₹4,80,000", 60],
      ["Maharashtra", "₹2,00,000", 25],
      ["Delhi", "₹1,20,000", 15],
    ],
  },
  {
    icon: ClipboardCheck,
    label: "Guided setup",
    title: "Start with a clear checklist.",
    copy: "Follow marketplace-specific steps from workspace setup to historical imports and your first reconciliation.",
    metric: "Setup steps completed",
    value: "6 of 8",
    rows: [
      ["Workspace", "2 / 2", 100],
      ["Marketplace setup", "3 / 3", 100],
      ["First reconciliation", "1 / 3", 33.33],
    ],
  },
] as const;

export default function FeatureTour() {
  const section = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const feature = features[index];
  const count = features.length;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.4,
    });
    observer.observe(section.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), 7500);
    return () => window.clearInterval(timer);
  }, [playing, visible, count]);

  function select(i: number) {
    setPlaying(false);
    setIndex((i + count) % count);
  }

  const control =
    "grid size-10 place-items-center rounded-full border border-white/15 text-white transition hover:border-emerald-300 hover:text-emerald-300";
  return (
    <section
      ref={section}
      id="whats-new"
      aria-labelledby="tour-heading"
      className="relative scroll-mt-16 overflow-hidden border-b border-white/10 bg-[#050B0F] px-4 py-14 sm:px-8 lg:py-24"
    >
      <AuroraField className="opacity-60" />
      <div className="relative mx-auto max-w-[1216px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[.16em] text-emerald-300">
              <Sparkles size={15} /> Inside the operating system
            </p>
            <h2
              id="tour-heading"
              className="font-display text-3xl font-bold tracking-tight text-balance sm:text-5xl"
            >
              From SKU dispatch to <span className="ps-shimmer-text">bank settlement.</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-3 font-mono text-sm text-slate-400">
              <span className="text-white">{String(index + 1).padStart(2, "0")}</span> / {count}
            </span>
            <button
              className={control}
              aria-label="Previous feature"
              onClick={() => select(index - 1)}
            >
              <ArrowLeft size={17} />
            </button>
            <button
              className={control}
              aria-label={playing ? "Pause feature tour" : "Play feature tour"}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button className={control} aria-label="Next feature" onClick={() => select(index + 1)}>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
        <div className="grid items-stretch gap-5 lg:grid-cols-[.94fr_1.2fr] lg:gap-9">
          <div
            role="group"
            aria-label="Explore features"
            className="grid grid-cols-2 gap-2 sm:gap-3"
          >
            {features.map(({ icon: Icon, label }, i) => (
              <button
                key={label}
                aria-pressed={i === index}
                aria-controls="tour-preview"
                onClick={() => select(i)}
                className="group relative flex min-h-12 items-center gap-1.5 overflow-hidden rounded-xl border border-white/10 bg-white/[.025] px-2 text-left text-xs font-semibold text-slate-300 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-300/50 hover:bg-white/[.06] aria-pressed:border-emerald-300/65 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200 aria-pressed:shadow-[0_8px_30px_-10px_rgba(52,211,153,0.5)] sm:gap-3 sm:px-4 sm:text-sm"
              >
                <Icon className="size-4 shrink-0 transition-transform duration-300 group-hover:scale-110 sm:size-5" />
                {label}
                {i === index && playing && visible && (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-emerald-300 to-cyan-300"
                    style={{ animation: "ps-tab-fill 7500ms linear forwards" }}
                  />
                )}
              </button>
            ))}
          </div>
          <SpotlightCard className="rounded-3xl border border-emerald-300/20 bg-[radial-gradient(ellipse_at_top_right,#10463f,#0a191e_65%)] shadow-[0_30px_90px_-30px_rgba(16,185,129,0.4)]">
          <div
            id="tour-preview"
            aria-live={playing ? "off" : "polite"}
            aria-atomic="true"
            className="relative isolate overflow-hidden rounded-3xl p-5 sm:p-8"
          >
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[radial-gradient(#ffffff24_1px,transparent_1px)] [mask-image:linear-gradient(235deg,black,transparent_56%)] [background-size:14px_14px]"
            />
            <div key={index} className="motion-safe:animate-[tourEnter_.4s_ease-out]">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold tracking-widest uppercase sm:text-xs">
                <span className="flex items-center gap-2 text-emerald-300">
                  <feature.icon size={17} />
                  {feature.label}
                </span>
                <span className="rounded-full border border-white/15 bg-black/25 px-2 py-1 text-slate-300">
                  Sample data
                </span>
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
                {feature.title}
              </h3>
              <p className="mt-2 min-h-[5rem] text-sm leading-5 text-slate-300 sm:min-h-[3.75rem]">
                {feature.copy}
              </p>
              <div className="mt-3 rounded-2xl border border-white/10 bg-[#040e13]/80 p-4 sm:p-5">
                <div className="text-xs text-slate-400">{feature.metric}</div>
                <div className="mt-1 bg-gradient-to-r from-white via-emerald-100 to-emerald-300 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
                  {feature.value}
                </div>
                {feature.rows.map(([label, value, width], i) => (
                  <div key={label} className="mt-3">
                    <div className="mb-1.5 flex justify-between gap-2 text-xs text-slate-300">
                      {label}
                      <span className="font-mono text-white">{value}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: width + "%", animationDelay: i * 80 + "ms" }}
                        className={`h-full origin-left rounded-full shadow-[0_0_14px_rgba(52,211,153,0.55)] motion-safe:animate-[tourGrow_.65s_ease-out_both] ${["bg-emerald-300", "bg-cyan-300", "bg-violet-300"][i]}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </SpotlightCard>
        </div>
      </div>
      <style>{`
        @keyframes tourGrow {from {transform: scaleX(0)}}
        @keyframes tourEnter {from {opacity:0; transform: translateY(6px)}}
      `}</style>
    </section>
  );
}
