"use client";

import { Fragment, useState } from "react";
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
import VisualHeading from "./VisualHeading";
import styles from "./visuals.module.css";

const groups = [
  {
    name: "Brand & Mother Warehouse",
    nodes: [
      [Boxes, "SKU Master (Outright & SOR)", "Supply"],
      [CalendarClock, "FEFO Batch & Expiry Gate", "QC"],
      [Truck, "Dock QC & ASN Dispatch", "Dispatch"],
    ],
  },
  {
    name: "Quick-Commerce Channels",
    nodes: [
      [Store, "Blinkit Dark-Stores", "Outright"],
      [Warehouse, "Zepto Mother-Hubs", "SOR"],
      [Zap, "Swiggy Instamart & Minutes", "Outright · SOR"],
    ],
  },
  {
    name: "FinOps, Tax & Treasury",
    nodes: [
      [NotebookTabs, "Double-Entry Ledger (Dr == Cr)", "Ledger"],
      [Landmark, "Bank UTR Auto-Matcher", "Cash"],
      [ReceiptText, "GST & 26AS / TallyPrime", "Tax"],
    ],
  },
] as const;

const directions = ["Goods, batches & invoices flow forward", "POs, UTRs & claim recoveries flow back"];
const paths = [
  [50, 50],
  [50, 150],
  [150, 50],
  [150, 150],
  [150, 250],
  [250, 150],
  [250, 250],
];

function Connections({ stage }: { stage: number }) {
  return (
    <div className={styles.connections} aria-hidden>
      <svg
        className="absolute inset-0 hidden size-full lg:block"
        viewBox="0 0 200 300"
        preserveAspectRatio="none"
      >
        {paths.map(([a, b], i) => {
          const d = `M0 ${a} C90 ${a} 110 ${b} 200 ${b}`;
          return (
            <g key={d}>
              <path d={d} fill="none" stroke="#CBD5E1" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
              {[0, 1].map((reverse) => (
                <g
                  key={reverse}
                  data-direction={reverse}
                  fill={reverse ? "#10B981" : "#0F172A"}
                  className="motion-reduce:hidden"
                >
                  <circle r="6" opacity=".13" />
                  <circle r="3" />
                  <animateMotion
                    path={d}
                    dur={reverse ? "4s" : "3.4s"}
                    begin={`-${i * 0.7 + reverse + stage}s`}
                    keyPoints={reverse ? "1;0" : "0;1"}
                    keyTimes="0;1"
                    calcMode="linear"
                    repeatCount="indefinite"
                  />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      <span data-direction="1" className="text-emerald-700">
        <b className="lg:hidden">↑</b>
        <b className="hidden lg:inline">←</b> {stage ? "Bank UTR & CN Settlement" : "Purchase Order"}
      </span>
      <span data-direction="0">
        {stage ? "3-Way Invoice Match" : "Goods + FEFO Batch"} <b className="lg:hidden">↓</b>
        <b className="hidden lg:inline">→</b>
      </span>
    </div>
  );
}

export default function ExecutionFlowGraph() {
  const [filter, setFilter] = useState<number | null>(null);
  return (
    <section
      id="execution"
      className="border-y border-emerald-100/60 bg-emerald-50/35 py-16 text-slate-900 md:py-20"
    >
      <VisualHeading label="Execution & cash flow" title="From purchase order" accent="to bank settlement.">
        Follow each batch from dispatch to receipt, then trace the payment back to the invoice and the
        original order.
      </VisualHeading>
      <div className={styles.network} data-filter={filter}>
        {groups.map(({ name, nodes }, index) => (
          <Fragment key={name}>
            <div>
              <h3 className="mb-4 text-center text-sm font-semibold text-slate-600">{name}</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:h-[324px] lg:grid-cols-1 lg:gap-0">
                {nodes.map(([Icon, title, status]) => (
                  <li
                    key={title}
                    className="flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm lg:my-auto lg:h-[84px] xl:px-5"
                  >
                    <Icon className="mr-3 size-9 shrink-0 rounded-xl bg-emerald-50 p-2 text-emerald-700" />
                    <div>
                      <span className="block font-mono text-[10px] font-semibold tracking-wider text-emerald-700 uppercase">
                        ● {status}
                      </span>
                      <p className="mt-1 text-sm leading-tight font-semibold">{title}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            {index < 2 && <Connections stage={index} />}
          </Fragment>
        ))}
      </div>
      <div
        role="group"
        aria-label="Highlight a flow direction"
        className="mt-8 flex flex-wrap justify-center gap-2 px-3"
      >
        {directions.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={filter === i}
            onClick={() => setFilter(filter === i ? null : i)}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-transparent px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white aria-pressed:border-emerald-300 aria-pressed:bg-white sm:text-sm"
          >
            <span className={`size-2 rounded-full ${i ? "bg-[#10B981]" : "bg-slate-900"}`} />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
