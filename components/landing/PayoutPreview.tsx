"use client";

import { useState } from "react";
import { ArrowUpRight, BadgeCheck, ChartNoAxesCombined, Landmark, ReceiptText } from "lucide-react";
import styles from "./home.module.css";

const periods = [
  {
    days: 7,
    total: "9,74,320",
    growth: "8.2",
    matched: 128,
    claim: "24,800",
    values: [9, 24, 18, 21, 45, 38, 42, 48, 46, 71, 66, 83],
  },
  {
    days: 30,
    total: "42,80,500",
    growth: "18.6",
    matched: 486,
    claim: "1,48,500",
    values: [7, 12, 10, 20, 18, 33, 36, 28, 32, 45, 41, 47, 65, 58, 61, 71, 68, 82, 80, 95],
  },
  {
    days: 90,
    total: "1,26,45,800",
    growth: "12.4",
    matched: 1420,
    claim: "3,62,000",
    values: [8, 14, 30, 22, 38, 34, 39, 40, 57, 52, 69, 64, 76, 85, 90],
  },
];

export default function PayoutPreview() {
  const [index, setIndex] = useState(1);
  const { days, total, growth, matched, claim, values } = periods[index];
  const step = 440 / (values.length - 1);
  const line = values
    .map((v, i) => {
      const x = step * i;
      const mid = x - step / 2;
      return i ? `C${mid} ${108 - values[i - 1]} ${mid} ${108 - v} ${x} ${108 - v}` : `M0 ${108 - v}`;
    })
    .join(" ");

  return (
    <div className={styles.preview}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          <ChartNoAxesCombined size={21} className="text-emerald-700" /> Payout overview
        </h2>
        <span className="text-[11px] font-medium text-slate-500">Sample data</span>
      </div>
      <div className="mt-5 flex items-center justify-between gap-1">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">Total settled</p>
        <div role="group" aria-label="Payout period" className="flex rounded-full bg-slate-100 p-1">
          {periods.map((period, i) => (
            <button
              key={period.days}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold text-slate-500 aria-pressed:bg-white aria-pressed:text-emerald-800 aria-pressed:shadow-sm"
            >
              {period.days}D
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="mt-1 flex flex-wrap items-center gap-2">
        <strong className="font-display text-[clamp(1.55rem,3vw,2.4rem)] tracking-[-.05em]">₹{total}</strong>
        <span
          title="Change from the previous period"
          className="flex items-center rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"
        >
          <ArrowUpRight size={14} /> {growth}%
        </span>
      </div>
      <svg
        key={days}
        viewBox="-6 0 452 120"
        role="img"
        aria-label={`Settlement trend for the past ${days} days`}
        className="mt-4 w-full"
      >
        <defs>
          <linearGradient id="area" x2="0" y2="1">
            <stop stopColor="#10b981" stopOpacity=".35" />
            <stop offset="1" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[16, 48, 80, 112].map((y) => (
          <path key={y} d={`M0 ${y}h440`} stroke="#deeae6" strokeDasharray="4 5" />
        ))}
        <path d={line + " V120 H0Z"} fill="url(#area)" />
        <path d={line} fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
        <circle
          cx="440"
          cy={108 - values[values.length - 1]}
          r="5"
          fill="#059669"
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      <div className="flex justify-between text-[11px] text-slate-500">
        <span>{days} days ago</span>
        <span>Today</span>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
        <Landmark className="size-10 rounded-xl bg-emerald-50 p-2.5 text-emerald-700" />
        <div>
          <strong className="block text-sm">Bank reconciliation</strong>
          <span className="text-xs text-slate-500">{matched} payments matched</span>
        </div>
        <BadgeCheck className="ml-auto text-emerald-600" size={21} />
      </div>
      <div className={styles.claim}>
        <ReceiptText className="size-10 rounded-full bg-white/10 p-2.5 text-emerald-300" />
        <div>
          <span className="block text-xs text-emerald-100">Claim ready</span>
          <strong className="text-lg">₹{claim}</strong>
        </div>
        <BadgeCheck className="ml-4 text-emerald-300" size={19} />
      </div>
    </div>
  );
}
