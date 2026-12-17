"use client";

import { useEffect, useState, type ComponentType } from "react";
import {
  Activity,
  FileCheck2,
  FileWarning,
  FolderCheck,
  Landmark,
  PauseCircle,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";
import styles from "./visuals.module.css";

interface RadarEventCard {
  icon: ComponentType<{ size?: number; className?: string }>;
  title: string;
  code: string;
  detail: string;
  tone: "emerald" | "amber" | "rose";
  left: number;
  top: number;
}

const RADAR_EVENTS: readonly RadarEventCard[] = [
  {
    icon: FileWarning,
    title: "Debit Note Flagged",
    code: "DN-4419 · DOUBLE RTV BLOCKED",
    detail:
      "Blocked a duplicate return-to-vendor deduction that was already offset in an earlier settlement cycle.",
    tone: "rose",
    left: 16,
    top: 50,
  },
  {
    icon: FileCheck2,
    title: "Credit Note Applied",
    code: "CN-8457 · GST ADJUSTED",
    detail:
      "Linked incoming marketplace credit note to the open short-receipt claim and adjusted multi-slab GST output.",
    tone: "emerald",
    left: 32,
    top: 25,
  },
  {
    icon: Landmark,
    title: "Bank UTR Verified",
    code: "UTR-9021 · Dr == Cr BALANCED",
    detail:
      "Matched NEFT bank credit UTR-9021 against payout advice down to zero paise, clearing Claims Suspense.",
    tone: "emerald",
    left: 50,
    top: 46,
  },
  {
    icon: PauseCircle,
    title: "Ad-Waste Circuit Breaker",
    code: "BL-MUM-09 · OOS PAUSE ₹3.6k/d",
    detail:
      "Detected zero on-hand inventory at hub BL-MUM-09 and triggered an alert to pause ₹3,600/day in ad spend.",
    tone: "amber",
    left: 68,
    top: 25,
  },
  {
    icon: FolderCheck,
    title: "Proof Pack Assembled",
    code: "PO-EDGE-001 · SHA-256 ZIP",
    detail:
      "Compiled signed POD, tax invoice, FEFO batch QC log, and debit note into a tamper-evident SHA-256 claim ZIP.",
    tone: "emerald",
    left: 84,
    top: 50,
  },
];

const OUTER_STATUS_PILLS: readonly [string, number, number][] = [
  ["GSTR-2B 18% ITC", 12, 19],
  ["Sec 52 TCS", 50, 9],
  ["Form 26AS 194-O", 88, 19],
  ["14-Day DRR Pick-List", 12, 77],
  ["Dock QC Gate", 32, 68],
  ["TallyPrime XML", 68, 68],
  ["Role-Based COGS Masking", 88, 77],
];

export default function AutonomousRadarPulse() {
  const [selectedIndex, setSelectedIndex] = useState<number>(2);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const activeEvent = RADAR_EVENTS[selectedIndex] ?? RADAR_EVENTS[2];

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setSelectedIndex((prev) => (prev + 1) % RADAR_EVENTS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isPaused]);

  return (
    <section
      aria-label="Continuous FinOps Telemetry Radar"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[radial-gradient(ellipse_65%_65%_at_50%_78%,rgba(16,185,129,0.22),#050B0F_72%)] py-20 sm:py-28"
    >
      <div
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <ScrollReveal>
          <SectionHeader
            eyebrow="Live Operations & Finance Watchtower"
            title="Every SKU risk, PO gap, and bank UTR"
            highlight="on one live radar."
            description="Inspect how PulseShelf connects warehouse dispatch proof and dark-store inventory telemetry directly to financial disputes and accounting entries."
          />
        </ScrollReveal>

        <div className={styles.scope}>
          {/* 5 Concentric Pulsing Radar Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={styles.ring}
                style={{
                  width: `${n * 22}%`,
                  animationDelay: `${-n * 1.1}s`,
                }}
              />
            ))}
          </div>

          {/* 5 Floating Glassmorphic Event Cards */}
          {RADAR_EVENTS.map((ev, idx) => {
            const Icon = ev.icon;
            const isSelected = selectedIndex === idx;
            const iconColor =
              ev.tone === "rose"
                ? "text-rose-400"
                : ev.tone === "amber"
                  ? "text-amber-400"
                  : "text-[#34D399]";
            const dotColor =
              ev.tone === "rose"
                ? "bg-rose-400"
                : ev.tone === "amber"
                  ? "bg-amber-400"
                  : "bg-[#34D399]";

            return (
              <button
                key={ev.title}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedIndex(idx);
                  setIsPaused(true);
                }}
                style={{
                  left: `${ev.left}%`,
                  top: `${ev.top}%`,
                  animationDelay: `${-idx * 1.25}s`,
                }}
                className={`${styles.event} ${
                  isSelected
                    ? "ring-2 ring-[#34D399]/50 border-[#34D399] shadow-lg"
                    : ""
                }`}
              >
                <Icon size={20} className={iconColor} />
                <span>
                  <strong className="block text-sm font-bold text-white">
                    {ev.title}
                  </strong>
                  <span className="font-mono text-[10px] font-semibold text-slate-300 tabular-nums">
                    {ev.code}
                  </span>
                </span>
                <span className={`size-2 rounded-full ${dotColor}`} />
              </button>
            );
          })}

          {/* 7 Outer Floating Status Pills */}
          {OUTER_STATUS_PILLS.map(([label, left, top], idx) => (
            <span
              key={label}
              className={styles.tag}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                animationDelay: `${-idx * 0.9}s`,
              }}
            >
              <span className="font-bold text-[#34D399]">•</span> {label}
            </span>
          ))}

          {/* Frosted Glassmorphic PulseShelf Emblem at Bottom Center */}
          <div className={styles.emblem} aria-hidden="true">
            <Activity size={54} strokeWidth={2.5} />
          </div>
        </div>

        {/* Selected Telemetry Inspector Strip */}
        <div
          key={activeEvent.code}
          aria-live="polite"
          className="animate-phrase-in mx-auto mt-6 max-w-2xl rounded-2xl border border-emerald-500/30 bg-[#0B151C]/95 px-5 py-3.5 text-center shadow-lg backdrop-blur-md"
        >
          <p className="font-mono text-[11px] font-bold text-[#34D399]">
            {activeEvent.code}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-200">
            {activeEvent.detail}
          </p>
        </div>
      </div>
    </section>
  );
}
