import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";

const questions = [
  [
    "Do I need to replace my ERP?",
    "No. Keep your existing warehouse and accounting tools. Import channel exports or forward portal emails, then send reconciled vouchers to TallyPrime or Zoho Books.",
  ],
  [
    "How do outright and sale-or-return orders differ?",
    "For outright purchases, PulseShelf matches the order, invoice and goods receipt. For sale-or-return, it tracks opening stock, receipts, sales and returns so unsold units don’t appear as missing payments.",
  ],
  [
    "What if a channel changes its file format?",
    "PulseShelf keeps the source file and records which parser processed it. Once the parser is updated, you can reprocess the original file without uploading it again.",
  ],
  [
    "Can my accountant review TCS and TDS separately?",
    "Yes. Voucher exports separate commissions, GST, Section 52 TCS and Section 194-O TDS. Open claims stay in a separate receivables account.",
  ],
  [
    "Can an agency manage multiple brands?",
    "The partner plan supports up to 20 brand workspaces. Role permissions let media buyers review advertising and stock alerts while keeping product costs and margins private.",
  ],
];

export default function FaqSection() {
  return (
    <section
      id="faq"
      className="mx-auto grid max-w-[1224px] gap-8 px-5 py-16 sm:px-8 md:grid-cols-[1fr_1.6fr] md:py-24"
    >
      <div>
        <h2 className="font-display text-3xl font-bold tracking-[-.045em] md:text-5xl">Common questions</h2>
        <Link
          href="/contact"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"
        >
          Ask the team <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="border-t border-slate-200">
        {questions.map(([q, a]) => (
          <details key={q} name="faq" className="group border-b border-slate-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
              {q}
              <Plus size={19} className="shrink-0 text-emerald-700 group-open:rotate-45" />
            </summary>
            <p className="max-w-xl pb-6 text-sm leading-relaxed text-slate-600">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
