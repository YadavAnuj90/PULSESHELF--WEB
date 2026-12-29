"use client";

import { useState, useEffect, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Download,
  FileText,
  FolderOpen,
  History,
  Layers,
  LineChart,
  PieChart,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Wallet,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyState,
  MonthPicker,
  PlatformBadge,
  Select,
  SingleDatePicker,
  StatusPill,
} from "@/components/ui-v2";
import { apiFetch, getStoredToken } from "@/lib/api";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

type Metric = Record<string, number | null>;
type Entry = {
  id: string;
  actor: string;
  authorId: string;
  sequence: number;
  createdAt: string;
  payload: { kind: string; target?: string; [k: string]: unknown };
};
type Report = {
  month: string;
  revision: number;
  financeRevision: number;
  total: Metric | null;
  summary: string;
  budget: Metric | null;
  gap: number | null;
  issues: string[];
  digest: string;
  review?: Entry;
  dimensions: string[];
  costs: string[];
  groups: Record<string, (Metric & { label: string })[]>;
  variance: { field: string; impact: number }[];
  trends: {
    month: string;
    total: Metric | null;
    budget: Metric | null;
    gap: number | null;
    reviewed: boolean;
    exceptions: number;
  }[];
  quarters: { groups: Report["groups"]; label: string; months: string[]; total: Metric | null }[];
  rows: {
    dims: Record<string, string>;
    invoice: string;
    sale: string;
    units: number;
    figures: Metric;
    trace: { role: string; amount: number; weight?: number; base?: number; id: string }[];
  }[];
  documents: {
    id: string;
    kind: string;
    date: string;
    platform: string;
    gstin: string;
    invoice?: string;
    ref?: string;
    amount: number;
    mapped: boolean;
  }[];
  history: Entry[];
  evidence: Entry[];
};

type TabId =
  | "Founder"
  | "CFO"
  | "Breakdown"
  | "Trends"
  | "Sources"
  | "Costs & plan"
  | "Scenarios"
  | "Audit";

const TABS: { id: TabId; label: string; icon: typeof UserCheck }[] = [
  { id: "Founder", label: "Founder", icon: UserCheck },
  { id: "CFO", label: "CFO", icon: PieChart },
  { id: "Breakdown", label: "Breakdown", icon: Layers },
  { id: "Trends", label: "Trends", icon: LineChart },
  { id: "Sources", label: "Sources", icon: FolderOpen },
  { id: "Costs & plan", label: "Costs & plan", icon: Wallet },
  { id: "Scenarios", label: "Scenarios", icon: Calculator },
  { id: "Audit", label: "Audit", icon: History },
];

const labels: Record<string, string> = {
  sku: "SKU",
  platform: "Marketplace",
  store: "Dark store",
  warehouseCost: "Warehouse cost",
  product: "Product cost",
  gross: "Gross margin",
  promotion: "Promotional funding",
  advertising: "Advertising",
  realization: "Net realization",
  contribution: "Net contribution",
  trade: "Trade margin %",
  discount: "Discount %",
  price: "Selling price / unit",
  fulfilment: "Fulfilment / unit",
  fixed: "Fixed expenses",
  breakEvenPrice: "Break-even price",
  breakEvenAcos: "Break-even ACoS",
  cm1: "CM1",
  cm2: "CM2",
  cm3: "CM3",
  amount: "Amount",
  value: "Scope value",
  from: "Effective date",
  evidence: "Evidence reference",
};

const titleOf = (k: string) => labels[k] || k.charAt(0).toUpperCase() + k.slice(1);
const money = (n?: number | null) => (n == null ? "—" : formatPaise(n, { decimals: 2 }));
const percent = (n?: number | null) => (n == null ? "—" : `${n}%`);
const stages = ["revenue", "realization", "gross", "cm1", "cm2", "cm3", "contribution"];

function paiseToDecimalInput(paiseVal: number): string {
  const bi = BigInt(Math.round(paiseVal));
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}${whole.toString()}.${frac}`;
}

function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const nowMonth = () => new Date(Date.now() + 19800000).toISOString().slice(0, 7);

function DataTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) {
    return (
      <div
        className="rounded-lg border border-dashed px-4 py-7 text-center text-[12.5px]"
        style={{
          borderColor: "var(--ui-rule-strong)",
          backgroundColor: "var(--ui-surface-2)",
          color: "var(--ui-text-muted)",
        }}
      >
        No records for this view yet.
      </div>
    );
  }
  return (
    <div className="max-h-[32rem] overflow-auto rounded-lg border" style={{ borderColor: "var(--ui-rule)" }}>
      <table className="w-full whitespace-nowrap text-left text-[12.5px] tabular-nums">
        <thead
          className="sticky top-0 border-b text-[11px] font-semibold"
          style={{
            backgroundColor: "var(--ui-surface-2)",
            borderColor: "var(--ui-rule)",
            color: "var(--ui-text-muted)",
          }}
        >
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3.5 py-2.5">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} className="px-3.5 py-2.5" style={{ color: "var(--ui-text-primary)" }}>
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InputField({
  fieldKey,
  name = fieldKey,
  value = "",
  type = "text",
}: {
  fieldKey: string;
  name?: string;
  value?: string;
  type?: string;
}) {
  if (type === "date") {
    return (
      <div className="grid min-w-0 gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
        <span>{titleOf(fieldKey)}</span>
        <SingleDatePicker ariaLabel={titleOf(fieldKey)} name={name} defaultValue={value} />
      </div>
    );
  }
  return (
    <label className="grid min-w-0 gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
      {titleOf(fieldKey)}
      <input
        name={name}
        className="ui-control px-3 py-1.5 text-[12.5px]"
        defaultValue={value}
        required
        type={type}
        min={fieldKey === "units" ? 1 : undefined}
        maxLength={120}
      />
    </label>
  );
}

export default function Page() {
  const { me } = useWorkspace();
  const [month, setMonth] = useState(nowMonth);
  const [tick, setTick] = useState(0);
  const [d, setD] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function reload() {
    setD(undefined);
    setTick((n) => n + 1);
    setErr("");
  }

  async function pdf() {
    setBusy(true);
    setErr("");
    try {
      const token = getStoredToken();
      const res = await fetch("/api/margins/board.pdf?month=" + month, {
        headers: token ? { Authorization: "Bearer " + token } : {},
        credentials: "include",
      });
      if (!res.ok || !res.headers.get("Content-Type")?.includes("pdf")) {
        throw Error("Unable to export this report. Reload and check inputs.");
      }
      downloadBlob(await res.blob(), `management-${month}.pdf`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspacePageFrame
      title="Profit intelligence"
      subtitle="Monthly board P&L, SKU contribution ladder, cost attribution, and scenario modeling."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker
            ariaLabel="Profit month"
            value={month}
            disabled={busy}
            onChange={(ym) => {
              setMonth(ym);
              reload();
            }}
          />
          <button type="button" className="ui-btn-secondary text-[12.5px]" disabled={busy} onClick={reload}>
            <RefreshCw size={13.5} />
            Reload
          </button>
          {d && (
            <button
              type="button"
              className="ui-btn-secondary text-[12.5px]"
              onClick={() =>
                downloadBlob(
                  new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
                  `profit-${month}.json`,
                )
              }
            >
              <Download size={13.5} />
              Audit JSON
            </button>
          )}
          <Link href="/finance" className="ui-btn-secondary text-[12.5px]">
            Finance desk
            <ArrowUpRight size={13} />
          </Link>
          <button
            type="button"
            className="ui-btn-primary text-[12.5px]"
            disabled={!d?.total || busy}
            onClick={pdf}
          >
            <FileText size={14} />
            Board PDF
          </button>
        </div>
      }
    >
      {me && (
        <Desk
          key={me.activeOrganization.id}
          month={month}
          setMonth={setMonth}
          tick={tick}
          d={d}
          setD={setD}
          busy={busy}
          setBusy={setBusy}
          err={err}
          setErr={setErr}
          reload={reload}
        />
      )}
    </WorkspacePageFrame>
  );
}

function Desk({
  month,
  setMonth,
  tick,
  d,
  setD,
  busy,
  setBusy,
  err,
  setErr,
  reload,
}: {
  month: string;
  setMonth: (m: string) => void;
  tick: number;
  d: Report | undefined;
  setD: (r: Report | undefined) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
  err: string;
  setErr: (e: string) => void;
  reload: () => void;
}) {
  const [tab, select] = useState<TabId>("Founder");
  const [dim, group] = useState("sku");
  const [pick, filter] = useState("");
  const [target, choose] = useState("");
  const [notice, notify] = useState("");

  useEffect(() => {
    let live = true;
    setErr("");
    apiFetch<Report>("/api/margins?month=" + month)
      .then((x) => {
        if (live) setD(x);
      })
      .catch((e) => {
        if (live) setErr(e.message);
      });
    return () => {
      live = false;
    };
  }, [month, tick, setD, setErr]);

  function change(t: TabId, id = "") {
    select(t);
    choose(id);
    filter("");
    setErr("");
    notify("");
  }

  async function save(command: unknown) {
    if (!d) return;
    setBusy(true);
    setErr("");
    notify("");
    try {
      await apiFetch("/api/margins", {
        method: "POST",
        body: JSON.stringify({
          command,
          revision: d.revision,
          financeRevision: d.financeRevision,
        }),
      });
      notify("Saved to the cost journal.");
      choose("");
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function replay(id: string) {
    setBusy(true);
    setErr("");
    try {
      const snapshot = await apiFetch<Report>("/api/margins/reviews/" + id);
      downloadBlob(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }),
        `reviewed-${snapshot.month}-${snapshot.revision}.json`,
      );
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const t = d?.total;
  const groups = d?.groups[dim] ?? [];
  const voided = new Set(
    d?.history.filter((e) => e.payload.kind === "void").map((e) => e.payload.target),
  );
  const doc = d?.documents.find((x) => x.id === target);
  const trend = d?.trends.filter((x) => x.month < month).at(-1);

  const revDet = t?.revenue != null ? formatPaiseDetailed(t.revenue, { compact: true }) : null;
  const contribDet =
    t?.contribution != null ? formatPaiseDetailed(t.contribution, { compact: true }) : null;
  const gapDet = d?.gap != null ? formatPaiseDetailed(d.gap, { compact: true }) : null;

  return (
    <div className="min-w-0 space-y-5 text-[13px]">
      {/* Inline 8-tab studio rail */}
      <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 rounded-xl p-2">
        <nav
          aria-label="Profit intelligence views"
          className="flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{ backgroundColor: "var(--ui-surface-2)" }}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                disabled={busy}
                aria-pressed={active}
                onClick={() => change(id)}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-all"
                style={{
                  backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                  color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                  boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                }}
              >
                <Icon size={13.5} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {d && (
          <div className="flex flex-wrap items-center gap-2 px-2">
            <StatusPill
              tone={d.review ? "mint" : "amber"}
              label={d.review ? `Reviewed · ${d.review.actor}` : "Draft"}
              size="sm"
            />
            <span className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
              Books {d.financeRevision} · Costs {d.revision}
            </span>
          </div>
        )}
      </div>

      {err && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-coral-wash)",
            borderColor: "var(--ui-coral-border)",
            color: "var(--ui-coral-text)",
          }}
        >
          {err}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border px-4 py-2.5 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-mint-wash)",
            borderColor: "var(--ui-mint-border)",
            color: "var(--ui-mint-text)",
          }}
        >
          {notice}
        </div>
      )}

      {!d ? (
        !err && (
          <div className="ui-surface-1 rounded-xl p-6 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
            Loading profit report…
          </div>
        )
      ) : (
        <>
          {d.issues.length > 0 && (
            <details
              open
              className="rounded-xl border p-4 text-[12.5px]"
              style={{
                backgroundColor: "var(--ui-amber-wash)",
                borderColor: "var(--ui-amber-border)",
                color: "var(--ui-amber-text)",
              }}
            >
              <summary className="cursor-pointer font-semibold">
                Profit withheld · {d.issues.length} unresolved inputs
              </summary>
              {d.issues.map((x) => (
                <p key={x} className="mt-1">
                  {x}
                </p>
              ))}
            </details>
          )}

          {["Founder", "CFO"].includes(tab) && (
            <div className="space-y-5">
              {/* 4 Tinted Executive KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="ui-kpi-tint-brand flex flex-col justify-between rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Booked sales (ex-GST)
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "var(--ui-kpi-brand-icon-bg)", color: "var(--ui-brand-text)" }}
                    >
                      <Wallet size={15} />
                    </span>
                  </div>
                  <strong
                    title={revDet?.fullText}
                    className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {revDet?.text ?? "—"}
                  </strong>
                  <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    Management report · {month}
                  </p>
                </div>

                <div className="ui-kpi-tint-mint flex flex-col justify-between rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Net contribution
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "var(--ui-kpi-mint-icon-bg)", color: "var(--ui-mint-text)" }}
                    >
                      <ShieldCheck size={15} />
                    </span>
                  </div>
                  <strong
                    title={contribDet?.fullText}
                    className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                    style={{
                      color:
                        t?.contribution != null && t.contribution < 0
                          ? "var(--ui-coral-text)"
                          : "var(--ui-mint-text)",
                    }}
                  >
                    {contribDet?.text ?? "—"}
                  </strong>
                  <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    {t ? `Gross margin ${percent(t.grossPct)}` : "Awaiting sales & costs"}
                  </p>
                </div>

                <div className="ui-kpi-tint-sky flex flex-col justify-between rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Contribution margin
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "var(--ui-kpi-sky-icon-bg)", color: "var(--ui-sky-text)" }}
                    >
                      <TrendingUp size={15} />
                    </span>
                  </div>
                  <strong
                    className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {percent(t?.marginPct)}
                  </strong>
                  <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    {t ? `Break-even ACoS ${percent(t.breakEvenAcos)}` : "CM1 → CM2 → CM3 ladder"}
                  </p>
                </div>

                <div className="ui-kpi-tint-coral flex flex-col justify-between rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Variance vs. plan
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "var(--ui-kpi-coral-icon-bg)", color: "var(--ui-coral-text)" }}
                    >
                      <PieChart size={15} />
                    </span>
                  </div>
                  <strong
                    title={gapDet?.fullText}
                    className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                    style={{
                      color:
                        d.gap != null && d.gap < 0
                          ? "var(--ui-coral-text)"
                          : "var(--ui-text-primary)",
                    }}
                  >
                    {gapDet?.text ?? "—"}
                  </strong>
                  <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    {d.budget ? "Actual less monthly budget" : "No budget entered yet"}
                  </p>
                </div>
              </div>

              {!t ? (
                <section className="ui-surface-1 space-y-5 rounded-xl p-6">
                  <div>
                    <StatusPill tone="brand" label={`Management report · ${month}`} size="sm" />
                    <h2
                      className="ui-font-display mt-3 text-[20px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      {d.summary}
                    </h2>
                    <p className="mt-1 text-[13px]" style={{ color: "var(--ui-text-secondary)" }}>
                      Complete these three steps to generate an auditable board P&amp;L and SKU contribution ladder for {month}.
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    <Link
                      href="/finance"
                      className="group rounded-xl border p-4 transition-colors"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                      }}
                    >
                      <span className="ui-font-mono text-[11px] font-bold" style={{ color: "var(--ui-brand-text)" }}>
                        STEP 1
                      </span>
                      <h3 className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Finance desk
                        <ArrowRight size={13} />
                      </h3>
                      <p className="mt-1 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Post sales invoices and marketplace fee vouchers for {month}.
                      </p>
                    </Link>

                    <button
                      type="button"
                      onClick={() => change("Sources")}
                      className="rounded-xl border p-4 text-left transition-colors"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                      }}
                    >
                      <span className="ui-font-mono text-[11px] font-bold" style={{ color: "var(--ui-brand-text)" }}>
                        STEP 2
                      </span>
                      <h3 className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Split sources
                        <ArrowRight size={13} />
                      </h3>
                      <p className="mt-1 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Attribute posted invoices and fees into SKU and dark-store lines.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => change("Costs & plan")}
                      className="rounded-xl border p-4 text-left transition-colors"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                      }}
                    >
                      <span className="ui-font-mono text-[11px] font-bold" style={{ color: "var(--ui-brand-text)" }}>
                        STEP 3
                      </span>
                      <h3 className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Costs &amp; plan
                        <ArrowRight size={13} />
                      </h3>
                      <p className="mt-1 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Add dated unit costs, shared expenses, and monthly budget targets.
                      </p>
                    </button>
                  </div>

                  {/* CM1 -> CM2 -> CM3 -> Contribution ladder explainer */}
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                    }}
                  >
                    <p className="text-[12px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      PulseShelf contribution ladder
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px]">
                      {[
                        "Sales ex-GST",
                        "Realization",
                        "Gross margin",
                        "CM1 (Pack & freight)",
                        "CM2 (Storage & loss)",
                        "CM3 (Ads)",
                        "Net contribution",
                      ].map((step, i, arr) => (
                        <span key={step} className="inline-flex items-center gap-2">
                          <span
                            className="rounded-md border px-2.5 py-1 font-medium"
                            style={{
                              backgroundColor: "var(--ui-surface-1)",
                              borderColor: "var(--ui-rule)",
                              color: "var(--ui-text-secondary)",
                            }}
                          >
                            {step}
                          </span>
                          {i < arr.length - 1 && (
                            <ArrowRight size={12} style={{ color: "var(--ui-text-subtle)" }} />
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </section>
              ) : (
                <>
                  <div className="grid gap-4 xl:grid-cols-2">
                    <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                      <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Contribution waterfall
                      </h2>
                      <div className="space-y-3">
                        {stages.map((k) => {
                          const val = Number(t[k] ?? 0);
                          const maxAbs = Math.max(1, ...stages.map((x) => Math.abs(Number(t[x] ?? 0))));
                          const pct = Math.min(100, (Math.abs(val) * 100) / maxAbs);
                          return (
                            <div key={k}>
                              <div className="flex justify-between text-[12.5px]">
                                <span style={{ color: "var(--ui-text-secondary)" }}>{titleOf(k)}</span>
                                <strong className="ui-font-mono tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                                  {money(t[k])}
                                </strong>
                              </div>
                              <div
                                className="mt-1.5 h-2 overflow-hidden rounded-full"
                                style={{ backgroundColor: "var(--ui-surface-2)" }}
                              >
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor:
                                      val < 0 ? "var(--ui-coral-solid)" : "var(--ui-mint-solid)",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                      <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {tab === "Founder" ? "Marketplace contribution" : "Profit drivers against budget"}
                      </h2>
                      {tab === "Founder" ? (
                        <DataTable
                          head={["Marketplace", "Revenue", "Contribution"]}
                          rows={d.groups.platform.map((x) => [
                            <PlatformBadge key={x.label} platform={x.label} size="sm" />,
                            money(x.revenue),
                            money(x.contribution),
                          ])}
                        />
                      ) : (
                        <DataTable
                          head={["Driver", "Profit impact"]}
                          rows={d.variance.map((x) => [titleOf(x.field), money(x.impact)])}
                        />
                      )}
                      <div className="flex flex-wrap gap-3 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        <span>
                          Gross margin <strong style={{ color: "var(--ui-text-primary)" }}>{percent(t.grossPct)}</strong>
                        </span>
                        <span>
                          Break-even ACoS <strong style={{ color: "var(--ui-text-primary)" }}>{percent(t.breakEvenAcos)}</strong>
                        </span>
                        {trend?.total && (
                          <span>
                            Change since {trend.month}:{" "}
                            <strong className="ui-font-mono" style={{ color: "var(--ui-text-primary)" }}>
                              {money(Number(t.contribution) - Number(trend.total.contribution))}
                            </strong>
                          </span>
                        )}
                      </div>
                    </section>
                  </div>

                  {tab === "CFO" && (
                    <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                      <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Monthly accounts
                      </h2>
                      <DataTable
                        head={["Metric", "Actual", "Budget", "Actual less budget"]}
                        rows={[...stages, ...d.costs].map((k) => [
                          titleOf(k),
                          money(t[k]),
                          money(d.budget?.[k]),
                          d.budget ? money(Number(t[k]) - Number(d.budget[k])) : "—",
                        ])}
                      />
                    </section>
                  )}
                </>
              )}

              <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Realization deducts promotion, returns and commission. Gross margin deducts product cost. CM1 deducts packaging and freight, CM2 storage and inventory losses, CM3 advertising. Contribution deducts overhead. Unentered external costs are excluded.
              </p>
            </div>
          )}

          {tab === "Breakdown" && (
            <div className="space-y-4">
              <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                <div className="flex flex-wrap gap-1.5">
                  {d.dimensions.map((k) => {
                    const active = dim === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          group(k);
                          filter("");
                        }}
                        className="rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all"
                        style={{
                          backgroundColor: active ? "var(--ui-brand-bg)" : "var(--ui-surface-2)",
                          color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                        }}
                      >
                        {titleOf(k)}
                      </button>
                    );
                  })}
                </div>
                <DataTable
                  head={[titleOf(dim), ...stages.map(titleOf), "Margin"]}
                  rows={groups.map((x) => [
                    <button
                      type="button"
                      className="font-semibold underline underline-offset-2"
                      style={{ color: "var(--ui-brand-text)" }}
                      key={x.label}
                      onClick={() => filter(x.label)}
                    >
                      {x.label}
                    </button>,
                    ...stages.map((k) => money(x[k])),
                    percent(x.marginPct),
                  ])}
                />
              </section>

              <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Line evidence
                  </h2>
                  {pick && (
                    <button
                      type="button"
                      className="ui-btn-secondary px-2.5 text-[11.5px]"
                      style={{ minHeight: "28px" }}
                      onClick={() => filter("")}
                    >
                      {pick} ×
                    </button>
                  )}
                </div>
                {d.rows
                  .filter((x) => !pick || x.dims[dim] === pick)
                  .map((x, i) => (
                    <details
                      key={i}
                      className="rounded-lg border p-3"
                      style={{ borderColor: "var(--ui-rule)" }}
                    >
                      <summary className="cursor-pointer text-[12.5px] font-medium" style={{ color: "var(--ui-text-primary)" }}>
                        <span className="ui-font-mono">{x.dims.sku}</span> · {x.dims.platform} / {x.invoice} · {x.units} units ·{" "}
                        <span className="ui-font-mono">{money(x.figures.revenue)}</span>
                      </summary>
                      <div className="mt-3">
                        <DataTable
                          head={["Input", "Attributed", "Weight", "Base", "Source"]}
                          rows={x.trace.map((a) => [
                            titleOf(a.role),
                            money(a.amount),
                            a.weight,
                            a.base,
                            <details key={a.id}>
                              <summary className="ui-font-mono cursor-pointer" style={{ color: "var(--ui-brand-text)" }}>
                                {a.id}
                              </summary>
                              <pre
                                className="ui-font-mono mt-1 max-w-md overflow-auto whitespace-pre-wrap rounded-lg border p-2 text-[11px]"
                                style={{
                                  backgroundColor: "var(--ui-surface-2)",
                                  borderColor: "var(--ui-rule)",
                                }}
                              >
                                {JSON.stringify(d.evidence.find((e) => e.id === a.id), null, 2)}
                              </pre>
                            </details>,
                          ])}
                        />
                      </div>
                    </details>
                  ))}
              </section>
            </div>
          )}

          {tab === "Trends" && (
            <div className="space-y-4">
              <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Monthly performance
                </h2>
                <DataTable
                  head={["Month", "Revenue", "Contribution", "Margin", "Plan", "Gap", "Status"]}
                  rows={d.trends.map((x) => [
                    <button
                      type="button"
                      key={x.month}
                      className="ui-font-mono font-semibold underline underline-offset-2"
                      style={{ color: "var(--ui-brand-text)" }}
                      onClick={() => {
                        setMonth(x.month);
                        reload();
                        change("CFO");
                      }}
                    >
                      {x.month}
                    </button>,
                    money(x.total?.revenue),
                    money(x.total?.contribution),
                    percent(x.total?.marginPct),
                    money(x.budget?.contribution),
                    money(x.gap),
                    <StatusPill
                      key={`${x.month}-st`}
                      tone={x.exceptions ? "coral" : x.reviewed ? "mint" : "amber"}
                      label={x.exceptions ? "Incomplete" : x.reviewed ? "Reviewed" : "Draft"}
                      size="sm"
                    />,
                  ])}
                />
              </section>

              <section className="ui-surface-1 space-y-3 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Calendar quarters · recorded months
                  </h2>
                  <div className="w-48">
                    <Select
                      ariaLabel="Quarter breakdown"
                      size="sm"
                      value={dim}
                      onChange={(v) => {
                        group(v);
                        filter("");
                      }}
                      options={d.dimensions.map((k) => ({ value: k, label: titleOf(k) }))}
                    />
                  </div>
                </div>
                <DataTable
                  head={["Quarter", "Included", "Revenue", "Contribution", "Margin"]}
                  rows={d.quarters.map((x) => [
                    <details key={x.label}>
                      <summary className="cursor-pointer font-semibold" style={{ color: "var(--ui-brand-text)" }}>
                        {x.label}
                      </summary>
                      <div className="mt-2">
                        <DataTable
                          head={[titleOf(dim), "Revenue", "Contribution", "Margin"]}
                          rows={(x.groups[dim] ?? []).map((v) => [
                            v.label,
                            money(v.revenue),
                            money(v.contribution),
                            percent(v.marginPct),
                          ])}
                        />
                      </div>
                    </details>,
                    x.months.join(", "),
                    money(x.total?.revenue),
                    money(x.total?.contribution),
                    percent(x.total?.marginPct),
                  ])}
                />
              </section>
            </div>
          )}

          {tab === "Sources" && (
            <section className="ui-surface-1 space-y-3 rounded-xl p-5">
              <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Finance desk documents · all periods
              </h2>
              <DataTable
                head={["Date", "Document", "Platform", "GSTIN", "Reference", "Ex GST", "Action"]}
                rows={d.documents.map((x) => [
                  x.date,
                  <StatusPill key={`${x.id}-k`} tone="neutral" label={x.kind} size="sm" />,
                  <PlatformBadge key={`${x.id}-p`} platform={x.platform} size="sm" />,
                  <span key={`${x.id}-g`} className="ui-font-mono">{x.gstin}</span>,
                  <span key={`${x.id}-r`} className="ui-font-mono">{x.ref}</span>,
                  money(x.amount),
                  x.mapped ? (
                    <StatusPill key={`${x.id}-m`} tone="mint" label="Mapped" size="sm" />
                  ) : x.kind === "SALE" || x.kind === "FEE" ? (
                    <button
                      type="button"
                      className="ui-btn-secondary px-2.5 text-[11.5px]"
                      style={{ minHeight: "28px" }}
                      key={x.id}
                      onClick={() => {
                        setMonth(x.date.slice(0, 7));
                        change("Costs & plan", x.id);
                      }}
                    >
                      {x.kind === "SALE" ? "Split invoice" : "Classify fee"}
                    </button>
                  ) : (
                    <span className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Follows sale
                    </span>
                  ),
                ])}
              />
            </section>
          )}

          {tab === "Costs & plan" && (
            <Editor key={`${target}-${month}-${tick}`} d={d} doc={doc} save={save} busy={busy} />
          )}

          {tab === "Scenarios" && <Model />}

          {tab === "Audit" && (
            <section className="ui-surface-1 space-y-4 rounded-xl p-5">
              <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Cost journal · all periods
              </h2>
              <DataTable
                head={["Version", "Recorded", "Actor", "Input", "Evidence", "Correction"]}
                rows={[...d.history].reverse().map((e) => [
                  <span key={`${e.id}-s`} className="ui-font-mono">{e.sequence}</span>,
                  e.createdAt.slice(0, 10),
                  e.actor,
                  <StatusPill key={`${e.id}-k`} tone="brand" label={e.payload.kind} size="sm" />,
                  <details key={e.id}>
                    <summary className="ui-font-mono cursor-pointer" style={{ color: "var(--ui-brand-text)" }}>
                      {e.id}
                    </summary>
                    <pre
                      className="ui-font-mono mt-1 max-w-md overflow-auto whitespace-pre-wrap rounded-lg border p-2 text-[11px]"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                      }}
                    >
                      {JSON.stringify(e.payload, null, 2)}
                    </pre>
                  </details>,
                  e.payload.kind === "review" ? (
                    <button
                      type="button"
                      key={e.id}
                      className="ui-btn-secondary px-2.5 text-[11.5px]"
                      style={{ minHeight: "28px" }}
                      disabled={busy}
                      onClick={() => replay(e.id)}
                    >
                      Signed report JSON
                    </button>
                  ) : voided.has(e.id) ? (
                    <StatusPill key={`${e.id}-v`} tone="neutral" label="Voided" size="sm" />
                  ) : !["review", "void"].includes(e.payload.kind) ? (
                    <button
                      type="button"
                      key={e.id}
                      className="ui-btn-secondary px-2.5 text-[11.5px]"
                      style={{ minHeight: "28px" }}
                      onClick={() => choose(e.id)}
                    >
                      Void
                    </button>
                  ) : null,
                ])}
              />

              {target && (
                <form
                  className="space-y-3 rounded-xl border p-4"
                  style={{
                    backgroundColor: "var(--ui-coral-wash)",
                    borderColor: "var(--ui-coral-border)",
                  }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    save({
                      kind: "void",
                      target,
                      evidence: new FormData(e.currentTarget).get("evidence"),
                    });
                  }}
                >
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-coral-text)" }}>
                    Void {target} and recalculate affected reports
                  </p>
                  <InputField fieldKey="evidence" />
                  <button type="submit" className="ui-btn-primary text-[12.5px]" disabled={busy}>
                    Confirm void
                  </button>
                </form>
              )}

              {!d.review && t && !target && (
                <form
                  className="space-y-3 rounded-xl border p-4"
                  style={{
                    backgroundColor: "var(--ui-mint-wash)",
                    borderColor: "var(--ui-mint-border)",
                  }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    save({
                      kind: "review",
                      month,
                      digest: d.digest,
                      evidence: new FormData(e.currentTarget).get("evidence"),
                    });
                  }}
                >
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-mint-text)" }}>
                    Independent review · verify all sources and confirm no external costs are missing for {month}.
                  </p>
                  <InputField fieldKey="evidence" />
                  <button type="submit" disabled={busy} className="ui-btn-primary text-[12.5px]">
                    Sign off month
                  </button>
                </form>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Editor({
  d,
  doc,
  save,
  busy,
}: {
  d: Report;
  doc?: Report["documents"][number];
  save: (v: unknown) => void;
  busy: boolean;
}) {
  const [kind, mode] = useState(doc?.kind === "SALE" ? "split" : doc ? "fee" : "rate");
  const [n, count] = useState(1);
  const [scope, setScope] = useState("all");
  const [category, setCategory] = useState(d.costs.slice(2)[0] ?? "");
  const [basis, setBasis] = useState("revenue");
  const [invoiceId, setInvoiceId] = useState(
    d.documents.filter((x) => x.kind === "SALE" && x.date.startsWith(d.month))[0]?.id ?? "",
  );

  const fields = [
    "sku",
    "units",
    "amount",
    "city",
    "warehouse",
    "store",
    "category",
    "brand",
    "campaign",
  ];

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    if (kind === "split") {
      return save({
        kind,
        sale: doc?.id,
        evidence: v.evidence,
        items: Array.from({ length: n }, (_, i) =>
          Object.fromEntries(
            fields.map((k) => [k, k === "units" ? Number(v[k + i]) : v[k + i]]),
          ),
        ),
      });
    }
    if (kind === "rate") return save({ kind, ...v });
    if (kind === "budget") return save({ kind, ...v, month: d.month });
    save({
      kind,
      ...v,
      category,
      basis,
      scope,
      value: scope === "invoice" ? invoiceId : v.value || "",
      ...(kind === "fee" ? { fee: doc?.id } : { month: d.month }),
    });
  }

  return (
    <form className="ui-surface-1 rounded-xl p-5" onSubmit={submit}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {!doc ? (
          <div className="inline-flex flex-wrap gap-1 rounded-lg p-1" style={{ backgroundColor: "var(--ui-surface-2)" }}>
            {[
              ["rate", "Unit costs"],
              ["expense", "Shared expense"],
              ["budget", "Monthly budget"],
            ].map(([k, lbl]) => {
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => mode(k)}
                  className="rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all"
                  style={{
                    backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                    color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        ) : (
          <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
            {doc.platform} · {doc.ref} · {money(doc.amount)} excluding GST · {doc.date}
          </h2>
        )}

        <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
          Use INR excluding GST. Reference the underlying invoice, approved cost sheet or budget. Void incorrect entries in Audit before replacing them.
        </p>

        <div key={kind} className="space-y-4">
          {kind === "split" && (
            <>
              <p className="text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                Allocate the entire sale across lines. Use actual quantities and ex-tax line amounts. Use “Unassigned” where the source lacks a dimension.
              </p>
              {Array.from({ length: n }, (_, i) => (
                <div
                  key={i}
                  className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4"
                  style={{
                    backgroundColor: "var(--ui-surface-2)",
                    borderColor: "var(--ui-rule)",
                  }}
                >
                  {fields.map((k) => (
                    <InputField
                      key={k + i}
                      fieldKey={k}
                      name={k + i}
                      value={k === "amount" && i === 0 && doc ? paiseToDecimalInput(doc.amount) : ""}
                      type={k === "units" ? "number" : "text"}
                    />
                  ))}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="ui-btn-secondary text-[12px]"
                  style={{ minHeight: "32px" }}
                  disabled={n >= 100}
                  onClick={() => count(n + 1)}
                >
                  Add line
                </button>
                <button
                  type="button"
                  className="ui-btn-secondary text-[12px]"
                  style={{ minHeight: "32px" }}
                  disabled={n <= 1}
                  onClick={() => count(n - 1)}
                >
                  Remove last
                </button>
              </div>
            </>
          )}

          {kind === "rate" && (
            <>
              <p className="text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                Unit costs apply from the effective date until superseded. Add sales and classify posted fees in Sources.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <InputField fieldKey="sku" />
                <div className="grid min-w-0 gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  <span>{titleOf("from")}</span>
                  <SingleDatePicker ariaLabel={titleOf("from")} name="from" defaultValue={`${d.month}-01`} />
                </div>
                <InputField fieldKey="product" />
                <InputField fieldKey="packaging" />
              </div>
            </>
          )}

          {kind === "budget" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {["revenue", ...d.costs].map((k) => (
                <InputField key={k} fieldKey={k} name={k} value="0" />
              ))}
            </div>
          )}

          {["expense", "fee"].includes(kind) && (
            <>
              <p className="text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                {kind === "fee"
                  ? "A fee is restricted to sales on its marketplace and GSTIN."
                  : "Only enter external costs absent from booked fees, credit notes and product rates."}{" "}
                Allocation uses sale lines in {d.month}.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {kind === "expense" && <InputField fieldKey="amount" />}
                <Select
                  label="Cost type"
                  ariaLabel="Cost type"
                  name="category"
                  value={category}
                  onChange={setCategory}
                  options={d.costs.slice(2).map((k) => ({ value: k, label: titleOf(k) }))}
                />
                <Select
                  label="Allocation basis"
                  ariaLabel="Allocation basis"
                  name="basis"
                  value={basis}
                  onChange={setBasis}
                  options={[
                    { value: "revenue", label: "Revenue" },
                    { value: "units", label: "Units" },
                    { value: "equal", label: "Equal per line" },
                  ]}
                />
                <Select
                  label="Scope"
                  ariaLabel="Scope"
                  value={scope}
                  onChange={setScope}
                  options={["all", "invoice", ...d.dimensions.slice(0, 8)].map((k) => ({
                    value: k,
                    label: titleOf(k),
                  }))}
                />
                {scope === "invoice" ? (
                  <Select
                    label="Invoice"
                    ariaLabel="Invoice"
                    name="value"
                    value={invoiceId}
                    onChange={setInvoiceId}
                    options={d.documents
                      .filter((x) => x.kind === "SALE" && x.date.startsWith(d.month))
                      .map((x) => ({
                        value: x.id,
                        label: `${x.platform} · ${x.ref} · ${x.gstin}`,
                      }))}
                  />
                ) : (
                  scope !== "all" && <InputField fieldKey="value" />
                )}
              </div>
            </>
          )}

          {kind !== "fee" && <InputField fieldKey="evidence" />}
        </div>

        <div>
          <button type="submit" className="ui-btn-primary text-[12.5px]">
            Save {kind}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function Model() {
  const names = ["base", "best", "worst"];
  const keys = [
    "sku",
    "platform",
    "units",
    "price",
    "discount",
    "trade",
    "product",
    "packaging",
    "fulfilment",
    "advertising",
    "fixed",
  ];
  const [result, set] = useState<Record<string, Metric>>();
  const [err, error] = useState("");
  const [busy, working] = useState(false);

  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = new FormData(e.currentTarget);
    const body = Object.fromEntries(
      names.map((n) => [
        n,
        Object.fromEntries(
          keys.map((k) => [k, k === "units" ? Number(v.get(n + k)) : v.get(n + k)]),
        ),
      ]),
    );
    working(true);
    error("");
    try {
      set(
        await apiFetch<Record<string, Metric>>("/api/margins/scenarios", {
          method: "POST",
          body: JSON.stringify(body),
        }),
      );
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }

  return (
    <form className="ui-surface-1 space-y-4 rounded-xl p-5" onSubmit={run} onChange={() => set(undefined)}>
      <div>
        <h2 className="ui-font-display text-[16px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
          Launch and marketplace expansion
        </h2>
        <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
          Compare three assumptions for a new product or market. Product, packaging and fulfilment are per unit. Enter total advertising and fixed costs. Trade margin applies after discount. ACoS uses sales before discount. Scenarios never post to the ledger.
        </p>
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="overflow-auto rounded-lg border" style={{ borderColor: "var(--ui-rule)" }}>
          <table className="w-full text-left text-[12.5px]">
            <thead
              className="border-b text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--ui-surface-2)",
                borderColor: "var(--ui-rule)",
                color: "var(--ui-text-muted)",
              }}
            >
              <tr>
                <th className="px-4 py-2.5">Assumption</th>
                {names.map((n) => (
                  <th key={n} className="px-3 py-2.5">
                    {titleOf(n)} case
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
              {keys.map((k) => (
                <tr key={k}>
                  <td className="whitespace-nowrap px-4 py-2 font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    {titleOf(k)}
                  </td>
                  {names.map((n) => (
                    <td key={n} className="min-w-36 px-3 py-1.5">
                      <input
                        aria-label={`${n} ${k}`}
                        name={n + k}
                        type={k === "units" ? "number" : "text"}
                        min={1}
                        className="ui-control w-full px-2.5 py-1.5 text-[12.5px]"
                        required
                        defaultValue={
                          [
                            "discount",
                            "trade",
                            "packaging",
                            "fixed",
                            "advertising",
                            "fulfilment",
                          ].includes(k)
                            ? "0"
                            : ""
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="submit" className="ui-btn-primary text-[12.5px]">
          <Calculator size={14} />
          Compare scenarios
        </button>
      </fieldset>
      {err && (
        <p role="alert" className="text-[12.5px] font-medium" style={{ color: "var(--ui-coral-text)" }}>
          {err}
        </p>
      )}
      {result && (
        <div className="space-y-3">
          <DataTable
            head={["Result", ...names.map(titleOf)]}
            rows={[...stages, "breakEvenPrice", "breakEvenAcos"].map((k) => [
              titleOf(k),
              ...names.map((n) =>
                k === "breakEvenAcos" ? percent(result[n][k]) : money(result[n][k]),
              ),
            ])}
          />
          <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
            — indicates that break-even is unavailable within the model limits.
          </p>
        </div>
      )}
    </form>
  );
}
