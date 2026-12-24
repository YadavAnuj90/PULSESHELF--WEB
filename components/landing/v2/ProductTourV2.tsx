"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

type TourScreenId = "reconcile" | "utr" | "claims" | "tax" | "profit" | "copilot";

interface TourScreen {
  id: TourScreenId;
  label: string;
  urlBar: string;
  summary: string;
  callouts: readonly [string, string];
  alt: string;
}

const TOUR_SCREENS: readonly TourScreen[] = [
  {
    id: "reconcile",
    label: "Reconciliation ledger",
    urlBar: "app.pulseshelf.in/reconciliation",
    summary:
      "Match PO, GRN, payout, and debit/credit notes side by side in integer paise across outright and sale-or-return.",
    callouts: [
      "Every discrepancy tied to PO, SKU, and source batch",
      "Separate portal claim status from settled cash",
    ],
    alt: "PulseShelf reconciliation ledger screen showing sample Blinkit, Zepto, and Instamart exceptions for NutriNest Foods (fictitious).",
  },
  {
    id: "utr",
    label: "Bank UTR matching",
    urlBar: "app.pulseshelf.in/reconciliation?tab=bank-utr",
    summary:
      "Import HDFC, ICICI, Axis, or Kotak statement CSVs and separate 'portal settled' from verified NEFT cash in bank.",
    callouts: [
      "Flags short-settled and unmatched UTR credits",
      "Links matched bank references back to PO numbers",
    ],
    alt: "PulseShelf bank UTR matching screen showing matched, short-settled, and unmatched sample NEFT entries for NutriNest Foods (fictitious).",
  },
  {
    id: "claims",
    label: "Claims & proof packs",
    urlBar: "app.pulseshelf.in/claims",
    summary:
      "Track dispute owners, SLA reminders, maker-checker approvals, and SHA-256 proof pack ZIPs with email drafts.",
    callouts: [
      "Distinct maker and checker workflow states",
      "Bundles invoice, signed POD, and QC attachments",
    ],
    alt: "PulseShelf claims desk screen showing sample dispute stages, owners, and deadlines for NutriNest Foods (fictitious).",
  },
  {
    id: "tax",
    label: "GST & TDS desk",
    urlBar: "app.pulseshelf.in/tax",
    summary:
      "Tie out GSTR-2B input tax credit, GSTR-8 Section 52 TCS, and Form 26AS Section 194-O TDS with period locks.",
    callouts: [
      "Detects IGST vs CGST+SGST head mismatches",
      "5-sheet CA workbook & balanced TallyPrime XML export",
    ],
    alt: "PulseShelf GST and Form 26AS statutory matching screen with sample filings for NutriNest Foods (fictitious).",
  },
  {
    id: "profit",
    label: "True SKU profit",
    urlBar: "app.pulseshelf.in/profitability",
    summary:
      "See net contribution per SKU after commission, handling, ad spend, RTV deductions, leakage, and landed COGS.",
    callouts: [
      "Compares actual ACOS against breakeven ACOS",
      "Hidden from ops and agency roles server-side",
    ],
    alt: "PulseShelf SKU profitability waterfall screen showing sample margin and ACOS metrics for NutriNest Foods (fictitious).",
  },
  {
    id: "copilot",
    label: "AI copilot with citations",
    urlBar: "app.pulseshelf.in/intelligence?tab=copilot",
    summary:
      "Ask plain-English finance questions and inspect cited PO, claim, and filing references behind every number.",
    callouts: [
      "Cites underlying authorized workspace records",
      "Respects role-based COGS masking automatically",
    ],
    alt: "PulseShelf AI finance copilot screen showing a cited answer grounded in sample NutriNest Foods (fictitious) records.",
  },
];

export default function ProductTourV2() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [pulseKey, setPulseKey] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = TOUR_SCREENS[activeIdx];

  useEffect(() => {
    const syncTheme = () => {
      const root = document.getElementById("v2-root");
      const attr = root?.getAttribute("data-theme");
      if (attr === "light" || attr === "dark") {
        setTheme(attr);
      } else {
        setTheme(window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
      }
    };
    syncTheme();
    const onTheme = (e: Event) => {
      const t = (e as CustomEvent<{ theme?: "dark" | "light" }>).detail?.theme;
      if (t === "light" || t === "dark") setTheme(t);
    };
    window.addEventListener("pulseshelf:v2-theme", onTheme);
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", syncTheme);
    return () => {
      window.removeEventListener("pulseshelf:v2-theme", onTheme);
      mq.removeEventListener("change", syncTheme);
    };
  }, []);

  // Prefetch next screen image on idle
  useEffect(() => {
    const nextScreen = TOUR_SCREENS[(activeIdx + 1) % TOUR_SCREENS.length];
    const preload = new Image();
    preload.src = `/tour/${nextScreen.id}-${theme}-800.webp`;
  }, [activeIdx, theme]);

  function selectScreen(idx: number) {
    setActiveIdx(idx);
    setPulseKey((k) => k + 1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    const n = TOUR_SCREENS.length;
    let next = idx;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (idx + 1) % n;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (idx - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else return;
    e.preventDefault();
    selectScreen(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      className="border-t py-20 lg:py-24"
      style={{ borderColor: "var(--v2-rule)" }}
      aria-labelledby="tour-heading"
    >
      <div className="wrap">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[62ch]">
            <h2
              id="tour-heading"
              className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
            >
              Inside the real workspace—every screen, live data shape
            </h2>
            <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Captured directly from PulseShelf using a fictitious demo brand. Switch tabs to inspect
              how payouts, bank UTRs, claims, tax tie-outs, margins, and cited AI answers work together.
            </p>
          </div>
          <span
            className="f-mono w-fit rounded border px-2.5 py-1 text-xs"
            style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
          >
            Sample data · fictitious brand
          </span>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Sticky left rail on desktop / scrollable chips on mobile */}
          <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-24">
            <div
              role="tablist"
              aria-label="Product tour screens"
              className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:pb-0"
              style={{ borderColor: "var(--v2-rule)" }}
            >
              {TOUR_SCREENS.map((screen, idx) => {
                const selected = idx === activeIdx;
                return (
                  <button
                    key={screen.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`tour-tab-${screen.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`tour-panel-${screen.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectScreen(idx)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    className="shrink-0 rounded-lg border px-3.5 py-3 text-left transition-colors cursor-pointer lg:w-full lg:rounded-none lg:border-x-0 lg:border-t-0 lg:border-b lg:border-l-[3px] lg:px-4 lg:py-4"
                    style={{
                      borderColor: selected ? "var(--v2-violet)" : "var(--v2-rule)",
                      borderLeftColor: selected ? "var(--v2-violet)" : "transparent",
                      backgroundColor: selected ? "var(--v2-violet-wash)" : "transparent",
                      color: selected ? "var(--v2-text)" : "var(--v2-muted)",
                      minHeight: 44,
                    }}
                  >
                    <span className="f-display block whitespace-nowrap text-sm font-bold lg:text-base">
                      {screen.label}
                    </span>
                    <span
                      className="mt-1 hidden text-xs leading-relaxed lg:block"
                      style={{ color: "var(--v2-muted)" }}
                    >
                      {screen.summary}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right browser frame with neon edge pulse on switch */}
          <div
            id={`tour-panel-${active.id}`}
            role="tabpanel"
            aria-labelledby={`tour-tab-${active.id}`}
            className="min-w-0 lg:col-span-8"
          >
            <div
              key={`${active.id}-${pulseKey}`}
              data-state={pulseKey > 0 ? "matched" : undefined}
              className="overflow-hidden rounded-xl border shadow-2xl"
              style={{
                borderColor: "var(--v2-violet)",
                backgroundColor: "var(--v2-surface)",
              }}
            >
              {/* Browser chrome */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
                style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--v2-rule)" }} />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--v2-rule)" }} />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--v2-rule)" }} />
                  </span>
                  <span
                    className="f-mono truncate rounded px-2 py-0.5 text-[11px]"
                    style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-muted)" }}
                  >
                    {active.urlBar}
                  </span>
                </div>
                <span className="f-mono text-[11px]" style={{ color: "var(--v2-muted)" }}>
                  Sample data · NutriNest Foods (fictitious)
                </span>
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden" style={{ backgroundColor: "var(--v2-ink)" }}>
                <img
                  src={`/tour/${active.id}-${theme}-1440.webp`}
                  srcSet={`/tour/${active.id}-${theme}-800.webp 800w, /tour/${active.id}-${theme}-1440.webp 1440w`}
                  sizes="(max-width: 1024px) 92vw, 760px"
                  width={1440}
                  height={900}
                  alt={active.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              {/* Accessible HTML callout strip */}
              <div
                className="flex flex-col gap-2 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
              >
                <p className="text-xs leading-relaxed lg:hidden" style={{ color: "var(--v2-muted)" }}>
                  {active.summary}
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                  {active.callouts.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 font-medium"
                      style={{ color: "var(--v2-text)" }}
                    >
                      <Check size={14} className="shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden="true" />
                      <span>{c}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
