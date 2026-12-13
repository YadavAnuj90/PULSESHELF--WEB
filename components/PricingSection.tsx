"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, ChartNoAxesCombined, Check, Layers3, ShieldCheck } from "lucide-react";
import { PRICING_TIERS } from "@/lib/data";

const icons = [ChartNoAxesCombined, Layers3, Building2];
const inr = (value: number) => "₹" + value.toLocaleString("en-IN");

export default function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const [lakhs, setLakhs] = useState(120);
  const sales = lakhs >= 100 ? `₹${(lakhs / 100).toFixed(2)} Cr` : `₹${lakhs} L`;
  const plan = PRICING_TIERS[lakhs > 150 ? 1 : 0];
  const rate = annual ? "annual" : "monthly";
  const fee = plan[rate];
  const shortfall = lakhs * 100000 * 0.03;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#eafbf4,white_78%)] px-4 pt-12 pb-12 sm:px-8 md:pt-16">
        <svg
          aria-hidden
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 w-full"
          fill="none"
          stroke="#059669"
          strokeOpacity=".16"
        >
          <defs>
            <g id="contour">
              {Array.from({ length: 32 }, (_, i) => (
                <path key={i} d={`M-10 ${12 + i * 7} C125 ${260 - i * 5} 310 ${50 + i * 12} 520 415`} />
              ))}
            </g>
          </defs>
          <use href="#contour" />
          <use href="#contour" transform="translate(1440 0) scale(-1 1)" />
        </svg>
        <div className="mx-auto max-w-[1160px]">
          <div className="text-center">
            <p className="text-[11px] font-bold tracking-[.18em] text-emerald-700 uppercase">Pricing</p>
            <h1 className="font-display mt-3 text-4xl leading-tight font-bold tracking-[-.055em] text-balance sm:text-5xl lg:text-6xl">
              Plans that grow <em className="font-serif font-normal text-emerald-700">with your brand.</em>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-slate-600">
              Try PulseShelf free for 14 days. No credit card required.
            </p>
            <div
              role="group"
              aria-label="Billing frequency"
              className="mt-7 inline-flex items-center rounded-full border border-emerald-950/10 bg-white p-1 shadow-sm"
            >
              {[false, true].map((yearly) => (
                <button
                  type="button"
                  key={String(yearly)}
                  aria-pressed={annual === yearly}
                  onClick={() => setAnnual(yearly)}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold aria-pressed:bg-[#082d28] aria-pressed:text-white"
                >
                  {yearly ? "Annual" : "Monthly"}
                  {yearly && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-900">
                      Save 20%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PRICING_TIERS.map((tier, i) => {
              const Icon = icons[i];
              const dark = tier.highlighted;
              return (
                <article
                  key={tier.name}
                  className={`flex min-w-0 flex-col rounded-[26px] border p-6 shadow-[0_16px_46px_-24px_#064e3b38] sm:p-7 ${dark ? "border-emerald-900 bg-[radial-gradient(ellipse_at_top_right,#10614e,#082d28_55%)] text-white" : "border-[#d8e8e2] bg-white"}`}
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      className={`size-11 rounded-2xl p-2.5 ${dark ? "bg-white/10 text-emerald-200" : "bg-emerald-50 text-emerald-700"}`}
                    />
                    {dark && (
                      <span className="rounded-full bg-emerald-200 px-3 py-1 text-xs font-bold text-emerald-950">
                        Most popular
                      </span>
                    )}
                  </div>
                  <h2 className="font-display mt-5 text-2xl font-bold tracking-tight">{tier.name}</h2>
                  <p className={`mt-1 text-sm ${dark ? "text-emerald-100" : "text-slate-600"}`}>
                    {tier.badge}
                  </p>
                  <div className="mt-6" aria-live="polite" aria-atomic="true">
                    <p className="flex flex-wrap items-baseline gap-2 text-sm">
                      <span className="sr-only">{tier.name}</span>
                      <strong className="font-display text-4xl tracking-[-.05em] tabular-nums">
                        {inr(tier[rate])}
                      </strong>{" "}
                      / month
                    </p>
                    <p className={`mt-2 text-xs ${dark ? "text-emerald-100" : "text-slate-600"}`}>
                      {annual ? `${inr(tier.annual * 12)} / year + GST` : "Billed monthly + GST"}
                    </p>
                    <p
                      className={`mt-1 text-xs font-semibold ${dark ? "text-emerald-200" : "text-emerald-700"}`}
                    >
                      {annual ? "You save" : "Annual billing saves"} {inr((tier.monthly - tier.annual) * 12)}{" "}
                      a year
                    </p>
                  </div>
                  <Link
                    href={i === 2 ? "/contact" : "/#pilot"}
                    aria-label={tier.cta + " — " + tier.name}
                    className={`my-6 inline-flex items-center justify-center gap-2 rounded-full px-3 py-3.5 text-sm font-semibold ${dark ? "bg-emerald-200 text-emerald-950 hover:bg-emerald-100" : "bg-[#082d28] text-white hover:bg-emerald-800"}`}
                  >
                    {tier.cta} <ArrowRight size={16} />
                  </Link>
                  <p className="border-t border-current/15 pt-5 text-sm font-semibold">{tier.desc}</p>
                  <ul className={`mt-4 space-y-3 text-sm ${dark ? "text-emerald-50" : "text-slate-600"}`}>
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex gap-2.5">
                        <Check
                          size={16}
                          className={`mt-0.5 shrink-0 ${dark ? "text-emerald-300" : "text-emerald-700"}`}
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <p className="mx-auto mt-8 flex max-w-2xl justify-center gap-2 text-sm text-slate-600">
            <ShieldCheck size={18} className="shrink-0 text-emerald-700" />
            If the one-month audit finds less than ₹50,000 in leakage, your first month is free.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1224px] px-4 sm:px-8">
        <div className="grid items-center gap-7 rounded-3xl bg-[#eef9f4] p-6 md:grid-cols-2 md:gap-12 md:p-10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Which plan fits my brand?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Set your monthly quick-commerce sales for a single brand to see a suggested starting plan.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="gmv-slider" className="text-sm font-semibold">
                Monthly sales
              </label>
              <output htmlFor="gmv-slider" className="text-lg font-bold text-emerald-700">
                {sales}
              </output>
            </div>
            <input
              id="gmv-slider"
              type="range"
              min={30}
              max={1000}
              step={10}
              value={lakhs}
              aria-valuetext={sales}
              onChange={(e) => setLakhs(Number(e.target.value))}
              className="my-2 w-full cursor-pointer accent-emerald-700"
            />
            <div className="flex justify-between text-xs text-slate-600">
              <span>₹30 L</span>
              <span>₹10 Cr</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm" aria-live="polite">
            <h3 className="font-display text-xl font-bold">{plan.name}</h3>
            <p className="mt-1 text-sm font-semibold text-emerald-700">
              {inr(fee)}/month + GST · Billed {annual ? "annually" : "monthly"}
            </p>
            <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
              A shortfall of 3%–6% of sales would be {inr(shortfall)}–{inr(shortfall * 2)} per month. At 3%,
              that’s {(shortfall / fee).toFixed(1)}× the plan fee. This example does not predict recoveries.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
