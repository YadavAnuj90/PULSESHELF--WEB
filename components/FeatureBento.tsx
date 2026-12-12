import {
  Archive,
  BarChart3,
  BellRing,
  Building2,
  Calculator,
  Layers,
  Radar,
  ShieldAlert,
} from "lucide-react";
import { TALLY_LEDGER_ROWS } from "@/lib/data";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

export default function FeatureBento() {
  return (
    <section id="features" className="border-y border-slate-200 bg-[#F7F8FA] py-16 md:py-20">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Enterprise Capabilities"
          title={
            <>
              Built for <span className="text-gradient">CA-grade accounting</span> and brand CFOs
            </>
          }
          sub="Every reconciled rupee links directly to an archived source file, row number, and parser version—while giving founders real-time SKU economics."
        />

        <div className="mt-14 grid gap-5 md:grid-cols-6">
          {/* Card 1: Dual-Track Outright vs SOR */}
          <Reveal className="card-corp flex flex-col justify-between rounded-2xl p-6 md:col-span-3">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#047857] to-[#059669] text-white shadow-md shadow-emerald-950/20">
                  <Layers size={20} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                    Dual-Track Outright &amp; SOR Engine
                  </h3>
                  <p className="text-xs text-slate-500">Per-SKU &amp; Per-PO Contract Override</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Eliminate false overdue alerts on unsold Sale-or-Return (SOR) inventory. PulseShelf runs separate reconciliation rules for Outright POs vs. SOR stock balances.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-semibold text-[#047857]">Outright Contract</p>
                  <p className="mt-1 text-slate-600">Strict 3-way PO, Brand Invoice &amp; GRN Accepted matching against credit days.</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-semibold text-[#047857]">SOR Inventory</p>
                  <p className="mt-1 text-slate-600">Tracks Opening + GRN − Sold − RTV so unsold stock never triggers false alerts.</p>
                </div>
              </div>
            </div>
            <div className="band-navy-aurora mt-4 space-y-2.5 rounded-xl border border-slate-800 p-4 font-mono text-xs text-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#34D399]">OUTRIGHT:</span>
                <span>PO Qty = Invoice = GRN Accepted → Due Payout</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <span className="font-semibold text-[#34D399]">SOR:</span>
                <span>Opening + GRN − Sold − RTV = Closing Stock</span>
              </div>
            </div>
          </Reveal>

          {/* Card 2: Immutable Raw Archive + 1-Click Re-Parse */}
          <Reveal delay={80} className="card-corp flex flex-col justify-between rounded-2xl p-6 md:col-span-3">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-md shadow-teal-600/20">
                  <Archive size={20} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                    Immutable R2 Vault &amp; 1-Click Re-Parse
                  </h3>
                  <p className="text-xs text-slate-500">Zero Customer Re-Uploads</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                When Blinkit or Zepto alter CSV headers or Debit Note PDF layouts, our versioned parsers update once and run an idempotent batch re-parse across historical files.
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {/* Live Cryptographic R2 Vault & Parser Stream (Replaces Static Image) */}
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-[#070E11] p-4 text-white">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 font-mono text-[10px]">
                  <span className="flex items-center gap-1.5 font-bold text-[#34D399]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                    R2 IMMUTABLE ARCHIVE · SHA-256
                  </span>
                  <span className="text-zinc-400">3 active batches</span>
                </div>
                <div className="mt-3 space-y-2 font-mono text-[11px]">
                  {[
                    { file: "blinkit_grn_dec26.xlsx", sha: "9f3d…8c1a", ver: "blinkit_grn_v2.2", rows: "412 rows" },
                    { file: "minutes_claim_fsn.csv", sha: "4a1e…2b90", ver: "minutes_fsn_v2.2", rows: "184 rows" },
                    { file: "zepto_dn_4419.pdf", sha: "7c82…e401", ver: "zepto_dn_v2.4", rows: "29 lines" },
                  ].map((item) => (
                    <div
                      key={item.file}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{item.file}</p>
                        <p className="text-[10px] text-zinc-400">sha256: {item.sha} · {item.rows}</p>
                      </div>
                      <span className="shrink-0 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-[#34D399]">
                        {item.ver}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-gradient-to-r from-slate-50 via-emerald-50/50 to-teal-50/50 p-3 font-mono text-xs text-slate-700">
                <span className="rounded-md border border-emerald-200 bg-white px-2.5 py-1 font-medium text-[#047857]">
                  blinkit_grn_v2.2
                </span>
                <span className="text-slate-400">→</span>
                <span className="rounded-md border border-teal-200 bg-white px-2.5 py-1 font-medium text-[#047857]">
                  minutes_fsn_v2.2
                </span>
                <span className="ml-auto rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  SHA-256 Locked
                </span>
              </div>
            </div>
          </Reveal>

          {/* Card 3: Tally & Zoho Section 52 TCS Export (Wide) */}
          <Reveal delay={120} className="card-corp overflow-hidden rounded-2xl p-6 md:col-span-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B0F14] to-[#047857] text-white shadow-md shadow-black/20">
                  <Calculator size={20} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                    Tax-Aware TallyPrime &amp; Zoho Books Export
                  </h3>
                    <p className="text-xs text-slate-500">
                      Section 52 TCS, 194-O TDS, Zoho OAuth Push &amp; Claims Suspense
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-teal-200 bg-gradient-to-r from-teal-50 to-emerald-50 px-3 py-1 text-xs font-semibold text-[#047857]">
                  GSTR-2B · 8 · 26AS Ready
                </span>
            </div>

            <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="h-0.5 w-full bg-gradient-to-r from-[#047857] via-[#059669] to-[#10B981]" />
              {TALLY_LEDGER_ROWS.map((row) => (
                <div
                  key={row.head}
                  className="grid grid-cols-[1fr_auto] items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-xs last:border-0 hover:bg-slate-50/70 sm:grid-cols-[1.4fr_110px_115px]"
                >
                  <div>
                    <p className="font-semibold text-[#0B0F14]">{row.head}</p>
                    <p className="text-[11px] text-slate-500">{row.note}</p>
                  </div>
                  <span className="hidden font-medium text-slate-500 sm:block">{row.type}</span>
                  <span className="text-right font-mono font-bold tabular-nums text-[#047857]">
                    {row.amount}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>

          {/* Card 4: Multi-Brand Agency Hub & COGS Privacy */}
          <Reveal delay={160} className="card-corp flex flex-col justify-between rounded-2xl p-6 md:col-span-2">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-[#D97706] text-white shadow-md shadow-emerald-950/20">
                  <Building2 size={20} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                    1-to-20 Agency &amp; CA Hub
                  </h3>
                  <p className="text-xs text-slate-500">Strict COGS Privacy RBAC</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Manage 10–20+ D2C brands from one switcher. Keep COGS and net margin confidential from media buyers while granting CAs full voucher exports.
              </p>
            </div>
            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-emerald-50/40 p-3.5 text-xs">
              <div className="flex items-center justify-between text-[#0B0F14]">
                <span className="font-medium">Founder / CA Lead</span>
                <span className="font-semibold text-[#047857]">Full P&amp;L + Tally</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Agency / Media Buyer</span>
                <span className="font-semibold text-amber-700">ROAS Only · COGS Hidden</span>
              </div>
            </div>
          </Reveal>

          {/* Card 5: True SKU P&L + PO Allocator */}
          <Reveal delay={200} className="card-corp rounded-2xl p-6 md:col-span-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#047857] to-[#10B981] text-white shadow-md shadow-emerald-950/20">
                <BarChart3 size={20} />
              </span>
              <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                True SKU Net Margin, Breakeven ACOS &amp; Drift Auditor
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Track Gross Sales → Commissions → Ad Spend → GRN/RTV Leakage → COGS → Net Contribution Margin per SKU. Detect rate-card commission drift, enforce Breakeven ACOS guardrails, and simulate What-If unit scenarios or rank open POs by net margin.
            </p>
          </Reveal>

          {/* Card 6: Monday Brief + Live Stockout & Ad-Waste Radar */}
          <Reveal delay={240} className="card-corp rounded-2xl p-6 md:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-md shadow-teal-600/20">
                  <BellRing size={20} />
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B0F14]">
                  Dock QC, DRR Pick-Lists &amp; Ad-Waste Breaker
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#047857]">
                <Radar size={11} /> Live Breaker
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Enforce pre-dispatch EAN-13, FSSAI &amp; MRP Dock QC, 60–75% shelf-life thresholds, and cluster DRR Pick-List CSVs—while tripping circuit breakers on empty-shelf ad burn and firing Monday 9 AM WhatsApp briefs.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <ShieldAlert size={14} className="text-[#047857]" />
              <span>Includes 1-click A4 ASN Manifest PDF, KAM .EML claims &amp; Bank UTR tie-out.</span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
