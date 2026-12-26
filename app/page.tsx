import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";
import "@/components/landing/v2/v2.css";
import ConsentBanner from "@/components/landing/v2/ConsentBanner";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import HeroScanV2 from "@/components/landing/v2/HeroScanV2";
import HeroStage from "@/components/landing/v2/HeroStage";
import LandingCtaLink from "@/components/landing/v2/LandingCtaLink";
import LazyMount from "@/components/landing/v2/LazyMount";
import LeakTicker from "@/components/landing/v2/LeakTicker";
import OperateGrowV2 from "@/components/landing/v2/OperateGrowV2";
import PayoutJourneyV2 from "@/components/landing/v2/PayoutJourneyV2";
import Reveal from "@/components/landing/v2/Reveal";
import ScannerCentrepieceV2 from "@/components/landing/v2/ScannerCentrepieceV2";
import SixLeaksPaperV2 from "@/components/landing/v2/SixLeaksPaperV2";
import SkipLink from "@/components/landing/v2/SkipLink";
import StatsBand from "@/components/landing/v2/StatsBand";
import V2Footer from "@/components/landing/v2/V2Footer";
import V2Navbar from "@/components/landing/v2/V2Navbar";
import dynamic from "next/dynamic";

const RoleSwitcherV2 = dynamic(() => import("@/components/landing/v2/RoleSwitcherV2"));
const AuditChainV2 = dynamic(() => import("@/components/landing/v2/AuditChainV2"));
const InlineEstimateV2 = dynamic(() => import("@/components/landing/v2/InlineEstimateV2"));
import { FAQ_ITEMS, HOW_IT_WORKS_STEPS, appUrl, formatInr } from "@/components/landing/v2/v2-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pulseshelf.in").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "PulseShelf — Your platforms owe you money. Find it.",
  description:
    "Revenue assurance and finance operations for Indian brands on Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket. Match POs, GRNs, deductions, and bank UTRs in integer paise.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "PulseShelf — Your platforms owe you money. Find it.",
    description:
      "Match POs, GRNs, deductions, credit notes, and bank UTRs in integer paise. Check your first payout CSV in two minutes with zero signup.",
    url: `${SITE_URL}/`,
    siteName: "PulseShelf",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PulseShelf — Your platforms owe you money. Find it.",
    description: "Reconcile quick-commerce POs, GRNs, deductions, and bank UTRs in integer paise.",
  },
};

const HEADLINE_PHRASES = [
  "Find short GRNs.",
  "Find wrong deductions.",
  "Find missing credit notes.",
  "Find unmatched UTRs.",
  "Find it.",
] as const;

const TRUST_POINTS = [
  "Integer-paise ledger",
  "Hash-chained audit log",
  "Costs hidden from ops & agency",
  "Works from files you already have",
] as const;

export default function HomePage() {
  const signupHref = appUrl("/signup");

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "PulseShelf",
        url: SITE_URL,
        description:
          "Revenue assurance and finance operations software for Indian brands selling on quick-commerce platforms.",
      },
      {
        "@type": "SoftwareApplication",
        name: "PulseShelf",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        url: SITE_URL,
        description:
          "Three-way quick-commerce reconciliation (PO, GRN, payout, credit notes, and bank UTRs in integer paise), claims proof packs, GST/TDS tie-outs, inventory operations, and growth intelligence.",
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: "11999",
          highPrice: "39999",
          offerCount: "3",
        },
      },
    ],
  };

  return (
    <div id="v2-root" className={`v2 ${v2FontClasses}`}>
      <SkipLink />
      <noscript>
        <style>{`.v2 .reveal{opacity:1!important;transform:none!important}.v2 .rot>span:last-child{opacity:1}`}</style>
      </noscript>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

      <V2Navbar />

      <main id="main-content">
        {/* 1. HERO */}
        <HeroStage className="pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-28">
          <div className="wrap relative z-10 grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-5">
              <p
                className="f-mono inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  borderColor: "var(--v2-edge)",
                  backgroundColor: "var(--v2-violet-wash)",
                  color: "var(--v2-text)",
                }}
              >
                <span
                  className="pulse-dot inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--v2-mint)" }}
                  aria-hidden="true"
                />
                Revenue assurance for quick-commerce brands
              </p>

              <h1 className="f-display mt-6 text-[clamp(2.5rem,4.8vw,4rem)] font-bold leading-[1.02]">
                <span className="block">Your platforms owe you money.</span>
                <span className="sr-only">Find it.</span>
                <span className="block" aria-hidden="true">
                  <span className="rot">
                    {HEADLINE_PHRASES.map((phrase, i) => (
                      <span key={phrase} className="grad" style={{ ["--i" as string]: i }}>
                        {phrase}
                      </span>
                    ))}
                  </span>
                </span>
              </h1>

              <p className="mt-6 max-w-[50ch] text-base leading-relaxed sm:text-[17px] t-muted">
                PulseShelf reconciles your purchase orders, GRNs, deductions, credit notes, and bank
                UTRs in integer paise—so every missing rupee is flagged with a traceable audit trail.
                Stop chasing payouts in Excel and raise evidence-backed claims before platform windows
                close.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <LandingCtaLink
                  href="#scanner"
                  eventName="cta_click"
                  eventDetail={{ location: "hero", label: "try_free_scanner" }}
                  className="btn btn-primary btn-shine"
                >
                  <span>Try the free scanner</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </LandingCtaLink>
                <LandingCtaLink
                  href={signupHref}
                  eventName="signup_start"
                  eventDetail={{ location: "hero" }}
                  className="btn btn-ghost"
                >
                  <span>Create account</span>
                </LandingCtaLink>
              </div>

              <ul className="mt-8 grid max-w-[52ch] gap-x-6 gap-y-2.5 text-[13px] sm:grid-cols-2">
                {TRUST_POINTS.map((point) => (
                  <li key={point} className="flex items-center gap-2 t-text">
                    <Check size={14} className="t-mint shrink-0" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative min-w-0 lg:col-span-7">
              <HeroScanV2 />

              <div
                className="float-a f-mono absolute -top-6 right-3 z-20 hidden items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xl lg:flex"
                data-state="gap"
                style={{ borderColor: "var(--v2-amber)", backgroundColor: "var(--v2-surface)", color: "var(--v2-amber)" }}
              >
                <span>−{formatInr(81_280)}</span>
                <span className="t-muted font-normal">Short GRN · Sample</span>
              </div>
              <div
                className="float-b f-mono absolute -bottom-7 -left-5 z-20 hidden items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xl lg:flex"
                data-state="matched"
                style={{ borderColor: "var(--v2-mint)", backgroundColor: "var(--v2-surface)", color: "var(--v2-mint)" }}
              >
                <Check size={13} aria-hidden="true" />
                <span>UTR matched</span>
                <span className="t-muted font-normal">{formatInr(412_000)} · Sample</span>
              </div>
            </div>
          </div>
        </HeroStage>

        {/* 2. LIVE TICKER + FACTS */}
        <LeakTicker />
        <StatsBand />

        {/* 3. A PAYOUT'S JOURNEY */}
        <PayoutJourneyV2 />

        {/* 4. SIX LEAKS */}
        <SixLeaksPaperV2 />

        {/* 5. SCANNER */}
        <ScannerCentrepieceV2 />

        {/* 6. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="relative overflow-hidden border-t py-20 lg:py-28"
          style={{ borderColor: "var(--v2-rule)" }}
          aria-labelledby="how-heading"
        >
          <div className="wrap">
            <Reveal>
              <div className="max-w-[60ch]">
                <h2
                  id="how-heading"
                  className="f-display text-[clamp(1.875rem,3.4vw,3rem)] font-bold leading-[1.06]"
                >
                  From raw portal exports to <span className="grad">verified bank cash</span> in four steps
                </h2>
              </div>
            </Reveal>

            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <li key={item.step}>
                  <Reveal delay={idx * 110} className="h-full">
                    <div
                      className="lift relative flex h-full flex-col overflow-hidden rounded-2xl border p-6"
                      style={{
                        borderColor: idx === 3 ? "var(--v2-mint)" : "var(--v2-rule)",
                        backgroundColor: "var(--v2-surface)",
                      }}
                    >
                      <span
                        className="f-display pointer-events-none absolute -right-2 -top-4 select-none text-[6.5rem] font-bold leading-none opacity-[0.07]"
                        aria-hidden="true"
                      >
                        {idx + 1}
                      </span>
                      <span
                        className={`f-mono text-sm font-semibold ${idx === 3 ? "t-mint" : "t-violet"}`}
                      >
                        {item.step}
                      </span>
                      <h3 className="f-display mt-3 text-lg font-bold leading-snug t-text">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed t-muted">{item.detail}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7. OPERATE & GROW */}
        <OperateGrowV2 />

        {/* 8. CONTROLS */}
        <section
          id="controls"
          className="border-t py-20 lg:py-28"
          style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-surface)" }}
          aria-labelledby="controls-heading"
        >
          <div className="wrap">
            <Reveal>
              <div className="mb-10 max-w-[64ch]">
                <h2
                  id="controls-heading"
                  className="f-display text-[clamp(1.875rem,3.4vw,3rem)] font-bold leading-[1.06]"
                >
                  Controls you can test—not marketing badges
                </h2>
                <p className="mt-3 text-base leading-relaxed t-muted">
                  Switch roles to watch server-side cost masking strip COGS and margins, or verify how a
                  tampered audit entry breaks the SHA-256 chain.
                </p>
              </div>
            </Reveal>

            <LazyMount minHeight={360}>
              <RoleSwitcherV2 />
            </LazyMount>

            <LazyMount minHeight={260}>
              <AuditChainV2 />
            </LazyMount>
          </div>
        </section>

        {/* 9. ESTIMATE */}
        <LazyMount minHeight={220}>
          <InlineEstimateV2 />
        </LazyMount>

        {/* 10. FAQ */}
        <section
          id="faq"
          className="border-t py-20 lg:py-28"
          style={{ borderColor: "var(--v2-rule)" }}
          aria-labelledby="faq-heading"
        >
          <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-28">
              <Reveal>
                <h2
                  id="faq-heading"
                  className="f-display text-[clamp(1.875rem,3vw,2.6rem)] font-bold leading-[1.1]"
                >
                  Questions finance and ops teams ask before switching
                </h2>
                <p className="mt-3 text-sm leading-relaxed t-muted">
                  Straight answers on files, permissions, setup time, and billing. See{" "}
                  <Link href="/pricing" className="auth-link">
                    pricing
                  </Link>{" "}
                  for plan details.
                </p>
              </Reveal>
            </div>

            <div className="border-t lg:col-span-8" style={{ borderColor: "var(--v2-edge)" }}>
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="border-b" style={{ borderColor: "var(--v2-rule)" }}>
                  <summary className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 py-4 text-left text-base font-semibold">
                    <span className="t-text">{item.q}</span>
                    <Plus
                      size={18}
                      className="plus t-muted shrink-0 transition-transform duration-150"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="max-w-[68ch] pb-5 text-sm leading-relaxed sm:text-base t-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 11. FINAL CTA */}
        <section
          className="relative overflow-hidden border-t py-28 text-center lg:py-36"
          style={{ borderColor: "var(--v2-rule)" }}
          aria-labelledby="final-cta-heading"
        >
          <div className="aurora" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="ledger-grid" aria-hidden="true" />
          <div className="wrap relative z-10">
            <Reveal>
              <h2
                id="final-cta-heading"
                className="f-display mx-auto max-w-[18ch] text-[clamp(2.4rem,5.4vw,4.4rem)] font-bold leading-[1.03]"
              >
                Stop guessing what the platforms <span className="grad">deducted.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-[52ch] text-base leading-relaxed sm:text-lg t-muted">
                Upload one payout CSV to inspect shortfalls in two minutes, or create a workspace for
                your finance team.
              </p>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <LandingCtaLink
                  href="/scanner"
                  eventName="cta_click"
                  eventDetail={{ location: "final_cta", label: "try_free_scanner" }}
                  className="btn btn-primary btn-shine"
                >
                  <span>Try the free scanner</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </LandingCtaLink>
                <LandingCtaLink
                  href={signupHref}
                  eventName="signup_start"
                  eventDetail={{ location: "final_cta" }}
                  className="btn btn-ghost"
                >
                  <span>Create account</span>
                </LandingCtaLink>
                <Link
                  href="/pricing"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold underline underline-offset-4 t-text"
                >
                  See pricing <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <V2Footer />
      <ConsentBanner />
    </div>
  );
}
