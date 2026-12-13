"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Calculator,
  Check,
  GitCompareArrows,
  Inbox,
  ShieldCheck,
} from "lucide-react";

const suites = [
  {
    label: "Reconciliation",
    icon: GitCompareArrows,
    href: "/reconciliation",
    image: "vault-archive",
    title: "Find the gap between shipped and paid.",
    summary:
      "Match purchase orders, receipts and invoices to bank transfers. See which deductions need a closer look.",
    features: [
      "Check partial receipts and duplicate returns",
      "Track dispute deadlines",
      "Bundle documents into a claim",
    ],
  },
  {
    label: "Inventory",
    icon: ShieldCheck,
    href: "/stockouts",
    image: "hero-qcomm",
    title: "Catch expiry risks before dispatch.",
    summary:
      "Check each batch against channel requirements and decide which stores need replenishment first.",
    features: [
      "Validate barcodes, MRP and shelf life",
      "Prioritise batches by expiry",
      "Export pick lists by city and store",
    ],
  },
  {
    label: "Margins",
    icon: BarChart3,
    href: "/profitability",
    image: "services-command",
    title: "See what each SKU earns.",
    summary:
      "Follow each sale through commissions, product costs, advertising and deductions to see the margin you keep.",
    features: [
      "Compare billed fees with agreed rates",
      "Flag ad spend on sold-out products",
      "Model pricing and ad spend changes",
    ],
  },
  {
    label: "Accounting",
    icon: Calculator,
    href: "/tax",
    image: "vault-archive",
    title: "Close the books with a clear trail.",
    summary: "Trace each tax entry to a payment and keep unresolved claims separate from settled sales.",
    features: [
      "Match GSTR-2B, GSTR-8 and Form 26AS",
      "Separate GST, TCS and TDS entries",
      "Export to TallyPrime or sync Zoho Books",
    ],
  },
  {
    label: "Agencies & CAs",
    icon: Building2,
    href: "/portfolio",
    image: "services-command",
    title: "Manage up to 20 brands from one login.",
    summary: "Review performance across clients while controlling which teams can see costs and margins.",
    features: ["Switch between brand workspaces", "Limit access by role", "Share branded audit reports"],
  },
  {
    label: "Imports",
    icon: Inbox,
    href: "/imports",
    image: "hero-qcomm",
    title: "Bring channel files into one place.",
    summary:
      "Upload exports or forward portal emails. Keep the original documents available for every reconciliation.",
    features: [
      "Import all four channels",
      "Match columns across file formats",
      "Reprocess archived files when formats change",
    ],
  },
];

export default function ServicesShowcase() {
  const [active, setActive] = useState(0);
  const suite = suites[active];
  return (
    <section id="services" className="bg-[#082d28] px-5 py-16 text-white sm:px-8 md:py-20">
      <div className="mx-auto max-w-[1160px]" id="features">
        <div id="how" className="scroll-mt-28 text-center">
          <p className="text-[11px] font-bold tracking-[.15em] text-emerald-300 uppercase">Product tour</p>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-[-.045em] text-balance md:text-5xl">
            From the warehouse to your books.
          </h2>
        </div>
        <div
          id="audience"
          role="group"
          aria-label="Explore workflows"
          className="mt-9 grid scroll-mt-28 grid-cols-2 justify-center gap-2 sm:flex sm:flex-wrap"
        >
          {suites.map(({ label, icon: Icon }, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={active === i}
              onClick={() => setActive(i)}
              className="flex items-center justify-center gap-2 rounded-full border border-white/20 px-2 py-3 text-xs font-medium text-emerald-50 hover:border-emerald-300 aria-pressed:bg-emerald-100 aria-pressed:text-emerald-950 sm:px-4 sm:text-sm"
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-10 grid items-center gap-8 md:grid-cols-2 lg:gap-16" aria-live="polite">
          <div>
            <h3 className="font-display text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {suite.title}
            </h3>
            <p className="mt-4 leading-relaxed text-emerald-50/75">{suite.summary}</p>
            <ul className="my-6 space-y-3 text-sm">
              {suite.features.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <Check className="shrink-0 text-emerald-300" size={17} />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={suite.href}
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:underline"
            >
              Open {suite.label} <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="relative aspect-[1.6] overflow-hidden rounded-3xl bg-white">
            <Image
              src={`/images/${suite.image}-3d.jpg`}
              fill
              alt=""
              className="object-cover"
              sizes="(min-width: 768px) 550px, 100vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
