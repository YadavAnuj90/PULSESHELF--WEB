"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, FileLock2, History, Lock, Scale } from "lucide-react";
import "@/components/landing/v2/v2.css";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import { V2BrandMark } from "@/components/landing/v2/V2Navbar";
import { FieldToneContext } from "./Field";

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
      { side: "DR", title: "Double RTV deduction flagged", ref: "DN-4419", amount: "₹24,850.00" },
      { side: "CR", title: "HDFC NEFT settlement matched", ref: "UTR-9021", amount: "₹12,23,150.00", ok: true },
      { side: "CR", title: "GSTR-2B & 0.5% Sec 52 TCS", ref: "0p Drift", amount: "Verified", ok: true },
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
      { side: "DR", title: "SOR consignment shrinkage", ref: "HUB-BLR4", amount: "₹18,400.00" },
      { side: "CR", title: "ICICI payout advice reconciled", ref: "UTR-7742", amount: "₹8,75,800.00", ok: true },
      { side: "CR", title: "FEFO shelf-life gate passed", ref: "74% Life", amount: "Cleared", ok: true },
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
      { side: "DR", title: "Take-rate drift (+2.0%, clause 4.2)", ref: "RATE-CARD", amount: "₹38,400.00" },
      { side: "CR", title: "Axis RTGS credit confirmed", ref: "UTR-6318", amount: "₹9,78,100.00", ok: true },
      { side: "CR", title: "Proof pack ZIP ready", ref: "SHA-256", amount: "Ready", ok: true },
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
      { side: "DR", title: "Short GRN hub discrepancy", ref: "PO-88241", amount: "₹9,650.00" },
      { side: "CR", title: "Bank settlement tie-out", ref: "UTR-5190", amount: "₹5,33,100.00", ok: true },
      { side: "CR", title: "Cost masking active for ops", ref: "RBAC", amount: "Sealed", ok: true },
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
  const [manual, setManual] = useState(false);
  const current = CHANNEL_DEMOS[channel];

  useEffect(() => {
    if (manual) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setChannel((c) => CHANNEL_ORDER[(CHANNEL_ORDER.indexOf(c) + 1) % CHANNEL_ORDER.length]);
    }, 5200);
    return () => window.clearInterval(id);
  }, [manual]);

  return (
    <div id="v2-root" className={`v2 ${v2FontClasses}`} data-theme="dark">
      <main className="v2-dark relative min-h-svh overflow-hidden lg:grid lg:grid-cols-[minmax(480px,5fr)_6fr]">
        <div className="aurora" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="ledger-grid" aria-hidden="true" />

        {/* FORM PANE */}
        <div className="relative z-10 flex min-w-0 flex-col px-5 py-5 sm:px-10 lg:px-14">
          <header className="flex items-center justify-between gap-3">
            <Link href="/" aria-label="PulseShelf home" className="inline-flex min-h-[44px] items-center">
              <V2BrandMark />
            </Link>

            <div className="flex items-center gap-2">
              {(mode === "login" || mode === "signup") && (
                <div
                  className="hidden items-center rounded-full border p-0.5 text-xs font-semibold sm:inline-flex"
                  style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-surface)" }}
                >
                  {(
                    [
                      ["login", "/login", "Log in"],
                      ["signup", "/signup", "Sign up"],
                    ] as const
                  ).map(([m, href, label]) => (
                    <Link
                      key={m}
                      href={href}
                      aria-current={mode === m ? "page" : undefined}
                      className="inline-flex min-h-[36px] items-center rounded-full px-4 transition-colors"
                      style={{
                        backgroundColor: mode === m ? "var(--v2-solid)" : "transparent",
                        color: mode === m ? "var(--v2-on-solid)" : "var(--v2-muted)",
                      }}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:bg-[var(--v2-violet-wash)]"
                style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
              >
                <ArrowLeft size={13} aria-hidden="true" /> Home
              </Link>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center py-8">
            <div className="auth-card">
              {eyebrow && (
                <span
                  className="f-mono mb-4 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{
                    borderColor: "var(--v2-edge)",
                    backgroundColor: "var(--v2-violet-wash)",
                    color: "var(--v2-text)",
                  }}
                >
                  <span className="pulse-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--v2-mint)" }} />
                  {eyebrow}
                </span>
              )}
              <h1 className="f-display text-[30px] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[34px]">
                {title}
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed t-muted">{sub}</p>

              <div className="mt-6">
                <FieldToneContext.Provider value="dark">{children}</FieldToneContext.Provider>
              </div>
            </div>

            <p className="mt-6 text-center text-[13px] t-muted">{footer}</p>
          </div>

          <footer
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs t-muted"
            style={{ borderColor: "var(--v2-rule)" }}
          >
            <Link href="/scanner" className="auth-link inline-flex min-h-[36px] items-center gap-1">
              Try the 2-minute free scanner <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/trust" className="inline-flex min-h-[36px] items-center hover:underline">
                Security
              </Link>
              <Link href="/contact" className="inline-flex min-h-[36px] items-center hover:underline">
                Help
              </Link>
              <Link href="/privacy" className="inline-flex min-h-[36px] items-center hover:underline">
                Privacy
              </Link>
            </div>
          </footer>
        </div>

        {/* SHOWCASE PANE */}
        <aside className="relative z-10 hidden flex-col justify-between gap-8 border-l px-12 py-10 lg:flex xl:px-16" style={{ borderColor: "var(--v2-rule)" }}>
          <div className="flex items-center justify-between">
            <span
              className="f-mono inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-mint-wash)", color: "var(--v2-mint)" }}
            >
              <span className="pulse-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--v2-mint)" }} />
              Revenue assurance
            </span>
            <span className="f-mono text-[10px] uppercase tracking-[0.14em] t-muted">Sample data</span>
          </div>

          <div>
            <h2 className="f-display max-w-[16ch] text-[clamp(2.2rem,3.3vw,3.2rem)] leading-[1.05] font-bold">
              Every payout, traced. <span className="grad">Every gap, flagged.</span>
            </h2>
            <p className="mt-4 max-w-[46ch] text-sm leading-relaxed t-muted">
              Follow each rupee from purchase order through GRN and deduction to the bank credit that
              settles it.
            </p>

            <div
              className="mt-8 overflow-hidden rounded-2xl border shadow-2xl"
              style={{ borderColor: "var(--v2-edge)", backgroundColor: "rgba(18,17,28,0.86)", backdropFilter: "blur(14px)" }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
              >
                <span className="f-mono text-[11px] font-semibold tracking-wider t-text">PULSESHELF LEDGER</span>
                <span
                  className="f-mono rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
                  style={{ borderColor: "var(--v2-mint)", color: "var(--v2-mint)", backgroundColor: "var(--v2-mint-wash)" }}
                >
                  Dr = Cr · 0p
                </span>
              </div>

              <div role="tablist" aria-label="Sample platform ledgers" className="grid grid-cols-4 border-b" style={{ borderColor: "var(--v2-rule)" }}>
                {CHANNEL_ORDER.map((key) => {
                  const active = channel === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setManual(true);
                        setChannel(key);
                      }}
                      className="min-h-[44px] cursor-pointer border-b-2 text-xs font-semibold transition-colors"
                      style={{
                        borderBottomColor: active ? "var(--v2-violet)" : "transparent",
                        backgroundColor: active ? "var(--v2-violet-wash)" : "transparent",
                        color: active ? "var(--v2-text)" : "var(--v2-muted)",
                      }}
                    >
                      {CHANNEL_DEMOS[key].label}
                    </button>
                  );
                })}
              </div>

              <div className="p-5" key={channel}>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      ["Expected payout", current.payout, "t-text"],
                      ["Gap flagged", current.flagged, "t-amber"],
                      ["UTR verified", current.utrCount, "t-mint"],
                    ] as const
                  ).map(([label, value, tone]) => (
                    <div key={label}>
                      <p className="f-mono text-[10px] uppercase tracking-wider t-muted">{label}</p>
                      <p className={`f-mono mt-1 text-base font-bold tabular-nums xl:text-lg ${tone}`}>{value}</p>
                    </div>
                  ))}
                </div>

                <div
                  className="mt-4 rounded-xl border px-3 pt-3 pb-1"
                  style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-ink)" }}
                >
                  <div className="f-mono mb-1 flex items-center justify-between text-[10px] t-muted">
                    <span>{current.cycle}</span>
                    <span className="t-mint">{current.clearancePct}% matched</span>
                  </div>
                  <svg viewBox="0 0 368 80" className="h-14 w-full overflow-visible" aria-hidden="true">
                    <defs>
                      <linearGradient id="psAuthArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3dffb0" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#3dffb0" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={current.areaD} fill="url(#psAuthArea)" />
                    <path
                      d={current.pathD}
                      pathLength={1}
                      className="draw"
                      fill="none"
                      stroke="#3dffb0"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div className="mt-4 space-y-2">
                  {current.rows.map((row, i) => (
                    <div
                      key={row.ref}
                      className="row-in flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11.5px]"
                      style={{
                        ["--d" as string]: `${i * 120}ms`,
                        borderColor: "var(--v2-rule)",
                        backgroundColor: "var(--v2-raised)",
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="f-mono rounded px-1.5 py-0.5 text-[9px] font-bold"
                          style={{
                            backgroundColor: row.side === "DR" ? "var(--v2-amber-wash)" : "var(--v2-mint-wash)",
                            color: row.side === "DR" ? "var(--v2-amber)" : "var(--v2-mint)",
                          }}
                        >
                          {row.side}
                        </span>
                        <span className="truncate font-medium t-text">{row.title}</span>
                      </div>
                      <span className={`f-mono shrink-0 font-semibold tabular-nums ${row.ok ? "t-mint" : "t-amber"}`}>
                        {row.amount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t pt-5" style={{ borderColor: "var(--v2-rule)" }}>
            <ul className="grid grid-cols-3 gap-3 text-[11.5px] t-text">
              <li className="flex items-center gap-2">
                <Scale size={14} className="t-mint shrink-0" aria-hidden="true" />
                Integer-paise ledger
              </li>
              <li className="flex items-center gap-2">
                <History size={14} className="t-mint shrink-0" aria-hidden="true" />
                Hash-chained audit log
              </li>
              <li className="flex items-center gap-2">
                <FileLock2 size={14} className="t-mint shrink-0" aria-hidden="true" />
                Cost masking by role
              </li>
            </ul>
            <p className="f-mono flex items-center justify-between text-[10px] t-muted">
              <span>Blinkit · Zepto · Instamart · Minutes · TallyPrime · Zoho</span>
              <span className="inline-flex items-center gap-1">
                <Lock size={10} className="t-mint" aria-hidden="true" /> TLS encrypted
              </span>
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
