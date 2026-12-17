import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Handshake,
  Layers,
  ShieldCheck,
} from "lucide-react";

interface ServiceOffering {
  number: string;
  tag: string;
  title: string;
  summary: string;
  turnaround: string;
  idealFor: string;
  deliverables: readonly string[];
  icon: typeof ClipboardCheck;
}

const SERVICES: readonly ServiceOffering[] = [
  {
    number: "01",
    tag: "HISTORICAL AUDIT",
    title: "90-Day Leakage & Deduction Audit",
    summary:
      "Send us 3 months of Blinkit, Zepto, Swiggy Instamart, and Flipkart Minutes POs, GRNs, debit notes, and settlement sheets. Our FinOps specialists normalize your archive and surface every reviewable shortfall.",
    turnaround: "5 Business Days",
    idealFor: "D2C Founders & CFOs evaluating PulseShelf",
    deliverables: [
      "Full 3-way PO ↔ GRN ↔ Payout discrepancy register in integer paise",
      "Duplicate RTV debit-note & take-rate drift breakdown by SKU and hub",
      "Ready-to-dispatch SHA-256 Proof Pack ZIPs for open claim windows",
      "Live CFO walkthrough comparing portal approvals vs. bank UTR receipts",
    ],
    icon: ClipboardCheck,
  },
  {
    number: "02",
    tag: "WHITE-GLOVE ONBOARDING",
    title: "Commercial Rate-Card & SKU Master Setup",
    summary:
      "We digitize your signed vendor commercial agreements into effective-dated slabs, map platform FSN/item codes to internal SKUs, and separate Outright PO from SOR consignment tracks.",
    turnaround: "72 Hours",
    idealFor: "Ops & Finance teams migrating off spreadsheets",
    deliverables: [
      "Effective-dated commission, promo co-op & logistics rate-card encoding",
      "HSN, GST slab (5%/12%/18%), MRP & shelf-life threshold catalog setup",
      "Email auto-forwarder (@ingest) & Gmail/Outlook OAuth sync configuration",
      "FEFO warehouse lot & Dock QC template readiness for dispatch teams",
    ],
    icon: Layers,
  },
  {
    number: "03",
    tag: "STATUTORY & ERP CLOSE",
    title: "CA Tax Tie-Out & TallyPrime / Zoho Integration",
    summary:
      "Hands-on collaboration with your internal finance team or external Chartered Accountant to map GST ledgers, Section 52 TCS, Section 194-O TDS, and Claims Suspense accounts.",
    turnaround: "1 Week",
    idealFor: "Chartered Accountants & Financial Controllers",
    deliverables: [
      "TallyPrime XML ledger-head mapping with hard Dr == Cr verification",
      "Zoho Books OAuth journal push & multi-slab GST voucher testing",
      "GSTR-2B (18% ITC), GSTR-8 & Form 26AS opening-period reconciliation",
      "Statutory period-lock governance & 5-sheet Excel Audit Workbook sign-off",
    ],
    icon: FileSpreadsheet,
  },
  {
    number: "04",
    tag: "PORTFOLIO ROLLOUT",
    title: "Multi-Brand Agency & CA Practice Deployment",
    summary:
      "Structured rollout for CA firms, Q-comm agencies, and house-of-brands managing 1-to-20 client workspaces with strict per-seat COGS isolation and white-label reporting.",
    turnaround: "Custom SLA",
    idealFor: "CA Firms, Agencies & Multi-Brand Roll-Ups",
    deliverables: [
      "1-to-20 isolated tenant workspaces under one Portfolio HQ switcher",
      "4-role RBAC & server-side COGS masking verification for agency buyers",
      "White-label monthly client leakage & recovery PDF report templates",
      "Dedicated onboarding sessions for analysts, warehouse leads & KAMs",
    ],
    icon: BriefcaseBusiness,
  },
];

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Source Archive & Agreement Intake",
    detail:
      "Share your recent portal settlement sheets, bank NEFT statements, and vendor rate cards inside your encrypted SHA-256 workspace vault.",
  },
  {
    step: "02",
    title: "Normalization & Variance Audit",
    detail:
      "Our FinOps team maps SKUs, configures effective-dated contract slabs, runs 3-way and statutory tie-outs, and compiles SHA-256 Proof Pack ZIPs.",
  },
  {
    step: "03",
    title: "Go-Live, ERP Sync & Team Handover",
    detail:
      "Your CFO, CA, and warehouse ops teams take over a clean, reconciled workspace with automated email ingestion, Tally/Zoho exports, and live SLA alerts.",
  },
] as const;

export default function ServicesExperience() {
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
              ADVISORY &amp; WHITE-GLOVE IMPLEMENTATION
            </span>

            <h1 className="font-display mt-5 text-4xl font-extrabold tracking-[-0.035em] text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Hands-on FinOps &amp; catalog onboarding for{" "}
              <em
                style={{ fontFamily: "var(--editorial)" }}
                className="font-normal italic text-[#34D399]"
              >
                scaling brands.
              </em>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Software works fastest when historical chaos is cleared first. Our
              implementation team maps your SKUs, reconciles 90 days of POs
              &amp; debit notes, and configures TallyPrime or Zoho without
              touching your ERP.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/demo"
                className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-lg shadow-emerald-500/25 transition-all hover:bg-[#34D399]"
              >
                <span>Request a 90-Day Audit</span>
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.08]"
              >
                View Plans &amp; Pricing
              </Link>
            </div>
          </div>

          {/* 4 Flagship Services Grid */}
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <article
                  key={svc.number}
                  className="group flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#0B151C]/90 p-7 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/45 hover:shadow-[0_20px_60px_-20px_rgba(16,185,129,0.28)] sm:p-8"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex size-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#34D399]">
                        <Icon size={20} />
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-bold text-[#34D399]">
                        {svc.number} · {svc.tag}
                      </span>
                    </div>

                    <h2 className="font-display mt-5 text-2xl font-bold text-white">
                      {svc.title}
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                      {svc.summary}
                    </p>

                    <ul className="mt-6 space-y-2.5">
                      {svc.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm"
                        >
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-[#34D399]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                    <div className="flex items-center gap-4 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1.5 text-[#34D399]">
                        <Clock size={12} /> {svc.turnaround}
                      </span>
                      <span className="text-slate-400">· {svc.idealFor}</span>
                    </div>
                    <Link
                      href="/demo"
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold text-white transition-colors hover:text-[#34D399]"
                    >
                      <span>Scope Now</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-Step Engagement Process */}
      <section className="border-b border-white/[0.08] bg-[#071117] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
              HOW WE DELIVER
            </span>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              From messy portal CSVs to a locked ledger in days.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-white/[0.08] bg-[#0B151C]/90 p-6 sm:p-7"
              >
                <span className="font-mono text-2xl font-extrabold text-[#34D399]">
                  {item.step}
                </span>
                <h3 className="font-display mt-3 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Partner Strip */}
          <div className="mt-12 grid gap-4 rounded-3xl border border-emerald-500/25 bg-[#091319] p-6 sm:grid-cols-3 sm:p-8">
            <div className="flex items-start gap-3">
              <Building2 size={20} className="mt-0.5 shrink-0 text-[#34D399]" />
              <div>
                <p className="font-display text-sm font-bold text-white">
                  D2C Brands &amp; CFOs
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Zero ERP migration—keep EasyEcom, Unicommerce, Tally, or Zoho.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Handshake size={20} className="mt-0.5 shrink-0 text-[#34D399]" />
              <div>
                <p className="font-display text-sm font-bold text-white">
                  CA Firms &amp; Agencies
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Manage up to 20 client workspaces with strict RBAC isolation.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#34D399]" />
              <div>
                <p className="font-display text-sm font-bold text-white">
                  Full Data Ownership
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  SHA-256 vaulted files with atomic DPDP export &amp; purge.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
