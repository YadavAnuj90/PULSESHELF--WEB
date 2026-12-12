const items = [
  "Blinkit PO & GRN",
  "Zepto Debit Note PDFs",
  "Swiggy Instamart",
  "Flipkart Minutes",
  "BigBasket",
  "TallyPrime XML & CSV",
  "Zoho Books",
  "GSTR-8 / Section 52 TCS",
  "Section 194-O TDS",
];

export default function Marquee() {
  const row = [...items, ...items];
  return (
    <section
      aria-label="Supported platforms"
      className="border-y border-slate-200/80 bg-gradient-to-r from-[#F7F8FA] via-emerald-50/45 to-teal-50/45 py-6"
    >
      <p className="mb-4 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
        Built for India&apos;s quick-commerce &amp; statutory accounting stack
      </p>
      <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        <div className="flex w-max animate-marquee items-center gap-4">
          {row.map((t, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/90 px-4 py-1.5 font-display text-sm font-semibold text-slate-700 shadow-2xs"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#047857] to-[#10B981]" />
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
