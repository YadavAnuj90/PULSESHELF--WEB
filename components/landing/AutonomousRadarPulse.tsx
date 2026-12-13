"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  FileCheck2,
  FileWarning,
  FolderCheck,
  Landmark,
  PauseCircle,
} from "lucide-react";
import VisualHeading from "./VisualHeading";
import styles from "./visuals.module.css";

const events = [
  [
    FileWarning,
    "Debit Note Flagged",
    "DN-4419 · DOUBLE RTV BLOCKED",
    "PulseShelf caught a second deduction for the same return to vendor.",
    16,
    50,
  ],
  [
    FileCheck2,
    "Credit Note Applied",
    "CN-8457 · GST ADJUSTED",
    "The credit note reduced the outstanding balance and adjusted the GST entry.",
    32,
    25,
  ],
  [
    Landmark,
    "Bank UTR Matched",
    "UTR-9021 · Dr == Cr BALANCED",
    "The bank transfer matched the settlement and balanced the ledger.",
    50,
    46,
  ],
  [
    PauseCircle,
    "Ad-Waste Breaker",
    "BL-MUM-09 · OOS PAUSE ₹3.6k/d",
    "A stockout at BL-MUM-09 paused ₹3,600 in daily ad spend.",
    68,
    25,
  ],
  [
    FolderCheck,
    "Proof Pack Ready",
    "PO-EDGE-001 · SHA-256 ZIP",
    "The claim documents are bundled in a ZIP with a SHA-256 checksum.",
    84,
    50,
  ],
] as const;

const tags = [
  ["GSTR-2B 18% ITC", 12, 20],
  ["Sec 52 TCS", 50, 9],
  ["Form 26AS 194-O", 88, 20],
  ["14-Day DRR Pick-List", 12, 77],
  ["Dock QC Gatekeeper", 32, 67],
  ["TallyPrime XML", 68, 67],
  ["Role-Based COGS Masking", 88, 77],
] as const;

export default function AutonomousRadarPulse() {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <section id="automation" className={styles.radar}>
      <VisualHeading label="Automation" title="Automated checks," accent="running 24/7.">
        From duplicate deductions to stockouts, see how PulseShelf responds. Select an example to inspect the
        result.
      </VisualHeading>
      <div className={styles.scope}>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {[1, 2, 3, 4, 5].map((n) => (
            <div className={styles.ring} key={n} style={{ width: n * 22 + "%", animationDelay: -n + "s" }} />
          ))}
        </div>
        {events.map(([Icon, title, code, , left, top], i) => (
          <button
            type="button"
            key={title}
            className={styles.event}
            aria-pressed={selected === i}
            onClick={() => setSelected(selected === i ? null : i)}
            style={{ left: left + "%", top: top + "%", animationDelay: -i * 1.3 + "s" }}
          >
            <Icon size={20} className={Icon === PauseCircle ? "text-amber-600" : "text-emerald-700"} />
            <span>
              <strong className="block text-sm">{title}</strong>
              <span className="font-mono text-[10px] text-slate-600">{code}</span>
            </span>
            <span
              className={`size-2 rounded-full ${Icon === PauseCircle ? "bg-amber-500" : "bg-emerald-500"}`}
            />
          </button>
        ))}
        {tags.map(([tag, left, top], i) => (
          <span
            key={tag}
            className={styles.tag}
            style={{ left: left + "%", top: top + "%", animationDelay: -i + "s" }}
          >
            <span className="text-emerald-600">•</span> {tag}
          </span>
        ))}
        <div className={styles.emblem}>
          <Activity size={58} strokeWidth={2.6} />
        </div>
      </div>
      <p
        className="relative mx-auto min-h-16 max-w-2xl px-5 text-center text-sm font-medium text-slate-700"
        aria-live="polite"
      >
        {selected !== null && events[selected][3]}
      </p>
      <div className="relative flex flex-wrap justify-center gap-3 px-3 text-sm font-semibold">
        <Link
          href="/signup"
          className="flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-white shadow-sm hover:bg-emerald-800"
        >
          Start Free Pilot <ArrowRight size={16} />
        </Link>
        <Link
          href="/contact"
          className="rounded-full border border-slate-200 bg-white px-5 py-3 shadow-sm hover:border-emerald-400"
        >
          Book a Demo
        </Link>
      </div>
    </section>
  );
}
