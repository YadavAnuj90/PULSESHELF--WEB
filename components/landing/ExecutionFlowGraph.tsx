"use client";

import { Fragment, useState, type ComponentType } from "react";
import {
  Boxes,
  CalendarClock,
  Landmark,
  NotebookTabs,
  ReceiptText,
  Store,
  Truck,
  Warehouse,
  Zap,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

interface FlowNode {
  icon: ComponentType<{ className?: string }>;
  title: string;
  tag: string;
  detail: string;
}

interface FlowColumn {
  heading: string;
  subheading: string;
  nodes: readonly FlowNode[];
}

const FLOW_COLUMNS: readonly FlowColumn[] = [
  {
    heading: "Brand & Mother Warehouse",
    subheading: "Dispatch & Compliance Origin",
    nodes: [
      {
        icon: Boxes,
        title: "PO & SKU Master (Outright / SOR)",
        tag: "CATALOG & TERMS",
        detail: "HSN, GST slabs & supply track separation",
      },
      {
        icon: CalendarClock,
        title: "FEFO Batch & Shelf-Life Gate",
        tag: "60–75% LIFE GATE",
        detail: "Pre-dispatch lot expiry verification",
      },
      {
        icon: Truck,
        title: "Dock QC, ASN & POD",
        tag: "DISPATCH PROOF",
        detail: "EAN-13, FSSAI & signed delivery receipts",
      },
    ],
  },
  {
    heading: "Quick-Commerce Channels",
    subheading: "Hub Intake & Dark-Store Velocity",
    nodes: [
      {
        icon: Store,
        title: "Blinkit Hubs",
        tag: "FEEDER & DARK-STORE",
        detail: "GRN acceptance, RTVs & payout advices",
      },
      {
        icon: Warehouse,
        title: "Zepto Dark-Stores",
        tag: "OUTRIGHT & SOR",
        detail: "Hub inwarding & closing stock snapshots",
      },
      {
        icon: Zap,
        title: "Instamart & Minutes",
        tag: "MULTI-CITY CLUSTERS",
        detail: "Fill-rate SLAs, promos & ad deductions",
      },
    ],
  },
  {
    heading: "FinOps, Tax & Treasury",
    subheading: "Permanent Ledger & Cash Proof",
    nodes: [
      {
        icon: NotebookTabs,
        title: "Permanent Ledger (Dr == Cr)",
        tag: "INTEGER PAISE",
        detail: "Append-only claims & variance allocations",
      },
      {
        icon: Landmark,
        title: "Bank UTR Auto-Matcher",
        tag: "CASH VERIFIED",
        detail: "NEFT/RTGS credit-to-settlement tie-out",
      },
      {
        icon: ReceiptText,
        title: "GST-2B / 26AS & Tally Export",
        tag: "STATUTORY CLOSE",
        detail: "18% ITC, Sec 52 TCS, 194-O & Tally XML",
      },
    ],
  },
];

const BEZIER_PAIRS: readonly [number, number][] = [
  [50, 50],
  [50, 150],
  [150, 50],
  [150, 150],
  [150, 250],
  [250, 150],
  [250, 250],
];

function BezierBridge({
  stage,
  activeDirection,
}: {
  stage: 0 | 1;
  activeDirection: "all" | "forward" | "reverse";
}) {
  const forwardLabel =
    stage === 0 ? "Goods + FEFO Batch →" : "Agreement & GRN Match →";
  const reverseLabel =
    stage === 0 ? "← Purchase Order" : "← Bank UTR & CN Settlement";

  return (
    <div
      aria-hidden="true"
      className="relative flex flex-row flex-wrap items-center justify-center gap-2 py-4 lg:mt-11 lg:h-[336px] lg:flex-col lg:justify-evenly lg:py-0"
    >
      {/* Desktop Animated Bezier SVG */}
      <svg
        viewBox="0 0 200 300"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      >
        {BEZIER_PAIRS.map(([y1, y2], idx) => {
          const pathD = `M 0 ${y1} C 88 ${y1}, 112 ${y2}, 200 ${y2}`;
          return (
            <g key={`${stage}-${idx}`}>
              <path
                d={pathD}
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
              />

              {/* Forward Cool-White Particles (#E2E8F0): Left -> Right */}
              <g
                fill="#E2E8F0"
                opacity={activeDirection === "reverse" ? 0.16 : 1}
                className="motion-reduce:hidden"
              >
                <circle r="5.5" opacity="0.22" />
                <circle r="2.8" />
                <animateMotion
                  path={pathD}
                  dur="3.4s"
                  begin={`-${idx * 0.65 + stage * 0.5}s`}
                  keyPoints="0;1"
                  keyTimes="0;1"
                  calcMode="linear"
                  repeatCount="indefinite"
                />
              </g>

              {/* Reverse Emerald Particles (#34D399): Right -> Left */}
              <g
                fill="#34D399"
                opacity={activeDirection === "forward" ? 0.16 : 1}
                className="motion-reduce:hidden"
              >
                <circle r="6" opacity="0.24" />
                <circle r="3" />
                <animateMotion
                  path={pathD}
                  dur="4.1s"
                  begin={`-${idx * 0.75 + 1.1 + stage * 0.4}s`}
                  keyPoints="1;0"
                  keyTimes="0;1"
                  calcMode="linear"
                  repeatCount="indefinite"
                />
              </g>
            </g>
          );
        })}
      </svg>

      {/* Floating Path Pills */}
      <span
        className={`relative z-10 rounded-full border border-emerald-500/35 bg-[#091319] px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap text-[#34D399] shadow-md transition-opacity ${
          activeDirection === "forward" ? "opacity-35" : "opacity-100"
        }`}
      >
        {reverseLabel}
      </span>
      <span
        className={`relative z-10 rounded-full border border-white/15 bg-[#091319] px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap text-slate-200 shadow-md transition-opacity ${
          activeDirection === "reverse" ? "opacity-35" : "opacity-100"
        }`}
      >
        {forwardLabel}
      </span>
    </div>
  );
}

export default function ExecutionFlowGraph() {
  const [direction, setDirection] = useState<"all" | "forward" | "reverse">(
    "all"
  );

  return (
    <section
      id="execution"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#050B0F] py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(16,185,129,0.1),transparent_72%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Supply-to-Settlement Traceability"
            title="Trace every rupee from purchase order"
            highlight="to verified bank credit."
            description="Every deduction dispute and payout line links back to the exact PO revision, FEFO batch shelf-life gate, signed POD, and realized NEFT bank UTR."
          />
        </ScrollReveal>

        {/* 3-Column Node Graph + 2 Animated SVG Bridges */}
        <div className="mt-14 grid grid-cols-1 items-start lg:grid-cols-[1fr_17%_1fr_17%_1fr]">
          {FLOW_COLUMNS.map((col, colIdx) => (
            <Fragment key={col.heading}>
              <div>
                <div className="mb-4 text-center">
                  <h3 className="font-display text-sm font-bold text-white">
                    {col.heading}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-400">
                    {col.subheading}
                  </p>
                </div>

                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:h-[336px] lg:grid-cols-1 lg:content-between lg:gap-0">
                  {col.nodes.map((node) => {
                    const Icon = node.icon;
                    return (
                      <li
                        key={node.title}
                        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0B151C]/90 p-3.5 shadow-lg transition-colors hover:border-emerald-500/40 lg:h-[98px] xl:px-4"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#34D399]">
                          <Icon className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block font-mono text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                            ● {node.tag}
                          </span>
                          <p className="mt-0.5 truncate text-sm font-bold text-white">
                            {node.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {node.detail}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {colIdx < 2 && (
                <BezierBridge
                  stage={colIdx as 0 | 1}
                  activeDirection={direction}
                />
              )}
            </Fragment>
          ))}
        </div>

        {/* Interactive 2-Item Bottom Legend */}
        <div
          role="group"
          aria-label="Filter flow direction"
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            aria-pressed={direction === "forward"}
            onClick={() =>
              setDirection((prev) => (prev === "forward" ? "all" : "forward"))
            }
            className={`inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
              direction === "forward"
                ? "border-white bg-white text-[#050B0F] shadow-xs"
                : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-white/30"
            }`}
          >
            <span
              className={`size-2.5 rounded-full ${
                direction === "forward" ? "bg-[#050B0F]" : "bg-slate-200"
              }`}
            />
            <span>Goods, FEFO Batches, Invoices &amp; PODs (Left → Right)</span>
          </button>

          <button
            type="button"
            aria-pressed={direction === "reverse"}
            onClick={() =>
              setDirection((prev) => (prev === "reverse" ? "all" : "reverse"))
            }
            className={`inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
              direction === "reverse"
                ? "border-[#10B981] bg-[#10B981] text-[#041210] shadow-xs"
                : "border-white/15 bg-white/[0.04] text-slate-200 hover:border-emerald-400/50"
            }`}
          >
            <span
              className={`size-2.5 rounded-full ${
                direction === "reverse" ? "bg-[#041210]" : "bg-[#34D399]"
              }`}
            />
            <span>
              Purchase Orders, Bank UTRs, Credit Notes &amp; Recoveries (Right →
              Left)
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
