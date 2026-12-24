import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import "@/components/landing/v2/v2.css";
import ConsentBanner from "@/components/landing/v2/ConsentBanner";
import { v2FontClasses } from "@/components/landing/v2/fonts";
import HeroScanV2 from "@/components/landing/v2/HeroScanV2";
import LandingCtaLink from "@/components/landing/v2/LandingCtaLink";
import LazyMount from "@/components/landing/v2/LazyMount";
import OperateGrowV2 from "@/components/landing/v2/OperateGrowV2";
import PayoutJourneyV2 from "@/components/landing/v2/PayoutJourneyV2";
import PlansV2 from "@/components/landing/v2/PlansV2";
import ScannerCentrepieceV2 from "@/components/landing/v2/ScannerCentrepieceV2";
import SixLeaksPaperV2 from "@/components/landing/v2/SixLeaksPaperV2";
import V2Navbar, { V2BrandMark } from "@/components/landing/v2/V2Navbar";
import dynamic from "next/dynamic";

const ProductTourV2 = dynamic(() => import("@/components/landing/v2/ProductTourV2"));
const RoleSwitcherV2 = dynamic(() => import("@/components/landing/v2/RoleSwitcherV2"));
const AuditChainV2 = dynamic(() => import("@/components/landing/v2/AuditChainV2"));
const InlineEstimateV2 = dynamic(() => import("@/components/landing/v2/InlineEstimateV2"));
import {
  FAQ_ITEMS,
  FOOTER_COLUMNS,
  HOW_IT_WORKS_STEPS,
  appUrl,
} from "@/components/landing/v2/v2-data";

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
    description:
      "Reconcile quick-commerce POs, GRNs, deductions, and bank UTRs in integer paise.",
  },
};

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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        style={{ backgroundColor: "var(--v2-solid)", color: "var(--v2-on-solid)" }}
      >
        Skip to main content
      </a>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <V2Navbar />

      <main id="main-content">
        {/* 1. HERO: Perspective ledger-grid + split promise & live beam ledger */}
        <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
          <div className="ledger-grid" aria-hidden="true" />
          <div className="wrap relative z-10 grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-5">
              <h1 className="f-display text-[clamp(2.5rem,5.2vw,4.1rem)] font-bold leading-[1.03]">
                Your platforms owe you money. Find it.
              </h1>

              <p
                className="mt-5 max-w-[52ch] text-base leading-relaxed sm:text-[17px]"
                style={{ color: "var(--v2-muted)" }}
              >
                PulseShelf reconciles your purchase orders, GRNs, deductions, credit notes, and bank
                UTRs in integer paise—so every missing rupee is flagged with a traceable audit
                trail. Stop chasing payouts in Excel and raise evidence-backed claims before
                platform windows close.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <LandingCtaLink
                  href="#scanner"
                  eventName="cta_click"
                  eventDetail={{ location: "hero", label: "try_free_scanner" }}
                  className="btn btn-primary"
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

              <p className="mt-6 max-w-[50ch] text-xs leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Built for Indian brands, finance teams, CA firms, and quick-commerce agencies
                working with files from Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and
                BigBasket.
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <HeroScanV2 />
            </div>
          </div>
        </section>

        {/* 2. A PAYOUT'S JOURNEY: Always-dark full-bleed sticky scroll moment */}
        <PayoutJourneyV2 />

        {/* 3. SIX LEAKS: Warm ruled paper ledger */}
        <SixLeaksPaperV2 />

        {/* 4. SCANNER CENTREPIECE: Full-width two-pane */}
        <ScannerCentrepieceV2 />

        {/* 5. HOW IT WORKS: Thin 4-column ruled rail */}
        <section
          id="how-it-works"
          className="border-t py-20 lg:py-24"
          style={{ borderColor: "var(--v2-rule)" }}
          aria-labelledby="how-heading"
        >
          <div className="wrap">
            <div className="max-w-[60ch]">
              <h2
                id="how-heading"
                className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
              >
                From raw portal exports to verified bank cash in four steps
              </h2>
            </div>

            <ol
              className="mt-10 grid gap-8 border-t pt-8 sm:grid-cols-2 lg:grid-cols-4"
              style={{ borderColor: "var(--v2-rule)" }}
            >
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <li
                  key={item.step}
                  className="relative flex flex-col border-l pl-5"
                  style={{ borderColor: idx === 3 ? "var(--v2-mint)" : "var(--v2-edge)" }}
                >
                  <span
                    className="f-mono text-sm font-semibold"
                    style={{ color: idx === 3 ? "var(--v2-mint)" : "var(--v2-violet)" }}
                  >
                    {item.step}
                  </span>
                  <h3
                    className="f-display mt-3 text-lg font-bold leading-snug"
                    style={{ color: "var(--v2-text)" }}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. REAL PRODUCT TOUR (Fake-data Playwright screenshots in browser frame) */}
        <div id="tour">
          <LazyMount minHeight={640}>
            <ProductTourV2 />
          </LazyMount>
        </div>

        {/* 7. OPERATE & GROW UNDERNEATH */}
        <OperateGrowV2 />

        {/* 8. CONTROLS YOU CAN TEST: Role Switcher + SubtleCrypto Audit Chain */}
        <section
          id="controls"
          className="border-t py-20 lg:py-24"
          style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-surface)" }}
          aria-labelledby="controls-heading"
        >
          <div className="wrap">
            <div className="mb-10 max-w-[64ch]">
              <h2
                id="controls-heading"
                className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
              >
                Controls you can test—not marketing badges
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Switch roles to watch server-side cost masking strip COGS and margins, or verify
                how a tampered audit entry breaks the SHA-256 chain.
              </p>
            </div>

            <LazyMount minHeight={360}>
              <RoleSwitcherV2 />
            </LazyMount>

            <LazyMount minHeight={260}>
              <AuditChainV2 />
            </LazyMount>
          </div>
        </section>

        {/* 9. INLINE ESTIMATE (User's own inputs) */}
        <LazyMount minHeight={220}>
          <InlineEstimateV2 />
        </LazyMount>

        {/* 10. PLANS: Distinct visual treatments + Monthly/Annual switch */}
        <PlansV2 />

        {/* 11. FAQ: Sticky heading left, accordion right */}
        <section
          id="faq"
          className="border-t py-20 lg:py-24"
          style={{ borderColor: "var(--v2-rule)" }}
          aria-labelledby="faq-heading"
        >
          <div className="wrap grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <h2
                id="faq-heading"
                className="f-display text-[clamp(1.875rem,3vw,2.5rem)] font-bold leading-[1.1]"
              >
                Questions finance and ops teams ask before switching
              </h2>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Straight answers on files, permissions, setup time, and billing.
              </p>
            </div>

            <div className="border-t lg:col-span-8" style={{ borderColor: "var(--v2-edge)" }}>
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="border-b"
                  style={{ borderColor: "var(--v2-rule)" }}
                >
                  <summary className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 py-4 text-left text-base font-semibold">
                    <span style={{ color: "var(--v2-text)" }}>{item.q}</span>
                    <Plus
                      size={18}
                      className="plus shrink-0 transition-transform duration-150"
                      style={{ color: "var(--v2-muted)" }}
                      aria-hidden="true"
                    />
                  </summary>
                  <p
                    className="max-w-[68ch] pb-5 text-sm leading-relaxed sm:text-base"
                    style={{ color: "var(--v2-muted)" }}
                  >
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 12. FINAL CTA */}
        <section
          className="relative overflow-hidden border-t py-24 lg:py-28"
          style={{ borderColor: "var(--v2-rule)" }}
        >
          <div className="ledger-grid" aria-hidden="true" />
          <div className="wrap relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-[56ch]">
              <h2 className="f-display text-[clamp(2rem,3.6vw,3rem)] font-bold leading-[1.06]">
                Stop guessing what the platforms deducted.
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Upload one payout CSV to inspect shortfalls in two minutes, or create a workspace
                for your finance team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LandingCtaLink
                href="/scanner"
                eventName="cta_click"
                eventDetail={{ location: "final_cta", label: "try_free_scanner" }}
                className="btn btn-primary"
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
            </div>
          </div>
        </section>
      </main>

      <footer
        className="border-t py-14"
        style={{
          borderColor: "var(--v2-rule)",
          backgroundColor: "var(--v2-ink)",
          paddingBottom: "max(56px, env(safe-area-inset-bottom))",
        }}
      >
        <div className="wrap">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="PulseShelf home">
                <V2BrandMark />
              </Link>
              <p className="mt-3 max-w-[36ch] text-sm leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Revenue assurance and finance operations for Indian brands working with files from
                Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
              </p>
            </div>

            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="lg:col-span-2">
                <h3 className="f-display text-sm font-bold" style={{ color: "var(--v2-text)" }}>
                  {col.heading}
                </h3>
                <ul className="mt-2 space-y-0.5 text-sm">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-[44px] items-center transition-colors hover:underline"
                        style={{ color: "var(--v2-muted)" }}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-xs"
            style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
          >
            <p>© 2026 PulseShelf Technologies. Built in India.</p>
            <p className="f-mono">
              Works with files from Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
            </p>
          </div>
        </div>
      </footer>

      <ConsentBanner />
    </div>
  );
}
