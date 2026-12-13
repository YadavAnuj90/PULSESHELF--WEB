"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ChartNoAxesCombined,
  Check,
  Layers3,
  ShieldCheck,
} from "lucide-react";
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
      <section className="prices">
        <div className="wrap">
          <header className="pricingIntro">
            <div className="kicker">Pricing</div>
            <h1>
              Plans that fit <em>your books.</em>
            </h1>
            <p>Start with a 14-day free pilot. No credit card required.</p>
            <div className="period" role="group" aria-label="Billing frequency">
              {["Monthly", "Annual"].map((x, i) => (
                <button key={x} aria-pressed={annual === !!i} onClick={() => setAnnual(!!i)}>
                  {x}
                  {i === 1 && <span>Save up to 20%</span>}
                </button>
              ))}
            </div>
          </header>
          <div className="plans">
            {PRICING_TIERS.map((t, i) => {
              const Icon = icons[i];
              return (
                <article key={t.name} className={"plan " + (t.highlighted ? "featured" : "")}>
                  <div>
                    <Icon />
                    <span>{["01", "02", "03"][i]}</span>
                  </div>
                  <h2>{t.name}</h2>
                  <p>{t.desc}</p>
                  <div className="price" aria-live="polite">
                    <strong>{inr(t[rate])}</strong> / month
                  </div>
                  <small>
                    {annual ? inr(t.annual * 12) + " billed annually" : "Billed monthly"} + GST
                  </small>
                  <Link
                    className={"psBtn " + (t.highlighted ? "solid" : "outlined")}
                    href={i === 2 ? "/contact" : "/#pilot"}
                  >
                    {t.cta} <ArrowRight size={16} />
                  </Link>
                  <b>
                    {
                      [
                        "1 workspace · 100 SKUs",
                        "1 workspace · 500 SKUs",
                        "20 workspaces · 2,500 SKUs",
                      ][i]
                    }
                  </b>
                  <ul>
                    {t.features.map((f) => (
                      <li key={f}>
                        <Check size={16} />
                        {f === "All four quick-commerce channels"
                          ? "Multi-channel reconciliation"
                          : f}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <p className="mathNote">
            Annual prices show the monthly equivalent. Configured connectors require provider
            access.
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
              Set your monthly quick-commerce sales for a single brand to see a suggested starting
              plan.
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
              A shortfall of 3%–6% of sales would be {inr(shortfall)}–{inr(shortfall * 2)} per
              month. At 3%, that’s {(shortfall / fee).toFixed(1)}× the plan fee. This example does
              not predict recoveries.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
