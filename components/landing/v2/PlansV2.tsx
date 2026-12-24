"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { trackLandingEvent } from "./analytics";
import { appUrl, formatInr } from "./v2-data";

export default function PlansV2() {
  const [annual, setAnnual] = useState(false);

  const priceOf = (monthly: number, annualMo: number) => (annual ? annualMo : monthly);
  const annualSaving = (monthly: number, annualMo: number) => (monthly - annualMo) * 12;

  const growthHref = appUrl("/signup?plan=growth");
  const scaleHref = appUrl("/signup?plan=scale");

  return (
    <section
      id="plans"
      className="border-t py-20 lg:py-24"
      style={{ borderColor: "var(--v2-rule)" }}
      aria-labelledby="plans-heading"
    >
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[60ch]">
            <h2
              id="plans-heading"
              className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
            >
              Straightforward INR plans with GST tax invoices
            </h2>
            <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Start with a 14-day pilot. Priced by brand workspaces and catalogue size—never a
              percentage of your sales. Billed via Razorpay with downloadable 18% GST invoices.
            </p>
          </div>

          {/* Monthly / Annual switch */}
          <div className="flex items-center gap-3">
            <span
              className="text-sm font-medium"
              style={{ color: !annual ? "var(--v2-text)" : "var(--v2-muted)" }}
            >
              Monthly
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={annual}
              aria-label="Toggle annual billing"
              onClick={() => setAnnual((a) => !a)}
              className="relative inline-flex h-11 w-[72px] shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
              style={{
                borderColor: annual ? "var(--v2-violet)" : "var(--v2-edge)",
                backgroundColor: annual ? "var(--v2-violet-wash)" : "var(--v2-surface)",
              }}
            >
              <span
                className="block h-7 w-7 rounded-full transition-transform duration-150"
                style={{
                  backgroundColor: annual ? "var(--v2-solid)" : "var(--v2-muted)",
                  transform: annual ? "translateX(32px)" : "translateX(0px)",
                }}
              />
            </button>
            <span
              className="text-sm font-medium"
              style={{ color: annual ? "var(--v2-text)" : "var(--v2-muted)" }}
            >
              Annual
            </span>
          </div>
        </div>

        {/* Distinct layout: Growth (flat paper card) + Scale (raised violet-edged card) */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Growth — Paper Ledger Card */}
          <div
            className="v2-paper flex flex-col justify-between rounded-xl border p-7 lg:col-span-5"
            style={{ borderColor: "var(--v2-edge)" }}
          >
            <div>
              <h3 className="f-display text-2xl font-bold" style={{ color: "var(--v2-text)" }}>
                Growth
              </h3>
              <p className="mt-1 text-sm" style={{ color: "var(--v2-muted)" }}>
                1 brand workspace · Up to 100 SKUs · 3 seats
              </p>

              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="f-mono text-4xl font-bold" style={{ color: "var(--v2-text)" }}>
                  {formatInr(priceOf(14_999, 11_999))}
                </span>
                <span className="text-xs" style={{ color: "var(--v2-muted)" }}>
                  / mo + 18% GST
                </span>
              </div>
              <p className="f-mono mt-1.5 text-xs" style={{ color: annual ? "var(--v2-mint)" : "var(--v2-muted)" }}>
                {annual
                  ? `Billed annually · Save ${formatInr(annualSaving(14_999, 11_999))}/yr`
                  : `${formatInr(11_999)}/mo billed annually`}
              </p>

              <ul
                className="mt-6 space-y-2.5 border-t pt-5 text-sm"
                style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
              >
                {[
                  "Outright PO & SOR consignment reconciliation in integer paise",
                  "1-click SHA-256 proof pack ZIPs & claim email drafts",
                  "PIN availability, search rank, competitor price & ad ROAS",
                  "Standard TallyPrime & Zoho CSV export + @ingest inbox",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check size={15} className="mt-1 shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Link
                href={growthHref}
                onClick={() => trackLandingEvent("signup_start", { location: "plans", plan: "growth" })}
                className="btn btn-ghost w-full"
              >
                <span>Create account</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Scale — Elevated Violet-Edged Card */}
          <div
            className="flex flex-col justify-between rounded-xl border-2 p-7 shadow-xl lg:col-span-7"
            style={{
              borderColor: "var(--v2-violet)",
              backgroundColor: "var(--v2-surface)",
            }}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="f-display text-2xl font-bold" style={{ color: "var(--v2-text)" }}>
                  Scale
                </h3>
                <span
                  className="f-mono rounded border px-2.5 py-1 text-xs font-semibold"
                  style={{
                    borderColor: "var(--v2-violet)",
                    backgroundColor: "var(--v2-violet-wash)",
                    color: "var(--v2-violet)",
                  }}
                >
                  Best for teams with a CA
                </span>
              </div>
              <p className="mt-1 text-sm" style={{ color: "var(--v2-muted)" }}>
                1 brand workspace · Up to 500 SKUs · 10 seats
              </p>

              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="f-mono text-4xl font-bold" style={{ color: "var(--v2-text)" }}>
                  {formatInr(priceOf(24_999, 19_999))}
                </span>
                <span className="text-xs" style={{ color: "var(--v2-muted)" }}>
                  / mo + 18% GST
                </span>
              </div>
              <p className="f-mono mt-1.5 text-xs" style={{ color: annual ? "var(--v2-mint)" : "var(--v2-muted)" }}>
                {annual
                  ? `Billed annually · Save ${formatInr(annualSaving(24_999, 19_999))}/yr`
                  : `${formatInr(19_999)}/mo billed annually`}
              </p>

              <ul
                className="mt-6 grid gap-2.5 border-t pt-5 text-sm sm:grid-cols-2"
                style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
              >
                {[
                  "Everything in Growth",
                  "HDFC, ICICI, Axis & Kotak bank UTR matcher",
                  "Rate-card drift & commercial agreement checks",
                  "GSTR-2B, GSTR-8 & Form 26AS statutory desk",
                  "Period locking & 5-sheet CA audit workbook",
                  "Balanced TallyPrime XML & Zoho Books sync",
                  "True SKU P&L, breakeven ACOS & OOS ad breaker",
                  "FEFO shelf-life gate (60–75%) & Dock QC",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check size={15} className="mt-1 shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={scaleHref}
                onClick={() => trackLandingEvent("signup_start", { location: "plans", plan: "scale" })}
                className="btn btn-primary"
              >
                <span>Create account</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4"
                style={{ color: "var(--v2-muted)" }}
              >
                Compare all features
              </Link>
            </div>
          </div>
        </div>

        {/* Agency & CA Partner — Full-width horizontal ledger band with 1–20 workspace stepper */}
        <div
          className="mt-6 rounded-xl border p-7"
          style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-raised)" }}
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h3 className="f-display text-2xl font-bold" style={{ color: "var(--v2-text)" }}>
                Agency &amp; CA Partner
              </h3>
              <p className="mt-1 text-sm" style={{ color: "var(--v2-muted)" }}>
                Up to 20 brand workspaces · Up to 2,500 SKUs · Unlimited seats
              </p>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="f-mono text-3xl font-bold" style={{ color: "var(--v2-text)" }}>
                  {formatInr(priceOf(39_999, 31_999))}
                </span>
                <span className="text-xs" style={{ color: "var(--v2-muted)" }}>
                  / mo + 18% GST
                </span>
              </div>
              <p className="f-mono mt-1 text-xs" style={{ color: annual ? "var(--v2-mint)" : "var(--v2-muted)" }}>
                {annual
                  ? `Billed annually · Save ${formatInr(annualSaving(39_999, 31_999))}/yr`
                  : `${formatInr(31_999)}/mo billed annually`}
              </p>
            </div>

            <div className="lg:col-span-4">
              <p className="f-mono text-xs font-medium" style={{ color: "var(--v2-muted)" }}>
                1–20 isolated brand workspaces under one login
              </p>
              <div className="mt-2.5 grid grid-cols-10 gap-1.5" aria-hidden="true">
                {Array.from({ length: 20 }, (_, i) => (
                  <span
                    key={i}
                    className="h-5 rounded-[3px] border"
                    style={{
                      borderColor: i < 12 ? "var(--v2-violet)" : "var(--v2-rule)",
                      backgroundColor:
                        i < 6
                          ? "var(--v2-mint-wash)"
                          : i < 12
                            ? "var(--v2-violet-wash)"
                            : "transparent",
                    }}
                  />
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                Portfolio HQ for claims ageing, UTR recovery, tax close, maker-checker approvals,
                and strict COGS masking for agency buyer seats.
              </p>
            </div>

            <div className="flex lg:col-span-3 lg:justify-end">
              <Link
                href="/contact?plan=agency"
                onClick={() => trackLandingEvent("cta_click", { location: "plans", plan: "agency" })}
                className="btn btn-ghost w-full lg:w-auto"
              >
                <span>Talk to us</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
