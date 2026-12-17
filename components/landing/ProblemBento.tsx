import {
  AlertTriangle,
  FileWarning,
  GitCompareArrows,
  Unlink,
} from "lucide-react";
import AuroraField from "./AuroraField";
import CountUp from "./CountUp";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";
import SpotlightCard from "./SpotlightCard";

interface BleedCard {
  number: string;
  title: string;
  summary: string;
  icon: typeof AlertTriangle;
  metricBadge: string;
  snippetLeft: string;
  snippetRight: string;
  accent: "rose" | "amber" | "emerald";
}

const BLEED_CARDS: readonly BleedCard[] = [
  {
    number: "01",
    title: "Accepted ≠ Received",
    summary:
      "Marketplaces approve claims on seller portals that never hit your bank account unless every credit note is reconciled to a verified NEFT/RTGS UTR.",
    icon: AlertTriangle,
    metricBadge: "PORTAL APPROVED · ₹0 BANK CREDIT",
    snippetLeft: "Portal Ticket: Approved",
    snippetRight: "Bank Statement: Missing UTR",
    accent: "rose",
  },
  {
    number: "02",
    title: "Outright vs. SOR Blindspots",
    summary:
      "Mixing outright B2B PO short-receipts with dark-store Sale-or-Return consignment shrinkage in flat spreadsheets corrupts inventory and margin books.",
    icon: GitCompareArrows,
    metricBadge: "DUAL-TRACK LEDGER SEPARATION",
    snippetLeft: "Outright: PO ↔ GRN ↔ Invoice",
    snippetRight: "SOR: Opening + In − Sold − RTV",
    accent: "emerald",
  },
  {
    number: "03",
    title: "Silent Rate-Card Drift",
    summary:
      "Unchecked 1–2% commission hikes, festival promo co-op deductions, or OOS dark-store ad spend quietly erase SKU-level contribution margin.",
    icon: FileWarning,
    metricBadge: "CLAUSE §4.2 · +1.8% TAKE-RATE CREEP",
    snippetLeft: "Contracted Slab: 16.0%",
    snippetRight: "Settlement Deducted: 17.8%",
    accent: "amber",
  },
  {
    number: "04",
    title: "Supply-to-Finance Disconnect",
    summary:
      "Finance receives an expiry or shortage debit note 30 days later with zero link to the original signed POD, FEFO batch shelf-life, or dock QC check.",
    icon: Unlink,
    metricBadge: "30-DAY EVIDENCE GAP",
    snippetLeft: "Warehouse: Signed POD & 74% Life",
    snippetRight: "Finance Desk: Blind Debit Note",
    accent: "rose",
  },
];

const ACCENTS = {
  rose: {
    badge: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    dot: "bg-rose-400",
    halo: "from-rose-500/25",
  },
  amber: {
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
    halo: "from-amber-500/25",
  },
  emerald: {
    badge: "border-emerald-500/30 bg-emerald-500/10 text-[#34D399]",
    dot: "bg-[#34D399]",
    halo: "from-emerald-500/25",
  },
} as const;

export default function ProblemBento() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-28">
      <AuroraField className="opacity-70" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_35%,transparent_100%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="The Quick-Commerce Reality"
            title="Where scale outpaces"
            highlight="your spreadsheets."
            description="High-velocity dark-store replenishment generates thousands of SKU mappings, short purchase orders, FEFO rejections, debit notes, and delayed payouts every month—far beyond Excel VLOOKUPs."
          />
        </ScrollReveal>

        {/* Headline numbers */}
        <ScrollReveal delayMs={80}>
          <dl className="mx-auto mt-12 grid max-w-4xl grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] backdrop-blur-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { prefix: "1–", to: 2, suffix: "%", label: "commission creep that goes unchecked" },
              { prefix: "", to: 30, suffix: " days", label: "before finance sees the debit note" },
              { prefix: "", to: 4, suffix: "-way", label: "PO · GRN · note · UTR must tie out" },
            ].map((s) => (
              <div key={s.label} className="px-6 py-5 text-center">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <CountUp
                    to={s.to}
                    prefix={s.prefix}
                    suffix={s.suffix}
                    className="font-display ps-shimmer-text text-4xl font-extrabold tracking-tight"
                  />
                  <p className="mt-1 text-xs leading-snug text-slate-400">{s.label}</p>
                </dd>
              </div>
            ))}
          </dl>
        </ScrollReveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:gap-6">
          {BLEED_CARDS.map((card, idx) => {
            const Icon = card.icon;
            const a = ACCENTS[card.accent];

            return (
              <ScrollReveal key={card.number} delayMs={idx * 70}>
                <SpotlightCard className="group h-full overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B151C]/90 shadow-lg backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-20px_rgba(16,185,129,0.3)]">
                  {/* Big ghost index */}
                  <span
                    aria-hidden="true"
                    className="font-display pointer-events-none absolute -top-5 right-3 z-0 select-none text-[8rem] leading-none font-black tracking-tighter text-white/[0.035] transition-colors duration-300 group-hover:text-emerald-300/[0.07]"
                  >
                    {card.number}
                  </span>
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-16 -left-16 z-0 size-44 rounded-full bg-gradient-to-br ${a.halo} to-transparent blur-3xl`}
                  />

                  <article className="flex h-full flex-col justify-between p-6 sm:p-7">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex size-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#34D399] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 group-hover:scale-105 group-hover:border-emerald-400/50 group-hover:bg-emerald-500/20">
                          <Icon size={20} />
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-wide ${a.badge}`}
                        >
                          <span className="relative flex size-1.5">
                            <span
                              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${a.dot}`}
                            />
                            <span className={`relative inline-flex size-1.5 rounded-full ${a.dot}`} />
                          </span>
                          {card.metricBadge}
                        </span>
                      </div>

                      <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.02em] text-white sm:text-[1.35rem]">
                        <span className="mr-2 font-mono text-sm font-semibold text-[#34D399]">
                          {card.number}.
                        </span>
                        {card.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                        {card.summary}
                      </p>
                    </div>

                    <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#060E13] p-3 font-mono text-[11px]">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-slate-200">
                          {card.snippetLeft}
                        </div>
                        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 font-semibold text-[#34D399]">
                          {card.snippetRight}
                        </div>
                      </div>
                      {/* Reconciliation scan line */}
                      <div className="relative mt-3 h-px overflow-hidden bg-white/10">
                        <span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-300 to-transparent opacity-0 transition-opacity group-hover:animate-[ps-scan_1.6s_ease-in-out_infinite] group-hover:opacity-100" />
                      </div>
                    </div>
                  </article>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
