"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Minus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type BillingCycle = "monthly" | "annual";

interface PlanTier {
  id: "growth" | "scale" | "agency";
  name: string;
  tagline: string;
  badge?: string;
  popular?: boolean;
  monthlyInr: number;
  annualMonthlyInr: number;
  limits: readonly string[];
  features: readonly string[];
  ctaLabel: string;
  ctaHref: string;
}

interface ComparisonCategory {
  category: string;
  rows: readonly {
    label: string;
    growth: string | boolean;
    scale: string | boolean;
    agency: string | boolean;
  }[];
}

interface FaqItem {
  q: string;
  a: string;
}

const PLANS: readonly PlanTier[] = [
  {
    id: "growth",
    name: "Growth",
    tagline:
      "Track product availability, search visibility and campaign returns across your marketplaces.",
    monthlyInr: 14_999,
    annualMonthlyInr: 11_999,
    limits: ["1 Brand Workspace", "Up to 100 SKUs", "3 Team Seats"],
    features: [
      "PIN and dark-store availability monitoring",
      "Keyword rank, shelf share and competitor prices",
      "Ad ROAS recommendations and Monday growth briefs",
      "Dual-Track Outright PO & SOR Consignment reconciliation",
      "Integer-paisa permanent allocation ledger (Dr == Cr)",
      "1-click SHA-256 Proof Pack ZIPs & .EML claim drafts",
      "Duplicate RTV debit-note detection & SLA alerts",
      "Email Auto-Forwarder (@ingest) + CSV/XLSX/PDF vault",
      "Standard TallyPrime & Zoho CSV export",
    ],
    ctaLabel: "Start 14-Day Free Pilot",
    ctaHref: "/signup?plan=growth",
  },
  {
    id: "scale",
    name: "Scale",
    tagline:
      "Plan replenishment across a larger catalogue and connect growth decisions to SKU margins.",
    badge: "MOST POPULAR",
    popular: true,
    monthlyInr: 24_999,
    annualMonthlyInr: 19_999,
    limits: ["1 Brand Workspace", "Up to 500 SKUs", "10 Team Seats"],
    features: [
      "Everything in Growth, plus:",
      "Bank NEFT/RTGS UTR auto-matcher (Accepted ≠ Received)",
      "Effective-dated commercial agreement & rate-card drift auditor",
      "GSTR-2B (18% ITC), GSTR-8 (Sec 52 TCS) & Form 26AS (194-O)",
      "5-sheet Excel CA Audit Workbook + period locking",
      "0-paise balanced TallyPrime XML & Zoho Books OAuth push",
      "True SKU P&L waterfall, breakeven ACOS & OOS ad-waste breaker",
      "FEFO shelf-life gate (60–75%), Dock QC & 14-day DRR pick-lists",
    ],
    ctaLabel: "Start 14-Day Free Pilot",
    ctaHref: "/signup?plan=scale",
  },
  {
    id: "agency",
    name: "Agency & CA Partner",
    tagline:
      "Built for Chartered Accountant practices, Q-comm agencies, and multi-brand house-of-brands.",
    badge: "1–20 BRANDS",
    monthlyInr: 39_999,
    annualMonthlyInr: 31_999,
    limits: ["Up to 20 Brand Workspaces", "Up to 2,500 SKUs", "Unlimited Seats"],
    features: [
      "Everything in Scale, plus:",
      "Consolidated 1-to-20 Multi-Brand Portfolio HQ cockpit",
      "Strict server-side COGS masking for ops & agency buyer seats",
      "Cross-brand claims aging, UTR recovery & tax close tracker",
      "White-label client monthly leakage & CFO board PDF reports",
      "Maker-Checker approval workflows & hash-chained audit logs",
      "Dedicated WhatsApp/Slack escalation routing & priority onboarding",
    ],
    ctaLabel: "Book Agency Walkthrough",
    ctaHref: "/demo?plan=agency",
  },
];

const COMPARISON_MATRIX: readonly ComparisonCategory[] = [
  {
    category:"Growth intelligence",
    rows:["PIN availability and stockouts","Share of shelf and search rank","Competitor price monitoring","Ad ROAS and action sheets"].map(label=>({label,growth:true,scale:true,agency:true})),
  },{
    category: "Reconciliation, Claims & Bank Cash Proof",
    rows: [
      {
        label: "Brand Workspaces Included",
        growth: "1 Brand",
        scale: "1",
        agency: "Up to 20",
      },
      {
        label: "Active SKU Catalog Limit",
        growth: "100 SKUs",
        scale: "500 SKUs",
        agency: "2,500 SKUs",
      },
      {
        label: "Outright PO + SOR Consignment Dual-Track Ledger",
        growth: true,
        scale: true,
        agency: true,
      },
      {
        label: "1-Click SHA-256 Proof Pack ZIPs & .EML Drafts",
        growth: true,
        scale: true,
        agency: true,
      },
      {
        label: "Bank NEFT/RTGS UTR Auto-Matcher (HDFC / ICICI / Axis)",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "Effective-Dated Commercial Agreement & Rate-Card Auditor",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "Maker-Checker Claim Write-Off & Approval Controls",
        growth: false,
        scale: true,
        agency: true,
      },
    ],
  },
  {
    category: "CA Statutory Tax & ERP Close",
    rows: [
      {
        label: "GSTR-2B (18% ITC), GSTR-8 (Sec 52 TCS) & Form 26AS (194-O)",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "IGST vs. CGST+SGST Head-Mismatch & Duplicate ITC Block",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "5-Sheet Excel CA Audit Workbook & Statutory Period Lock",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "0-Paise Balanced TallyPrime XML & Zoho Books Push",
        growth: "CSV Only",
        scale: true,
        agency: true,
      },
    ],
  },
  {
    category: "Profitability, Supply Ops & Ad-Waste",
    rows: [
      {
        label: "True SKU Net Margin Waterfall & Breakeven ACOS Guard",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "Dark-Store OOS Ad-Waste Circuit Breaker & Pin-Code Telemetry",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "60–75% Pre-Dispatch FEFO Shelf-Life Gate & Dock QC",
        growth: false,
        scale: true,
        agency: true,
      },
      {
        label: "14-Day DRR Replenishment & Warehouse Pick-List CSV",
        growth: false,
        scale: true,
        agency: true,
      },
    ],
  },
  {
    category: "Governance, Security & Multi-Brand Control",
    rows: [
      {
        label: "4-Role RBAC with Server-Side COGS Masking Interceptor",
        growth: true,
        scale: true,
        agency: true,
      },
      {
        label: "Hash-Chained Append-Only Audit Log & Instant JWT Revocation",
        growth: true,
        scale: true,
        agency: true,
      },
      {
        label: "1-to-20 Brand Portfolio Switcher & White-Label Client PDFs",
        growth: false,
        scale: false,
        agency: true,
      },
      {
        label: "Atomic DPDP Workspace Export & Purge Receipt",
        growth: true,
        scale: true,
        agency: true,
      },
    ],
  },
];

const PRICING_FAQS: readonly FaqItem[] = [
  {
    q: "What is included in the 14-day free pilot?",
    a: "You get full access to your selected tier—upload one month of Blinkit, Zepto, Swiggy Instamart, or Flipkart Minutes POs, GRNs, debit notes, and payouts to audit variances, generate SHA-256 Proof Pack ZIPs, and review TallyPrime XML outputs before committing. No credit card is required to start.",
  },
  {
    q: "How does GST billing and Input Tax Credit (ITC) work?",
    a: "All listed prices are in Indian Rupees (INR) exclusive of 18% GST. Every invoice carries our registered GSTIN and HSN/SAC code so Indian businesses and CA firms can claim 100% Input Tax Credit on their GSTR-2B.",
  },
  {
    q: "How does annual billing work and how much do we save?",
    a: "Annual plans are billed upfront for 12 months at a 20% discount compared to monthly billing—saving ₹36,000/yr on Growth, ₹60,000/yr on Scale, and ₹96,000/yr on Agency & CA Partner. We support Razorpay Autopay, UPI, corporate cards, and NEFT/RTGS invoicing for annual contracts.",
  },
  {
    q: "Do we need to replace EasyEcom, Unicommerce, Tally, or Zoho Books?",
    a: "No. PulseShelf sits cleanly on top of your existing warehouse and accounting stack. Keep your current OMS/WMS and accounting software—PulseShelf ingests portal sheets, PDFs, and bank statements and exports balanced TallyPrime XML and Zoho Books entries.",
  },
  {
    q: "Can our external growth agency or warehouse ops team use PulseShelf without seeing our COGS?",
    a: "Yes. Every plan includes 4-role RBAC backed by our server-side CogsMaskingInterceptor. Users assigned the ops or agency_buyer role never receive COGS, landed cost, or net margin keys in API responses, tables, or exports.",
  },
  {
    q: "What happens to our files if we cancel?",
    a: "You retain full ownership of all uploaded documents, proof packs, and accounting exports. Founders can export full workspace records and trigger an atomic DPDP workspace purge with a verifiable purge receipt at any time.",
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function MatrixCell({ value }: { value: string | boolean }) {
  if (typeof value === "string") {
    return (
      <span className="font-mono text-xs font-semibold text-white">
        {value}
      </span>
    );
  }
  if (value) {
    return (
      <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500/20 text-[#34D399]">
        <Check size={12} strokeWidth={3} />
      </span>
    );
  }
  return <Minus size={14} className="mx-auto text-slate-600" />;
}

export default function PricingExperience() {
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div className="bg-[#050B0F] text-white">
      {/* 1. Pricing Hero & Monthly/Annual Toggle */}
      <section className="relative overflow-hidden border-b border-white/[0.08] pt-16 pb-20 sm:pt-24 sm:pb-24">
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
              TRANSPARENT INR PRICING · ZERO ERP LOCK-IN
            </span>

            <h1 className="font-display mt-5 text-4xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Plans for every stage of{" "}
              <em
                style={{ fontFamily: "var(--editorial)" }}
                className="font-normal italic text-[#34D399]"
              >
                brand growth.
              </em>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Compare plans by catalogue size and team needs. Start with stock availability, search rank and advertising, then track orders through to settlement.
            </p>

            {/* Monthly / Annual Segmented Switch */}
            <div className="mt-8 inline-flex flex-col items-center gap-3">
              <div
                role="group"
                aria-label="Billing cycle"
                className="inline-flex items-center rounded-full border border-white/10 bg-[#0B151C] p-1"
              >
                <button
                  type="button"
                  aria-pressed={cycle === "monthly"}
                  onClick={() => setCycle("monthly")}
                  className={`cursor-pointer rounded-full px-5 py-2 text-xs font-bold transition-all ${
                    cycle === "monthly"
                      ? "bg-white text-[#050B0F] shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={cycle === "annual"}
                  onClick={() => setCycle("annual")}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-all ${
                    cycle === "annual"
                      ? "bg-[#10B981] text-[#041210] shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <span>Annual</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                      cycle === "annual"
                        ? "bg-[#041210]/15 text-[#041210]"
                        : "bg-emerald-500/20 text-[#34D399]"
                    }`}
                  >
                    SAVE 20%
                  </span>
                </button>
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                All prices exclude 18% GST · 100% GST Input Tax Credit (ITC)
                eligible
              </p>
            </div>
          </div>

          {/* 2. 3-Column Pricing Cards */}
          <div className="mt-14 grid gap-6 lg:grid-cols-3 lg:items-stretch">
            {PLANS.map((plan) => {
              const displayPrice =
                cycle === "annual" ? plan.annualMonthlyInr : plan.monthlyInr;
              const annualTotal = plan.annualMonthlyInr * 12;
              const annualSavings =
                (plan.monthlyInr - plan.annualMonthlyInr) * 12;

              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border p-7 transition-all duration-300 sm:p-8 ${
                    plan.popular
                      ? "border-emerald-500/55 bg-[#0A171E] shadow-[0_30px_90px_-20px_rgba(16,185,129,0.32)] ring-1 ring-emerald-500/25"
                      : "border-white/[0.08] bg-[#0B151C]/90 hover:border-white/20"
                  }`}
                >
                  {plan.popular && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399] to-transparent"
                    />
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl font-bold text-white">
                        {plan.name}
                      </h2>
                      {plan.badge && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                            plan.popular
                              ? "bg-[#10B981] text-[#041210]"
                              : "border border-emerald-500/30 bg-emerald-500/15 text-[#34D399]"
                          }`}
                        >
                          {plan.popular && <Sparkles size={10} />}
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {plan.tagline}
                    </p>

                    {/* Price Block */}
                    <div className="mt-6 border-y border-white/[0.08] py-5">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-4xl font-extrabold tracking-tight text-white tabular-nums">
                          {formatInr(displayPrice)}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          / month
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-[11px] text-[#34D399] tabular-nums">
                        {cycle === "annual"
                          ? `Billed ${formatInr(annualTotal)}/yr · Save ${formatInr(annualSavings)}/yr`
                          : "Billed monthly · Switch to annual to save 20%"}
                      </p>
                    </div>

                    {/* Plan Capacity Pills */}
                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {plan.limits.map((lim) => (
                        <span
                          key={lim}
                          className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200"
                        >
                          {lim}
                        </span>
                      ))}
                    </div>

                    {/* Feature List */}
                    <ul className="mt-6 space-y-2.5">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200"
                        >
                          <Check
                            size={15}
                            className="mt-0.5 shrink-0 text-[#34D399]"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2">
                    <Link
                      href={`${plan.ctaHref}&billing=${cycle}`}
                      className={`btn-sheen group flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold transition-all ${
                        plan.popular
                          ? "bg-[#10B981] text-[#041210] shadow-lg shadow-emerald-500/25 hover:bg-[#34D399]"
                          : "border border-white/15 bg-white/[0.05] text-white hover:border-emerald-400/50 hover:bg-white/[0.1]"
                      }`}
                    >
                      <span>{plan.ctaLabel}</span>
                      <ArrowRight
                        size={15}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. Enterprise / >20 Brands Horizontal Band */}
          <div className="mt-8 flex flex-col items-start justify-between gap-6 rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-[#0B151C] via-[#0A181F] to-[#0B151C] p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-[#34D399]">
                <Building2 size={22} />
              </span>
              <div>
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                  ENTERPRISE &amp; HOUSE OF BRANDS (20+ WORKSPACES)
                </span>
                <h3 className="font-display mt-1 text-xl font-bold text-white">
                  Custom infrastructure, dedicated CA onboarding &amp; ERP
                  connectors.
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Dedicated Cloudflare R2 vault buckets, custom SAP/NetSuite
                  export templates, annual NEFT/PO invoicing, and priority SLA
                  support.
                </p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-6 py-3 text-sm font-bold text-[#34D399] transition-colors hover:bg-[#10B981] hover:text-[#041210]"
            >
              <span>Talk to Enterprise Sales</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Full Feature Comparison Matrix */}
      <section className="border-b border-white/[0.08] bg-[#071117] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
              SIDE-BY-SIDE COMPARISON
            </span>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Compare growth and finance tools.
            </h2>
            <p className="mt-3 text-sm text-slate-300 sm:text-base">
              No hidden per-claim commissions or surprise seat surcharges.
            </p>
          </div>

          <div className="mt-12 overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#0B151C]/90">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#060E13]">
                  <th className="w-[46%] px-6 py-4 font-mono text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Capability
                  </th>
                  <th className="px-4 py-4 text-center font-display text-sm font-bold text-white">
                    Growth
                  </th>
                  <th className="bg-emerald-500/[0.07] px-4 py-4 text-center font-display text-sm font-bold text-[#34D399]">
                    Scale
                  </th>
                  <th className="px-4 py-4 text-center font-display text-sm font-bold text-white">
                    Agency &amp; CA
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON_MATRIX.map((group) => (
                  <Fragment key={group.category}>
                    <tr className="bg-white/[0.025]">
                      <td
                        colSpan={4}
                        className="px-6 py-3 font-mono text-[11px] font-bold tracking-wider text-[#34D399] uppercase"
                      >
                        {group.category}
                      </td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr
                        key={row.label}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="px-6 py-3.5 text-xs font-medium text-slate-200 sm:text-sm">
                          {row.label}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <MatrixCell value={row.growth} />
                        </td>
                        <td className="bg-emerald-500/[0.04] px-4 py-3.5 text-center">
                          <MatrixCell value={row.scale} />
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <MatrixCell value={row.agency} />
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Procurement & CA Billing FAQ */}
      <section className="border-b border-white/[0.08] bg-[#050B0F] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-[#34D399] uppercase">
              <ShieldCheck size={12} /> Procurement &amp; Billing FAQ
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Common questions from CFOs &amp; CAs.
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {PRICING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-emerald-500/40 bg-[#0B151C]"
                      : "border-white/[0.08] bg-[#081117] hover:border-white/15"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-sm font-bold text-white sm:text-base">
                      {item.q}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-[#34D399] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] px-5 pt-3 pb-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
