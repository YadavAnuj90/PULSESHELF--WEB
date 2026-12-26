import Link from "next/link";
import { ArrowRight, BadgeCheck, FileCheck2, History, KeyRound, Plus, ShieldCheck, Trash2 } from "lucide-react";
import Reveal from "./Reveal";

const INCLUDED = [
  {
    icon: BadgeCheck,
    title: "Integer-paise ledger",
    body: "Every rupee is stored and compared in whole paise, so totals never drift by a rounding error.",
  },
  {
    icon: KeyRound,
    title: "Maker-checker claims",
    body: "A second approver signs off before a proof pack leaves your workspace.",
  },
  {
    icon: History,
    title: "Hash-chained audit log",
    body: "Each action is appended to a tamper-evident chain you can verify on demand.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based cost masking",
    body: "Cost and margin fields are removed server-side for ops and agency seats.",
  },
  {
    icon: FileCheck2,
    title: "GST tax invoices",
    body: "Subscriptions run on Razorpay with downloadable 18% GST invoices for every payment.",
  },
  {
    icon: Trash2,
    title: "DPDP export and purge",
    body: "Export your workspace data, or purge it, whenever your policy requires.",
  },
] as const;

const PRICING_FAQS = [
  {
    q: "What does the 14-day pilot include?",
    a: "You can create a workspace and start a 14-day pilot without a credit card. Upload payout, PO, GRN, and bank files to see what reconciles and what does not.",
  },
  {
    q: "Is pricing a percentage of what you recover?",
    a: "No. Plans are flat INR subscriptions based on brand workspaces, active SKU count, and seats. We never take a cut of your revenue or recoveries.",
  },
  {
    q: "How does annual billing work?",
    a: "Switch the toggle above to see the lower monthly rate. Annual plans are billed upfront for 12 months at that rate, plus 18% GST.",
  },
  {
    q: "Do you issue GST invoices?",
    a: "Yes. Every payment through Razorpay generates a downloadable GST tax invoice from your billing settings. Add your GSTIN to claim input credit.",
  },
  {
    q: "Can a CA firm or agency manage several brands?",
    a: "The Agency & CA Partner plan covers up to 20 isolated brand workspaces under one login, with strict cost masking available for agency buyer seats.",
  },
  {
    q: "Which files do I need to start?",
    a: "Payout and settlement reports, PO and GRN exports, and bank statement CSVs that you already download from the platforms and your bank. No platform API access is required.",
  },
] as const;

export default function PricingExtras() {
  return (
    <>
      <section
        aria-labelledby="included-heading"
        className="border-t py-20 lg:py-24"
        style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
      >
        <div className="wrap">
          <Reveal>
            <div className="max-w-[60ch]">
              <h2
                id="included-heading"
                className="f-display text-[clamp(1.75rem,3vw,2.6rem)] font-bold leading-[1.08]"
              >
                Included in <span className="grad">every plan</span>
              </h2>
              <p className="mt-3 text-base leading-relaxed t-muted">
                Controls that finance teams and auditors ask about are not paid add-ons.
              </p>
            </div>
          </Reveal>

          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((item, i) => (
              <li key={item.title}>
                <Reveal delay={i * 80} className="h-full">
                  <div
                    className="lift h-full rounded-2xl border p-6"
                    style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-surface)" }}
                  >
                    <span
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border"
                      style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-violet-wash)" }}
                    >
                      <item.icon size={19} className="t-violet" aria-hidden="true" />
                    </span>
                    <h3 className="f-display mt-4 text-lg font-bold t-text">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed t-muted">{item.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="pricing-faq-heading"
        className="border-t py-20 lg:py-24"
        style={{ borderColor: "var(--v2-rule)" }}
      >
        <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <Reveal>
              <h2
                id="pricing-faq-heading"
                className="f-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1]"
              >
                Pricing questions, answered
              </h2>
              <p className="mt-3 text-sm leading-relaxed t-muted">
                Need something custom?{" "}
                <Link href="/contact?plan=agency" className="auth-link">
                  Talk to us
                </Link>
                .
              </p>
            </Reveal>
          </div>
          <div className="border-t lg:col-span-8" style={{ borderColor: "var(--v2-edge)" }}>
            {PRICING_FAQS.map((item) => (
              <details key={item.q} className="border-b" style={{ borderColor: "var(--v2-rule)" }}>
                <summary className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 py-4 text-left text-base font-semibold">
                  <span className="t-text">{item.q}</span>
                  <Plus size={18} className="plus t-muted shrink-0 transition-transform duration-150" aria-hidden="true" />
                </summary>
                <p className="max-w-[68ch] pb-5 text-sm leading-relaxed sm:text-base t-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="pricing-cta-heading"
        className="relative overflow-hidden border-t py-24 text-center lg:py-28"
        style={{ borderColor: "var(--v2-rule)" }}
      >
        <div className="aurora" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="wrap relative z-10">
          <Reveal>
            <h2
              id="pricing-cta-heading"
              className="f-display mx-auto max-w-[20ch] text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1.05]"
            >
              Not sure yet? <span className="grad">Scan one file first.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-base leading-relaxed t-muted">
              The free scanner needs no signup. Upload one payout CSV and see what is missing in about
              two minutes.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/scanner" className="btn btn-primary btn-shine">
                <span>Try the free scanner</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/signup" className="btn btn-ghost">
                Create account
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
