"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  CheckCircle2,
  GitCompareArrows,
  Inbox,
  ShieldCheck,
} from "lucide-react";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

const SERVICE_SUITES = [
  {
    id: "recon",
    code: "01",
    badge: "Cash & Bank UTR Recovery",
    title: "N-to-M Claims OS & Bank UTR Statement Matching",
    summary:
      "Cross-match partial GRNs, netted Credit Notes, double RTV Debit Notes, and short-settled NEFT/Bank UTR credits—and dispatch KAM dispute packs before windows expire.",
    icon: GitCompareArrows,
    accent: "from-[#0B0F14] via-[#047857] to-[#059669]",
    deliverables: [
      "Partial GRN aggregation & Credit Note DN netting",
      "Bank UTR batch remittance vs. Portal Payout variance",
      "1-Click KAM Claims Dispatch (.EML + Proof ZIP + CLM ID)",
      "Automated D+3 / D+7 SLA escalation nudges & tolerances",
    ],
    metricLabel: "Typical Recovery Speed",
    metricValue: "2–4x faster claim closure before cutoff",
    routeHint: "/reconciliation",
  },
  {
    id: "gatekeeper",
    code: "02",
    badge: "Dock QC & DRR Supply",
    title: "Shelf-Life Gatekeeper, Dock QC & DRR Pick-Lists",
    summary:
      "Validate EAN-13 barcodes, FSSAI licenses, MRP prints, and 60–75% shelf-life thresholds at the dock—while generating dark-store DRR replenishment pick-lists.",
    icon: ShieldCheck,
    accent: "from-[#047857] to-[#10B981]",
    deliverables: [
      "Pre-dispatch Dock QC (EAN-13, FSSAI, MRP & batch lot lock)",
      "FEFO Shelf-Life Gatekeeper + A4 ASN Manifest PDFs",
      "City/Cluster DRR Days-of-Cover & Reorder Pick-List CSV",
      "48h Stockout Risk Radar across dark-store hubs",
    ],
    metricLabel: "Gate-Rejection Prevention",
    metricValue: "Zero unverified short-life dispatches",
    routeHint: "/stockouts",
  },
  {
    id: "margin",
    code: "03",
    badge: "Margin, Rate Drift & Ads",
    title: "Breakeven ACOS Guardrails, Drift Audit & What-If Sim",
    summary:
      "Compute unit-level contribution after commissions, ads, leakage, and COGS—auditing silent portal rate-card hikes and halting ad spend on OOS dark stores.",
    icon: BarChart3,
    accent: "from-[#047857] to-[#059669]",
    deliverables: [
      "True SKU Net Margin Waterfall & Breakeven ACOS Guardrail",
      "Live Ad-Waste Circuit Breaker flagging OOS ad burn",
      "Contract Rate-Card Drift Auditor vs. actual payouts",
      "What-If Margin Simulator & PO Fill-Rate Allocator",
    ],
    metricLabel: "Marketing & Margin Control",
    metricValue: "Stops unproductive ad bleed in real time",
    routeHint: "/profitability",
  },
  {
    id: "books",
    code: "04",
    badge: "Statutory Tax & Zoho/Tally",
    title: "GSTR-2B / 8 / 26AS Matcher, Zoho Push & Tally XML",
    summary:
      "Reconcile GST input tax credit, 0.5% Sec 52 TCS, and 194-O TDS against portal filings—and push balanced vouchers directly into Zoho Books or TallyPrime.",
    icon: Calculator,
    accent: "from-[#0B0F14] to-[#047857]",
    deliverables: [
      "GSTR-2B ITC, GSTR-8 TCS & Form 26AS TDS Cash-Unlock",
      "1-Click Zoho Books OAuth Journal Push & Sync Audit Log",
      "0-paisa balanced TallyPrime Multi-Slab XML & Zoho CSV",
      "Claims Suspense Reversal vouchers & CA Working Papers",
    ],
    metricLabel: "Statutory Accuracy",
    metricValue: "0-paisa Dr === Cr journal invariant",
    routeHint: "/tax",
  },
  {
    id: "agency",
    code: "05",
    badge: "1-to-20 Portfolio HQ",
    title: "Consolidated Multi-Brand HQ & Client Audit PDFs",
    summary:
      "Built for D2C conglomerates, CA practices, and growth agencies managing up to 20 quick-commerce storefronts under strict tenant isolation and COGS privacy.",
    icon: Building2,
    accent: "from-[#059669] to-[#E11D48]",
    deliverables: [
      "Consolidated Portfolio HQ GMV, Claims & OOS Matrix",
      "4-role RBAC locking COGS & net profit from media buyers",
      "1-click Branded Client Executive Audit PDF teardown",
      "Monday 9:00 AM WhatsApp Executive Brief automation",
    ],
    metricLabel: "Agency Governance",
    metricValue: "Strict MongoDB tenant isolation + Audit Explorer",
    routeHint: "/portfolio",
  },
  {
    id: "ingest",
    code: "06",
    badge: "Zero-Touch Ingestion",
    title: "4-Channel Adapters, Email Webhooks & R2 Vault",
    summary:
      "Drop raw Blinkit, Zepto, Instamart, or Flipkart Minutes exports—or auto-forward portal emails to your encrypted vault with instant 5-step Launch Readiness.",
    icon: Inbox,
    accent: "from-[#10B981] to-[#047857]",
    deliverables: [
      "Flipkart Minutes (FSN/Claim Amt), Blinkit, Zepto & Instamart",
      "HMAC-SHA256 Inbound Email Webhook + Fuzzy Column Mapper",
      "Immutable R2 / S3 Vault with 1-Click Historical Re-Parse",
      "Interactive 5-Step Onboarding Checklist & Sample CSVs",
    ],
    metricLabel: "Time to Live Value",
    metricValue: "Results under 2 min · Zero ERP rip-and-replace",
    routeHint: "/imports",
  },
] as const;

export default function ServicesShowcase() {
  const [activeId, setActiveId] = useState<(typeof SERVICE_SUITES)[number]["id"]>("recon");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = SERVICE_SUITES.findIndex((s) => s.id === prev);
        return SERVICE_SUITES[(idx + 1) % SERVICE_SUITES.length].id;
      });
    }, 4500);
    return () => window.clearInterval(t);
  }, [paused]);

  const active = SERVICE_SUITES.find((s) => s.id === activeId) ?? SERVICE_SUITES[0];
  const ActiveIcon = active.icon;

  return (
    <section id="services" className="relative overflow-hidden bg-white py-16 md:py-22">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Our Services & Infrastructure"
          title={
            <>
              Six unified modules to{" "}
              <span className="text-gradient">protect every quick-commerce rupee</span>
            </>
          }
          sub="From Dock QC, FEFO shelf-life checks, and DRR pick-lists to N-to-M Bank UTR matching, KAM claim dispatches, and Zoho/TallyPrime statutory tax books."
        />

        {/* Service Suite Selector Grid + Visual Spotlight */}
        <div
          className="mt-12 grid items-stretch gap-6 lg:grid-cols-12"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Left 5 Cols: Interactive Suite Selector */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            {SERVICE_SUITES.map((suite) => {
              const Icon = suite.icon;
              const isSelected = suite.id === active.id;
              return (
                <button
                  key={suite.id}
                  type="button"
                  onClick={() => setActiveId(suite.id)}
                  className={`group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "card-gradient-border bg-white shadow-lg shadow-black/8"
                      : "border-slate-200 bg-[#F7F8FA] hover:border-emerald-300/70 hover:bg-white"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${suite.accent} text-white shadow-sm`}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                        {suite.code} · {suite.badge}
                      </span>
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                      )}
                    </div>
                    <h3 className="font-display mt-0.5 text-sm font-bold text-[#0B0F14] sm:text-base">
                      {suite.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {suite.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 7 Cols: Spotlight Card + Nano Banana 3 Architecture Visual */}
          <Reveal className="card-gradient-border flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 sm:p-6 lg:col-span-7">
            <div>
              {/* Live Dynamic Engine Telemetry Visualizer (Replaces Static Image) */}
              <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-[#070E11] p-5 text-white shadow-inner">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "radial-gradient(ellipse 65% 60% at 85% 20%, rgba(16, 185, 129, 0.22) 0%, transparent 65%)",
                  }}
                />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#34D399]">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
                      {active.code} · {active.badge} ENGINE
                    </span>
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                      LIVE TELEMETRY
                    </span>
                  </div>

                  {/* Interactive 3-Stage Pipeline Strip */}
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {[
                      {
                        step: "01 · INGEST",
                        val: active.id === "recon" ? "PO + GRN + Bank UTR" : active.id === "gatekeeper" ? "Batch Lots + Dark-Store" : active.id === "margin" ? "Sales + Ads + Rate Card" : active.id === "books" ? "GSTR-2B + 8 + 26AS" : active.id === "agency" ? "1–20 Brand Tenants" : "4-Channel + @ingest",
                      },
                      {
                        step: "02 · ENGINE",
                        val: active.id === "recon" ? "N-to-M Netting + SLA" : active.id === "gatekeeper" ? "FEFO 65% + Dock QC" : active.id === "margin" ? "Breakeven ACOS Guard" : active.id === "books" ? "0-Paisa Multi-Slab" : active.id === "agency" ? "RBAC COGS Privacy" : "HMAC + Fuzzy Mapper",
                      },
                      {
                        step: "03 · OUTPUT",
                        val: active.id === "recon" ? "Proof ZIP + .EML Claim" : active.id === "gatekeeper" ? "ASN PDF + Pick-List" : active.id === "margin" ? "OOS Breaker + Sim" : active.id === "books" ? "Zoho Push + Tally XML" : active.id === "agency" ? "HQ Matrix + Audit PDF" : "SHA-256 R2 Vault",
                      },
                    ].map((node) => (
                      <div
                        key={node.step}
                        className="rounded-xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-sm"
                      >
                        <p className="font-mono text-[9px] font-bold tracking-widest text-zinc-400">
                          {node.step}
                        </p>
                        <p className="mt-1 text-xs font-bold text-white">{node.val}</p>
                      </div>
                    ))}
                  </div>

                  {/* Live Health Bar */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3.5 py-2 font-mono text-[11px]">
                    <span className="text-zinc-400">
                      Route:{" "}
                      <strong className="text-emerald-300">{active.routeHint}</strong>
                    </span>
                    <span className="text-emerald-300">● {active.metricValue}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${active.accent} text-white`}
                  >
                    <ActiveIcon size={19} />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                      {active.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {active.metricLabel}: <strong className="text-[#047857]">{active.metricValue}</strong>
                    </p>
                  </div>
                </div>
                <Link
                  href="/signup"
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  Launch Workspace <ArrowRight size={14} />
                </Link>
              </div>

              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {active.deliverables.map((d) => (
                  <li
                    key={d}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-xs font-medium text-[#0B0F14]"
                  >
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#10B981]" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-gradient-to-r from-[#F7F8FA] via-emerald-50/50 to-teal-50/50 px-4 py-2.5 text-[11px] text-slate-600">
              <span>Supported channels: <strong className="text-[#0B0F14]">Blinkit · Zepto · Swiggy Instamart · Flipkart Minutes</strong></span>
              <Link href={active.routeHint} className="font-semibold text-[#047857] hover:underline">
                Open {active.badge} Workspace →
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
