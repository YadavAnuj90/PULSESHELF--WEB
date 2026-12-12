import { Calculator, Megaphone, Rocket } from "lucide-react";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

const who = [
  {
    i: Rocket,
    t: "D2C & FMCG founders",
    d: "See exact recoverable leakage per channel, spot loss-making SKUs early, and stop discovering surprises at month-end.",
    pts: ["2-minute leakage scan", "True SKU contribution margin", "Monday cash & dispute brief"],
    grad: "from-[#047857] to-[#059669]",
  },
  {
    i: Calculator,
    t: "Chartered Accountants",
    d: "Eliminate manual settlement re-keying. Export clean audit-trailed vouchers aligned to Indian GST and Income Tax rules.",
    pts: ["TallyPrime & Zoho Books export", "Sec 52 TCS vs 194-O TDS split", "Claims receivable suspense ledger"],
    grad: "from-[#10B981] to-[#059669]",
  },
  {
    i: Megaphone,
    t: "Q-comm growth agencies",
    d: "Operate 10–20+ brand accounts from a single hub and prove monthly recovered cash without exposing client COGS.",
    pts: ["Multi-brand workspace switcher", "Role-based COGS privacy RBAC", "White-label client audit reports"],
    grad: "from-[#0B0F14] to-[#059669]",
  },
];

export default function Audience() {
  return (
    <section className="border-y border-slate-200 bg-[#F7F8FA] py-16 md:py-20">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Built For Teams"
          title={
            <>
              One financial ledger,{" "}
              <span className="text-gradient">three stakeholder teams.</span>
            </>
          }
          sub="Role-scoped visibility keeps founders, finance leads, Chartered Accountants, and agency buyers aligned."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {who.map((w, i) => (
            <Reveal key={w.t} delay={i * 90}>
              <div className="card-corp h-full rounded-2xl p-8">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${w.grad} text-white shadow-md shadow-black/15`}
                >
                  <w.i size={24} />
                </div>
                <h3 className="font-display mt-5 text-xl font-bold text-[#0B0F14]">{w.t}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{w.d}</p>
                <ul className="mt-6 space-y-2.5 text-sm font-medium text-slate-700">
                  {w.pts.map((p) => (
                    <li key={p} className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#047857] to-[#10B981]" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
