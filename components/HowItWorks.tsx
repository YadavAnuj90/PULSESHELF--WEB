import { BookOpenCheck, FileUp, Scale, Send } from "lucide-react";
import Reveal from "./Reveal";

const steps = [
  {
    i: FileUp,
    t: "Upload or auto-forward",
    d: "Drop CSV, multi-tab XLSX, and Debit Note PDFs—or auto-forward portal emails to your private @ingest.pulseshelf.in address. Raw files are SHA-256 archived.",
    glow: "from-[#047857] to-[#059669]",
  },
  {
    i: Scale,
    t: "Dual-track 3-way match",
    d: "Separate Outright PO-Invoice-GRN math and Sale-or-Return (SOR) inventory balance checks prevent false overdue alerts on unsold stock.",
    glow: "from-[#059669] to-[#10B981]",
  },
  {
    i: Send,
    t: "Dispute with proof",
    d: "Red countdown timers prioritize expiring claims. One click generates an audit-linked Dispute Evidence Packet ready for platform portals.",
    glow: "from-[#10B981] to-[#34D399]",
  },
  {
    i: BookOpenCheck,
    t: "Close CA books fast",
    d: "Export TallyPrime and Zoho Books vouchers with GST slabs, 18% Input ITC, 0.5% Section 52 TCS, 194-O TDS, and Claims Suspense cleanly split.",
    glow: "from-[#3B82F6] to-[#10B981]",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="band-navy-aurora relative overflow-hidden py-16 text-white md:py-20">
      <div className="bg-grid absolute inset-0" />
      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#34D399]">
            How It Works
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold leading-tight tracking-tight text-white md:text-5xl">
            From raw portal exports to{" "}
            <span className="text-gradient-on-dark">recovered cash</span> in four steps.
          </h2>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">
            Zero ERP replacement. Sits cleanly above Tally, Zoho Books, or Excel in two minutes.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 90}>
              <div className="relative h-full rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.07]">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${s.glow} text-white shadow-lg shadow-black/50`}
                  >
                    <s.i size={22} />
                  </div>
                  <span className="font-display text-sm font-bold text-slate-400">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-display mt-5 text-lg font-bold text-white">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
