"use client";

import { useRef, useState } from "react";
import { Check, EyeOff, Link2, Minus } from "lucide-react";

type EvidenceTab = "audit" | "roles";

const AUDIT_SAMPLE = [
  {
    seq: "#416",
    action: "CLAIM_SUBMITTED",
    actor: "ops@brand.in (ops)",
    detail: "CLM-2604 · Short GRN · Proof ZIP SHA-256 attached",
    prevHash: "9f2a…7c10",
    entryHash: "4e81…d3a9",
  },
  {
    seq: "#417",
    action: "CLAIM_APPROVED",
    actor: "ca@firm.in (ca)",
    detail: "Maker ≠ Checker enforced · Ready for KAM dispatch",
    prevHash: "4e81…d3a9",
    entryHash: "a1c4…88b2",
  },
  {
    seq: "#418",
    action: "TAX_PERIOD_LOCKED",
    actor: "ca@firm.in (ca)",
    detail: "Period 2026-11 locked · GSTR-2B & 26AS immutable",
    prevHash: "a1c4…88b2",
    entryHash: "7d09…f51e",
  },
] as const;

const MATRIX_ROWS = [
  { capability: "COGS, landed cost & net margin", founder: "Full", ca: "Full", ops: "Hidden", agency: "Hidden" },
  { capability: "Bank UTR statements & tax close", founder: "Full", ca: "Full", ops: "None", agency: "None" },
  { capability: "Claims evidence & proof upload", founder: "Full", ca: "Review", ops: "Submit", agency: "None" },
  { capability: "Shelf rank, price & ad views", founder: "Full", ca: "Read", ops: "Read", agency: "Scoped" },
  { capability: "Tax period unlock & DPDP purge", founder: "Full", ca: "None", ops: "None", agency: "None" },
] as const;

function CellBadge({ value }: { value: string }) {
  if (value === "Hidden") {
    return (
      <span className="inline-flex items-center gap-1 font-medium" style={{ color: "var(--amber)" }}>
        <EyeOff size={12} aria-hidden="true" />
        <span>Hidden</span>
      </span>
    );
  }
  if (value === "None") {
    return (
      <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
        <Minus size={12} aria-hidden="true" />
        <span>None</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-medium" style={{ color: "var(--mint)" }}>
      <Check size={12} aria-hidden="true" />
      <span>{value}</span>
    </span>
  );
}

export default function SecurityEvidence() {
  const [tab, setTab] = useState<EvidenceTab>("audit");
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabs: Array<{ id: EvidenceTab; label: string }> = [
    { id: "audit", label: "Audit chain" },
    { id: "roles", label: "Role matrix" },
  ];

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setTab(tabs[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div
      className="overflow-hidden rounded-[10px] border"
      style={{ borderColor: "var(--rule)", backgroundColor: "var(--surface)" }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{ borderColor: "var(--rule)", backgroundColor: "var(--surface-raised)" }}
      >
        <div role="tablist" aria-label="Security evidence views" className="flex items-center gap-1">
          {tabs.map((t, idx) => {
            const selected = t.id === tab;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                id={`sec-tab-${t.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`sec-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onKeyDown(e, idx)}
                className="min-h-[44px] rounded px-3 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: selected ? "var(--brand-bg)" : "transparent",
                  color: selected ? "var(--brand)" : "var(--text-muted)",
                  border: selected ? "1px solid var(--brand)" : "1px solid transparent",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <span
          className="ledger-mono rounded-sm border px-2 py-0.5 text-[11px]"
          style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}
        >
          Sample data
        </span>
      </div>

      {tab === "audit" ? (
        <div
          id="sec-panel-audit"
          role="tabpanel"
          aria-labelledby="sec-tab-audit"
          className="divide-y"
        >
          {AUDIT_SAMPLE.map((entry) => (
            <div
              key={entry.seq}
              className="border-t px-4 py-3.5 text-xs first:border-t-0"
              style={{ borderColor: "var(--rule)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="ledger-mono font-semibold" style={{ color: "var(--text)" }}>
                  {entry.seq} · {entry.action}
                </span>
                <span className="ledger-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {entry.actor}
                </span>
              </div>
              <p className="mt-1" style={{ color: "var(--text-muted)" }}>
                {entry.detail}
              </p>
              <p
                className="ledger-mono mt-2 inline-flex flex-wrap items-center gap-1.5 text-[11px]"
                style={{ color: "var(--mint)" }}
              >
                <Link2 size={12} aria-hidden="true" />
                <span>prev {entry.prevHash}</span>
                <span aria-hidden="true">→</span>
                <span>hash {entry.entryHash}</span>
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div
          id="sec-panel-roles"
          role="tabpanel"
          aria-labelledby="sec-tab-roles"
          className="overflow-x-auto"
        >
          <table className="w-full min-w-[480px] border-collapse text-left text-xs">
            <thead>
              <tr style={{ color: "var(--text-muted)" }}>
                <th className="px-4 py-2.5 font-medium">Data boundary</th>
                <th className="px-3 py-2.5 font-medium">Founder</th>
                <th className="px-3 py-2.5 font-medium">CA</th>
                <th className="px-3 py-2.5 font-medium">Ops</th>
                <th className="px-3 py-2.5 font-medium">Agency</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((row) => (
                <tr key={row.capability} className="border-t" style={{ borderColor: "var(--rule)" }}>
                  <td className="px-4 py-3 font-medium" style={{ color: "var(--text)" }}>
                    {row.capability}
                  </td>
                  <td className="px-3 py-3">
                    <CellBadge value={row.founder} />
                  </td>
                  <td className="px-3 py-3">
                    <CellBadge value={row.ca} />
                  </td>
                  <td className="px-3 py-3">
                    <CellBadge value={row.ops} />
                  </td>
                  <td className="px-3 py-3">
                    <CellBadge value={row.agency} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
