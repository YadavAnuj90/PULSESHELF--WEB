"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  FileWarning,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  Upload,
} from "lucide-react";

const FEED_NODES = [
  {
    id: "blinkit",
    label: "Blinkit",
    surface: "recon",
    event: "Matched BL-PO-88412 · ₹1,48,500 double-RTV claim queued",
    y: 16,
  },
  {
    id: "zepto",
    label: "Zepto",
    surface: "recon",
    event: "GRN short-receipt vs POD (84 units) · ₹94,200 Proof ZIP built",
    y: 27,
  },
  {
    id: "instamart",
    label: "Swiggy Instamart",
    surface: "supply",
    event: "Dock QC locked · 71% shelf life verified · ASN PDF ready",
    y: 38,
  },
  {
    id: "minutes",
    label: "Flipkart Minutes",
    surface: "supply",
    event: "FSN lot mapped · Cluster DRR reorder pick-list generated",
    y: 49,
  },
  {
    id: "utr",
    label: "Bank NEFT / UTR",
    surface: "recon",
    event: "UTR-HDFCN26881 tied · ₹24,000 short-credit escalated",
    y: 60,
  },
  {
    id: "gst",
    label: "GSTR-2B / 8 / 26AS",
    surface: "books",
    event: "Sec 52 TCS & 18% ITC matched · Zoho Books journal pushed",
    y: 71,
  },
  {
    id: "ads",
    label: "Dark-Store Ads & DRR",
    surface: "margin",
    event: "Ad-Waste Breaker tripped on BL-MUM-AND04 · ₹2,200/day saved",
    y: 82,
  },
] as const;

const SURFACE_CARDS = [
  {
    id: "recon",
    title: "3-Way & UTR",
    code: "RECON",
    metric: "₹4.82L RECOVERABLE",
    sub: "99.8% SLA CATCH",
    y: 18,
  },
  {
    id: "supply",
    title: "Dock QC & DRR",
    code: "SUPPLY",
    metric: "65% SHELF-LIFE GATE",
    sub: "EAN · FSSAI · ASN PDF",
    y: 39,
  },
  {
    id: "margin",
    title: "True SKU P&L",
    code: "MARGIN",
    metric: "22.4% NET CONTRIBUTION",
    sub: "BREAKEVEN ACOS GUARD",
    y: 61,
  },
  {
    id: "books",
    title: "Tax & Books",
    code: "LEDGER",
    metric: "0-PAISA DR === CR",
    sub: "ZOHO & TALLY SYNCED",
    y: 82,
  },
] as const;

const LIVE_THROUGHPUT = [
  { rps: 178, p95: 64 },
  { rps: 184, p95: 61 },
  { rps: 172, p95: 68 },
  { rps: 191, p95: 59 },
  { rps: 186, p95: 63 },
  { rps: 175, p95: 66 },
  { rps: 189, p95: 60 },
];

export default function Hero() {
  const [activeFeedIdx, setActiveFeedIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveFeedIdx((prev) => (prev + 1) % FEED_NODES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [paused]);

  const activeFeed = FEED_NODES[activeFeedIdx];
  const activeSurface = activeFeed.surface;
  const activeSurfaceObj =
    SURFACE_CARDS.find((s) => s.id === activeSurface) ?? SURFACE_CARDS[0];
  const telemetry = LIVE_THROUGHPUT[activeFeedIdx % LIVE_THROUGHPUT.length];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#070E11] pt-28 pb-16 text-white md:pt-32 md:pb-24"
    >
      {/* Institutional Obsidian-Emerald Ambient Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 55% 50% at 82% 24%, rgba(16, 185, 129, 0.24) 0%, transparent 65%), radial-gradient(ellipse 45% 45% at 15% 80%, rgba(5, 150, 105, 0.14) 0%, transparent 60%), radial-gradient(ellipse 35% 30% at 50% 0%, rgba(217, 119, 6, 0.08) 0%, transparent 60%)",
        }}
      />
      <div className="bg-grid absolute inset-0 opacity-60" />

      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        {/* Top Fold: 2-Column Executive Hero */}
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-zinc-200 uppercase backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
              One Financial OS Across 4 Quick-Commerce Channels
            </div>

            <h1 className="font-display mt-6 text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[58px]">
              The financial OS for{" "}
              <span className="block">
                modern{" "}
                <span className="italic text-[#34D399]">quick-commerce.</span>
              </span>
            </h1>

            <p className="mt-5 text-lg font-semibold text-zinc-100 sm:text-xl">
              Zero silent leakage. Command every rupee from dock to bank.
            </p>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base lg:mx-0">
              PO/GRN 3-way match, Bank UTR reconciliation, Dock QC &amp; DRR pick-lists, Breakeven ACOS guardrails, and GSTR-2B / Zoho / TallyPrime vouchers—unified across Blinkit, Zepto, Swiggy Instamart, and Flipkart Minutes.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row lg:justify-start">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-7 py-3.5 text-sm font-bold text-[#05100D] shadow-xl shadow-emerald-950/50 transition hover:bg-[#34D399]"
              >
                Start 14-day pilot <ArrowRight size={16} />
              </Link>
              <a
                href="#scanner"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-semibold text-emerald-300 transition hover:border-emerald-400/40 hover:bg-white/[0.09] hover:text-white"
              >
                <Upload size={15} /> Scan last month&apos;s files — free
              </a>
            </div>

            {/* Institutional Trust & Compliance Pills */}
            <div className="mt-9 border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                {[
                  "SHA-256 VAULT",
                  "0-PAISA DR === CR",
                  "4-ROLE COGS RBAC",
                  "DPDP INDIA READY",
                ].map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-zinc-300"
                  >
                    <ShieldCheck size={12} className="text-[#34D399]" />
                    {badge}
                  </span>
                ))}
              </div>
              <p className="mt-3.5 font-mono text-[11px] text-zinc-400">
                <strong className="text-zinc-200">4 Q-Comm Adapters</strong> ·{" "}
                <strong className="text-zinc-200">12 Automated Engines</strong> ·{" "}
                <strong className="text-zinc-200">Zero ERP Replacement</strong>
              </p>
            </div>
          </div>

          {/* Right Column: Live Auto-Running PulseShelf OS Architecture Card */}
          <div
            className="mx-auto w-full max-w-xl lg:max-w-none"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white p-5 text-[#0B0F14] shadow-[0_32px_100px_-20px_rgba(0,0,0,0.75)] sm:p-6">
              {/* Top Telemetry Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-widest text-slate-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
                  PS / OS · LIVE
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#047857]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                  {paused ? "interactive" : "auto-sync"}
                </span>
              </div>

              {/* 3-Column Interactive Architecture Flow with Animated SVG Connectors */}
              <div className="relative mt-5 grid items-center gap-4 sm:grid-cols-[1.05fr_0.9fr_1.15fr]">
                {/* Animated SVG Signal Lines (Desktop / Tablet) */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden
                  className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
                >
                  {/* Subtle ambient wires */}
                  {FEED_NODES.map((f) => (
                    <path
                      key={`in-${f.id}`}
                      d={`M 32 ${f.y} C 38 ${f.y}, 36 50, 40 50`}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="0.45"
                    />
                  ))}
                  {SURFACE_CARDS.map((s) => (
                    <path
                      key={`out-${s.id}`}
                      d={`M 60 50 C 64 50, 62 ${s.y}, 66 ${s.y}`}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="0.45"
                    />
                  ))}
                  {/* Active flowing emerald signal paths */}
                  <path
                    d={`M 32 ${activeFeed.y} C 38 ${activeFeed.y}, 36 50, 40 50`}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="0.95"
                    className="animate-flow-dash"
                  />
                  <path
                    d={`M 60 50 C 64 50, 62 ${activeSurfaceObj.y}, 66 ${activeSurfaceObj.y}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="0.95"
                    className="animate-flow-dash"
                  />
                </svg>

                {/* Left Column: Channel & Data Feeds */}
                <div className="relative z-10">
                  <p className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Channels &amp; Feeds
                  </p>
                  <ul className="space-y-1.5">
                    {FEED_NODES.map((feed, idx) => {
                      const isCurrent = idx === activeFeedIdx;
                      return (
                        <li key={feed.id}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveFeedIdx(idx)}
                            onClick={() => setActiveFeedIdx(idx)}
                            className={`flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs font-medium transition-all duration-300 ${
                              isCurrent
                                ? "bg-emerald-50 font-semibold text-[#047857] shadow-2xs ring-1 ring-emerald-200/80"
                                : "text-slate-600 hover:bg-slate-50 hover:text-[#0B0F14]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-all duration-300 ${
                                isCurrent
                                  ? "scale-125 bg-[#10B981] ring-4 ring-emerald-100"
                                  : "bg-emerald-400/55"
                              }`}
                            />
                            <span className="truncate">{feed.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-2.5 pl-2 font-mono text-[10px] text-slate-400">
                    + CSV, XLSX, PDF &amp; @ingest
                  </p>
                </div>

                {/* Center Column: Glowing PS/OS Core Engine */}
                <div className="relative z-10 flex flex-col items-center justify-center">
                  <div className="relative w-full rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-white to-emerald-50/45 p-4 text-center shadow-[0_14px_40px_-10px_rgba(16,185,129,0.34)] transition-all duration-300">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B0F14] to-[#047857] text-[#34D399] shadow-md">
                      <Lock size={18} />
                    </div>
                    <p className="mt-2 font-mono text-[11px] font-bold tracking-widest text-[#047857]">
                      PS / OS
                    </p>
                    <div className="mt-3 space-y-1.5 border-t border-emerald-100 pt-2.5 font-mono text-[10px]">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>rows / sec</span>
                        <span className="font-bold tabular-nums text-[#0B0F14]">
                          {telemetry.rps}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>p95 ms</span>
                        <span className="font-bold tabular-nums text-[#047857]">
                          {telemetry.p95}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>variance</span>
                        <span className="font-bold text-[#047857]">0 paisa</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Interactive OS Surfaces */}
                <div className="relative z-10">
                  <p className="mb-2.5 text-right font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Surfaces
                  </p>
                  <div className="space-y-2.5">
                    {SURFACE_CARDS.map((card) => {
                      const active = activeSurface === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onMouseEnter={() => {
                            const matchIdx = FEED_NODES.findIndex((f) => f.surface === card.id);
                            if (matchIdx >= 0) setActiveFeedIdx(matchIdx);
                          }}
                          onClick={() => {
                            const matchIdx = FEED_NODES.findIndex((f) => f.surface === card.id);
                            if (matchIdx >= 0) setActiveFeedIdx(matchIdx);
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left transition-all duration-300 ${
                            active
                              ? "scale-[1.015] border-emerald-300 bg-emerald-50/70 shadow-sm"
                              : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-[#0B0F14]">
                              <span
                                className={`h-2 w-2 rounded-xs transition-colors ${
                                  active ? "bg-[#059669]" : "bg-[#0B0F14]"
                                }`}
                              />
                              {card.title}
                            </span>
                            <span className="font-mono text-[9px] font-bold text-slate-400">
                              {card.code}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[10px] font-bold text-[#047857]">
                            {card.metric}
                          </p>
                          <p className="font-mono text-[9px] text-slate-500">{card.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live Auto-Running Event Ticker */}
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 font-mono text-[11px] text-[#047857]">
                <span className="flex min-w-0 items-center gap-2">
                  <Activity size={13} className="shrink-0 animate-pulse text-[#10B981]" />
                  <span className="truncate font-semibold">{activeFeed.event}</span>
                </span>
                <span className="shrink-0 text-[10px] text-slate-400">
                  {activeFeedIdx + 1}/{FEED_NODES.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        <ProductMock />
      </div>
    </section>
  );
}

function ProductMock() {
  const MOCK_TABS = ["CLAIMS", "UTR", "TAX_ACOS"] as const;
  const [mockTab, setMockTab] = useState<(typeof MOCK_TABS)[number]>("CLAIMS");
  const [mockPaused, setMockPaused] = useState(false);

  useEffect(() => {
    if (mockPaused) return;
    const t = window.setInterval(() => {
      setMockTab((prev) => {
        const idx = MOCK_TABS.indexOf(prev);
        return MOCK_TABS[(idx + 1) % MOCK_TABS.length];
      });
    }, 5200);
    return () => window.clearInterval(t);
  }, [mockPaused]);

  const claimRows = [
    {
      inv: "BL-PO-88412",
      plat: "Blinkit",
      issue: "Double-counted RTV debit note (DN-4419)",
      amt: "₹1,48,500",
      tag: "14h left",
      c: "bg-rose-50 text-rose-700 border border-rose-200",
    },
    {
      inv: "ZP-PO-55901",
      plat: "Zepto",
      issue: "GRN short-receipt vs. signed POD (84 units)",
      amt: "₹94,200",
      tag: "38h left",
      c: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    {
      inv: "BL-SOR-19204",
      plat: "Blinkit · SOR",
      issue: "Unaccounted closing stock shrinkage (31 units)",
      amt: "₹68,450",
      tag: "72h left",
      c: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    {
      inv: "FM-PO-71230",
      plat: "Minutes",
      issue: "Invalid expiry gate-rejection deduction",
      amt: "₹1,12,600",
      tag: "Evidence ready",
      c: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    },
  ];

  const utrRows = [
    {
      inv: "UTR-HDFCN26881",
      plat: "Blinkit",
      issue: "NEFT batch vs. PO net settlement variance (BL-PO-88412)",
      amt: "-₹24,000",
      tag: "SHORT_SETTLED",
      c: "bg-rose-50 text-rose-700 border border-rose-200",
    },
    {
      inv: "UTR-ICIC26412",
      plat: "Zepto",
      issue: "Bank credit ₹3,42,000 tied to 2 settlement advices",
      amt: "₹0 gap",
      tag: "MATCHED",
      c: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    },
    {
      inv: "UTR-AXIS26110",
      plat: "Instamart",
      issue: "Unexplained payout holdback on SW-PO-44910",
      amt: "-₹18,500",
      tag: "SHORT_SETTLED",
      c: "bg-rose-50 text-rose-700 border border-rose-200",
    },
    {
      inv: "UTR-KOTAK26077",
      plat: "Minutes",
      issue: "NEFT deposit awaiting portal settlement mapping",
      amt: "₹41,250",
      tag: "UNMATCHED",
      c: "bg-amber-50 text-amber-700 border border-amber-200",
    },
  ];

  const taxAcosRows = [
    {
      inv: "GSTR-2B · ITC",
      plat: "All Channels",
      issue: "18% platform commission ITC matched vs. Tally ledger",
      amt: "₹8,13,200",
      tag: "ITC Ready",
      c: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    },
    {
      inv: "GSTR-8 · TCS",
      plat: "Sec 52 + 194-O",
      issue: "0.5% e-comm TCS + 0.1% TDS isolated for Form 26AS",
      amt: "₹25,680",
      tag: "Zoho Pushed",
      c: "bg-emerald-50 text-[#047857] border border-emerald-200",
    },
    {
      inv: "NP-BAR-PRO60",
      plat: "ACOS Guard",
      issue: "Promo ACOS 18% inside Max Breakeven 63.3% ceiling",
      amt: "51.4% Net",
      tag: "Healthy Guardrail",
      c: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    },
    {
      inv: "BL-MUM-AND04",
      plat: "Ad-Waste",
      issue: "Dark-store OOS cluster still burning sponsored bids",
      amt: "₹2,200/day",
      tag: "Breaker Tripped",
      c: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  ];

  const activeRows =
    mockTab === "CLAIMS" ? claimRows : mockTab === "UTR" ? utrRows : taxAcosRows;

  const kpis = [
    {
      l: "Recoverable leakage",
      v: "₹4,82,910",
      s: "across 5 open claims",
      box: "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white",
      val: "text-[#047857]",
    },
    {
      l: "Expected payout",
      v: "₹42.80 L",
      s: "next 14-day settlement",
      box: "border-slate-200 bg-gradient-to-br from-slate-50 to-white",
      val: "text-[#0B0F14]",
    },
    {
      l: "Net contribution",
      v: "22.4%",
      s: "after ads, fees & COGS",
      box: "border-slate-200 bg-gradient-to-br from-slate-50 to-white",
      val: "text-[#047857]",
    },
    {
      l: "Section 52 TCS",
      v: "₹21,400",
      s: "GSTR-8 cash ledger ready",
      box: "border-slate-200 bg-gradient-to-br from-slate-50 to-white",
      val: "text-[#0B0F14]",
    },
  ];

  return (
    <div
      className="relative mx-auto mt-14"
      onMouseEnter={() => setMockPaused(true)}
      onMouseLeave={() => setMockPaused(false)}
    >
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-white text-left text-[#0B0F14] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.65)]">
        <div className="h-1 w-full bg-gradient-to-r from-[#0B0F14] via-[#059669] to-[#D97706]" />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] text-slate-500">
              app.pulseshelf.in /{" "}
              {mockTab === "CLAIMS"
                ? "reconciliation"
                : mockTab === "UTR"
                  ? "bank-utrs"
                  : "tax-acos"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                ["CLAIMS", "3-Way Claims", FileWarning],
                ["UTR", "Bank UTR", Landmark],
                ["TAX_ACOS", "Tax & ACOS", Scale],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMockTab(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  mockTab === key
                    ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0B0F14]"
                }`}
              >
                <Icon size={12} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.l} className={`rounded-xl border p-4 ${k.box}`}>
              <p className="text-xs font-medium text-slate-600">{k.l}</p>
              <p className={`font-display mt-1 text-2xl font-bold tabular-nums ${k.val}`}>
                {k.v}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{k.s}</p>
            </div>
          ))}
        </div>

        <div className="px-5 pb-5">
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-slate-50 via-emerald-50/40 to-white px-4 py-2.5 text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5">
                {mockTab === "CLAIMS" ? (
                  <>
                    <FileWarning size={14} className="text-amber-600" /> Active 3-way match exceptions
                  </>
                ) : mockTab === "UTR" ? (
                  <>
                    <Landmark size={14} className="text-[#047857]" /> Live Bank NEFT / UTR reconciliation feed
                  </>
                ) : (
                  <>
                    <Scale size={14} className="text-[#047857]" /> Statutory GST/TDS tie-out &amp; Breakeven ACOS radar
                  </>
                )}
              </span>
              <span className="hidden font-normal text-slate-500 sm:block">
                Interactive live dataset preview
              </span>
            </div>
            {activeRows.map((r) => (
              <div
                key={r.inv}
                className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-slate-100 px-4 py-3 text-sm last:border-0 hover:bg-slate-50/60 sm:grid-cols-[130px_115px_1fr_105px_130px]"
              >
                <span className="font-mono text-xs font-semibold text-[#0B0F14]">{r.inv}</span>
                <span className="hidden text-xs font-medium text-slate-500 sm:block">{r.plat}</span>
                <span className="order-last col-span-2 text-xs font-medium text-slate-700 sm:order-none sm:col-span-1 sm:text-sm">
                  {r.issue}
                </span>
                <span className="text-right font-mono font-semibold tabular-nums text-[#0B0F14] sm:text-left">
                  {r.amt}
                </span>
                <span
                  className={`hidden w-fit justify-self-end rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:block ${r.c}`}
                >
                  {r.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
