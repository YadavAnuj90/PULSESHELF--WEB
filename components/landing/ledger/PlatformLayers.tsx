"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Check, FileCheck2, PackageCheck, TrendingUp } from "lucide-react";

type LayerId = "recover" | "operate" | "grow";

interface LayerSpec {
  id: LayerId;
  name: string;
  tagline: string;
  description: string;
  capabilities: readonly string[];
  visualTitle: string;
  visualMeta: string;
  rows: readonly {
    col1: string;
    col2: string;
    col3: string;
    tone: "mint" | "amber" | "neutral";
  }[];
  footnote: string;
}

const LAYERS: readonly LayerSpec[] = [
  {
    id: "recover",
    name: "Recover",
    tagline: "Reconciliation, bank UTRs, claims & statutory tax",
    description:
      "Start here. Tie every purchase order, GRN, deduction, credit note, and bank UTR into one integer-paise ledger—then close GST, TDS, and Tally books without manual spreadsheets.",
    capabilities: [
      "Three-way PO, GRN, payout, and debit/credit-note matching (outright & sale-or-return)",
      "HDFC, ICICI, Axis, and Kotak bank UTR verification separating claim accepted from cash in bank",
      "Claims desk with maker-checker approval, evidence vault, SHA-256 proof packs & email drafts",
      "GSTR-2B, GSTR-8, Form 26AS tie-outs, period locks, TallyPrime XML, Zoho Books sync & CA workbook",
      "True SKU profitability, rate-card drift audit, CFO board PDF & cited AI finance copilot",
    ],
    visualTitle: "Claims & UTR recovery ledger",
    visualMeta: "Dr = Cr · Integer paise",
    rows: [
      {
        col1: "CLM-2604 · Blinkit",
        col2: "Duplicate RTV · Proof ZIP ready",
        col3: "₹48,200 · Pending checker",
        tone: "amber",
      },
      {
        col1: "UTR-9021 · HDFC NEFT",
        col2: "CN-BL-8410 cleared in bank",
        col3: "₹1,08,500 · Verified",
        tone: "mint",
      },
      {
        col1: "GSTR-8 · Sec 52 TCS",
        col2: "Nov 2026 period · Locked by CA",
        col3: "₹0 variance · Tied",
        tone: "mint",
      },
      {
        col1: "Rate-card drift · Zepto",
        col2: "Billed 20% vs contracted 18%",
        col3: "₹22,640 · Flagged",
        tone: "amber",
      },
    ],
    footnote: "AI copilot citations link every answer back to the underlying PO, UTR, or filing row.",
  },
  {
    id: "operate",
    name: "Operate",
    tagline: "OMS, FEFO warehouse, PIN availability & replenishment",
    description:
      "Prevent short GRNs and expiry rejections before trucks leave your warehouse, while tracking stockouts across dark stores and PIN codes.",
    capabilities: [
      "Unified order management from PO intake to delivery, GRN, and financial closure",
      "Multi-warehouse zones/bins, immutable stock ledger & mobile barcode scanning",
      "60–75% FEFO shelf-life gatekeeper & dock QC checks (EAN-13, FSSAI, MRP)",
      "Dark-store & PIN-code availability radar with automated stockout incident alerts",
      "Constraint-aware demand forecasting and replenishment dispatch recommendations",
    ],
    visualTitle: "Pre-dispatch FEFO & dark-store radar",
    visualMeta: "Warehouse + PIN operations",
    rows: [
      {
        col1: "Lot B26-114 · PBAR-60G",
        col2: "74% shelf life remaining (gate ≥70%)",
        col3: "FEFO pass · Ready",
        tone: "mint",
      },
      {
        col1: "PIN 560038 · Zepto",
        col2: "Bengaluru hub · 0 units reported",
        col3: "OOS alert · Restock 80",
        tone: "amber",
      },
      {
        col1: "Dock QC · PO-9108",
        col2: "EAN-13 + FSSAI + MRP verified",
        col3: "ASN PDF ready",
        tone: "mint",
      },
      {
        col1: "Replenishment · OATS-1KG",
        col2: "4.2 days cover vs 7-day target",
        col3: "Dispatch 140 units",
        tone: "amber",
      },
    ],
    footnote: "Inventory movements stay linked to POs so warehouse records feed straight into claim proof.",
  },
  {
    id: "grow",
    name: "Grow",
    tagline: "Search rank, competitor prices & ad ROAS",
    description:
      "Connect shelf visibility and marketplace ad spend directly to stock availability and SKU margins—using brand exports and licensed feeds where data is available.",
    capabilities: [
      "Keyword watchlist tracking organic vs. sponsored rank and Top-10 share of shelf",
      "Competitor price, promo tag, and per-100g/ml unit-parity monitoring across cities",
      "Unified ad report ingestion across Blinkit, Zepto, Instamart, and BigBasket",
      "Explainable Pause / Cut / Scale ad action queue tied to live OOS status & breakeven ACOS",
      "1-click console action sheet CSV export with human approval on every change",
    ],
    visualTitle: "Shelf rank & ad ROAS action queue",
    visualMeta: "Where data is available",
    rows: [
      {
        col1: "“protein bar” · Blinkit",
        col2: "Organic slipped #2 → #6 (Fold 1 lost)",
        col3: "Defend rank · Flagged",
        tone: "amber",
      },
      {
        col1: "Zepto Mumbai · PBAR-60G",
        col2: "3 of 4 dark stores OOS while ads active",
        col3: "Pause OOS bleed",
        tone: "amber",
      },
      {
        col1: "Instamart Delhi · MKH-90G",
        col2: "5.4× ROAS · 96% in-stock · Budget cap",
        col3: "Scale +25% · Ready",
        tone: "mint",
      },
      {
        col1: "Price parity · 100g norm",
        col2: "Rival Flash Deal ₹14/100g below brand",
        col3: "Undercut alert",
        tone: "amber",
      },
    ],
    footnote: "All ad and shelf actions require human approval; COGS stays hidden from agency and ops roles.",
  },
];

export default function PlatformLayers() {
  const [active, setActive] = useState<LayerId>("recover");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = LAYERS.find((l) => l.id === active) ?? LAYERS[0];

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % LAYERS.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = (idx - 1 + LAYERS.length) % LAYERS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = LAYERS.length - 1;
    else return;
    e.preventDefault();
    setActive(LAYERS[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5">
        <div
          role="tablist"
          aria-label="PulseShelf platform layers"
          className="flex flex-col border-t"
          style={{ borderColor: "var(--rule)" }}
        >
          {LAYERS.map((layer, idx) => {
            const selected = layer.id === active;
            const Icon =
              layer.id === "recover"
                ? FileCheck2
                : layer.id === "operate"
                  ? PackageCheck
                  : TrendingUp;
            return (
              <button
                key={layer.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`layer-tab-${layer.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`layer-panel-${layer.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(layer.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className="flex min-h-[72px] w-full items-start gap-3.5 border-b border-l-2 px-4 py-4 text-left transition-colors cursor-pointer"
                style={{
                  borderBottomColor: "var(--rule)",
                  borderLeftColor: selected ? "var(--brand)" : "transparent",
                  backgroundColor: selected ? "var(--surface)" : "transparent",
                }}
              >
                <Icon
                  size={18}
                  className="mt-0.5 shrink-0"
                  style={{ color: selected ? "var(--brand)" : "var(--text-muted)" }}
                  aria-hidden="true"
                />
                <div>
                  <span
                    className="ledger-display block text-lg font-bold"
                    style={{ color: "var(--text)" }}
                  >
                    {layer.name}
                  </span>
                  <span className="mt-0.5 block text-sm" style={{ color: "var(--text-muted)" }}>
                    {layer.tagline}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`layer-panel-${current.id}`}
        role="tabpanel"
        aria-labelledby={`layer-tab-${current.id}`}
        className="lg:col-span-7"
      >
        <p className="max-w-[62ch] text-base leading-relaxed" style={{ color: "var(--text)" }}>
          {current.description}
        </p>

        <ul className="mt-5 space-y-2 text-sm" style={{ color: "var(--text-muted)" }}>
          {current.capabilities.map((cap) => (
            <li key={cap} className="flex items-start gap-2.5">
              <Check size={15} className="mt-1 shrink-0" style={{ color: "var(--mint)" }} aria-hidden="true" />
              <span>{cap}</span>
            </li>
          ))}
        </ul>

        {/* Faithful ledger visual for the active layer */}
        <div
          className="mt-7 overflow-hidden rounded-[10px] border"
          style={{ borderColor: "var(--rule)", backgroundColor: "var(--surface)" }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
            style={{ borderColor: "var(--rule)", backgroundColor: "var(--surface-raised)" }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                {current.visualTitle}
              </p>
              <p className="ledger-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                {current.visualMeta}
              </p>
            </div>
            <span
              className="ledger-mono rounded-sm border px-2 py-0.5 text-[11px]"
              style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}
            >
              Sample data
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[460px] divide-y" style={{ borderColor: "var(--rule)" }}>
              {current.rows.map((r) => (
                <div
                  key={r.col1}
                  className="grid grid-cols-[1.1fr_1.4fr_1fr] items-center gap-3 border-t px-4 py-3 text-xs first:border-t-0"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <span className="ledger-mono font-medium" style={{ color: "var(--text)" }}>
                    {r.col1}
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>{r.col2}</span>
                  <span
                    className="inline-flex items-center justify-end gap-1.5 text-right font-medium"
                    style={{
                      color: r.tone === "mint" ? "var(--mint)" : "var(--amber)",
                    }}
                  >
                    {r.tone === "mint" ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={13} aria-hidden="true" />
                    )}
                    <span className="ledger-num">{r.col3}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p
            className="border-t px-4 py-2.5 text-xs"
            style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}
          >
            {current.footnote}
          </p>
        </div>
      </div>
    </div>
  );
}
