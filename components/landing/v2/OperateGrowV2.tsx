import { AlertTriangle, Check } from "lucide-react";
import { OPERATE_AND_GROW_ROWS } from "./v2-data";

export default function OperateGrowV2() {
  return (
    <section
      aria-labelledby="layers-underneath-heading"
      className="border-t py-20 lg:py-24"
      style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
    >
      <div className="wrap">
        <div className="max-w-[62ch]">
          <h2
            id="layers-underneath-heading"
            className="f-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.1]"
          >
            Operations and growth intelligence underneath the ledger
          </h2>
          <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
            Start with reconciling payouts. When your team is ready, warehouse gates and shelf
            monitoring share the same SKU and PO records.
          </p>
        </div>

        <div className="mt-10 border-t" style={{ borderColor: "var(--v2-edge)" }}>
          {OPERATE_AND_GROW_ROWS.map((layer) => (
            <div
              key={layer.id}
              className="grid gap-8 border-b py-10 lg:grid-cols-12 lg:items-center"
              style={{ borderColor: "var(--v2-rule)" }}
            >
              <div className="lg:col-span-3">
                <h3 className="f-display text-2xl font-bold" style={{ color: "var(--v2-text)" }}>
                  {layer.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                  {layer.promise}
                </p>
              </div>

              <ul className="space-y-2.5 text-sm lg:col-span-5" style={{ color: "var(--v2-text)" }}>
                {layer.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Check
                      size={15}
                      className="mt-1 shrink-0"
                      style={{ color: "var(--v2-mint)" }}
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div
                className="overflow-hidden rounded-lg border lg:col-span-4"
                style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-surface)" }}
              >
                <div
                  className="flex items-center justify-between border-b px-3.5 py-2 text-[11px]"
                  style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
                >
                  <span className="f-mono font-semibold">{layer.name} snapshot</span>
                  <span className="f-mono">Sample data</span>
                </div>
                <div className="divide-y" style={{ borderColor: "var(--v2-rule)" }}>
                  {layer.sampleRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 border-t px-3.5 py-2.5 text-xs first:border-t-0"
                      style={{ borderColor: "var(--v2-rule)" }}
                    >
                      <span className="f-mono truncate" style={{ color: "var(--v2-text)" }}>
                        {row.label}
                      </span>
                      <span
                        className="f-mono inline-flex shrink-0 items-center gap-1 font-medium whitespace-nowrap"
                        style={{ color: row.ok ? "var(--v2-mint)" : "var(--v2-amber)" }}
                      >
                        {row.ok ? (
                          <Check size={12} aria-hidden="true" />
                        ) : (
                          <AlertTriangle size={12} aria-hidden="true" />
                        )}
                        <span>{row.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
