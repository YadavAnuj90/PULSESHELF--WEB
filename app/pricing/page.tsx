import type { Metadata } from "next";
import { Check } from "lucide-react";
import "@/components/landing/v2/v2.css";
import ConsentBanner from "@/components/landing/v2/ConsentBanner";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import PlansV2 from "@/components/landing/v2/PlansV2";
import PricingExtras from "@/components/landing/v2/PricingExtras";
import SkipLink from "@/components/landing/v2/SkipLink";
import V2Footer from "@/components/landing/v2/V2Footer";
import V2Navbar from "@/components/landing/v2/V2Navbar";

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing & Plans (INR) | PulseShelf",
  description:
    "Flat INR plans for Indian quick-commerce brands, CFOs, Chartered Accountants, and agencies. Compare Growth, Scale, and 1-to-20 brand Agency & CA Partner plans with GST invoices.",
};

const POINTS = ["14-day pilot, no card", "Flat INR pricing", "18% GST tax invoices", "Never a cut of your sales"] as const;

export default function PricingPage() {
  return (
    <div id="v2-root" className={`v2 ${v2FontClasses}`}>
      <SkipLink />
      <noscript>
        <style>{`.v2 .reveal{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <V2Navbar />

      <main id="main-content">
        <section className="relative overflow-hidden pt-16 pb-4 text-center sm:pt-20 lg:pt-24">
          <div className="aurora" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="ledger-grid" aria-hidden="true" />
          <div className="wrap relative z-10">
            <p
              className="f-mono inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]"
              style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-violet-wash)", color: "var(--v2-text)" }}
            >
              <span className="pulse-dot inline-block h-2 w-2 rounded-full" style={{ backgroundColor: "var(--v2-mint)" }} aria-hidden="true" />
              Pricing
            </p>
            <h1 className="f-display mx-auto mt-6 max-w-[18ch] text-[clamp(2.5rem,5.6vw,4.6rem)] font-bold leading-[1.02]">
              Priced by catalogue, <span className="grad">never by your sales.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[56ch] text-base leading-relaxed sm:text-lg t-muted">
              Start with a 14-day pilot. Pay for brand workspaces, SKUs, and seats. Every plan includes
              the full reconciliation ledger and audit controls.
            </p>
            <ul className="mx-auto mt-7 flex max-w-[60ch] flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[13px]">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-2 t-text">
                  <Check size={14} className="t-mint shrink-0" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <PlansV2 />
        <PricingExtras />
      </main>

      <V2Footer />
      <ConsentBanner />
    </div>
  );
}
