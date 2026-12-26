"use client";

import { useState } from "react";
import { FileSpreadsheet, GitCompareArrows, IndianRupee, Moon, Sun } from "lucide-react";
import {
  DateRangePicker,
  EmptyState,
  FilterBar,
  KpiStrip,
  PageHeader,
  Select,
  StatusPill,
} from "@/components/ui-v2";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

export function DesignSystemView() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [platform, setPlatform] = useState("blinkit");
  const [range, setRange] = useState({ from: "2026-12-01", to: "2026-12-26" });

  const recoverable = formatPaiseDetailed(14578000, { compact: true });

  return (
    <div
      data-ui-v2="true"
      data-ui-theme={theme}
      data-density={density}
      className="min-h-screen px-6 py-8"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="PulseShelf UI V2 Design System"
          purpose="Dev-only token, typography, density, and component reference (blocked in production)."
          guide="Toggle light/dark and comfortable/compact density to verify WCAG 2.2 AA contrast pairings."
          badge={{ label: "Dev only", tone: "brand" }}
          actions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
                className="ui-btn-secondary"
              >
                Density: {density}
              </button>
              <button
                type="button"
                onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                className="ui-btn-primary"
              >
                {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
                {theme === "light" ? "Dark" : "Light"}
              </button>
            </div>
          }
        />

        <div className="flex flex-wrap gap-2">
          <StatusPill tone="mint" label="Matched" />
          <StatusPill tone="amber" label="Needs review" />
          <StatusPill tone="coral" label="Trial ended" />
          <StatusPill tone="sky" label="Trial · 12d left" />
          <StatusPill tone="brand" label="Founder" />
          <StatusPill tone="neutral" label="Sample data" />
        </div>

        <KpiStrip
          items={[
            {
              label: "Total recoverable",
              value: recoverable.text,
              fullValue: recoverable.fullText,
              detail: "Exact: " + recoverable.fullText,
              tone: "mint",
              icon: IndianRupee,
            },
            {
              label: "Short receipt delta",
              value: formatPaise(-8128000),
              detail: "BL-PO-88412",
              tone: "coral",
              icon: GitCompareArrows,
            },
            {
              label: "Large BigInt proof",
              value: formatPaise(1425000000, { compact: true }),
              fullValue: formatPaise(1425000000, { decimals: 2 }),
              detail: "Integer BigInt math",
            },
            {
              label: "Status check",
              value: "2 active",
              badge: { label: "1 urgent", tone: "amber" },
            },
          ]}
        />

        <FilterBar
          activeCount={platform ? 1 : 0}
          onClear={() => setPlatform("")}
          primaryAction={
            <button type="button" className="ui-btn-primary">
              Apply
            </button>
          }
        >
          <Select
            label="Platform"
            value={platform}
            onChange={setPlatform}
            className="w-48"
            options={[
              { value: "blinkit", label: "Blinkit" },
              { value: "zepto", label: "Zepto" },
              { value: "instamart", label: "Swiggy Instamart" },
              { value: "minutes", label: "Flipkart Minutes" },
            ]}
          />
          <DateRangePicker
            label="Date range"
            from={range.from}
            to={range.to}
            onChange={setRange}
            className="w-60"
          />
        </FilterBar>

        <EmptyState
          icon={FileSpreadsheet}
          title="No reports imported yet"
          description="Upload a portal CSV or XLSX export to populate your ledger."
          primaryAction={<button type="button" className="ui-btn-primary">Import file</button>}
          secondaryAction={<button type="button" className="ui-btn-secondary">Download template</button>}
          samplePreview={
            <div className="ui-font-mono text-[12px]">
              BL-PO-88412 · {formatPaise(8128000, { decimals: 2 })} · Short receipt
            </div>
          }
        />
      </div>
    </div>
  );
}
