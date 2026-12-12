"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, ShieldCheck, X } from "lucide-react";
import { COMPETITOR_ROWS, type CompetitorRow } from "@/lib/data";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

const PILLARS: Array<"ALL" | CompetitorRow["pillar"]> = [
  "ALL",
  "Recon & UTR",
  "Supply & QC",
  "Margin & Ads",
  "Tax & ERP",
  "Governance",
];

export default function CompetitorCompare() {
  const [pillarFilter, setPillarFilter] = useState<"ALL" | CompetitorRow["pillar"]>("ALL");

  const visibleRows =
    pillarFilter === "ALL"
      ? COMPETITOR_ROWS
      : COMPETITOR_ROWS.filter((r) => r.pillar === pillarFilter);

  return (
    <section id="compare" className="bg-white py-16 md:py-20">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Why Brands Switch · 12-Capability Matrix"
          title={
            <>
              Outperforms <span className="text-gradient">EasyEcom, Unicommerce &amp; Cointab</span> out of the box
            </>
          }
          sub="Legacy OMS suites demand 6-week migrations; generic reconcilers leave your CA manually untangling GSTR-2B, Sec 52 TCS, Dock QC, and Breakeven ACOS."
        />

        {/* Interactive Pillar Filter Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {PILLARS.map((pillar) => (
            <button
              key={pillar}
              type="button"
              onClick={() => setPillarFilter(pillar)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                pillarFilter === pillar
                  ? "bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#059669] text-white shadow-sm"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#059669]/40 hover:bg-white hover:text-[#0B0F14]"
              }`}
            >
              {pillar === "ALL" ? `All Capabilities (${COMPETITOR_ROWS.length})` : pillar}
            </button>
          ))}
        </div>

        <Reveal delay={90} className="card-gradient-border mt-6 overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Capability &amp; Pillar
                  </th>
                  <th className="bg-gradient-to-r from-[#0B0F14] via-[#111827] to-[#065F46] px-6 py-4 font-display text-base font-bold text-white">
                    PulseShelf (Full OS)
                    <span className="block text-[11px] font-normal text-emerald-100">
                      Reconciliation · Supply · Tax · Margin · HQ
                    </span>
                  </th>
                  <th className="px-6 py-4 font-semibold text-slate-700">
                    Legacy OMS Suites
                    <span className="block text-[11px] font-normal text-slate-500">
                      EasyEcom, Unicommerce, FilFlo
                    </span>
                  </th>
                  <th className="px-6 py-4 font-semibold text-slate-700">
                    Niche / Point Reconcilers
                    <span className="block text-[11px] font-normal text-slate-500">
                      Cointab, Datavio, ForceSight
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => (
                  <tr key={row.capability} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#0B0F14]">{row.capability}</p>
                      <span className="mt-1 inline-block rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {row.pillar}
                      </span>
                    </td>
                    <td className="bg-emerald-50/45 px-6 py-4 font-semibold text-[#0B0F14]">
                      <span className="inline-flex items-start gap-2">
                        <Check size={16} className="mt-0.5 shrink-0 text-[#10B981]" />
                        <span>{row.pulseshelf}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-start gap-2">
                        <X size={14} className="mt-0.5 shrink-0 text-[#E11D48]" />
                        <span>{row.legacyOms}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-start gap-2">
                        <Minus size={14} className="mt-0.5 shrink-0 text-amber-600" />
                        <span>{row.nicheRecon}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-gradient-to-r from-slate-50 via-emerald-50/40 to-teal-50/40 px-6 py-4 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#0B0F14]">
              <ShieldCheck size={16} className="text-[#047857]" />
              <strong>12/12 Full-Stack Quick-Commerce Coverage</strong> — live in 2 minutes with sample CSV templates.
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <a href="#scanner" className="btn-ghost rounded-xl px-3.5 py-2 text-xs font-semibold text-[#047857]">
                Run Free Portal Scan
              </a>
              <Link href="/signup" className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
                Start 14-Day Pilot <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
