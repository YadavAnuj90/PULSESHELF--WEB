import { AlertTriangle } from "lucide-react";
import { HERO_LEDGERS, formatInr } from "./v2-data";

const ITEMS = HERO_LEDGERS.flatMap((ledger) =>
  ledger.rows
    .filter((row) => row.status === "gap")
    .map((row) => ({
      key: row.id,
      platform: ledger.label,
      po: row.poRef,
      reason: row.reason,
      gap: row.gapInr,
    })),
);

function Chips({ hidden }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={hidden || undefined}>
      {ITEMS.map((item) => (
        <li
          key={item.key}
          className="f-mono inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs"
          style={{
            borderColor: "var(--v2-rule)",
            backgroundColor: "var(--v2-surface)",
            color: "var(--v2-muted)",
          }}
        >
          <AlertTriangle size={12} className="t-amber shrink-0" aria-hidden="true" />
          <span className="t-text font-semibold">{item.reason}</span>
          <span>
            {item.platform} · {item.po}
          </span>
          <span className="t-amber font-semibold">−{formatInr(item.gap)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Looping strip of the gap types the engine flags. Sample data only. */
export default function LeakTicker() {
  return (
    <section
      aria-label="Examples of gaps PulseShelf flags (sample data)"
      className="relative border-y py-4"
      style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
    >
      <div className="wrap flex items-center gap-4">
        <span className="f-mono hidden shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] t-muted sm:block">
          Sample data · gaps flagged
        </span>
        <div className="marquee-wrap min-w-0 flex-1">
          <div className="marquee">
            <Chips />
            <Chips hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
