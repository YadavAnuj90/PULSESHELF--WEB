"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

const FAQS = [
  {
    q: "Do we need to replace Tally, Zoho Books, or our existing WMS/ERP?",
    a: "No. PulseShelf sits cleanly on top of your existing tools. Upload your Blinkit, Zepto, or Instamart CSV/XLSX/PDF files—or auto-forward portal emails to your unique @ingest.pulseshelf.in address—and export clean TallyPrime / Zoho vouchers.",
  },
  {
    q: "How does PulseShelf handle Sale-or-Return (SOR) vs. Outright contracts?",
    a: "Each SKU in your master (with per-PO override) carries an OUTRIGHT or SOR flag. Outright POs run strict 3-way PO-Invoice-GRN matching, while SOR tracks Opening Stock + GRN In − Sold Units − RTV = Closing Stock so unsold inventory never triggers false short-payment alerts.",
  },
  {
    q: "What happens when Blinkit or Zepto change their CSV columns or Debit Note PDF format?",
    a: "Every uploaded file is stored immutably with a sha256 checksum and parserVersion tag. When a platform alters its export layout, we update our versioned parser and run a 1-click idempotent Re-parse Batch—zero re-uploads and zero duplicate ledger rows.",
  },
  {
    q: "Does the Tally / Zoho export separate 0.5% Section 52 GST TCS from Section 194-O TDS?",
    a: "Yes. Your CA gets cleanly split vouchers: Gross Sales by GST slab, Platform Commission + 18% Input GST (for GSTR-2B), 0.5% Section 52 GST TCS (intra/inter-state for GSTR-8), Section 194-O TDS (for 26AS), and unresolved disputes parked in Q-Comm Claims Receivable (Suspense).",
  },
  {
    q: "Can agencies and CAs manage multiple brands without leaking COGS?",
    a: "Yes. Agency and CA Partner workspaces include a top-bar multi-brand switcher with strict RBAC: media buyers can view ROAS, fill-rate risks, and ad alerts while COGS and net contribution margins stay hidden.",
  },
];

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-slate-200 bg-[#F7F8FA] py-16 md:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="FAQ"
          title="Questions founders & CAs ask first"
          sub="Clear answers on accounting compliance, data isolation, and onboarding."
        />

        <div className="mt-12 space-y-3">
          {FAQS.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-emerald-200"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="font-display text-base font-semibold text-[#0B0F14]">
                    {item.q}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-[#059669] transition-transform duration-200 ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {open && (
                  <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
