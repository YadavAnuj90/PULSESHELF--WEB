"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Lock, Scale, ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import styles from "./AuthShell.module.css";

type ChannelKey = "blinkit" | "zepto" | "instamart" | "minutes";

const CHANNEL_DEMOS: Record<
  ChannelKey,
  {
    label: string;
    cycle: string;
    payout: string;
    flagged: string;
    utrCount: string;
    clearancePct: number;
    pathD: string;
    areaD: string;
    rows: Array<{ side: "DR" | "CR"; title: string; ref: string; amount: string; ok?: boolean }>;
  }
> = {
  blinkit: {
    label: "Blinkit",
    cycle: "BL-OUTRIGHT · NOV",
    payout: "₹12,48,000",
    flagged: "₹24,850",
    utrCount: "14/14",
    clearancePct: 98,
    pathD: "M 0 64 L 46 58 L 92 60 L 138 46 L 184 42 L 230 30 L 276 34 L 322 18 L 368 12",
    areaD: "M 0 64 L 46 58 L 92 60 L 138 46 L 184 42 L 230 30 L 276 34 L 322 18 L 368 12 L 368 78 L 0 78 Z",
    rows: [
      { side: "DR", title: "Double RTV Deduction Flagged", ref: "DN-4419", amount: "₹24,850.00" },
      { side: "CR", title: "HDFC NEFT Settlement Matched", ref: "UTR-9021", amount: "₹12,23,150.00", ok: true },
      { side: "CR", title: "GSTR-2B & 0.5% Sec 52 TCS", ref: "0p Drift", amount: "Verified ✓", ok: true },
    ],
  },
  zepto: {
    label: "Zepto",
    cycle: "ZP-SOR · NOV",
    payout: "₹8,94,200",
    flagged: "₹18,400",
    utrCount: "11/11",
    clearancePct: 96,
    pathD: "M 0 66 L 46 60 L 92 52 L 138 55 L 184 38 L 230 32 L 276 26 L 322 20 L 368 10",
    areaD: "M 0 66 L 46 60 L 92 52 L 138 55 L 184 38 L 230 32 L 276 26 L 322 20 L 368 10 L 368 78 L 0 78 Z",
    rows: [
      { side: "DR", title: "SOR Consignment Shrinkage", ref: "HUB-BLR4", amount: "₹18,400.00" },
      { side: "CR", title: "ICICI Payout Advice Reconciled", ref: "UTR-7742", amount: "₹8,75,800.00", ok: true },
      { side: "CR", title: "FEFO Shelf-Life Gate Passed", ref: "74% Life", amount: "Cleared ✓", ok: true },
    ],
  },
  instamart: {
    label: "Instamart",
    cycle: "IM-SLAB · NOV",
    payout: "₹10,16,500",
    flagged: "₹38,400",
    utrCount: "9/10",
    clearancePct: 92,
    pathD: "M 0 62 L 46 54 L 92 58 L 138 42 L 184 44 L 230 28 L 276 24 L 322 22 L 368 14",
    areaD: "M 0 62 L 46 54 L 92 58 L 138 42 L 184 44 L 230 28 L 276 24 L 322 22 L 368 14 L 368 78 L 0 78 Z",
    rows: [
      { side: "DR", title: "Take-Rate Drift (+2.0% Clause §4.2)", ref: "RATE-CARD", amount: "₹38,400.00" },
      { side: "CR", title: "Axis RTGS Credit Confirmed", ref: "UTR-6318", amount: "₹9,78,100.00", ok: true },
      { side: "CR", title: "1-Click Proof Pack ZIP Ready", ref: "SHA-256", amount: "Ready ✓", ok: true },
    ],
  },
  minutes: {
    label: "Minutes",
    cycle: "FM-FSN · NOV",
    payout: "₹5,42,750",
    flagged: "₹9,650",
    utrCount: "8/8",
    clearancePct: 98,
    pathD: "M 0 68 L 46 62 L 92 56 L 138 48 L 184 40 L 230 35 L 276 22 L 322 16 L 368 11",
    areaD: "M 0 68 L 46 62 L 92 56 L 138 48 L 184 40 L 230 35 L 276 22 L 322 16 L 368 11 L 368 78 L 0 78 Z",
    rows: [
      { side: "DR", title: "Short GRN Hub Discrepancy", ref: "PO-88241", amount: "₹9,650.00" },
      { side: "CR", title: "Bank Settlement Tie-Out", ref: "UTR-5190", amount: "₹5,33,100.00", ok: true },
      { side: "CR", title: "COGS Masking Active (Ops)", ref: "RBAC", amount: "Sealed ✓", ok: true },
    ],
  },
};

const CHANNEL_ORDER: ChannelKey[] = ["blinkit", "zepto", "instamart", "minutes"];

export default function AuthShell({
  title,
  sub,
  children,
  footer,
  mode,
  eyebrow,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  mode?: "login" | "signup" | "reset";
  eyebrow?: string;
}) {
  const [channel, setChannel] = useState<ChannelKey>("blinkit");
  const current = CHANNEL_DEMOS[channel];

  return (
    <main className={styles.shell}>
      {/* LEFT PANEL — Crisp Executive Light Form Canvas */}
      <div className="flex min-w-0 flex-col bg-white px-5 py-5 sm:px-10 lg:py-7 xl:px-16">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" aria-label="PulseShelf home" className="inline-flex">
            <Logo size={28} theme="light" />
          </Link>

          <div className="flex items-center gap-2">
            {(mode === "login" || mode === "signup") && (
              <div className="hidden rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] font-semibold sm:inline-flex">
                <Link
                  href="/login"
                  className={`rounded-full px-3 py-1 transition ${
                    mode === "login"
                      ? "bg-white text-[#0B1220] shadow-xs"
                      : "text-slate-500 hover:text-[#0B1220]"
                  }`}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className={`rounded-full px-3 py-1 transition ${
                    mode === "signup"
                      ? "bg-white text-[#0B1220] shadow-xs"
                      : "text-slate-500 hover:text-[#0B1220]"
                  }`}
                >
                  Sign up
                </Link>
              </div>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0B1220]"
            >
              <ArrowLeft size={13} /> Home
            </Link>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8 lg:py-6">
          {eyebrow && (
            <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              {eyebrow}
            </span>
          )}
          <h1 className="font-display text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-[#0B1220] sm:text-[32px]">
            {title}
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{sub}</p>

          <div className="mt-6">{children}</div>

          <p className="mt-6 text-center text-[13px] text-slate-500">{footer}</p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <Link
            href="/scanner"
            className="inline-flex items-center gap-1 font-semibold text-[#047857] transition hover:text-[#059669]"
          >
            Try 2-min free leakage scanner <ArrowUpRight size={13} />
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/trust" className="transition hover:text-[#0B1220]">
              Security
            </Link>
            <Link href="/contact" className="transition hover:text-[#0B1220]">
              Help
            </Link>
            <Link href="/privacy" className="transition hover:text-[#0B1220]">
              Privacy
            </Link>
          </div>
        </footer>
      </div>

      {/* RIGHT PANEL — Institutional Obsidian-Emerald Interactive Showcase */}
      <aside className={`${styles.showcase} px-10 py-9 xl:px-14 xl:py-10 text-white`}>
        <div className={styles.gridLines} aria-hidden="true" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Quick-Commerce Financial OS
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            Demo Preview
          </span>
        </div>

        <div className="relative z-10 my-auto py-6">
          <h2 className="font-display max-w-md text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-white xl:text-[38px]">
            Every SKU shipped.
            <br />
            <span className="text-[#34D399]">Every rupee verified.</span>
          </h2>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-slate-300/85">
            Unify PO fill-rates, 3-way payout reconciliation, bank UTR recovery, and CA-ready GST
            books in one permanent integer-paise ledger.
          </p>

          {/* Interactive Dark-Glass FinOps Ledger Card */}
          <div className="mt-7 overflow-hidden rounded-2xl border border-white/12 bg-[#0D1722]/90 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.75)] backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </span>
                <span className="ml-2 font-mono text-[10px] font-semibold tracking-wider text-slate-300">
                  PULSESHELF ENGINE
                </span>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                Dr == Cr · 0p
              </span>
            </div>

            {/* Channel Tabs */}
            <div className="grid grid-cols-4 border-b border-white/10 bg-black/20">
              {CHANNEL_ORDER.map((key) => {
                const active = channel === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChannel(key)}
                    className={`border-b-2 px-2 py-2.5 text-[11px] font-semibold transition ${
                      active
                        ? "border-[#10B981] bg-emerald-500/10 text-emerald-200"
                        : "border-transparent text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                    }`}
                  >
                    {CHANNEL_DEMOS[key].label}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                    Expected Payout
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-white tabular-nums xl:text-lg">
                    {current.payout}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                    Gap Flagged
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums xl:text-lg">
                    {current.flagged}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
                    UTR Verified
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-emerald-300 tabular-nums xl:text-lg">
                    {current.utrCount}
                  </p>
                </div>
              </div>

              {/* Clean Emerald Trend Curve */}
              <div className="mt-4 rounded-xl border border-white/8 bg-[#081018] px-3 pt-3 pb-1">
                <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                  <span>{current.cycle}</span>
                  <span className="text-emerald-300">{current.clearancePct}% matched</span>
                </div>
                <svg viewBox="0 0 368 80" className="h-14 w-full overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="psAuthArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={current.areaD} fill="url(#psAuthArea)" />
                  <path
                    d={current.pathD}
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="368" cy="12" r="3.5" fill="#34D399" />
                </svg>
              </div>

              {/* Ledger Allocation Rows */}
              <div className="mt-4 space-y-2">
                {current.rows.map((row) => (
                  <div
                    key={row.ref}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-[11px]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                          row.side === "DR"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {row.side}
                      </span>
                      <span className="truncate font-medium text-slate-200">{row.title}</span>
                    </div>
                    <span
                      className={`shrink-0 font-mono font-semibold tabular-nums ${
                        row.ok ? "text-emerald-300" : "text-amber-200"
                      }`}
                    >
                      {row.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Guarantees */}
        <div className="relative z-10 space-y-3 border-t border-white/10 pt-5">
          <div className="grid grid-cols-3 gap-3 text-[11px]">
            <div className="flex items-center gap-2 text-slate-300">
              <CheckCircle2 size={14} className="shrink-0 text-[#34D399]" />
              <span>Zero ERP lock-in</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Scale size={14} className="shrink-0 text-[#34D399]" />
              <span>GSTR-2B · 8 · 26AS</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <ShieldCheck size={14} className="shrink-0 text-[#34D399]" />
              <span>COGS RBAC masking</span>
            </div>
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>Blinkit · Zepto · Instamart · Minutes · TallyPrime · Zoho</span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Lock size={10} className="text-emerald-400" /> TLS 1.3
            </span>
          </div>
        </div>
      </aside>
    </main>
  );
}
