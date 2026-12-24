import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, EyeOff, Plus } from "lucide-react";
import "@/components/landing/ledger/ledger.css";
import ConsentBanner from "@/components/landing/ledger/ConsentBanner";
import EmbeddedScanner from "@/components/landing/ledger/EmbeddedScanner";
import HeroLiveLedger from "@/components/landing/ledger/HeroLiveLedger";
import LandingCtaLink from "@/components/landing/ledger/LandingCtaLink";
import LedgerNavbar, { LedgerBrandMark } from "@/components/landing/ledger/LedgerNavbar";
import PlatformLayers from "@/components/landing/ledger/PlatformLayers";
import SecurityEvidence from "@/components/landing/ledger/SecurityEvidence";
import {
  FAQ_ITEMS,
  FOOTER_COLUMNS,
  HOW_IT_WORKS_STEPS,
  LEAK_TYPES,
  PLAN_TIERS,
  SECURITY_CONTROLS,
  WHO_IT_IS_FOR,
  appUrl,
  formatInr,
} from "@/components/landing/ledger/ledger-data";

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
    <div id="ledger-root" className="ledger-root">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        style={{ backgroundColor: "var(--brand-solid)", color: "var(--brand-ink)" }}
      >
        Skip to main content
      </a>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <LedgerNavbar />

      <main id="main-content">
        {/* 1. HERO: Promise + Live Sweep Ledger */}
        <section className="pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
          <div className="ledger-wrap grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-5">
              <h1 className="ledger-display text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold leading-[1.06]">
                Your platforms owe you money. Find it.
              </h1>

              <p
                className="mt-5 max-w-[54ch] text-base leading-relaxed sm:text-[17px]"
                style={{ color: "var(--text-muted)" }}
              >
                PulseShelf reconciles your purchase orders, GRNs, deductions, credit notes, and bank
                UTRs in integer paise—so every missing rupee is flagged with a traceable audit
                trail. Stop chasing payouts in Excel and raise evidence-backed claims before
                platform windows close.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <LandingCtaLink
                  href="#scanner"
                  eventName="cta_click"
                  eventDetail={{ location: "hero", label: "try_free_scanner" }}
                  className="ledger-btn-primary"
                >
                  <span>Try the free scanner</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </LandingCtaLink>

                <LandingCtaLink
                  href={signupHref}
                  eventName="signup_start"
                  eventDetail={{ location: "hero" }}
                  className="ledger-btn-secondary"
                >
                  <span>Create account</span>
                </LandingCtaLink>
              </div>

              <p className="mt-6 max-w-[52ch] text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Built for Indian brands, finance teams, CA firms, and quick-commerce agencies
                working with files from Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and
                BigBasket.
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <HeroLiveLedger />
            </div>
          </div>
        </section>

        {/* 2. WHERE THE MONEY LEAKS: Ruled 6-row ledger list */}
        <section id="leaks" className="ledger-section">
          <div className="ledger-wrap">
            <div className="max-w-[64ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                Six places money disappears between dispatch and bank credit
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Quick-commerce payouts rarely break in one obvious place. They leak across six
                separate files that Excel teams rarely tie back together.
              </p>
            </div>

            <dl
              className="mt-10 border-t"
              style={{ borderColor: "var(--rule)" }}
            >
              {LEAK_TYPES.map((leak) => (
                <div
                  key={leak.name}
                  className="grid gap-2 border-b py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <dt
                    className="ledger-display text-base font-bold sm:col-span-4"
                    style={{ color: "var(--text)" }}
                  >
                    {leak.name}
                  </dt>
                  <dd
                    className="max-w-[68ch] text-sm leading-relaxed sm:col-span-8 sm:text-base"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {leak.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 3. LIVE SCANNER: Full-bleed surface band */}
        <section
          id="scanner"
          className="ledger-section"
          style={{ backgroundColor: "var(--surface-raised)" }}
        >
          <div className="ledger-wrap">
            <EmbeddedScanner />
          </div>
        </section>

        {/* 4. HOW IT WORKS: True 4-step sequence */}
        <section id="how-it-works" className="ledger-section">
          <div className="ledger-wrap">
            <div className="max-w-[62ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                From raw portal exports to verified bank cash in four steps
              </h2>
            </div>

            <ol
              className="mt-10 grid gap-8 border-t pt-8 sm:grid-cols-2 lg:grid-cols-4"
              style={{ borderColor: "var(--rule)" }}
            >
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex flex-col border-l pl-5"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <span
                    className="ledger-mono text-sm font-medium"
                    style={{ color: "var(--brand)" }}
                  >
                    {item.step}
                  </span>
                  <h3
                    className="ledger-display mt-3 text-lg font-bold leading-snug"
                    style={{ color: "var(--text)" }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. THE PLATFORM IN THREE LAYERS */}
        <section id="layers" className="ledger-section">
          <div className="ledger-wrap">
            <div className="mb-10 max-w-[66ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                Start with revenue recovery. Expand into operations and growth when you need it.
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Reconciliation and bank UTR proof sit at the centre. Supply chain controls and
                growth monitoring share the same SKU and PO records underneath.
              </p>
            </div>

            <PlatformLayers />
          </div>
        </section>

        {/* 6. WHO IT IS FOR: 4-column ruled role table */}
        <section id="roles" className="ledger-section">
          <div className="ledger-wrap">
            <div className="max-w-[62ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                One workspace. Clear boundaries for every role.
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Give finance, operations, and external partners the exact view they need—without
                exposing factory costs to seats that should not see them.
              </p>
            </div>

            <div
              className="mt-10 grid border-t sm:grid-cols-2 lg:grid-cols-4"
              style={{ borderColor: "var(--rule)" }}
            >
              {WHO_IT_IS_FOR.map((item) => {
                const cogsHidden = item.cogs !== "Visible";
                return (
                  <div
                    key={item.role}
                    className="flex flex-col justify-between border-b py-6 sm:pr-6 lg:border-r lg:border-b-0 lg:px-6 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0"
                    style={{ borderColor: "var(--rule)" }}
                  >
                    <div>
                      <h3
                        className="ledger-display text-lg font-bold"
                        style={{ color: "var(--text)" }}
                      >
                        {item.role}
                      </h3>
                      <p
                        className="mt-3 text-sm leading-relaxed"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.job}
                      </p>
                    </div>

                    <div
                      className="mt-6 border-t pt-4 text-xs"
                      style={{ borderColor: "var(--rule)" }}
                    >
                      <p style={{ color: "var(--text-muted)" }}>{item.access}</p>
                      <p
                        className="mt-2.5 inline-flex items-center gap-1.5 font-medium"
                        style={{ color: cogsHidden ? "var(--amber)" : "var(--mint)" }}
                      >
                        {cogsHidden ? (
                          <EyeOff size={13} aria-hidden="true" />
                        ) : (
                          <Check size={13} aria-hidden="true" />
                        )}
                        <span>Cost data: {item.cogs}</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. SECURITY & TRUST AS EVIDENCE */}
        <section id="security" className="ledger-section">
          <div className="ledger-wrap grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                Financial controls you can inspect, not marketing badges
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Bank statements, GST filings, and factory costs sit inside strict tenant and role
                boundaries.
              </p>

              <ul className="mt-6 space-y-3 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {SECURITY_CONTROLS.map((ctrl) => (
                  <li key={ctrl} className="flex items-start gap-2.5">
                    <Check
                      size={15}
                      className="mt-1 shrink-0"
                      style={{ color: "var(--mint)" }}
                      aria-hidden="true"
                    />
                    <span>{ctrl}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/trust"
                className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium underline underline-offset-4"
                style={{ color: "var(--brand)" }}
              >
                <span>Inspect full security controls</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <SecurityEvidence />
            </div>
          </div>
        </section>

        {/* 8. PLANS: Consistent with /pricing */}
        <section id="plans" className="ledger-section">
          <div className="ledger-wrap">
            <div className="max-w-[64ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                Straightforward INR plans, billed with 18% GST tax invoices
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Start with a 14-day pilot. Subscriptions run on Razorpay with downloadable CGST tax
                invoices—priced by workspaces and catalogue size, never a percentage of your sales.
              </p>
            </div>

            <div
              className="mt-10 grid gap-6 lg:grid-cols-3"
            >
              {PLAN_TIERS.map((plan) => {
                const href = plan.isAppRoute ? appUrl(plan.ctaHref) : plan.ctaHref;
                const featured = "featured" in plan && plan.featured;
                return (
                  <div
                    key={plan.id}
                    className="flex flex-col justify-between rounded-[10px] border p-6"
                    style={{
                      borderColor: featured ? "var(--brand)" : "var(--rule)",
                      backgroundColor: "var(--surface)",
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className="ledger-display text-xl font-bold"
                          style={{ color: "var(--text)" }}
                        >
                          {plan.name}
                        </h3>
                        {featured && (
                          <span
                            className="ledger-mono rounded-sm border px-2 py-0.5 text-[11px] font-medium"
                            style={{
                              borderColor: "var(--brand)",
                              backgroundColor: "var(--brand-bg)",
                              color: "var(--brand)",
                            }}
                          >
                            Most chosen
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span
                          className="ledger-display ledger-num text-3xl font-bold"
                          style={{ color: "var(--text)" }}
                        >
                          {formatInr(plan.monthlyInr)}
                        </span>
                        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                          / month + 18% GST
                        </span>
                      </div>

                      <p
                        className="ledger-mono mt-1 text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {formatInr(plan.annualInr)}/mo billed annually
                      </p>

                      <p
                        className="mt-4 border-y py-2.5 text-xs font-medium"
                        style={{ borderColor: "var(--rule)", color: "var(--text)" }}
                      >
                        {plan.limits}
                      </p>

                      <p
                        className="mt-4 text-sm leading-relaxed"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {plan.summary}
                      </p>

                      <ul className="mt-5 space-y-2.5 text-sm" style={{ color: "var(--text-muted)" }}>
                        {plan.includes.map((line) => (
                          <li key={line} className="flex items-start gap-2">
                            <Check
                              size={15}
                              className="mt-1 shrink-0"
                              style={{ color: "var(--mint)" }}
                              aria-hidden="true"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7">
                      <LandingCtaLink
                        href={href}
                        eventName={plan.isAppRoute ? "signup_start" : "cta_click"}
                        eventDetail={{ location: "plans", plan: plan.id }}
                        className={featured ? "ledger-btn-primary w-full" : "ledger-btn-secondary w-full"}
                      >
                        <span>{plan.ctaLabel}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </LandingCtaLink>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6">
              <Link
                href="/pricing"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium underline underline-offset-4"
                style={{ color: "var(--brand)" }}
              >
                <span>Compare all features on the pricing page</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 9. FAQ: Native accessible <details> accordion */}
        <section id="faq" className="ledger-section">
          <div className="ledger-wrap">
            <div className="max-w-[64ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
                Questions finance and ops teams ask before switching
              </h2>
            </div>

            <div
              className="mt-10 max-w-3xl border-t"
              style={{ borderColor: "var(--rule)" }}
            >
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.q}
                  className="ledger-faq-item border-b"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 py-4 text-left text-base font-semibold">
                    <span style={{ color: "var(--text)" }}>{item.q}</span>
                    <Plus
                      size={18}
                      className="ledger-faq-plus shrink-0 transition-transform duration-150"
                      style={{ color: "var(--text-muted)" }}
                      aria-hidden="true"
                    />
                  </summary>
                  <p
                    className="max-w-[68ch] pb-5 text-sm leading-relaxed sm:text-base"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 10. FINAL CTA BAND */}
        <section
          className="ledger-section"
          style={{ backgroundColor: "var(--surface)" }}
        >
          <div className="ledger-wrap flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-[58ch]">
              <h2 className="ledger-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1]">
                Stop guessing what the platforms deducted.
              </h2>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Upload one payout CSV to inspect shortfalls in two minutes, or create a workspace
                for your finance team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LandingCtaLink
                href="/scanner"
                eventName="cta_click"
                eventDetail={{ location: "final_cta", label: "try_free_scanner" }}
                className="ledger-btn-primary"
              >
                <span>Try the free scanner</span>
                <ArrowRight size={16} aria-hidden="true" />
              </LandingCtaLink>

              <LandingCtaLink
                href={signupHref}
                eventName="signup_start"
                eventDetail={{ location: "final_cta" }}
                className="ledger-btn-secondary"
              >
                <span>Create account</span>
              </LandingCtaLink>
            </div>
          </div>
        </section>
      </main>

      {/* 11. FOOTER: Real verified routes only, zero admin links */}
      <footer
        className="border-t py-14"
        style={{
          borderColor: "var(--rule)",
          backgroundColor: "var(--ink)",
          paddingBottom: "max(56px, env(safe-area-inset-bottom))",
        }}
      >
        <div className="ledger-wrap">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="PulseShelf home">
                <LedgerBrandMark />
              </Link>
              <p className="mt-3 max-w-[36ch] text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Revenue assurance and finance operations for Indian brands working with files from
                Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
              </p>
            </div>

            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="lg:col-span-2">
                <h3
                  className="ledger-display text-sm font-bold"
                  style={{ color: "var(--text)" }}
                >
                  {col.heading}
                </h3>
                <ul className="mt-2 space-y-0.5 text-sm">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-[44px] items-center transition-colors hover:underline"
                        style={{ color: "var(--text-muted)" }}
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
            style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}
          >
            <p>© 2026 PulseShelf Technologies. Built in India.</p>
            <p className="ledger-mono">
              Works with files from Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
            </p>
          </div>
        </div>
      </footer>

      <ConsentBanner />
    </div>
  );
}
