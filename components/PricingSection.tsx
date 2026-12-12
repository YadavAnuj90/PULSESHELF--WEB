"use client";

import { useState } from "react";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { PRICING_TIERS } from "@/lib/data";
import { SectionHead } from "./Problem";
import Reveal from "./Reveal";

function formatLakhs(rupees: number) {
  if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(2)} L`;
  }
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

export default function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const [monthlyGmvLakhs, setMonthlyGmvLakhs] = useState(120);

  const estLeakageMin = monthlyGmvLakhs * 100000 * 0.03;
  const estLeakageMax = monthlyGmvLakhs * 100000 * 0.06;
  const recommendedCost = monthlyGmvLakhs > 150 ? 24999 : 14999;
  const estRoi = Math.round(estLeakageMin / recommendedCost);

  return (
    <section id="pricing" className="bg-white py-16 md:py-20">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <SectionHead
          eyebrow="Transparent INR Pricing"
          title={
            <>
              Pays for itself in the{" "}
              <span className="text-gradient">first 48 hours.</span>
            </>
          }
          sub="No demo-gated enterprise quotes. Backed by our ₹50,000 minimum leakage discovery guarantee on every 14-day pilot, with 18% GST ITC invoices."
        />

        {/* Interactive ROI Calculator */}
        <Reveal
          delay={60}
          className="mx-auto mt-10 max-w-4xl rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-[#F7F8FA] via-emerald-50/45 to-teal-50/45 p-6 shadow-sm sm:p-8"
        >
          <div className="grid items-center gap-6 md:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="gmv-slider" className="text-sm font-semibold text-[#0B0F14]">
                  Your Monthly Quick-Commerce GMV
                </label>
                <span className="font-display text-xl font-bold text-gradient">
                  {monthlyGmvLakhs >= 100
                    ? `₹${(monthlyGmvLakhs / 100).toFixed(2)} Cr/mo`
                    : `₹${monthlyGmvLakhs} L/mo`}
                </span>
              </div>
              <input
                id="gmv-slider"
                type="range"
                min={30}
                max={1000}
                step={10}
                value={monthlyGmvLakhs}
                onChange={(e) => setMonthlyGmvLakhs(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#059669]"
              />
              <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-500">
                <span>₹30L/mo</span>
                <span>₹2.5 Cr/mo</span>
                <span>₹5 Cr/mo</span>
                <span>₹10 Cr/mo</span>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/70 bg-white p-5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Typical Monthly Leakage (3%–6%)
              </p>
              <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[#0B0F14]">
                {formatLakhs(estLeakageMin)} – {formatLakhs(estLeakageMax)}
              </p>
              <p className="mt-2 text-xs font-semibold text-[#047857]">
                Estimated ~{estRoi}x return vs. ₹{recommendedCost.toLocaleString("en-IN")}/mo plan
              </p>
            </div>
          </div>
        </Reveal>

        {/* Billing Toggle */}
        <div className="mt-10 flex items-center justify-center gap-3">
          <span className={`text-sm ${!annual ? "font-semibold text-[#0B0F14]" : "text-slate-500"}`}>
            Monthly
          </span>
          <button
            type="button"
            onClick={() => setAnnual((v) => !v)}
            aria-label="Toggle annual billing"
            className="relative h-7 w-13 rounded-full border border-slate-300 bg-slate-200 p-1 transition"
          >
            <span
              className={`block h-5 w-5 rounded-full transition-transform ${
                annual
                  ? "translate-x-6 bg-gradient-to-r from-[#047857] to-[#059669]"
                  : "translate-x-0 bg-[#0B0F14]"
              }`}
            />
          </button>
          <span className={`text-sm ${annual ? "font-semibold text-[#0B0F14]" : "text-slate-500"}`}>
            Annual{" "}
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-[#047857]">
              Save 20%
            </span>
          </span>
        </div>

        {/* Tier Cards */}
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier, idx) => {
            const price = annual ? tier.annual : tier.monthly;
            return (
              <Reveal
                key={tier.name}
                delay={idx * 80}
                className={`relative flex flex-col justify-between rounded-2xl p-7 ${
                  tier.highlighted ? "card-gradient-border" : "card-corp"
                }`}
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      tier.highlighted
                        ? "bg-gradient-to-r from-[#047857] to-[#059669] text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {tier.badge}
                  </span>
                  <h3 className="font-display mt-4 text-2xl font-bold text-[#0B0F14]">
                    {tier.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{tier.desc}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-bold tabular-nums text-[#0B0F14]">
                      ₹{price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-sm text-slate-500">/ month + GST</span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-slate-200 pt-6 text-sm text-slate-700">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check size={16} className="mt-0.5 shrink-0 text-[#10B981]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#pilot"
                  className={`mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm ${
                    tier.highlighted ? "btn-brand" : "btn-outline"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight size={15} />
                </a>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={120} className="mt-8 flex items-center justify-center gap-2 text-center text-xs font-medium text-slate-500">
          <ShieldCheck size={15} className="text-[#10B981]" />
          <span>
            Risk-reversal guarantee: If our 1-month audit uncovers under ₹50,000 in leakage, your first month is 100% free.
          </span>
        </Reveal>
      </div>
    </section>
  );
}
