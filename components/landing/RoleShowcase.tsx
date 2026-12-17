"use client";

import { useState, type ComponentType } from "react";
import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  PackageCheck,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

type PersonaId = "founders" | "cas" | "ops";

interface PersonaSpec {
  id: PersonaId;
  tabLabel: string;
  roleBadge: string;
  title: string;
  summary: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  highlights: readonly string[];
  previewTitle: string;
  cogsState: "VISIBLE" | "MASKED";
  rows: readonly {
    col1: string;
    col2: string;
    col3: string;
    status: string;
  }[];
}

const PERSONAS: readonly PersonaSpec[] = [
  {
    id: "founders",
    tabLabel: "D2C Founders & CFOs",
    roleBadge: "ROLE: FOUNDER / CFO · FULL P&L ACCESS",
    title: "True SKU-level contribution margin and bank-verified cash recovery.",
    summary:
      "See exact net contribution after platform commissions, sponsored ads, unresolved GRN/RTV deductions, and landed COGS—with monthly period locks so historical board reports stay reproducible.",
    icon: Building2,
    highlights: [
      "SKU-by-SKU contribution waterfall with calculation fingerprints",
      "Separates marketplace 'Claim Approved' promises from bank-verified UTR cash",
      "Maker-Checker approval authority over write-offs and rate-card tolerances",
    ],
    previewTitle: "Founder Executive Ledger · Full Unit Economics",
    cogsState: "VISIBLE",
    rows: [
      {
        col1: "NP-BAR-PRO60 · Protein Bar 60g",
        col2: "COGS: ₹145.00",
        col3: "Net Margin: 43.0% (₹8,34,500)",
        status: "Healthy ACOS",
      },
      {
        col1: "NP-MAT-TIN50 · Matcha Tin 50g",
        col2: "COGS: ₹620.00",
        col3: "Net Margin: 31.4% (₹4,12,800)",
        status: "UTR Verified",
      },
      {
        col1: "NP-CB-250ML · Cold Brew 250ml",
        col2: "COGS: ₹88.00",
        col3: "Net Margin: 38.2% (₹5,68,400)",
        status: "Period Locked",
      },
    ],
  },
  {
    id: "cas",
    tabLabel: "CAs & Reconciliation Agencies",
    roleBadge: "ROLE: CHARTERED ACCOUNTANT · MULTI-BRAND PORTFOLIO HQ",
    title: "Close 1-to-20 client brand books with statutory GST & TDS tie-outs.",
    summary:
      "Switch across client workspaces from one portfolio cockpit, reconcile GSTR-2B (18% ITC), GSTR-8 (Sec 52 TCS), and Form 26AS (194-O TDS), and export balanced TallyPrime XML or 5-sheet Excel audit workbooks.",
    icon: BriefcaseBusiness,
    highlights: [
      "1-to-20 multi-brand portfolio switcher with consolidated claim aging",
      "IGST vs. CGST+SGST head-mismatch detection and cross-period duplicate ITC block",
      "Optional per-brand COGS masking when collaborating with external growth agencies",
    ],
    previewTitle: "CA Portfolio Cockpit · Statutory & Tally Close",
    cogsState: "VISIBLE",
    rows: [
      {
        col1: "Brand 01 · NutriPulse Foods",
        col2: "GSTR-2B / 8: Matched",
        col3: "Recoverable: ₹4,82,910",
        status: "Tally XML Ready",
      },
      {
        col1: "Brand 02 · VedaGlow Botanicals",
        col2: "26AS 194-O: ₹14.2k Gap",
        col3: "Recoverable: ₹2,19,400",
        status: "5-Sheet .XLSX",
      },
      {
        col1: "Brand 03 · Urban Crumb Bakery",
        col2: "All Heads Reconciled",
        col3: "Recoverable: ₹1,64,000",
        status: "FY26-Q3 Locked",
      },
    ],
  },
  {
    id: "ops",
    tabLabel: "Supply, Warehouse & Growth Ops",
    roleBadge: "ROLE: OPS / AGENCY BUYER · SERVER-SIDE COGS MASKED",
    title: "Execute PO dispatches, FEFO gates, and ad-pause alerts—with zero COGS exposure.",
    summary:
      "Empower warehouse and growth teams to verify 60–75% shelf-life gates, run Dock QC checks, upload signed PODs, and pause ads on OOS dark stores while confidential product costs remain stripped on the server.",
    icon: PackageCheck,
    highlights: [
      "Server-side interceptor strips COGS, factory cost, and net margin from API responses",
      "FEFO batch allocation lock prevents double-allocating expiring warehouse lots",
      "Dark-store DOH & pin-code OOS alerts protect daily marketplace ad budgets",
    ],
    previewTitle: "Ops & Agency Workspace · Server-Side COGS Masking Active",
    cogsState: "MASKED",
    rows: [
      {
        col1: "NP-BAR-PRO60 · MRP ₹450",
        col2: "COGS: Restricted",
        col3: "Lot 76% Life · 1,200/1,200 Fill",
        status: "ASN PDF Ready",
      },
      {
        col1: "NP-MAT-TIN50 · MRP ₹1,299",
        col2: "COGS: Restricted",
        col3: "POD Attached · CLM-BL-4419",
        status: "Proof ZIP Sent",
      },
      {
        col1: "NP-CB-250ML · MRP ₹249",
        col2: "COGS: Restricted",
        col3: "Hub BL-MUM-09 OOS · ROAS 4.2x",
        status: "Ad Pause Alert",
      },
    ],
  },
];

export default function RoleShowcase() {
  const [activeId, setActiveId] = useState<PersonaId>("founders");
  const active = PERSONAS.find((p) => p.id === activeId) ?? PERSONAS[0];
  const isMasked = active.cogsState === "MASKED";

  return (
    <section
      id="roles"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_75%_20%,rgba(16,185,129,0.11),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Role-Isolated Workspaces"
            title="One workspace for Founders, CAs"
            highlight="& Ops—with zero data leaks."
            description="Coordinate SKU replenishment, hub disputes, statutory GST tie-outs, and agency reporting under one tenant while enforcing server-side COGS masking per seat."
          />
        </ScrollReveal>

        {/* 3-Persona Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Workspace roles"
          className="mt-12 grid gap-3 sm:grid-cols-3"
        >
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            const selected = p.id === activeId;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(p.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                  selected
                    ? "border-emerald-500/60 bg-[#0B151C] shadow-lg ring-1 ring-emerald-500/30"
                    : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.06]"
                }`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? "bg-[#10B981] text-[#041210]"
                      : "bg-white/[0.06] text-slate-300"
                  }`}
                >
                  <Icon size={19} />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-white">
                    {p.tabLabel}
                  </p>
                  <p className="font-mono text-[10px] font-semibold text-[#34D399]">
                    {p.cogsState === "MASKED"
                      ? "COGS Stripped Server-Side"
                      : "Full Statutory & Margin View"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Persona Content & Live RBAC Preview */}
        <div
          key={active.id}
          className="animate-panel-in mt-8 grid items-center gap-8 rounded-3xl border border-white/[0.08] bg-[#0B151C]/95 p-6 shadow-2xl sm:p-8 lg:grid-cols-12 lg:p-10"
        >
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] font-bold text-[#34D399]">
              {active.roleBadge}
            </span>
            <h3 className="font-display mt-4 text-2xl font-bold tracking-[-0.025em] text-white">
              {active.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {active.summary}
            </p>
            <ul className="mt-6 space-y-2.5">
              {active.highlights.map((h) => (
                <li
                  key={h}
                  className="flex items-start gap-2.5 text-sm text-slate-200"
                >
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0 text-[#34D399]"
                  />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#060E13]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-3 sm:px-5">
                <span className="font-mono text-xs font-bold text-white">
                  {active.previewTitle}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveId(isMasked ? "founders" : "ops")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-200 transition-colors hover:border-emerald-400/50 hover:text-[#34D399]"
                  >
                    {isMasked ? <Eye size={11} /> : <EyeOff size={11} />}
                    <span>
                      {isMasked ? "Preview Founder View" : "Simulate Ops Masking"}
                    </span>
                  </button>
                  {isMasked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      <Lock size={11} /> CogsMaskingInterceptor: ACTIVE
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#34D399]">
                      Unmasked Financial Seat
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-white/[0.07] p-4 sm:p-5">
                {active.rows.map((row) => (
                  <div
                    key={row.col1}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {row.col1}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                        {row.col3}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums ${
                          isMasked
                            ? "border border-amber-500/30 bg-amber-500/15 text-amber-300"
                            : "border border-white/10 bg-white/[0.04] text-white"
                        }`}
                      >
                        {isMasked && <Lock size={10} />}
                        {row.col2}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#34D399]">
                        {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
