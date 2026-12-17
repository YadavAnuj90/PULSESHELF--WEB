interface TickerItem {
  code: string;
  label: string;
  value: string;
  tone: "emerald" | "amber" | "rose";
}

const TICKER_ITEMS: readonly TickerItem[] = [
  {
    code: "SKU-MAP",
    label: "148 SKUs · EAN-13 & HSN",
    value: "All Channels Linked",
    tone: "emerald",
  },
  {
    code: "BL-PO-88412",
    label: "Order · Double RTV Blocked",
    value: "₹40,000",
    tone: "rose",
  },
  {
    code: "UTR-9021",
    label: "HDFC NEFT Verified",
    value: "₹50,000",
    tone: "emerald",
  },
  {
    code: "PO-71230",
    label: "Hub PO Fill-Rate Audit",
    value: "98.2% Accepted",
    tone: "emerald",
  },
  {
    code: "CLAUSE §4.2",
    label: "Take-Rate Drift",
    value: "+2.0% Flagged",
    tone: "amber",
  },
  {
    code: "BL-MUM-09",
    label: "Stockout & Ad-Waste Breaker",
    value: "₹3,600/day",
    tone: "rose",
  },
  {
    code: "GSTR-2B",
    label: "18% ITC Reconciled",
    value: "0p Variance",
    tone: "emerald",
  },
  {
    code: "LOT-2609",
    label: "FEFO Shelf-Life Gate",
    value: "76% Cleared",
    tone: "emerald",
  },
  {
    code: "TALLY XML",
    label: "Multi-Slab Voucher",
    value: "Dr == Cr",
    tone: "emerald",
  },
];

function TickerTrack({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate}
      className="flex shrink-0 items-center gap-3 pr-3"
    >
      {TICKER_ITEMS.map((item) => {
        const dotColor =
          item.tone === "rose"
            ? "bg-rose-400"
            : item.tone === "amber"
              ? "bg-amber-400"
              : "bg-[#34D399]";
        const valColor =
          item.tone === "rose"
            ? "text-rose-300"
            : item.tone === "amber"
              ? "text-amber-300"
              : "text-[#34D399]";

        return (
          <div
            key={`${duplicate ? "dup-" : ""}${item.code}`}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 backdrop-blur-xs"
          >
            <span className={`size-1.5 shrink-0 rounded-full ${dotColor}`} />
            <span className="font-mono text-[11px] font-bold text-white">
              {item.code}
            </span>
            <span className="text-xs font-medium text-slate-400">
              {item.label}
            </span>
            <span
              className={`font-mono text-[11px] font-bold tabular-nums ${valColor}`}
            >
              {item.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function LiveTelemetryTicker() {
  return (
    <section
      aria-label="Live FinOps Telemetry Signals"
      className="ticker-wrap relative overflow-hidden border-y border-white/10 bg-[#081319] py-3.5"
    >
      {/* Left & Right edge fades */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#081319] to-transparent sm:w-28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#081319] to-transparent sm:w-28"
      />

      <div className="animate-ticker-x">
        <TickerTrack />
        <TickerTrack duplicate />
      </div>
    </section>
  );
}
