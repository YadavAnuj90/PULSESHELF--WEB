"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileCheck2,
  FolderCheck,
  Landmark,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { PlatformBadge, Select, StatusPill, type StatusTone } from "@/components/ui-v2";
import { apiFetch, getStoredToken } from "@/lib/api";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

type Row = {
  id: string;
  ticket?: string;
  po: string;
  sku: string;
  reason: string;
  platform: string;
  stage?: string;
  taskOwner?: string;
  owner?: string;
  priority?: string;
  deadline: string;
  next?: string;
  amountPaisa: number;
  outstandingPaisa: number;
  recoveredPaisa: number;
  verified: number;
};

type Summary = {
  label: string;
  count: number;
  recoveryPct: number;
  verifiedPaisa: number;
  accepted: number;
  submitted: number;
  expired: number;
  closed: number;
  outstanding: number;
  recovered: number;
  averageHours: number | null;
  acceptancePct: number;
};

type Data = {
  members: { id: string; name: string }[];
  rows: Row[];
  metrics: Summary & { team: Summary[]; reasons: Summary[]; marketplaces: Summary[] };
};

type Detail = {
  revision: number;
  route: { email?: string; ticket?: string };
  evidence: {
    included: string[];
    missing: string[];
    score: number;
    manifest: {
      required: string[];
      docs: { kind: string; ref: string; date: string }[];
      attachments: { id: string; label: string }[];
      clauses: { clause: string }[];
    };
  };
  workflow?: {
    stage: string;
    owner: string;
    escalateTo: string;
    priority: string;
    days: number[];
    reminded: number[];
    taskOwner?: string;
    nextReminder?: string;
    timeline: { at: string; actor: string; detail: string }[];
    verified: { entryId: string; utr: string; amount: number }[];
    packages: {
      version: number;
      channel: string;
      destination: string;
      note: string;
      sha256: string;
      amount: number;
      maker: string;
      approver?: string;
    }[];
    sends: {
      version: number;
      receipt?: string;
      state: string;
      attempts: number;
      error?: string;
      next: string;
    }[];
  };
  entries: {
    id: string;
    entryType: string;
    amountPaisa: number;
    referenceNumber: string;
    reverses?: string;
  }[];
  credits: { id: string; date: string; amount: number; utr: string }[];
};

const when = (s?: string) =>
  s
    ? new Date(s).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      })
    : "—";

function stageTone(stage?: string): StatusTone {
  switch ((stage || "").toLowerCase()) {
    case "accepted":
    case "closed":
      return "mint";
    case "approved":
    case "submitted":
    case "acknowledged":
    case "sending":
      return "sky";
    case "pending":
    case "draft":
      return "amber";
    case "rejected":
    case "failed":
      return "coral";
    default:
      return "neutral";
  }
}

export default function Page() {
  const { me } = useWorkspace();
  const [refreshTick, setRefreshTick] = useState(0);

  return (
    <WorkspacePageFrame
      title="Claims desk"
      subtitle="Claim pipeline, SLA countdowns, owners, and SHA-256 proof packs."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="ui-btn-secondary px-3 text-[12px]"
            style={{ minHeight: "34px" }}
            onClick={() => setRefreshTick((n) => n + 1)}
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
          <Link
            href="/reconciliation"
            className="ui-btn-primary px-3 text-[12px]"
            style={{ minHeight: "34px" }}
          >
            <span>Revenue assurance</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      }
    >
      {me && (
        <Desk
          key={me.activeOrganization.id}
          user={me.user.id}
          finance={Boolean(me.rbac?.canExportTally)}
          refreshTick={refreshTick}
        />
      )}
    </WorkspacePageFrame>
  );
}

function Desk({
  user,
  finance,
  refreshTick,
}: {
  user: string;
  finance: boolean;
  refreshTick: number;
}) {
  const [data, setData] = useState<Data>();
  const [detail, setDetail] = useState<Detail>();
  const [id, setId] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [channel, setChannel] = useState<"email" | "ticket">("email");
  const [group, setGroup] = useState<"team" | "marketplaces" | "reasons">("marketplaces");
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  // Controlled form state for assignment & evidence upload (zero native <select>)
  const [assignOwner, setAssignOwner] = useState(user);
  const [assignEscalateTo, setAssignEscalateTo] = useState(user);
  const [assignPriority, setAssignPriority] = useState("Normal");
  const [proofKind, setProofKind] = useState("POD_SCAN");

  const row = data?.rows.find((r) => r.id === id);
  const m = data?.metrics;
  const w = detail?.workflow;
  const stage = w?.stage;
  const p = w?.packages.at(-1);
  const name = (key?: string) =>
    data?.members.find((t) => t.id === key)?.name || key || "Unassigned";

  useEffect(() => {
    setAssignOwner(w?.owner || user);
    setAssignEscalateTo(w?.escalateTo || user);
    setAssignPriority(w?.priority || "Normal");
  }, [id, w?.owner, w?.escalateTo, w?.priority, user]);

  const work = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  };

  async function load(target: string) {
    const d = await apiFetch<Data>("/api/claims");
    setData(d);
    const key = d.rows.find((r) => r.id === target)?.id || d.rows[0]?.id || "";
    setDetail(undefined);
    setId(key);
    if (target !== id) setNote("");
    if (key) setDetail(await apiFetch<Detail>("/api/claims/" + key));
  }

  useEffect(() => {
    void work(() => load(new URLSearchParams(location.search).get("case") || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (refreshTick > 0) {
      void work(() => load(id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick]);

  function act(kind: string, fields: Record<string, unknown> = {}) {
    if (!detail) return;
    void work(async () => {
      try {
        const response = await apiFetch<{ receipt?: string }>("/api/claims/" + id, {
          method: "POST",
          body: JSON.stringify({ revision: detail.revision, action: { kind, note, ...fields } }),
        });
        setMessage(
          response.receipt
            ? "Provider receipt " + response.receipt + ". Delivery pending."
            : "Claim updated.",
        );
        setNote("");
      } finally {
        await load(id);
      }
    });
  }

  function download(version: number) {
    void work(async () => {
      const token = getStoredToken();
      const res = await fetch("/api/claims/" + id + "/package/" + version, {
        credentials: "include",
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      if (!res.ok) throw new Error("Package unavailable or hash mismatch");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "Claim-" + row?.ticket + "-v" + version + ".zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    });
  }

  const visible = useMemo(
    () =>
      data?.rows.filter(
        (r) =>
          [r.po, r.reason, r.sku, r.ticket, r.platform, name(r.owner)]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (filter === "All" ||
            (filter === "Unclaimed" && !r.stage) ||
            (filter === "Follow-ups" && !!r.taskOwner) ||
            (filter === "Mine" && (r.owner === user || r.taskOwner === user)) ||
            (filter === "Due soon" &&
              r.outstandingPaisa > 0 &&
              Date.parse(r.deadline) <= Date.now() + 86400000) ||
            filter === r.stage),
      ) || [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, query, filter, user],
  );

  const ok = note.trim().length >= 3;
  const memberOptions = (data?.members ?? []).map((u) => ({ value: u.id, label: u.name }));

  const outDet = m ? formatPaiseDetailed(m.outstanding, { compact: true }) : null;
  const verDet = m ? formatPaiseDetailed(m.verifiedPaisa, { compact: true }) : null;

  return (
    <div className="min-w-0 max-w-full space-y-4 text-[12.5px]">
      {message && (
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
          <span>{message}</span>
        </div>
      )}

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

      {!data && busy && (
        <div
          role="status"
          className="ui-surface-1 flex items-center gap-2.5 p-6 text-[13px]"
          style={{ color: "var(--ui-text-muted)" }}
        >
          <RefreshCw size={15} className="animate-spin" style={{ color: "var(--ui-brand-text)" }} />
          <span>Loading claims desk…</span>
        </div>
      )}

      {data && m && (
        <>
          {/* 4 Semantic Gradient Hero KPI Cards */}
          <section
            aria-label="Claims summary"
            className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                  color: "var(--ui-brand-text)",
                }}
              >
                <FolderCheck size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  Managed Claims
                </p>
                <p
                  className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {m.count}
                </p>
                <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {m.expired} expired · {m.closed} closed
                </p>
              </div>
            </div>

            <div className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                  color: "var(--ui-mint-text)",
                }}
              >
                <Landmark size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  Bank Verified
                </p>
                <p
                  className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                  style={{ color: "var(--ui-mint-text)" }}
                  title={verDet?.fullText}
                >
                  {formatPaise(m.verifiedPaisa)}
                </p>
                <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {formatPaise(m.recovered)} recorded recovery
                </p>
              </div>
            </div>

            <div className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-coral-icon-bg)",
                  color: "var(--ui-coral-text)",
                }}
              >
                <AlertTriangle size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  Outstanding Exposure
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-coral-text)" }}
                    title={outDet?.fullText}
                  >
                    {formatPaise(m.outstanding)}
                  </span>
                  <StatusPill label={`${m.recoveryPct}% recovered`} tone="mint" hideIcon />
                </div>
                <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                  Open balance across {data.rows.length} discrepancies
                </p>
              </div>
            </div>

            <div className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-sky-icon-bg)",
                  color: "var(--ui-sky-text)",
                }}
              >
                <ShieldCheck size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  Portal Acceptance
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {m.accepted} / {m.submitted}
                  </span>
                  <StatusPill label={`${m.acceptancePct}%`} tone="sky" hideIcon />
                </div>
                <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {m.averageHours === null
                    ? "No verified closures yet"
                    : `${m.averageHours}h average closure`}
                </p>
              </div>
            </div>
          </section>

          {/* Toggleable Recovery Analytics Card */}
          <section className="ui-surface-1 overflow-hidden">
            <button
              type="button"
              aria-expanded={analyticsOpen}
              onClick={() => setAnalyticsOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left"
            >
              <span className="flex items-center gap-2 text-[13.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                <BarChart3 size={15} style={{ color: "var(--ui-brand-text)" }} />
                <span>Recovery analytics</span>
              </span>
              <ChevronDown
                size={15}
                className={`transition-transform ${analyticsOpen ? "rotate-180" : ""}`}
                style={{ color: "var(--ui-text-subtle)" }}
              />
            </button>

            {analyticsOpen && (
              <div className="border-t p-4 space-y-3" style={{ borderColor: "var(--ui-rule)" }}>
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
                  style={{ backgroundColor: "var(--ui-surface-2)" }}
                >
                  {(
                    [
                      ["marketplaces", "Marketplaces"],
                      ["reasons", "Deduction reasons"],
                      ["team", "Current owner"],
                    ] as const
                  ).map(([k, lbl]) => {
                    const active = group === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setGroup(k)}
                        className="rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all"
                        style={{
                          backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                          color: active ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-[12px]">
                    <thead>
                      <tr
                        className="border-b text-[11px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                          color: "var(--ui-text-muted)",
                        }}
                      >
                        <th className="px-3 py-2 font-semibold">Group</th>
                        <th className="px-3 py-2 text-right font-semibold">Cases</th>
                        <th className="px-3 py-2 text-right font-semibold">Recovered</th>
                        <th className="px-3 py-2 text-right font-semibold">Bank verified</th>
                        <th className="px-3 py-2 text-right font-semibold">Acceptance</th>
                        <th className="px-3 py-2 text-right font-semibold">Expired</th>
                        <th className="px-3 py-2 text-right font-semibold">Avg. hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                      {m[group].map((g) => (
                        <tr key={g.label}>
                          <td className="px-3 py-2.5 font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {group === "marketplaces" ? (
                              <PlatformBadge platform={g.label} size="sm" />
                            ) : group === "team" ? (
                              name(g.label)
                            ) : (
                              g.label
                            )}
                          </td>
                          <td className="ui-font-mono px-3 py-2.5 text-right">{g.count}</td>
                          <td className="ui-font-mono px-3 py-2.5 text-right">{g.recoveryPct}%</td>
                          <td className="ui-font-mono px-3 py-2.5 text-right font-semibold" style={{ color: "var(--ui-mint-text)" }}>
                            {formatPaise(g.verifiedPaisa)}
                          </td>
                          <td className="ui-font-mono px-3 py-2.5 text-right">{g.acceptancePct}%</td>
                          <td className="ui-font-mono px-3 py-2.5 text-right">{g.expired}</td>
                          <td className="ui-font-mono px-3 py-2.5 text-right">{g.averageHours ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Master-Detail Claims Workbench */}
          <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(270px,33%)_minmax(0,1fr)]">
            {/* Left Queue */}
            <section className="ui-surface-1 min-w-0 space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={13.5}
                    className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
                    style={{ color: "var(--ui-text-subtle)" }}
                  />
                  <input
                    className="ui-control w-full pr-2.5 pl-8 text-[12px]"
                    style={{ minHeight: "32px" }}
                    placeholder="PO, claim, SKU or owner"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <Select
                  ariaLabel="Claim filter"
                  size="sm"
                  value={filter}
                  onChange={setFilter}
                  className="w-36"
                  options={[
                    "All",
                    "Unclaimed",
                    "Mine",
                    "Follow-ups",
                    "Due soon",
                    "Draft",
                    "Pending",
                    "Approved",
                    "Sending",
                    "Submitted",
                    "Acknowledged",
                    "Accepted",
                    "Rejected",
                    "Failed",
                    "Closed",
                  ].map((t) => ({ value: t, label: t }))}
                />
              </div>

              <div className="flex items-center justify-between text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                <span>{visible.length} discrepancies · deadlines in IST</span>
              </div>

              <div className="max-h-[720px] space-y-2 overflow-y-auto pr-0.5">
                {visible.map((r) => {
                  const selected = id === r.id;
                  const deadlineMs = Date.parse(r.deadline);
                  const expired = deadlineMs < Date.now();
                  const dueSoon = deadlineMs < Date.now() + 86400000;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={busy}
                      onClick={() => work(() => load(r.id))}
                      className="block w-full space-y-1.5 rounded-xl border p-3 text-left transition-all"
                      style={{
                        borderColor: selected ? "var(--ui-brand-bg)" : "var(--ui-rule)",
                        backgroundColor: selected ? "var(--ui-brand-wash)" : "var(--ui-surface-2)",
                        boxShadow: selected ? "0 0 0 1px var(--ui-brand-bg)" : "none",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <PlatformBadge platform={r.platform} size="sm" showName={false} />
                          <span className="ui-font-mono truncate font-bold" style={{ color: "var(--ui-text-primary)" }}>
                            {r.po}
                          </span>
                        </span>
                        <span className="ui-font-mono shrink-0 font-bold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                          {formatPaise(r.outstandingPaisa)}
                        </span>
                      </div>

                      <p className="truncate text-[12px]" style={{ color: "var(--ui-text-primary)" }}>
                        {r.reason}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <StatusPill label={r.stage || "Unclaimed"} tone={stageTone(r.stage)} hideIcon />
                        <span className="truncate text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                          {name(r.owner)}
                        </span>
                      </div>

                      {r.taskOwner && (
                        <StatusPill
                          label={`Follow-up · ${name(r.taskOwner)}`}
                          tone="amber"
                        />
                      )}

                      {!!r.outstandingPaisa && (
                        <p
                          className="ui-font-mono flex items-center gap-1 text-[11px] font-medium"
                          style={{
                            color: dueSoon ? "var(--ui-coral-text)" : "var(--ui-text-subtle)",
                          }}
                        >
                          <Clock3 size={11} />
                          <span>
                            {expired ? "Expired" : "Due"} {when(r.deadline)}
                          </span>
                        </p>
                      )}
                    </button>
                  );
                })}

                {visible.length === 0 && (
                  <div
                    className="rounded-xl border p-5 text-center text-[12px]"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                      color: "var(--ui-text-muted)",
                    }}
                  >
                    No matching discrepancies for this filter.
                  </div>
                )}
              </div>
            </section>

            {/* Right Detail Workbench */}
            {row && detail ? (
              <fieldset disabled={busy} className="min-w-0 space-y-4">
                {/* Case Header & Assignment */}
                <section className="ui-surface-1 min-w-0 space-y-4 p-5">
                  <div
                    className="flex flex-wrap items-start justify-between gap-3 border-b pb-3.5"
                    style={{ borderColor: "var(--ui-rule)" }}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform={row.platform} size="sm" />
                        {row.ticket && (
                          <StatusPill label={row.ticket} tone="neutral" hideIcon />
                        )}
                        <StatusPill label={stage || "Unclaimed"} tone={stageTone(stage)} />
                      </div>
                      <h2
                        className="ui-font-display text-[17px] font-semibold tracking-tight"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        <span className="ui-font-mono">{row.po}</span> · {row.sku}
                      </h2>
                      <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        {row.reason}
                      </p>
                    </div>
                    <Link
                      className="ui-btn-secondary shrink-0 px-3 text-[12px]"
                      style={{ minHeight: "32px" }}
                      href={"/reconciliation/investigate?case=" + encodeURIComponent(id)}
                    >
                      <span>Investigate</span>
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>

                  {/* Case Amount Strip */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div
                      className="rounded-xl border px-3.5 py-2.5"
                      style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}
                    >
                      <p className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>Claim Amount</p>
                      <p className="ui-font-mono mt-0.5 text-[15px] font-bold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                        {formatPaise(row.amountPaisa)}
                      </p>
                    </div>
                    <div
                      className="rounded-xl border px-3.5 py-2.5"
                      style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-coral-wash)" }}
                    >
                      <p className="text-[11px]" style={{ color: "var(--ui-coral-text)" }}>Open Balance</p>
                      <p className="ui-font-mono mt-0.5 text-[15px] font-bold tabular-nums" style={{ color: "var(--ui-coral-text)" }}>
                        {formatPaise(row.outstandingPaisa)}
                      </p>
                    </div>
                    <div
                      className="rounded-xl border px-3.5 py-2.5"
                      style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-mint-wash)" }}
                    >
                      <p className="text-[11px]" style={{ color: "var(--ui-mint-text)" }}>Bank Verified</p>
                      <p className="ui-font-mono mt-0.5 text-[15px] font-bold tabular-nums" style={{ color: "var(--ui-mint-text)" }}>
                        {formatPaise(row.verified)}
                      </p>
                    </div>
                  </div>

                  {(!w || finance) && (
                    <form
                      key={id + "-" + detail.revision}
                      className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_140px_110px_auto]"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = Object.fromEntries(new FormData(e.currentTarget));
                        act(w ? "assign" : "create", {
                          owner: assignOwner,
                          escalateTo: assignEscalateTo,
                          priority: assignPriority,
                          days: String(f.days)
                            .split(",")
                            .filter((v) => v.trim())
                            .map(Number),
                        });
                      }}
                    >
                      <Select
                        label="Owner"
                        ariaLabel="Owner"
                        value={assignOwner}
                        onChange={setAssignOwner}
                        options={memberOptions}
                        size="sm"
                        name="owner"
                      />
                      <Select
                        label="Escalate to"
                        ariaLabel="Escalate to"
                        value={assignEscalateTo}
                        onChange={setAssignEscalateTo}
                        options={memberOptions}
                        size="sm"
                        name="escalateTo"
                      />
                      <Select
                        label="Priority"
                        ariaLabel="Priority"
                        value={assignPriority}
                        onChange={setAssignPriority}
                        options={["Normal", "High", "Urgent"].map((t) => ({ value: t, label: t }))}
                        size="sm"
                        name="priority"
                      />
                      <div>
                        <label
                          className="mb-1 block text-[11.5px] font-medium"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          Follow-up days
                        </label>
                        <input
                          className="ui-control ui-font-mono w-full px-2.5 text-[12px]"
                          style={{ minHeight: "32px" }}
                          name="days"
                          defaultValue={w?.days.join(",") ?? "3,7"}
                        />
                      </div>
                      <button type="submit" className="ui-btn-primary px-4 text-[12px]" style={{ minHeight: "32px" }}>
                        {w ? "Save assignment" : "Create claim"}
                      </button>
                    </form>
                  )}

                  {w?.taskOwner && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[12px]"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-amber-wash)",
                        color: "var(--ui-amber-text)",
                      }}
                    >
                      <span>
                        Follow-up assigned to <strong>{name(w.taskOwner)}</strong>. Enter a note below after contacting the marketplace.
                      </span>
                      <button
                        type="button"
                        className="ui-btn-secondary px-3 text-[11.5px]"
                        style={{ minHeight: "30px" }}
                        disabled={!ok}
                        onClick={() => act("followedUp")}
                      >
                        Complete follow-up
                      </button>
                    </div>
                  )}

                  {w && (
                    <p className="text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      Next internal reminder: <strong style={{ color: "var(--ui-text-primary)" }}>{when(w.nextReminder)}</strong> · Escalation:{" "}
                      <strong style={{ color: "var(--ui-text-primary)" }}>{name(w.escalateTo)}</strong>
                    </p>
                  )}
                </section>

                {w && (
                  <>
                    {/* Evidence Readiness & Proof Pack Builder */}
                    <section className="ui-surface-1 min-w-0 space-y-3.5 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Paperclip size={15} style={{ color: "var(--ui-brand-text)" }} />
                          <h3 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            Evidence Readiness
                          </h3>
                        </div>
                        <StatusPill
                          label={`${detail.evidence.score}% complete`}
                          tone={detail.evidence.score >= 100 ? "mint" : "amber"}
                        />
                      </div>

                      <div
                        className="h-2 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--ui-surface-3)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(2, detail.evidence.score))}%`,
                            backgroundColor:
                              detail.evidence.score >= 100
                                ? "var(--ui-mint-text)"
                                : "var(--ui-brand-bg)",
                          }}
                        />
                      </div>

                      <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Required for {row.platform}: {detail.evidence.manifest.required.join(", ")}
                      </p>

                      {!!detail.evidence.missing.length && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11.5px] font-medium" style={{ color: "var(--ui-amber-text)" }}>
                            Missing:
                          </span>
                          {detail.evidence.missing.map((miss) => (
                            <StatusPill key={miss} label={miss} tone="amber" hideIcon />
                          ))}
                        </div>
                      )}

                      <details
                        className="rounded-xl border p-3 text-[12px]"
                        style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}
                      >
                        <summary className="cursor-pointer font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                          Linked records and clauses
                        </summary>
                        <div className="mt-2 space-y-1">
                          {detail.evidence.manifest.docs.map((d, i) => (
                            <p key={i} className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                              {d.kind} · {d.ref} · {d.date}
                            </p>
                          ))}
                          {detail.evidence.manifest.clauses.map((c, i) => (
                            <p key={i} className="text-[11.5px]" style={{ color: "var(--ui-text-primary)" }}>
                              {c.clause}
                            </p>
                          ))}
                        </div>
                      </details>

                      {detail.evidence.manifest.attachments.length > 0 && (
                        <div className="space-y-1.5">
                          {detail.evidence.manifest.attachments.map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                              style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}
                            >
                              <span className="truncate font-medium" style={{ color: "var(--ui-text-primary)" }}>
                                {a.label}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold"
                                style={{ color: "var(--ui-coral-text)" }}
                                onClick={() => {
                                  if (confirm("Remove this file from future packages?")) {
                                    void work(async () => {
                                      await apiFetch(
                                        "/api/reconciliation/" + id + "/evidence-files/" + a.id,
                                        { method: "DELETE" },
                                      );
                                      await load(id);
                                    });
                                  }
                                }}
                              >
                                <Trash2 size={12} />
                                <span>Remove</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        className="flex flex-wrap items-center gap-2 border-t pt-3"
                        style={{ borderColor: "var(--ui-rule)" }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.currentTarget);
                          fd.set("kind", proofKind);
                          void work(async () => {
                            await apiFetch("/api/reconciliation/" + id + "/evidence-files", {
                              method: "POST",
                              body: fd,
                            });
                            await load(id);
                          });
                        }}
                      >
                        <Select
                          ariaLabel="Proof type"
                          value={proofKind}
                          onChange={setProofKind}
                          size="sm"
                          className="w-40"
                          name="kind"
                          options={[
                            { value: "POD_SCAN", label: "Delivery proof" },
                            { value: "QC_PHOTO", label: "QC image" },
                            { value: "PACKING_VIDEO", label: "Packing video" },
                          ]}
                        />
                        <input
                          required
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf,.mp4"
                          name="file"
                          className="ui-control flex-1 px-2.5 py-1 text-[11.5px]"
                          style={{ minHeight: "32px" }}
                        />
                        <button type="submit" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "32px" }}>
                          <Upload size={13} />
                          <span>Attach proof</span>
                        </button>
                      </form>

                      {w.packages.length > 0 && (
                        <div className="space-y-2 border-t pt-3" style={{ borderColor: "var(--ui-rule)" }}>
                          {w.packages.map((v) => (
                            <div
                              key={v.version}
                              className="space-y-1.5 rounded-xl border p-3"
                              style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <FileCheck2 size={14} style={{ color: "var(--ui-mint-text)" }} />
                                  <span className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                                    Proof Pack v{v.version} · {formatPaise(v.amount)}
                                  </span>
                                  <StatusPill label={v.channel} tone="brand" hideIcon />
                                </div>
                                <button
                                  type="button"
                                  className="ui-btn-secondary px-2.5 text-[11.5px]"
                                  style={{ minHeight: "30px" }}
                                  onClick={() => download(v.version)}
                                >
                                  <Download size={12.5} />
                                  <span>Download ZIP v{v.version}</span>
                                </button>
                              </div>
                              <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                                {v.destination} · {v.approver ? "Approved by " + name(v.approver) : "Prepared by " + name(v.maker)}
                              </p>
                              <p style={{ color: "var(--ui-text-primary)" }}>{v.note}</p>
                              <p className="ui-font-mono break-all text-[10.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                                SHA-256: {v.sha256}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Discussion & Maker-Checker Submission */}
                    <section className="ui-surface-1 min-w-0 space-y-3 p-5">
                      <h3 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Discussion and submission
                      </h3>
                      <textarea
                        rows={3}
                        className="ui-control w-full p-3 text-[12.5px]"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={1500}
                        placeholder="Enter an internal comment, decision reason, or customer-facing message for a new proof package."
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="ui-btn-secondary px-3 text-[12px]"
                          style={{ minHeight: "32px" }}
                          disabled={!ok}
                          onClick={() => act("comment")}
                        >
                          Add internal comment
                        </button>
                        {stage === "Draft" && !!row.outstandingPaisa && (
                          <>
                            <Select
                              ariaLabel="Submission channel"
                              value={channel}
                              onChange={(v) => setChannel(v as "email" | "ticket")}
                              size="sm"
                              className="w-28"
                              options={[
                                { value: "email", label: "Email" },
                                { value: "ticket", label: "Ticket" },
                              ]}
                            />
                            <button
                              type="button"
                              className="ui-btn-primary px-3 text-[12px]"
                              style={{ minHeight: "32px" }}
                              disabled={
                                !ok || !!detail.evidence.missing.length || !detail.route[channel]
                              }
                              onClick={() => act("prepare", { channel })}
                            >
                              Prepare message &amp; ZIP
                            </button>
                            {!detail.route[channel] && (
                              <span className="text-[11.5px]" style={{ color: "var(--ui-amber-text)" }}>
                                Administrator must configure a delivery route.
                              </span>
                            )}
                          </>
                        )}
                        {finance && (
                          <>
                            {stage === "Pending" &&
                              (p?.maker === user ? (
                                <StatusPill label="Another founder or CA must approve" tone="amber" />
                              ) : (
                                <button
                                  type="button"
                                  className="ui-btn-primary px-3 text-[12px]"
                                  style={{ minHeight: "32px" }}
                                  onClick={() => act("approve")}
                                >
                                  Approve version {p?.version}
                                </button>
                              ))}
                            {stage === "Approved" && (
                              <button
                                type="button"
                                className="ui-btn-primary px-3 text-[12px]"
                                style={{ minHeight: "32px" }}
                                onClick={() => {
                                  if (
                                    confirm(
                                      "Send the approved message and ZIP v" +
                                        p?.version +
                                        " to " +
                                        p?.destination +
                                        " now? Temporary failures will retry automatically.",
                                    )
                                  ) {
                                    act("submit", { confirm: true });
                                  }
                                }}
                              >
                                <Send size={13} />
                                <span>Send approved claim</span>
                              </button>
                            )}
                            {["Submitted", "Acknowledged"].includes(w.stage) && (
                              <>
                                <button
                                  type="button"
                                  className="ui-btn-secondary px-3 text-[12px]"
                                  style={{ minHeight: "32px" }}
                                  disabled={!ok}
                                  onClick={() => act("acknowledge")}
                                >
                                  Record acknowledgment
                                </button>
                                <button
                                  type="button"
                                  className="ui-btn-primary px-3 text-[12px]"
                                  style={{ minHeight: "32px" }}
                                  disabled={!ok}
                                  onClick={() => act("accept")}
                                >
                                  Record acceptance
                                </button>
                              </>
                            )}
                            {["Submitted", "Acknowledged", "Pending", "Approved"].includes(
                              w.stage,
                            ) && (
                              <button
                                type="button"
                                className="ui-btn-secondary px-3 text-[12px]"
                                style={{ minHeight: "32px", color: "var(--ui-coral-text)" }}
                                disabled={!ok}
                                onClick={() => act("reject")}
                              >
                                Record rejection
                              </button>
                            )}
                            {!["Closed", "Sending", "Draft"].includes(w.stage) &&
                              !!row.outstandingPaisa && (
                                <button
                                  type="button"
                                  disabled={!ok}
                                  className="ui-btn-secondary px-3 text-[12px]"
                                  style={{ minHeight: "32px" }}
                                  onClick={() => act("reopen")}
                                >
                                  Return to draft
                                </button>
                              )}
                          </>
                        )}
                      </div>
                      {w.sends.map((s) => (
                        <p key={s.version} className="ui-font-mono text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                          v{s.version} · {s.state} · {s.attempts} attempts · {s.receipt || s.error}{" "}
                          {s.state === "Retry" ? "Next " + when(s.next) : ""}
                        </p>
                      ))}
                    </section>

                    {/* Bank Verification */}
                    <section className="ui-surface-1 min-w-0 space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Landmark size={15} style={{ color: "var(--ui-mint-text)" }} />
                          <h3 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            Bank verification
                          </h3>
                        </div>
                        <Link
                          href="/reconciliation?tab=bank-utr"
                          className="text-[12px] font-semibold hover:underline"
                          style={{ color: "var(--ui-brand-text)" }}
                        >
                          Import bank statement →
                        </Link>
                      </div>
                      <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Match only a dedicated recovery credit. Verify remittance advice and enter the reason above.
                      </p>

                      {detail.entries.length > 0 && (
                        <div className="space-y-1.5">
                          {detail.entries.map((e) => (
                            <div
                              key={e.id}
                              className="ui-font-mono flex items-center justify-between rounded-lg border px-3 py-2 text-[11.5px]"
                              style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}
                            >
                              <span>
                                {e.entryType} · {e.referenceNumber}
                              </span>
                              <strong style={{ color: "var(--ui-text-primary)" }}>
                                {formatPaise(e.amountPaisa)}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}

                      {finance && detail.credits.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {detail.credits.map((b) => {
                            const entry = detail.entries.find(
                              (e) =>
                                e.referenceNumber.toUpperCase() === b.utr.toUpperCase() &&
                                e.amountPaisa === b.amount &&
                                !detail.entries.some((a) => a.reverses === e.id),
                            );
                            return (
                              <button
                                key={b.id}
                                type="button"
                                className="ui-btn-secondary px-3 text-[11.5px]"
                                style={{ minHeight: "32px" }}
                                disabled={!ok}
                                onClick={() => {
                                  if (
                                    confirm(
                                      "Confirm " +
                                        b.utr +
                                        " for " +
                                        formatPaise(b.amount) +
                                        " belongs entirely to this claim?",
                                    )
                                  ) {
                                    act("verify", {
                                      bankId: b.id,
                                      entryId: entry?.id,
                                      confirm: true,
                                    });
                                  }
                                }}
                              >
                                {entry ? "Verify existing" : "Post & verify"} · {b.date} · {b.utr} ·{" "}
                                {formatPaise(b.amount)}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {finance &&
                        w.verified
                          .filter((v) => !detail.entries.some((e) => e.reverses === v.entryId))
                          .map((v) => (
                            <button
                              type="button"
                              className="ui-btn-secondary px-3 text-[11.5px]"
                              style={{ minHeight: "32px", color: "var(--ui-coral-text)" }}
                              key={v.entryId}
                              disabled={!ok}
                              onClick={() => {
                                if (confirm("Reverse this recovery and release its bank credit?")) {
                                  act("reverse", { entryId: v.entryId });
                                }
                              }}
                            >
                              Reverse {v.utr} · {formatPaise(v.amount)}
                            </button>
                          ))}
                    </section>

                    {/* Claim Timeline */}
                    <section className="ui-surface-1 min-w-0 space-y-3 p-5">
                      <h3 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Claim timeline
                      </h3>
                      <div className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                        {[...w.timeline].reverse().map((t, i) => (
                          <article key={i} className="whitespace-pre-wrap break-words py-2.5">
                            <p className="ui-font-mono text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                              {when(t.at)} · {t.actor}
                            </p>
                            <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--ui-text-primary)" }}>
                              {t.detail}
                            </p>
                          </article>
                        ))}
                      </div>
                    </section>
                  </>
                )}
              </fieldset>
            ) : (
              <section className="ui-surface-1 flex items-center gap-3 p-6">
                <FolderCheck size={18} style={{ color: "var(--ui-brand-text)" }} />
                <p style={{ color: "var(--ui-text-muted)" }}>
                  Select a discrepancy from the queue or import source records to begin.
                </p>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
