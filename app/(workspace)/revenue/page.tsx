"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileSearch,
  History,
  Landmark,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  Warehouse,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { PlatformBadge, Select, StatusPill, type StatusTone } from "@/components/ui-v2";
import { apiFetch } from "@/lib/api";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

type Metrics = {
  day: string;
  health: number | null;
  count: number;
  outstanding: number;
  overdue: number;
  preventable: number;
};

type Signal = {
  key: string;
  fingerprint: string;
  platform: string;
  po: string;
  sku: string;
  rule: string;
  reason: string;
  risk: number;
  action: string;
  status: string;
  owner?: string;
  occurrences: number;
  claims: string[];
  docs: {
    date: string;
    kind: string;
    ref: string;
    id: string;
    amount?: number;
    qty?: number;
    batch?: string;
    estimatedDate?: boolean;
  }[];
};

type Report = {
  summary: Metrics;
  revision: number;
  trend: Metrics[];
  cases: Signal[];
  members: { userId: string; name: string }[];
  reviews: {
    at: string;
    actor: string;
    key: string;
    rule: string;
    owner: string;
    status: string;
    note: string;
    platform: string;
    po: string;
    reason: string;
    refs: string[];
  }[];
  markets: { platform: string; risk: number; count: number }[];
  warehouses: {
    warehouse: string;
    platform: string;
    risk: number;
    total: number;
    missing: number;
    count: number;
  }[];
  calendar: {
    id: string;
    invoice: string;
    platform: string;
    gstin: string;
    due: string;
    balance: number;
    late: number;
  }[];
  previews: {
    platform: string;
    po: string;
    sku: string;
    gross: number;
    terms: string[];
    issues: string[];
    fees: number | null;
  }[];
};

const TABS = [
  { id: "Investigations", label: "Investigations", icon: FileSearch },
  { id: "Dispatch", label: "Dispatch", icon: Truck },
  { id: "Payments", label: "Payments", icon: CalendarClock },
  { id: "Risk scores", label: "Risk scores", icon: ShieldAlert },
  { id: "History", label: "History", icon: History },
] as const;

type TabId = (typeof TABS)[number]["id"];

function riskTone(risk: number): StatusTone {
  if (risk >= 75) return "coral";
  if (risk >= 55) return "amber";
  return "mint";
}

function caseStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (s === "cleared" || s === "confirmed") return "mint";
  if (s === "investigating") return "sky";
  return "amber";
}

function MetricsRow({ m, compact = false }: { m: Metrics; compact?: boolean }) {
  const healthVal = m.health ?? 0;
  const outDet = formatPaiseDetailed(m.outstanding, { compact });
  const overDet = formatPaiseDetailed(m.overdue, { compact });
  const prevDet = formatPaiseDetailed(m.preventable, { compact });

  return (
    <section
      aria-label={`Financial health summary for ${m.day}`}
      className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Financial Health Score */}
      <div className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "var(--ui-kpi-brand-icon-bg)",
            color: "var(--ui-brand-text)",
          }}
        >
          <Activity size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
              Financial Health · {m.day}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {m.health === null ? "No data" : `${m.health} / 100`}
            </span>
            <StatusPill
              label={`${m.count} signal${m.count === 1 ? "" : "s"}`}
              tone={m.count > 0 ? "brand" : "mint"}
              hideIcon
            />
          </div>
          {m.health !== null && (
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--ui-surface-3)" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(4, healthVal))}%`,
                  backgroundColor:
                    healthVal >= 75
                      ? "var(--ui-mint-text)"
                      : healthVal >= 50
                        ? "var(--ui-amber-text)"
                        : "var(--ui-coral-text)",
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. Claims at Risk */}
      <div className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "var(--ui-kpi-coral-icon-bg)",
            color: "var(--ui-coral-text)",
          }}
        >
          <ShieldAlert size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
            Claims at Risk
          </p>
          <p
            className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
            style={{ color: "var(--ui-coral-text)" }}
            title={outDet.fullText}
          >
            {formatPaise(m.outstanding)}
          </p>
          <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
            Outstanding on linked claims
          </p>
        </div>
      </div>

      {/* 3. Overdue Invoices */}
      <div className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "var(--ui-kpi-sky-icon-bg)",
            color: "var(--ui-sky-text)",
          }}
        >
          <Landmark size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
            Overdue Invoices
          </p>
          <p
            className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
            style={{ color: "var(--ui-text-primary)" }}
            title={overDet.fullText}
          >
            {formatPaise(m.overdue)}
          </p>
          <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
            Open balances past due date
          </p>
        </div>
      </div>

      {/* 4. Potentially Preventable */}
      <div className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "var(--ui-kpi-mint-icon-bg)",
            color: "var(--ui-mint-text)",
          }}
        >
          <ShieldCheck size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
            Potentially Preventable
          </p>
          <p
            className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
            style={{ color: "var(--ui-mint-text)" }}
            title={prevDet.fullText}
          >
            {formatPaise(m.preventable)}
          </p>
          <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
            Estimated excess over priced terms
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Revenue() {
  const { me } = useWorkspace();
  const [refreshToken, setRefreshToken] = useState(0);

  return (
    <WorkspacePageFrame
      title="Recovery summary"
      subtitle="Executive snapshot of verified recoveries, linked evidence, and open exposure."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/reconciliation"
            className="ui-btn-secondary px-3 text-[12px]"
            style={{ minHeight: "34px" }}
          >
            <span>Revenue assurance</span>
            <ArrowUpRight size={13} />
          </Link>
          <button
            type="button"
            onClick={() => setRefreshToken((n) => n + 1)}
            className="ui-btn-primary px-3 text-[12px]"
            style={{ minHeight: "34px" }}
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>
      }
    >
      {me && <Desk key={`${me.activeOrganization.id}`} refreshToken={refreshToken} />}
    </WorkspacePageFrame>
  );
}

function Desk({ refreshToken }: { refreshToken: number }) {
  const [d, set] = useState<Report>();
  const [tab, select] = useState<TabId>("Investigations");
  const [key, pick] = useState("");
  const [query, search] = useState("");
  const [show, include] = useState(false);
  const [error, fail] = useState("");
  const [saving, busy] = useState(false);
  const [revision, reload] = useState(0);
  const [notice, tell] = useState("");
  const [reviewOwner, setReviewOwner] = useState("");
  const [reviewStatus, setReviewStatus] = useState("Investigating");

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("view") === "Dispatch") {
      select("Dispatch");
    }
  }, []);

  useEffect(() => {
    if (refreshToken > 0) {
      set(undefined);
      reload((i) => i + 1);
    }
  }, [refreshToken]);

  useEffect(() => {
    let live = true;
    fail("");
    apiFetch<Report>("/api/revenue")
      .then((r) => {
        if (live) set(r);
      })
      .catch((e) => {
        if (live) fail(e instanceof Error ? e.message : "Failed to load recovery summary");
      });
    return () => {
      live = false;
    };
  }, [revision]);

  function refresh() {
    set(undefined);
    reload((i) => i + 1);
  }

  const filtered = useMemo(() => {
    if (!d) return [];
    const q = query.trim().toLowerCase();
    return d.cases.filter(
      (x) =>
        (show || x.status !== "Cleared") &&
        [x.platform, x.po, x.sku, x.rule, x.reason, x.status, ...x.docs.map((y) => y.ref)]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
  }, [d, query, show]);

  const current = filtered.find((x) => x.key === key) ?? filtered[0];

  useEffect(() => {
    if (current) {
      setReviewOwner(current.owner || "");
      setReviewStatus(current.status === "Open" ? "Investigating" : current.status);
    }
  }, [current?.key, current?.owner, current?.status]);

  if (!d) {
    return error ? (
      <div
        role="alert"
        className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 border-l-4 p-4 text-[13px]"
        style={{
          borderLeftColor: "var(--ui-coral-text)",
          backgroundColor: "var(--ui-coral-wash)",
          color: "var(--ui-coral-text)",
        }}
      >
        <span className="flex items-center gap-2">
          <AlertTriangle size={15} />
          <span>{error}</span>
        </span>
        <button type="button" className="ui-btn-secondary px-3 text-[12px]" onClick={refresh}>
          Retry
        </button>
      </div>
    ) : (
      <div
        role="status"
        className="ui-surface-1 flex items-center gap-2.5 p-6 text-[13px]"
        style={{ color: "var(--ui-text-muted)" }}
      >
        <RefreshCw size={15} className="animate-spin" style={{ color: "var(--ui-brand-text)" }} />
        <span>Checking financial records…</span>
      </div>
    );
  }

  const name = (id: string) => d.members.find((x) => x.userId === id)?.name || id;
  const ownerOptions = [
    { value: "", label: "Select a reviewer" },
    ...d.members.map((m) => ({ value: m.userId, label: m.name })),
  ];
  const statusOptions = ["Open", "Investigating", "Confirmed", "Cleared"].map((s) => ({
    value: s,
    label: s,
  }));

  function historyList(rows: Report["reviews"]) {
    if (rows.length === 0) return null;
    return (
      <div className="space-y-2.5 pt-2">
        <p className="text-[12px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
          Review log ({rows.length})
        </p>
        {[...rows].reverse().map((r, i) => (
          <details
            key={i}
            className="rounded-xl border p-3 text-[12.5px]"
            style={{
              borderColor: "var(--ui-rule)",
              backgroundColor: "var(--ui-surface-2)",
            }}
          >
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2">
                <PlatformBadge platform={r.platform} size="sm" />
                <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {r.po}
                </span>
                <span style={{ color: "var(--ui-text-muted)" }}>· {r.rule}</span>
              </span>
              <span className="flex items-center gap-2">
                <StatusPill label={r.status} tone={caseStatusTone(r.status)} hideIcon />
                <span className="ui-font-mono text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {new Date(r.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                </span>
              </span>
            </summary>
            <p className="mt-2 leading-5" style={{ color: "var(--ui-text-primary)" }}>
              {r.note}
            </p>
            <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
              Reviewed by {name(r.actor)} · Assigned to {name(r.owner)} · {r.reason}
            </p>
            {r.refs.length > 0 && (
              <p className="ui-font-mono mt-1 text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                {r.refs.join(" · ")}
              </p>
            )}
          </details>
        ))}
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 text-[13px]">
      <MetricsRow m={d.summary} />

      {/* Studio 5-Tab Switcher + Overlap Notice */}
      <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5">
        <nav
          aria-label="Assurance sections"
          className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl p-1"
          style={{ backgroundColor: "var(--ui-surface-2)" }}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = id === tab;
            const badgeCount =
              id === "Investigations"
                ? d.cases.filter((c) => c.status !== "Cleared").length
                : id === "Dispatch"
                  ? d.previews.length
                  : id === "Payments"
                    ? d.calendar.length
                    : id === "Risk scores"
                      ? d.markets.length
                      : d.reviews.length;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => select(id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold transition-all"
                style={{
                  backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                  color: active ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                  boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                }}
              >
                <Icon size={13.5} />
                <span>{label}</span>
                <span
                  className="ui-font-mono rounded-full px-1.5 text-[10.5px]"
                  style={{
                    backgroundColor: active ? "var(--ui-rail-surface-hover)" : "var(--ui-surface-3)",
                    color: active ? "var(--ui-on-brand)" : "var(--ui-text-subtle)",
                  }}
                >
                  {badgeCount}
                </span>
              </button>
            );
          })}
        </nav>

        <p className="text-[11.5px] leading-4" style={{ color: "var(--ui-text-subtle)" }}>
          Amounts may overlap. Signals guide review and never post ledger entries.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="ui-surface-1 flex items-center gap-2 border-l-4 px-4 py-2.5 text-[12.5px] font-medium"
          style={{
            borderLeftColor: "var(--ui-coral-text)",
            backgroundColor: "var(--ui-coral-wash)",
            color: "var(--ui-coral-text)",
          }}
        >
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="ui-surface-1 flex items-center gap-2 border-l-4 px-4 py-2.5 text-[12.5px] font-medium"
          style={{
            borderLeftColor: "var(--ui-mint-text)",
            backgroundColor: "var(--ui-mint-wash)",
            color: "var(--ui-mint-text)",
          }}
        >
          <CheckCircle2 size={15} />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: INVESTIGATIONS MASTER-DETAIL */}
      {tab === "Investigations" && (
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(17rem,2fr)_minmax(0,3fr)]">
          {/* Left Queue */}
          <section className="ui-surface-1 min-w-0 space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Review queue
              </h2>
              <StatusPill label={`${filtered.length} cases`} tone="neutral" hideIcon />
            </div>

            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                style={{ color: "var(--ui-text-subtle)" }}
              />
              <input
                type="search"
                aria-label="Search investigations"
                placeholder="Marketplace, PO, reference or rule"
                value={query}
                onChange={(e) => search(e.target.value)}
                className="ui-control w-full pr-3 pl-9 text-[12.5px]"
              />
            </div>

            <label
              className="flex cursor-pointer items-center gap-2 text-[12px]"
              style={{ color: "var(--ui-text-muted)" }}
            >
              <input
                type="checkbox"
                checked={show}
                onChange={(e) => include(e.target.checked)}
                className="h-3.5 w-3.5 rounded"
              />
              <span>Include cleared cases</span>
            </label>

            <div className="max-h-[68vh] space-y-2 overflow-y-auto pr-0.5">
              {filtered.map((x) => {
                const isSelected = x === current;
                return (
                  <button
                    key={x.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => pick(x.key)}
                    className="block w-full rounded-xl border p-3 text-left transition-all"
                    style={{
                      borderColor: isSelected ? "var(--ui-brand-bg)" : "var(--ui-rule)",
                      backgroundColor: isSelected ? "var(--ui-brand-wash)" : "var(--ui-surface-2)",
                      boxShadow: isSelected ? "0 0 0 1px var(--ui-brand-bg)" : "none",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="text-[13px] font-semibold leading-snug"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {x.rule}
                      </span>
                      <StatusPill label={`${x.risk}/100`} tone={riskTone(x.risk)} hideIcon />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                      <PlatformBadge platform={x.platform} size="sm" />
                      <span
                        className="ui-font-mono font-medium"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {x.po || x.docs[0]?.ref}
                      </span>
                      {x.sku && (
                        <span className="truncate" style={{ color: "var(--ui-text-subtle)" }}>
                          {x.sku}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <StatusPill label={x.status} tone={caseStatusTone(x.status)} hideIcon />
                      <span style={{ color: "var(--ui-text-muted)" }}>
                        {x.owner ? name(x.owner) : "Unassigned"}
                      </span>
                    </div>
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <div
                  className="rounded-xl border p-4 text-center text-[12px]"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: "var(--ui-surface-2)",
                    color: "var(--ui-text-muted)",
                  }}
                >
                  No matching cases in queue.
                </div>
              )}
            </div>
          </section>

          {/* Right Detail Pane */}
          {!current ? (
            <section className="ui-surface-1 min-w-0 p-6">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-brand-wash)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <Sparkles size={18} />
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    {d.summary.health === null ? "Ready to analyze financial signals" : "No matching signals"}
                  </h2>
                  <p className="mt-1 text-[12.5px] leading-5" style={{ color: "var(--ui-text-muted)" }}>
                    {d.summary.health === null
                      ? "Import marketplace PO, GRN, or payout files, or record invoices in the Finance desk to populate recovery investigations."
                      : "Adjust your search filter or include cleared cases to inspect historical signals."}
                  </p>
                  {d.summary.health === null && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/imports" className="ui-btn-primary px-3 text-[12px]" style={{ minHeight: "34px" }}>
                        <span>Import marketplace data</span>
                        <ArrowRight size={13} />
                      </Link>
                      <Link href="/finance" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "34px" }}>
                        Open Finance desk
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <section className="ui-surface-1 min-w-0 space-y-5 p-5" key={current.key}>
              <div
                className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <PlatformBadge platform={current.platform} size="sm" />
                    <span
                      className="ui-font-mono text-[12px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      {current.po}
                    </span>
                    {current.sku && (
                      <span className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                        {current.sku}
                      </span>
                    )}
                    <StatusPill label={`${current.risk}/100 risk`} tone={riskTone(current.risk)} hideIcon />
                    <StatusPill label={current.status} tone={caseStatusTone(current.status)} />
                  </div>
                  <h2
                    className="ui-font-display text-[19px] font-semibold tracking-tight"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {current.rule}
                  </h2>
                  <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    {current.reason} · {current.occurrences} similar signal(s) including this one
                  </p>
                </div>

                <Link
                  href="/reconciliation/investigate"
                  className="ui-btn-secondary shrink-0 px-3 text-[12px]"
                  style={{ minHeight: "34px" }}
                >
                  <span>Transaction matching</span>
                  <ArrowUpRight size={13} />
                </Link>
              </div>

              {/* Recommended action strip */}
              <div
                className="flex items-start gap-2.5 rounded-xl border-l-4 px-4 py-3 text-[12.5px] font-medium"
                style={{
                  borderLeftColor: "var(--ui-mint-text)",
                  backgroundColor: "var(--ui-mint-wash)",
                  color: "var(--ui-mint-text)",
                }}
              >
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <span>{current.action}</span>
              </div>

              {/* Connected Evidence Timeline */}
              <div>
                <h3 className="text-[13px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Connected evidence ({current.docs.length})
                </h3>
                <div
                  className="mt-3 space-y-2.5 border-l-2 pl-4"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  {current.docs.map((x, i) => (
                    <div
                      key={i}
                      className="relative rounded-xl border p-3"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: "var(--ui-brand-bg)" }}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="ui-font-mono text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                          {x.date}
                          {x.estimatedDate ? " · import date" : ""}
                        </span>
                        {x.amount !== undefined && (
                          <span
                            className="ui-font-mono text-[12.5px] font-semibold tabular-nums"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {formatPaise(x.amount)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {x.kind} · <span className="ui-font-mono">{x.ref}</span>
                        {x.qty !== undefined && (
                          <span className="font-normal" style={{ color: "var(--ui-text-muted)" }}>
                            {" "}
                            · {x.qty} units
                          </span>
                        )}
                      </p>
                      <p className="ui-font-mono mt-0.5 text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                        {x.id}
                        {x.batch ? ` · Batch ${x.batch}` : ""}
                      </p>
                    </div>
                  ))}
                </div>

                {current.claims.length > 0 && (
                  <p className="mt-3 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Linked claims:{" "}
                    <span className="ui-font-mono font-medium" style={{ color: "var(--ui-text-primary)" }}>
                      {current.claims.join(", ")}
                    </span>
                  </p>
                )}
              </div>

              {/* Controlled Review Form */}
              <form
                className="space-y-3 border-t pt-4"
                style={{ borderColor: "var(--ui-rule)" }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const noteVal = String(new FormData(form).get("note") ?? "");
                  if (!reviewOwner) {
                    fail("Select a reviewer before saving.");
                    return;
                  }
                  busy(true);
                  fail("");
                  tell("");
                  try {
                    await apiFetch("/api/revenue", {
                      method: "POST",
                      body: JSON.stringify({
                        owner: reviewOwner,
                        status: reviewStatus,
                        note: noteVal,
                        key: current.key,
                        fingerprint: current.fingerprint,
                        revision: d.revision,
                      }),
                    });
                    tell(`Review saved for ${current.rule} · ${current.po || current.platform}`);
                    form.reset();
                    refresh();
                  } catch (err) {
                    fail(err instanceof Error ? err.message : "Review failed");
                  } finally {
                    busy(false);
                  }
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Owner"
                    ariaLabel="Review owner"
                    value={reviewOwner}
                    onChange={setReviewOwner}
                    options={ownerOptions}
                    placeholder="Select a reviewer"
                    name="owner"
                  />
                  <Select
                    label="Status"
                    ariaLabel="Review status"
                    value={reviewStatus}
                    onChange={setReviewStatus}
                    options={statusOptions}
                    name="status"
                  />
                </div>
                <div>
                  <label
                    className="mb-1 block text-[12px] font-semibold"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    Verification note
                  </label>
                  <textarea
                    aria-label="Review note"
                    required
                    minLength={3}
                    maxLength={600}
                    name="note"
                    rows={3}
                    className="ui-control w-full p-3 text-[12.5px]"
                    placeholder="What did you verify? Include the evidence reference."
                  />
                </div>
                <button type="submit" className="ui-btn-primary px-4 text-[12.5px]" disabled={saving}>
                  {saving ? "Saving…" : "Save review"}
                </button>
              </form>

              {historyList(d.reviews.filter((r) => r.key === current.key))}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: DISPATCH */}
      {tab === "Dispatch" && (
        <section className="ui-surface-1 min-w-0 space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Open orders · pre-dispatch checks
              </h2>
              <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                Estimates use today&apos;s priced terms on full PO quantities. Unpriced charges may affect final payout.
              </p>
            </div>
            <Link href="/supply" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "34px" }}>
              <span>Open supply desk</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {!d.previews.length ? (
            <div
              className="rounded-xl border p-5 text-[12.5px]"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
                color: "var(--ui-text-muted)",
              }}
            >
              No open orders waiting for pre-dispatch checks.
            </div>
          ) : (
            <div className="space-y-2.5">
              {d.previews.map((x, i) => (
                <div
                  key={i}
                  className="rounded-xl border p-3.5"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: "var(--ui-surface-2)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform={x.platform} size="sm" />
                      <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {x.po}
                      </span>
                      <span className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                        {x.sku}
                      </span>
                    </div>
                    <span className="ui-font-mono font-semibold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                      Gross {formatPaise(x.gross)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Expected deductions:{" "}
                    {x.fees === null
                      ? "unavailable"
                      : `${formatPaise(x.fees)} · After fees ${formatPaise(x.gross - x.fees)}`}
                  </p>
                  {x.terms.length > 0 && (
                    <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {x.terms.join(" / ")}
                    </p>
                  )}
                  {x.issues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {x.issues.map((iss) => (
                        <StatusPill key={iss} label={iss} tone="amber" />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PAYMENTS */}
      {tab === "Payments" && (
        <section className="ui-surface-1 min-w-0 space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Expected payments · earliest due first
              </h2>
              <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                Open invoice balances tracked against contractual due dates.
              </p>
            </div>
            <Link href="/finance" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "34px" }}>
              <span>Open finance desk</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {!d.calendar.length ? (
            <div
              className="rounded-xl border p-5 text-[12.5px]"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
                color: "var(--ui-text-muted)",
              }}
            >
              No open invoices scheduled right now.
            </div>
          ) : (
            <div className="divide-y rounded-xl border" style={{ borderColor: "var(--ui-rule)" }}>
              {d.calendar.map((x) => (
                <div key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform={x.platform} size="sm" />
                      <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {x.invoice}
                      </span>
                      <span className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                        Due {x.due}
                      </span>
                    </div>
                    <p className="ui-font-mono text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {x.gstin}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="ui-font-mono text-[14px] font-bold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                      {formatPaise(x.balance)}
                    </p>
                    <div className="mt-1">
                      <StatusPill
                        label={x.late ? `${x.late} days overdue` : "Scheduled"}
                        tone={x.late ? "coral" : "mint"}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: RISK SCORES */}
      {tab === "Risk scores" && (
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <section className="ui-surface-1 min-w-0 space-y-3 p-5">
            <div className="flex items-center gap-2">
              <ShieldAlert size={16} style={{ color: "var(--ui-brand-text)" }} />
              <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Marketplace risk
              </h2>
            </div>
            <p className="text-[12px] leading-5" style={{ color: "var(--ui-text-muted)" }}>
              Priorities range from 50 to 90 (+10 for recurring signals). Risk equals active points divided by five, capped at 100.
            </p>
            {!d.markets.length ? (
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Awaiting records.
              </p>
            ) : (
              <div className="space-y-3 pt-1">
                {d.markets.map((x) => (
                  <div
                    key={x.platform}
                    className="rounded-xl border p-3"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PlatformBadge platform={x.platform} size="sm" />
                      <div className="flex items-center gap-2">
                        <span className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                          {x.count} active
                        </span>
                        <StatusPill label={`${x.risk}/100`} tone={riskTone(x.risk)} hideIcon />
                      </div>
                    </div>
                    <div
                      className="mt-2 h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--ui-surface-3)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(2, x.risk))}%`,
                          backgroundColor:
                            x.risk >= 75
                              ? "var(--ui-coral-text)"
                              : x.risk >= 55
                                ? "var(--ui-amber-text)"
                                : "var(--ui-mint-text)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="ui-surface-1 min-w-0 space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Warehouse size={16} style={{ color: "var(--ui-sky-text)" }} />
              <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Warehouse discrepancies
              </h2>
            </div>
            <p className="text-[12px] leading-5" style={{ color: "var(--ui-text-muted)" }}>
              Percentage of picked units missing on received shipments.
            </p>
            {!d.warehouses.length ? (
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Awaiting received shipments with warehouse picks.
              </p>
            ) : (
              <div className="space-y-2.5 pt-1">
                {d.warehouses.map((x, i) => (
                  <div
                    key={i}
                    className="rounded-xl border p-3"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        <PlatformBadge platform={x.platform} size="sm" showName={false} />
                        <span>{x.warehouse}</span>
                      </span>
                      <StatusPill label={`${x.risk}%`} tone={riskTone(x.risk)} hideIcon />
                    </div>
                    <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                      {x.missing} of {x.total} units missing · {x.count} short shipments
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: HISTORY */}
      {tab === "History" && (
        <div className="space-y-4">
          <section className="ui-surface-1 min-w-0 space-y-4 p-5">
            <div className="flex items-center gap-2">
              <Clock3 size={16} style={{ color: "var(--ui-brand-text)" }} />
              <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Daily snapshots
              </h2>
            </div>
            {!d.trend.length ? (
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                No snapshots recorded yet. Daily checks run when the finance monitor is enabled.
              </p>
            ) : (
              <div className="space-y-3">
                {[...d.trend].reverse().map((m) => (
                  <MetricsRow key={m.day} m={m} compact />
                ))}
              </div>
            )}
          </section>

          <section className="ui-surface-1 min-w-0 space-y-3 p-5">
            <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
              Review decisions
            </h2>
            {!d.reviews.length ? (
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                No review decisions recorded yet.
              </p>
            ) : (
              historyList(d.reviews)
            )}
          </section>
        </div>
      )}
    </div>
  );
}
