import Reveal from "./Reveal";

export function SectionHead({
  eyebrow,
  title,
  sub,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: string;
}) {
  return (
    <Reveal className="mx-auto max-w-3xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#059669]">
        {eyebrow}
      </p>
      <h2 className="font-display mt-3 text-3xl font-bold leading-tight tracking-tight text-[#0B0F14] md:text-5xl">
        {title}
      </h2>
      {sub && <p className="mt-4 text-base text-slate-600 sm:text-lg">{sub}</p>}
    </Reveal>
  );
}

const pains = [
  {
    n: "3–8%",
    t: "net revenue leakage",
    d: "Unverified GRN short-receipts, double-counted RTV debit notes, and expiry rejections silently erode brand contribution margins.",
    bar: "from-[#047857] to-[#059669]",
  },
  {
    n: "7–14 days",
    t: "dispute window ceiling",
    d: "Quick-commerce portals enforce tight ticket deadlines. Finding short payments during month-end close means the claim is already lost.",
    bar: "from-[#059669] to-[#D97706]",
  },
  {
    n: "4+ files",
    t: "per payout cycle",
    d: "PO, Brand Invoice, GRN, Debit Note PDF, and Payout Advice—every marketplace ships incompatible formats and column headers.",
    bar: "from-[#10B981] to-[#047857]",
  },
];

export default function Problem() {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="The Leakage Problem"
          title={
            <>
              Manual spreadsheets can&apos;t audit{" "}
              <span className="text-gradient">dark-store velocity.</span>
            </>
          }
          sub="Quick commerce settles net of commissions, ad spends, and automated debit notes. Without automated 3-way matching, finance teams fly blind."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {pains.map((p, i) => (
            <Reveal key={p.t} delay={i * 90}>
              <div className="card-corp relative h-full overflow-hidden rounded-2xl p-7">
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${p.bar}`} />
                <p className="font-display text-4xl font-bold tracking-tight text-gradient sm:text-5xl">
                  {p.n}
                </p>
                <p className="mt-2.5 text-lg font-bold text-[#0B0F14]">{p.t}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
