import {
  AlertTriangle,
  FileWarning,
  GitCompareArrows,
  Unlink,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";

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

export default function ProblemBento() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_0%,rgba(16,185,129,0.09),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Why Spreadsheets Break"
            title="Where quick-commerce margin"
            highlight="quietly leaks."
            description="High-velocity dark-store replenishment creates thousands of partial GRNs, RTVs, fee adjustments, and delayed credit notes every month—outpacing manual Excel VLOOKUPs."
          />
        </ScrollReveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {BLEED_CARDS.map((card, idx) => {
            const Icon = card.icon;
            const badgeStyle =
              card.accent === "rose"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                : card.accent === "amber"
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-[#34D399]";
            const dotStyle =
              card.accent === "rose"
                ? "bg-rose-400"
                : card.accent === "amber"
                  ? "bg-amber-400"
                  : "bg-[#34D399]";

            return (
              <ScrollReveal key={card.number} delayMs={idx * 70}>
                <article className="group flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B151C]/90 p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-[0_18px_50px_-18px_rgba(16,185,129,0.25)] sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex size-10 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-[#34D399] transition-colors group-hover:border-emerald-400/40 group-hover:bg-emerald-500/15">
                        <Icon size={19} />
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-wide ${badgeStyle}`}
                      >
                        <span className={`size-1.5 rounded-full ${dotStyle}`} />
                        {card.metricBadge}
                      </span>
                    </div>

                    <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.02em] text-white">
                      <span className="mr-2 font-mono text-sm font-semibold text-[#34D399]">
                        {card.number}.
                      </span>
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                      {card.summary}
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-2.5 rounded-xl border border-white/[0.08] bg-[#060E13] p-3 font-mono text-[11px]">
                    <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-slate-200">
                      {card.snippetLeft}
                    </div>
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 font-semibold text-[#34D399]">
                      {card.snippetRight}
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
