"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileArchive,
  FileText,
  Landmark,
  Lock,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";

type ProductCategory = "all" | "recon" | "tax" | "supply" | "governance";

interface ProductModule {
  id: string;
  category: Exclude<ProductCategory, "all">;
  badge: string;
  title: string;
  summary: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  capabilities: readonly string[];
  metricLabel: string;
  metricValue: string;
  href: string;
}

const CATEGORIES: readonly { id: ProductCategory; label: string }[] = [
  { id: "all", label: "All Modules (6)" },
  { id: "recon", label: "Reconciliation & Claims" },
  { id: "tax", label: "Statutory Tax & ERP" },
  { id: "supply", label: "Supply, FEFO & Margin" },
  { id: "governance", label: "Governance & RBAC" },
];

const MODULES: readonly ProductModule[] = [
  {
    id: "reconciliation",
    category: "recon",
    badge: "CORE ENGINE · 01",
    title: "3-Way Match & Bank UTR Engine",
    summary:
      "Dual-track Outright PO and SOR Consignment ledger that reconciles every PO, GRN, RTV debit note, credit note, and NEFT/RTGS bank credit in integer paise.",
    icon: Landmark,
    capabilities: [
      "Append-only N-to-M partial allocation ledger (never overwrites history)",
      "Separates portal 'Claim Approved' promises from bank-verified UTR cash",
      "Hard Dr == Cr integer-paisa balance assertion on every voucher",
    ],
    metricLabel: "Ledger Precision",
    metricValue: "0 Paise Drift",
    href: "/product/reconciliation",
  },
  {
    id: "agreements",
    category: "recon",
    badge: "CLAUSE AUDIT · 02",
    title: "Commercial Agreement & Drift Auditor",
    summary:
      "Version your Blinkit, Zepto, Instamart, and Minutes vendor rate cards by effective date and catch silent take-rate, handling, and promo co-op overcharges.",
    icon: FileText,
    capabilities: [
      "Effective-dated rate slabs (effectiveFrom / effectiveTo) with overlap prevention",
      "Evaluates historical POs against the exact contract active on transaction date",
      "Surfaces clause-level rupee variances ready for debit-reversal claims",
    ],
    metricLabel: "Historical Lookups",
    metricValue: "Deterministic",
    href: "/product/deductions",
  },
  {
    id: "claims",
    category: "governance",
    badge: "RECOVERY OS · 03",
    title: "Claims Recovery & SHA-256 Proof Vault",
    summary:
      "Move disputes through a strict Maker-Checker state machine with 1-click SHA-256 Proof Pack ZIPs, .EML claim drafts, and duplicate RTV blocking.",
    icon: FileArchive,
    capabilities: [
      "Strict lifecycle: Created → Approved → Submitted → Accepted → Bank Verified",
      "Bundles Tax Invoice, signed POD, FEFO QC log, and Debit Note into 1 ZIP",
      "Maker-Checker approval lock + <24h marketplace claim SLA timers",
    ],
    metricLabel: "Evidence Integrity",
    metricValue: "SHA-256 Hashed",
    href: "/product/claims",
  },
  {
    id: "tax",
    category: "tax",
    badge: "CA SUPER-MOAT · 04",
    title: "Statutory Tax Tie-Out & ERP Close",
    summary:
      "Automate monthly books-vs-portal reconciliation for GSTR-2B, GSTR-8, and Form 26AS—then export 0-paise balanced TallyPrime XML and Zoho Books journals.",
    icon: ReceiptText,
    capabilities: [
      "18% ITC (GSTR-2B), 0.5% Sec 52 TCS (GSTR-8) & 0.1% 194-O TDS (26AS)",
      "Detects IGST vs. CGST+SGST head mismatches & blocks cross-period duplicate ITC",
      "5-sheet Excel CA Audit Workbook with Founder/CA statutory period locking",
    ],
    metricLabel: "ERP Readiness",
    metricValue: "Tally & Zoho",
    href: "/integrations",
  },
  {
    id: "profitability",
    category: "supply",
    badge: "CFO MARGIN · 05",
    title: "True SKU P&L & Ad-Waste Circuit Breaker",
    summary:
      "Compute reproducible SKU-level contribution margin after commissions, ads, leakage, and COGS—while halting ad spend on out-of-stock dark stores.",
    icon: BarChart3,
    capabilities: [
      "Full waterfall: Gross Sales → Fees → Ads → GRN/RTV Leakage → Landed COGS",
      "Breakeven ACOS & minimum ROAS guardrails per SKU and channel",
      "Dark-store DOH & pin-code OOS alerts trigger instant ad-pause actions",
    ],
    metricLabel: "COGS Protection",
    metricValue: "Server-Masked",
    href: "/margins",
  },
  {
    id: "supply",
    category: "supply",
    badge: "SUPPLY GATE · 06",
    title: "Pre-Dispatch FEFO Gate, Dock QC & DRR",
    summary:
      "Prevent expiry gate-rejections and short-receipt penalties before cartons leave your mother warehouse with atomic FEFO lot locks and Dock QC checklists.",
    icon: PackageCheck,
    capabilities: [
      "60–75% Pre-Dispatch Shelf-Life Gate with concurrency-safe FEFO allocation",
      "Dock QC verification for EAN-13 barcodes, FSSAI license & MRP stickers",
      "14-day DRR replenishment planner with hub-wise warehouse pick-list CSVs",
    ],
    metricLabel: "Dispatch Gate",
    metricValue: "60–75% Life",
    href: "/supply",
  },
];

export default function ProductsExperience() {
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>("all");

  const visibleModules =
    selectedCategory === "all"
      ? MODULES
      : MODULES.filter((m) => m.category === selectedCategory);

  return (
    <div className="bg-[#050B0F] text-white">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08] pt-16 pb-18 sm:pt-24 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_0%,rgba(16,185,129,0.20),transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_65%_at_50%_20%,#000_50%,transparent_100%)] bg-[size:54px_54px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#34D399] uppercase">
              <span className="size-1.5 rounded-full bg-[#34D399]" />
              THE PULSESHELF PRODUCT SUITE
            </span>

            <h1 className="font-display mt-5 text-4xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              From shelf visibility{" "}
              <em
                style={{ fontFamily: "var(--editorial)" }}
                className="font-normal italic text-[#34D399]"
              >
                to settlement.
              </em>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Track stockouts, search rank, competitor discounts and campaign returns. Connect those decisions to orders, margins and reconciliation.
            </p>

            <Link href="/#growth-preview" className="mt-5 inline-block text-emerald-300 underline">Explore growth intelligence</Link>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/demo"
                className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-lg shadow-emerald-500/25 transition-all hover:bg-[#34D399]"
              >
                <span>Book a Product Walkthrough</span>
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.08]"
              >
                Compare INR Plans
              </Link>
            </div>
          </div>

          {/* Interactive Category Filter */}
          <div
            role="tablist"
            aria-label="Filter product modules"
            className="mt-12 flex flex-wrap items-center justify-center gap-2"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "border-[#10B981] bg-[#10B981] text-[#041210] shadow-sm"
                      : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-emerald-500/40 hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Product Module Grid */}
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.id}
                  className="group flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#0B151C]/90 p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/45 hover:shadow-[0_20px_60px_-20px_rgba(16,185,129,0.28)] sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex size-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#34D399]">
                        <Icon size={20} />
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-bold text-[#34D399]">
                        {mod.badge}
                      </span>
                    </div>

                    <h2 className="font-display mt-5 text-xl font-bold text-white">
                      {mod.title}
                    </h2>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {mod.summary}
                    </p>

                    <ul className="mt-5 space-y-2">
                      {mod.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-200"
                        >
                          <CheckCircle2
                            size={14}
                            className="mt-0.5 shrink-0 text-[#34D399]"
                          />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                    <div>
                      <p className="font-mono text-[10px] text-slate-400 uppercase">
                        {mod.metricLabel}
                      </p>
                      <p className="font-mono text-xs font-bold text-[#34D399]">
                        {mod.metricValue}
                      </p>
                    </div>
                    <Link
                      href={mod.href}
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold text-white transition-colors hover:text-[#34D399]"
                    >
                      <span>Explore</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Shared Enterprise Spine Strip */}
      <section className="border-b border-white/[0.08] bg-[#071117] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Integer-Paisa Double-Entry Core",
                desc: "Every module posts immutable debit/credit allocations with hard Dr == Cr balance checks before ERP export.",
              },
              {
                icon: Lock,
                title: "4-Role RBAC & Server-Side COGS Masking",
                desc: "Founders, CAs, warehouse ops, and external agencies collaborate in one workspace without exposing confidential COGS.",
              },
              {
                icon: FileArchive,
                title: "SHA-256 Vault & Hash-Chained Audit Log",
                desc: "Every uploaded CSV, XLSX, PDF, and POD scan is magic-byte validated, checksummed, and traceable across every claim.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#0B151C]/80 p-6"
                >
                  <span className="inline-flex size-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#34D399]">
                    <Icon size={18} />
                  </span>
                  <h3 className="font-display mt-4 text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
