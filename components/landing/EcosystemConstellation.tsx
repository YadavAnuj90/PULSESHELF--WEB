"use client";

import { useEffect, useState, type ComponentType } from "react";
import {
  Archive,
  BookOpen,
  Calculator,
  Database,
  FileCheck2,
  FileMinus2,
  FileSpreadsheet,
  FileText,
  Hash,
  Inbox,
  Landmark,
  Mail,
  MessageCircle,
  Receipt,
  Sheet,
  ShieldCheck,
} from "lucide-react";
import { PulseShelfBrandMark } from "./LandingNavbar";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

interface IntegrationTile {
  id: string;
  name: string;
  monogram?: string;
  icon?: ComponentType<{ size?: number; strokeWidth?: number }>;
  color: string;
  bgTint: string;
  caption: string;
  x: number;
  y: number;
}

const INTEGRATIONS: readonly IntegrationTile[] = [
  {
    id: "blinkit",
    name: "Blinkit",
    monogram: "BL",
    color: "#15803D",
    bgTint: "#F0FDF4",
    caption: "Ingests POs, GRNs, RTV Debit Notes, Payouts & Dark-Store DOH",
    x: 42,
    y: 9,
  },
  {
    id: "zepto",
    name: "Zepto",
    monogram: "ZP",
    color: "#7E22CE",
    bgTint: "#FAF5FF",
    caption: "Reconciles Mother-Hub GRNs, SOR Consignment Stock & Payouts",
    x: 58,
    y: 9,
  },
  {
    id: "instamart",
    name: "Swiggy Instamart",
    monogram: "IM",
    color: "#EA580C",
    bgTint: "#FFF7ED",
    caption: "Matches Instamart PODs, Short-Receipts & Promo Deductions",
    x: 28,
    y: 13,
  },
  {
    id: "minutes",
    name: "Flipkart Minutes",
    monogram: "FM",
    color: "#1D4ED8",
    bgTint: "#EFF6FF",
    caption: "Maps FSN Catalogs to Internal SKUs, Claims & Settlement Sheets",
    x: 72,
    y: 13,
  },
  {
    id: "bigbasket",
    name: "BigBasket",
    monogram: "BB",
    color: "#166534",
    bgTint: "#F0FDF4",
    caption: "Normalizes B2B PO Fill-Rates, Depot GRNs & Deduction Advices",
    x: 16,
    y: 21,
  },
  {
    id: "tally",
    name: "TallyPrime",
    icon: Calculator,
    color: "#0369A1",
    bgTint: "#F0F9FF",
    caption: "Exports Balanced Multi-Slab GST & Sec 52 TCS Vouchers in XML",
    x: 84,
    y: 21,
  },
  {
    id: "zoho",
    name: "Zoho Books",
    icon: BookOpen,
    color: "#2563EB",
    bgTint: "#EFF6FF",
    caption: "Pushes Reconciled Settlement & Claims Suspense Journal Entries",
    x: 8,
    y: 34,
  },
  {
    id: "gstr2b",
    name: "GSTN GSTR-2B",
    icon: Landmark,
    color: "#1E40AF",
    bgTint: "#EFF6FF",
    caption: "Verifies 18% Input Tax Credit on Marketplace Commission Invoices",
    x: 23,
    y: 32,
  },
  {
    id: "gstr8",
    name: "GSTN GSTR-8",
    icon: Receipt,
    color: "#0F766E",
    bgTint: "#F0FDFA",
    caption: "Ties Out 0.5% Section 52 GST TCS Credits Against Books",
    x: 77,
    y: 32,
  },
  {
    id: "traces",
    name: "TRACES 26AS",
    icon: ShieldCheck,
    color: "#059669",
    bgTint: "#ECFDF5",
    caption: "Matches 0.1% Section 194-O E-Commerce TDS Certificates",
    x: 92,
    y: 34,
  },
  {
    id: "hdfc",
    name: "HDFC Bank",
    monogram: "HDFC",
    color: "#1E3A8A",
    bgTint: "#EFF6FF",
    caption: "Matches Incoming NEFT/RTGS UTR Credits to Claim Settlements",
    x: 5,
    y: 50,
  },
  {
    id: "pdf-agreements",
    name: "PDF Agreements",
    icon: FileCheck2,
    color: "#059669",
    bgTint: "#ECFDF5",
    caption: "Stores Versioned Vendor Contracts & Take-Rate Clause Rules",
    x: 19,
    y: 50,
  },
  {
    id: "pdf-dn",
    name: "PDF Debit Notes",
    icon: FileMinus2,
    color: "#BE123C",
    bgTint: "#FFF1F2",
    caption: "Extracts RTV Line Items, Reason Codes & Duplicate Deductions",
    x: 81,
    y: 50,
  },
  {
    id: "icici",
    name: "ICICI Bank",
    monogram: "ICICI",
    color: "#B45309",
    bgTint: "#FFFBEB",
    caption: "Reconciles Bank Statement Credits Against Marketplace Advices",
    x: 95,
    y: 50,
  },
  {
    id: "axis",
    name: "Axis Bank",
    monogram: "AXIS",
    color: "#9D174D",
    bgTint: "#FDF2F8",
    caption: "Verifies Realized Cash in Bank vs. Portal Approved Claims",
    x: 8,
    y: 67,
  },
  {
    id: "gmail",
    name: "Gmail Ingestion",
    icon: Mail,
    color: "#DC2626",
    bgTint: "#FEF2F2",
    caption: "Pulls Forwarded POs, GRNs & Settlement Sheets Automatically",
    x: 23,
    y: 68,
  },
  {
    id: "outlook",
    name: "Outlook Ingestion",
    monogram: "MS",
    color: "#0284C7",
    bgTint: "#F0F9FF",
    caption: "Ingests Ops & Finance Mailbox Attachments into SHA-256 Vault",
    x: 77,
    y: 68,
  },
  {
    id: "excel",
    name: "Excel / XLSX",
    icon: Sheet,
    color: "#15803D",
    bgTint: "#F0FDF4",
    caption: "Parses Multi-Tab Portal Workbooks & Exports 5-Sheet CA Audits",
    x: 92,
    y: 67,
  },
  {
    id: "csv",
    name: "CSV Payouts",
    icon: FileSpreadsheet,
    color: "#047857",
    bgTint: "#ECFDF5",
    caption: "Validates Encoding, Strips Formulas & Deduplicates Line Items",
    x: 16,
    y: 80,
  },
  {
    id: "vault",
    name: "SHA-256 Vault",
    icon: Database,
    color: "#0F172A",
    bgTint: "#F8FAFC",
    caption: "Archives Immutable Source Files with Cryptographic Checksums",
    x: 29,
    y: 87,
  },
  {
    id: "po-inbox",
    name: "PO & ASN Feed",
    icon: Inbox,
    color: "#D97706",
    bgTint: "#FFFBEB",
    caption: "Tracks Open POs, Revisions, Shelf-Life Gates & ASN Manifests",
    x: 42,
    y: 91,
  },
  {
    id: "grn-feed",
    name: "GRN Hub Logs",
    icon: FileText,
    color: "#0F766E",
    bgTint: "#F0FDFA",
    caption: "Compares Dispatched Units Against Hub-Accepted GRN Quantities",
    x: 58,
    y: 91,
  },
  {
    id: "proof-zip",
    name: "Proof Pack ZIP",
    icon: Archive,
    color: "#475569",
    bgTint: "#F8FAFC",
    caption: "Bundles Invoice, POD, Batch QC & Debit Note for KAM Claims",
    x: 71,
    y: 87,
  },
  {
    id: "whatsapp",
    name: "WhatsApp Alerts",
    icon: MessageCircle,
    color: "#16A34A",
    bgTint: "#F0FDF4",
    caption: "Delivers Monday 9 AM Executive Briefs & <24h SLA Warnings",
    x: 84,
    y: 80,
  },
  {
    id: "slack",
    name: "Slack Routing",
    icon: Hash,
    color: "#6B21A8",
    bgTint: "#FAF5FF",
    caption: "Routes High-Value Discrepancies & Ad-Waste Alerts to Ops Channels",
    x: 35,
    y: 21,
  },
  {
    id: "einvoice",
    name: "NIC e-Invoice",
    monogram: "IRN",
    color: "#0891B2",
    bgTint: "#ECFEFF",
    caption: "Cross-Checks IRN References Against Credit & Debit Adjustments",
    x: 65,
    y: 21,
  },
];

function buildBezierConnector(tx: number, ty: number): string {
  const cx1 = 50;
  const cy1 = (50 + ty) / 2;
  const cx2 = (50 + tx) / 2;
  const cy2 = ty;
  return `M 50 50 C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tx} ${ty}`;
}

export default function EcosystemConstellation() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!reduced.matches && !document.hidden) {
        setActiveIndex((prev) => (prev + 1) % INTEGRATIONS.length);
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = INTEGRATIONS[activeIndex] ?? INTEGRATIONS[0];

  return (
    <section
      id="ecosystem"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Unified Stack"
            title="Connects your entire quick-commerce"
            highlight="& finance stack."
            description="Ingest portal settlements, commercial PDF agreements, warehouse GRNs, bank statements, and statutory tax filings into one normalized ledger. Hover or select any node to inspect the data flow."
          />
        </ScrollReveal>

        {/* Desktop & Tablet Interactive Oval Constellation */}
        <div
          className="relative mx-auto mt-12 hidden h-[520px] max-w-[1140px] md:block"
          style={{
            background:
              "radial-gradient(ellipse 40% 46% at 50% 50%, rgba(16,185,129,0.22), transparent 72%)",
          }}
        >
          {/* Animated Curved Dashed Bezier SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d={buildBezierConnector(active.x, active.y)}
              fill="none"
              stroke="#10B981"
              strokeWidth="2"
              strokeDasharray="6 6"
              vectorEffect="non-scaling-stroke"
              className="animate-flow-dash motion-reduce:animate-none"
            />
          </svg>

          {/* Radial-Masked Floating Tiles Cloud */}
          <div
            className="absolute inset-0 transition-all"
            style={{
              WebkitMaskImage:
                "radial-gradient(ellipse 56% 56% at 50% 50%, #000 76%, transparent 100%)",
              maskImage:
                "radial-gradient(ellipse 56% 56% at 50% 50%, #000 76%, transparent 100%)",
            }}
          >
            {INTEGRATIONS.map((tile, idx) => {
              const Icon = tile.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-label={`${tile.name}: ${tile.caption}`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => {
                    setPaused(true);
                    setActiveIndex(idx);
                  }}
                  onMouseLeave={() => setPaused(false)}
                  onFocus={() => {
                    setPaused(true);
                    setActiveIndex(idx);
                  }}
                  onBlur={() => setPaused(false)}
                  onClick={() => setActiveIndex(idx)}
                  style={{ left: `${tile.x}%`, top: `${tile.y}%` }}
                  className={`absolute flex size-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-2xl border bg-[#0B161E] transition-all duration-200 lg:size-[68px] ${
                    isSelected
                      ? "z-20 scale-105 border-[#34D399] shadow-[0_0_0_4px_rgba(16,185,129,0.2),0_12px_30px_-5px_rgba(16,185,129,0.45)]"
                      : "z-10 border-white/10 shadow-md hover:scale-105 hover:border-emerald-400/50"
                  }`}
                >
                  {Icon ? (
                    <span
                      className="flex size-8 items-center justify-center rounded-xl bg-white/95"
                      style={{
                        color: tile.color,
                      }}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                  ) : (
                    <span
                      className="rounded-lg bg-white/95 px-1.5 py-0.5 font-mono text-[11px] font-extrabold tracking-tight"
                      style={{
                        color: tile.color,
                      }}
                    >
                      {tile.monogram}
                    </span>
                  )}
                  <span className="mt-1 max-w-[58px] truncate text-[9px] font-semibold text-slate-300">
                    {tile.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Centerpiece PulseShelf Emblem + Live Caption Pill */}
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center">
            <div className="rounded-2xl border border-emerald-400/35 bg-[#091319]/95 px-5 py-3.5 shadow-[0_12px_40px_-8px_rgba(16,185,129,0.45)] backdrop-blur-md">
              <PulseShelfBrandMark light />
            </div>
            <div
              aria-live="polite"
              className="mt-3.5 max-w-md rounded-full border border-emerald-500/30 bg-[#091319]/95 px-4 py-2 text-center text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md"
            >
              <strong className="font-semibold text-[#34D399]">
                {active.name} ·{" "}
              </strong>
              <span>{active.caption}</span>
            </div>
          </div>
        </div>

        {/* Mobile Graceful Responsive Grid (Zero Horizontal Overflow) */}
        <div className="mt-10 md:hidden">
          <div className="mx-auto mb-5 flex flex-col items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
            <PulseShelfBrandMark light />
            <p aria-live="polite" className="text-xs leading-relaxed text-slate-200">
              <strong className="text-[#34D399]">{active.name} · </strong>
              {active.caption}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {INTEGRATIONS.slice(0, 16).map((tile, idx) => {
              const Icon = tile.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                    isSelected
                      ? "border-emerald-400 bg-emerald-500/15 shadow-xs"
                      : "border-white/10 bg-[#0B151C]"
                  }`}
                >
                  {Icon ? (
                    <span className="flex size-7 items-center justify-center rounded-lg bg-white/95" style={{ color: tile.color }}>
                      <Icon size={16} strokeWidth={2} />
                    </span>
                  ) : (
                    <span
                      className="rounded-md bg-white/95 px-1.5 py-0.5 font-mono text-[11px] font-extrabold"
                      style={{ color: tile.color }}
                    >
                      {tile.monogram}
                    </span>
                  )}
                  <span className="mt-1.5 line-clamp-1 text-[11px] font-medium text-slate-200">
                    {tile.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
