"use client";

import { useRef, useState } from "react";
import { Check, EyeOff } from "lucide-react";
import { formatInr } from "./v2-data";

type RoleKey = "founder" | "ca" | "ops" | "agency";

interface RoleSpec {
  id: RoleKey;
  label: string;
  job: string;
  access: string;
  cogsVisible: boolean;
  apiNote: string;
}

const ROLES: readonly RoleSpec[] = [
  {
    id: "founder",
    label: "Founder",
    job: "See true cash owed, bank-verified recoveries, and net SKU margin after every deduction and ad rupee.",
    access: "Full workspace control, billing, tax period unlocks, and DPDP data export or purge.",
    cogsVisible: true,
    apiNote: "Unmasked response: costs, net margin, and breakeven ACOS returned.",
  },
  {
    id: "ca",
    label: "CA",
    job: "Close GSTR-2B, GSTR-8, and Form 26AS faster, lock tax periods, export balanced TallyPrime XML or Zoho entries, and oversee up to 20 client brands.",
    access: "Full financial, cost, audit, and independent approval controls (cannot purge workspace or unlock closed periods).",
    cogsVisible: true,
    apiNote: "Unmasked response: full cost and tax reconciliation figures returned.",
  },
  {
    id: "ops",
    label: "Ops",
    job: "Run daily PO fulfilment, FEFO batch allocation, dock QC, dark-store availability checks, and claim evidence uploads.",
    access: "Supply, warehouse, and claims desk only. Cost and margin values are stripped server-side.",
    cogsVisible: false,
    apiNote: "CogsMaskingInterceptor sets cost and margin keys to null server-side.",
  },
  {
    id: "agency",
    label: "Agency",
    job: "Monitor shelf visibility, availability, and ad ROAS across client brands without seeing factory costs.",
    access: "Scoped brand views with no access to tax, billing, team settings, or audit logs. Cost hiding is on by default.",
    cogsVisible: false,
    apiNote: "Hidden by default via workspace setting (cogsHiddenForAgency: true).",
  },
];

const SAMPLE_SKUS = [
  { sku: "NN-PBAR-60", payout: 299_440, deductions: 81_280, cogs: 168, marginPct: 24.6, breakevenAcos: 31.2 },
  { sku: "NN-OATS-1K", payout: 295_300, deductions: 70_200, cogs: 142, marginPct: 28.4, breakevenAcos: 34.8 },
  { sku: "NN-MKH-90", payout: 181_920, deductions: 56_280, cogs: 58, marginPct: 21.8, breakevenAcos: 29.5 },
  { sku: "NN-EL-20", payout: 155_020, deductions: 45_980, cogs: 108, marginPct: 19.2, breakevenAcos: 26.0 },
] as const;

export default function RoleSwitcherV2() {
  const [roleIdx, setRoleIdx] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const role = ROLES[roleIdx];

  function selectRole(idx: number) {
    const nextHidden = !ROLES[idx].cogsVisible;
    const prevHidden = !role.cogsVisible;
    if (nextHidden !== prevHidden) {
      setTransitioning(true);
      window.setTimeout(() => setTransitioning(false), 240);
    }
    setRoleIdx(idx);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % ROLES.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + ROLES.length) % ROLES.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ROLES.length - 1;
    else return;
    e.preventDefault();
    selectRole(next);
    tabRefs.current[next]?.focus();
  }

  const jsonPreview = role.cogsVisible
    ? `{
  "sku": "NN-PBAR-60",
  "baseCogs": 168,
  "netMarginPct": 24.6,
  "breakevenAcosPct": 31.2
}`
    : `{
  "sku": "NN-PBAR-60",
  "baseCogs": null,
  "netMarginPct": null,
  "breakevenAcosPct": null
}`;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Preview workspace data by role"
          className="inline-flex flex-wrap gap-1.5"
        >
          {ROLES.map((r, idx) => {
            const selected = idx === roleIdx;
            return (
              <button
                key={r.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`role-tab-${r.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls="role-panel-view"
                tabIndex={selected ? 0 : -1}
                onClick={() => selectRole(idx)}
                onKeyDown={(e) => onKeyDown(e, idx)}
                className="f-mono min-h-[44px] rounded-lg border px-4 text-xs font-semibold transition-colors cursor-pointer sm:text-sm"
                style={{
                  borderColor: selected ? "var(--v2-violet)" : "var(--v2-edge)",
                  backgroundColor: selected ? "var(--v2-violet-wash)" : "transparent",
                  color: selected ? "var(--v2-violet)" : "var(--v2-text)",
                }}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <span
          className="f-mono inline-flex w-fit items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold"
          style={{
            borderColor: role.cogsVisible ? "var(--v2-mint)" : "var(--v2-amber)",
            backgroundColor: role.cogsVisible ? "var(--v2-mint-wash)" : "var(--v2-amber-wash)",
            color: role.cogsVisible ? "var(--v2-mint)" : "var(--v2-amber)",
          }}
        >
          {role.cogsVisible ? (
            <Check size={13} aria-hidden="true" />
          ) : (
            <EyeOff size={13} aria-hidden="true" />
          )}
          <span>Cost data: {role.cogsVisible ? "Visible" : role.id === "agency" ? "Hidden by default" : "Hidden (null)"}</span>
        </span>
      </div>

      <div id="role-panel-view" role="tabpanel" aria-labelledby={`role-tab-${role.id}`} className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-8">
          <div
            className="overflow-hidden rounded-xl border"
            style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-ink)" }}
          >
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Role-scoped sample SKU table">
              <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                <thead>
                  <tr style={{ backgroundColor: "var(--v2-raised)", color: "var(--v2-muted)" }}>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-3 py-3 text-right font-medium">Net payout</th>
                    <th className="px-3 py-3 text-right font-medium">Deductions</th>
                    <th className="px-3 py-3 text-right font-medium">Unit COGS</th>
                    <th className="px-3 py-3 text-right font-medium">Net margin</th>
                    <th className="px-4 py-3 text-right font-medium">Breakeven ACOS</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_SKUS.map((row) => (
                    <tr
                      key={row.sku}
                      className="border-t"
                      style={{ borderColor: "var(--v2-rule)" }}
                    >
                      <td className="f-mono px-4 py-3.5 font-semibold" style={{ color: "var(--v2-text)" }}>
                        {row.sku}
                      </td>
                      <td className="f-mono px-3 py-3.5 text-right" style={{ color: "var(--v2-text)" }}>
                        {formatInr(row.payout)}
                      </td>
                      <td className="f-mono px-3 py-3.5 text-right" style={{ color: "var(--v2-amber)" }}>
                        −{formatInr(row.deductions)}
                      </td>

                      {[
                        formatInr(row.cogs),
                        `${row.marginPct.toFixed(1)}%`,
                        `${row.breakevenAcos.toFixed(1)}%`,
                      ].map((val, cIdx) => (
                        <td key={cIdx} className="f-mono px-3 py-3.5 text-right last:px-4">
                          <span
                            className="inline-flex items-center gap-1 transition-all duration-200"
                            style={{
                              filter: transitioning ? "blur(6px)" : "none",
                              color: role.cogsVisible ? "var(--v2-mint)" : "var(--v2-muted)",
                            }}
                          >
                            {role.cogsVisible ? (
                              val
                            ) : (
                              <>
                                <EyeOff size={12} aria-hidden="true" />
                                <span>null</span>
                              </>
                            )}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              className="flex flex-col gap-1 border-t px-4 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
            >
              <span style={{ color: "var(--v2-text)" }}>
                <strong>{role.label}:</strong> {role.job}
              </span>
            </div>
            <p className="border-t px-4 py-2.5 text-xs" style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}>
              {role.access}
            </p>
          </div>
        </div>

        {/* Live API masking proof */}
        <div
          className="rounded-xl border p-5 lg:col-span-4"
          style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-ink)" }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="f-mono font-semibold" style={{ color: "var(--v2-text)" }}>
              GET /api/skus
            </span>
            <span className="f-mono text-[11px]" style={{ color: "var(--v2-muted)" }}>
              Sample data
            </span>
          </div>
          <pre
            className="f-mono mt-3 overflow-x-auto rounded-lg border p-3.5 text-xs leading-relaxed"
            style={{
              borderColor: role.cogsVisible ? "var(--v2-mint)" : "var(--v2-amber)",
              backgroundColor: role.cogsVisible ? "var(--v2-mint-wash)" : "var(--v2-amber-wash)",
              color: "var(--v2-text)",
            }}
          >
            {jsonPreview}
          </pre>
          <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--v2-muted)" }}>
            {role.apiNote}
          </p>
        </div>
      </div>
    </div>
  );
}
