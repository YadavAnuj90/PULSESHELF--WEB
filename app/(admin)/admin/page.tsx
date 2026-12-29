"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarPlus,
  Database,
  Layers,
  LogOut,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import AdminShell from "../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../components/admin/ReauthModal";
import { usePlatformAuth } from "../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../lib/admin-api";
import { canPerformPlatformAction } from "../../../lib/permissions";

interface PlatformControlsState {
  id: "global";
  pauseSignups: boolean;
  pauseOutboundAlerts: boolean;
  pauseConnectorSyncs: boolean;
  outboundAlertsPausedAt?: string | null;
  outboundAlertsResumedAt?: string | null;
  updatedAt: string;
  updatedBy: string;
  updatedByEmail: string;
  reason: string;
}

interface AttentionExpiringItem {
  orgId: string;
  orgName: string;
  slug: string;
  plan: string;
  kind: "trial" | "paidUntil";
  expiresAt: string;
  daysLeft: number;
}

interface AttentionExpiredItem {
  orgId: string;
  orgName: string;
  slug: string;
  plan: string;
  kind: "trial" | "paidUntil";
  expiredAt: string;
  daysAgo: number;
}

interface AttentionFailedPayment {
  orgId: string;
  orgName: string;
  invoiceId: string;
  invoiceNumber: string;
  plan: string;
  failedAt: string;
}

interface AttentionFailedWork {
  orgId: string;
  orgName: string;
  failedImportsCount: number;
  failedJobsCount: number;
  latestFailedAt: string;
}

interface AttentionSuspended {
  orgId: string;
  orgName: string;
  slug: string;
  plan: string;
  paidUntil: string | null;
}

interface OverviewResponse {
  ok: boolean;
  controls: PlatformControlsState;
  tenants: {
    total: number;
    active: number;
    suspended: number;
    live: number;
    sandbox: number;
  };
  planDistribution: Record<"pilot" | "growth" | "scale" | "partner", number>;
  revenue: {
    redacted: boolean;
    mrrInr: number | null;
    arrInr: number | null;
  };
  signupsByDay: Array<{ date: string; count: number }>;
  churnIndicators: {
    expiredPaidUntilCount: number;
    suspendedCount: number;
    pilotCount: number;
  };
  needsAttention: {
    expiringSoon: AttentionExpiringItem[];
    recentlyExpired: AttentionExpiredItem[];
    failedPaymentsRedacted: boolean;
    failedPaymentsCount: number | null;
    failedPayments: AttentionFailedPayment[];
    failedImportsAndJobs: AttentionFailedWork[];
    suspendedCompanies: AttentionSuspended[];
  };
  activityCounts: {
    totalClaimsCount: number;
    totalImportBatchesCount: number;
    totalCustomerUsersCount: number;
  };
  health: {
    database: { driver?: string; connected?: boolean };
    storage: { driver: string };
    queue: {
      driver: string;
      redisConfigured: boolean;
      queuedJobs: number;
      processingJobs: number;
      failedJobs: number;
    };
  };
  telemetry: {
    requests: number;
    errors: number;
    p95Ms: number;
    sample: number;
    rss: number;
    uptime: number;
  };
}

interface OrgQuickItem {
  id: string;
  name: string;
  slug: string;
  plan: "pilot" | "growth" | "scale" | "partner";
  workspaceMode: "LIVE" | "SANDBOX";
  suspended: boolean;
  paidUntil: string | null;
  ownerEmail: string;
  memberCount: number;
}

type AttentionTab = "expiring" | "expired" | "payments" | "failures" | "suspended";

type PendingAction =
  | {
      kind: "toggle_switch";
      flag: "pauseSignups" | "pauseOutboundAlerts" | "pauseConnectorSyncs";
      nextValue: boolean;
      label: string;
      description: string;
    }
  | {
      kind: "extend_paid_until";
      org: OrgQuickItem;
      nextDate: string;
    }
  | {
      kind: "toggle_suspend";
      org: OrgQuickItem;
      nextSuspended: boolean;
    }
  | {
      kind: "revoke_sessions";
      org: OrgQuickItem;
    };

function formatInr(amount: number | null): string {
  if (amount === null) return "Redacted";
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

function addDaysIsoDate(baseIso: string | null, days: number): string {
  const baseMs = baseIso && Date.parse(baseIso) > Date.now() ? Date.parse(baseIso) : Date.now();
  return new Date(baseMs + days * 86_400_000).toISOString().slice(0, 10);
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PlatformOverviewPage() {
  const { operator } = usePlatformAuth();

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [attentionTab, setAttentionTab] = useState<AttentionTab>("expiring");

  // Company Search & Quick Actions
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<OrgQuickItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [customDates, setCustomDates] = useState<Record<string, string>>({});

  // Reauth confirmation modal
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const canSearchOrgs = operator ? operator.role !== "engineer_readonly" : false;
  const canEditPlan = operator
    ? canPerformPlatformAction(operator.role, "org:edit_plan_paid_until")
    : false;
  const canSuspend = operator
    ? canPerformPlatformAction(operator.role, "org:suspend_or_mode")
    : false;
  const canRevokeOrgSessions = operator
    ? canPerformPlatformAction(operator.role, "org:revoke_sessions")
    : false;
  const canToggleSwitches = operator
    ? canPerformPlatformAction(operator.role, "platform:emergency_switches")
    : false;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApiFetch<OverviewResponse>("/api/platform/overview");
      setData(res);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load platform overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  const searchCompanies = useCallback(
    async (q: string) => {
      if (!canSearchOrgs) return;
      setSearching(true);
      try {
        const qs = new URLSearchParams({
          page: "1",
          pageSize: "8",
          ...(q.trim() ? { q: q.trim() } : {}),
        });
        const res = await adminApiFetch<{ ok: boolean; items: OrgQuickItem[] }>(
          `/api/platform/organizations?${qs.toString()}`,
        );
        setSearchResults(res.items ?? []);
      } catch (err) {
        setError(err instanceof AdminApiError ? err.message : "Failed to search companies.");
      } finally {
        setSearching(false);
      }
    },
    [canSearchOrgs],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!canSearchOrgs) return;
    const handle = setTimeout(() => {
      void searchCompanies(searchQuery);
    }, 200);
    return () => clearTimeout(handle);
  }, [searchQuery, canSearchOrgs, searchCompanies]);

  const executePendingAction = async ({ reauthToken, reason }: ReauthResult) => {
    if (!pendingAction) return;
    setError(null);
    setFeedback(null);

    if (pendingAction.kind === "toggle_switch") {
      await adminApiFetch("/api/platform/controls", {
        method: "PATCH",
        reauthToken,
        body: {
          [pendingAction.flag]: pendingAction.nextValue,
          reason,
        },
      });
      setFeedback(
        `${pendingAction.label} ${pendingAction.nextValue ? "PAUSED" : "RESUMED"} and recorded in audit log.`,
      );
    } else if (pendingAction.kind === "extend_paid_until") {
      await adminApiFetch(
        `/api/platform/organizations/${encodeURIComponent(pendingAction.org.id)}`,
        {
          method: "PATCH",
          reauthToken,
          body: {
            paidUntil: pendingAction.nextDate,
            reason,
          },
        },
      );
      setFeedback(
        `Extended paidUntil for ${pendingAction.org.name} to ${pendingAction.nextDate}.`,
      );
      await searchCompanies(searchQuery);
    } else if (pendingAction.kind === "toggle_suspend") {
      await adminApiFetch(
        `/api/platform/organizations/${encodeURIComponent(pendingAction.org.id)}`,
        {
          method: "PATCH",
          reauthToken,
          body: {
            suspended: pendingAction.nextSuspended,
            reason,
          },
        },
      );
      setFeedback(
        `${pendingAction.nextSuspended ? "Suspended" : "Unsuspended"} ${pendingAction.org.name}.`,
      );
      await searchCompanies(searchQuery);
    } else if (pendingAction.kind === "revoke_sessions") {
      const res = await adminApiFetch<{
        ok: boolean;
        revokedUserCount: number;
        multiOrgMemberCount: number;
      }>(
        `/api/platform/organizations/${encodeURIComponent(pendingAction.org.id)}/revoke-sessions`,
        {
          method: "POST",
          reauthToken,
          body: { reason },
        },
      );
      setFeedback(
        `Revoked sessions for ${res.revokedUserCount} member(s) of ${pendingAction.org.name}` +
          (res.multiOrgMemberCount > 0
            ? ` (${res.multiOrgMemberCount} also logged out of other companies).`
            : "."),
      );
    }

    setPendingAction(null);
    await load();
  };

  const maxSignup = Math.max(1, ...(data?.signupsByDay.map((d) => d.count) ?? [1]));

  const anyEmergencyActive = Boolean(
    data?.controls?.pauseSignups ||
      data?.controls?.pauseOutboundAlerts ||
      data?.controls?.pauseConnectorSyncs,
  );

  const modalTitle = !pendingAction
    ? ""
    : pendingAction.kind === "toggle_switch"
      ? `${pendingAction.nextValue ? "Pause" : "Resume"}: ${pendingAction.label}`
      : pendingAction.kind === "extend_paid_until"
        ? `Extend paidUntil — ${pendingAction.org.name}`
        : pendingAction.kind === "toggle_suspend"
          ? `${pendingAction.nextSuspended ? "Suspend" : "Unsuspend"} — ${pendingAction.org.name}`
          : `Revoke Sessions — ${pendingAction.org.name}`;

  const modalDescription = !pendingAction
    ? ""
    : pendingAction.kind === "toggle_switch"
      ? pendingAction.description
      : pendingAction.kind === "extend_paid_until"
        ? `Company: ${pendingAction.org.name} (${pendingAction.org.slug}). Set paidUntil to ${pendingAction.nextDate}. This change is audited with your reason.`
        : pendingAction.kind === "toggle_suspend"
          ? `Company: ${pendingAction.org.name} (${pendingAction.org.slug}). ${
              pendingAction.nextSuspended
                ? "Suspending blocks workspace access immediately and writes an Owner-visible audit entry."
                : "Unsuspending restores workspace access immediately and writes an Owner-visible audit entry."
            }`
          : `Company: ${pendingAction.org.name} (${pendingAction.org.slug}). WARNING: Revoking sessions increments tokenVersion for every member of ${pendingAction.org.name}, which ALSO logs those members out of any OTHER companies they belong to.`;

  const modalConfirmLabel = !pendingAction
    ? "Verify & Execute"
    : pendingAction.kind === "toggle_switch"
      ? pendingAction.nextValue
        ? "Verify & Pause"
        : "Verify & Resume"
      : pendingAction.kind === "extend_paid_until"
        ? `Extend ${pendingAction.org.name}`
        : pendingAction.kind === "toggle_suspend"
          ? `${pendingAction.nextSuspended ? "Suspend" : "Unsuspend"} ${pendingAction.org.name}`
          : `Revoke ${pendingAction.org.name} Sessions`;

  const attention = data?.needsAttention;

  return (
    <AdminShell
      requiredPath="/admin"
      title="L0 Platform Overview"
      subtitle="Needs attention queue, company quick actions, emergency pause switches, and aggregate SaaS telemetry (no customer financial records)."
      actions={
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D141C] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {feedback}
        </div>
      )}

      {anyEmergencyActive && data && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span className="font-semibold">Emergency pause active:</span>
          {data.controls.pauseSignups && (
            <span className="rounded-md border border-rose-500/40 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px]">
              SIGNUPS PAUSED
            </span>
          )}
          {data.controls.pauseOutboundAlerts && (
            <span className="rounded-md border border-rose-500/40 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px]">
              OUTBOUND ALERTS PAUSED
            </span>
          )}
          {data.controls.pauseConnectorSyncs && (
            <span className="rounded-md border border-rose-500/40 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px]">
              CONNECTOR SYNCS PAUSED
            </span>
          )}
        </div>
      )}

      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-[#0D141C]"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Organizations</span>
                <Building2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {data.tenants.total}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {data.tenants.active} active · {data.tenants.suspended} suspended ·{" "}
                {data.tenants.live} LIVE / {data.tenants.sandbox} SANDBOX
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>SaaS MRR / ARR</span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>
              {data.revenue.redacted ? (
                <>
                  <p className="mt-2 font-mono text-lg font-semibold text-amber-300">REDACTED</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Revenue figures masked for engineer_readonly
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                    {formatInr(data.revenue.mrrInr)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                    ARR {formatInr(data.revenue.arrInr)} (active paying workspaces)
                  </p>
                </>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Platform Volume Counts</span>
                <Layers className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {data.activityCounts.totalImportBatchesCount.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                Import batches · {data.activityCounts.totalClaimsCount.toLocaleString("en-IN")} claim rows ·{" "}
                {data.activityCounts.totalCustomerUsersCount.toLocaleString("en-IN")} customer users
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>API Telemetry</span>
                <Activity className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {data.telemetry.p95Ms} ms
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                p95 · {data.telemetry.requests.toLocaleString("en-IN")} reqs ·{" "}
                {data.telemetry.errors} 5xx · RSS{" "}
                {Math.round(data.telemetry.rss / (1024 * 1024))} MB
              </p>
            </div>
          </div>

          {/* 1. Needs Attention */}
          {attention && (
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">Needs Attention</h2>
                    <p className="text-xs text-slate-400">
                      Trials and paidUntil expiring or expired (7-day window), failed payments, failed imports/jobs, and suspended companies.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    { id: "expiring", label: "Expiring (7d)", count: attention.expiringSoon.length },
                    { id: "expired", label: "Expired (last 7d)", count: attention.recentlyExpired.length },
                    ...(!attention.failedPaymentsRedacted
                      ? [
                          {
                            id: "payments" as const,
                            label: "Failed Payments",
                            count: attention.failedPaymentsCount ?? 0,
                          },
                        ]
                      : []),
                    {
                      id: "failures",
                      label: "Failed Imports & Jobs",
                      count: attention.failedImportsAndJobs.length,
                    },
                    { id: "suspended", label: "Suspended", count: attention.suspendedCompanies.length },
                  ] as Array<{ id: AttentionTab; label: string; count: number }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAttentionTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      attentionTab === t.id
                        ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-800 bg-[#080D13] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-200">
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[#080D13]">
                {attentionTab === "expiring" && (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Company</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Expires</th>
                        <th className="px-4 py-2.5 text-right">Days Left</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {attention.expiringSoon.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                            No trials or subscriptions expiring within the next 7 days.
                          </td>
                        </tr>
                      ) : (
                        attention.expiringSoon.map((item) => (
                          <tr key={`${item.orgId}-${item.kind}`} className="hover:bg-slate-800/40">
                            <td className="px-4 py-2.5">
                              <Link
                                href={`/admin/organizations?orgId=${encodeURIComponent(item.orgId)}`}
                                className="font-medium text-emerald-300 hover:underline"
                              >
                                {item.orgName}
                              </Link>
                              <div className="font-mono text-[10px] text-slate-500">{item.slug}</div>
                            </td>
                            <td className="px-4 py-2.5 font-mono uppercase text-slate-300">{item.plan}</td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-amber-300">
                              {item.kind === "trial" ? "TRIAL" : "PAID UNTIL"}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-300">{formatDate(item.expiresAt)}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold text-amber-300 tabular-nums">
                              {item.daysLeft}d
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {attentionTab === "expired" && (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Company</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Expired On</th>
                        <th className="px-4 py-2.5 text-right">Ago</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {attention.recentlyExpired.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                            No trials or paidUntil dates expired in the last 7 days.
                          </td>
                        </tr>
                      ) : (
                        attention.recentlyExpired.map((item) => (
                          <tr key={`${item.orgId}-${item.kind}`} className="hover:bg-slate-800/40">
                            <td className="px-4 py-2.5">
                              <Link
                                href={`/admin/organizations?orgId=${encodeURIComponent(item.orgId)}`}
                                className="font-medium text-emerald-300 hover:underline"
                              >
                                {item.orgName}
                              </Link>
                              <div className="font-mono text-[10px] text-slate-500">{item.slug}</div>
                            </td>
                            <td className="px-4 py-2.5 font-mono uppercase text-slate-300">{item.plan}</td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-rose-300">
                              {item.kind === "trial" ? "TRIAL" : "PAID UNTIL"}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-300">{formatDate(item.expiredAt)}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold text-rose-300 tabular-nums">
                              {item.daysAgo}d ago
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {attentionTab === "payments" && !attention.failedPaymentsRedacted && (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Company</th>
                        <th className="px-4 py-2.5">Invoice Ref</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {attention.failedPayments.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                            No failed subscription payments.
                          </td>
                        </tr>
                      ) : (
                        attention.failedPayments.map((fp) => (
                          <tr key={fp.invoiceId} className="hover:bg-slate-800/40">
                            <td className="px-4 py-2.5">
                              <Link
                                href={`/admin/organizations?orgId=${encodeURIComponent(fp.orgId)}`}
                                className="font-medium text-emerald-300 hover:underline"
                              >
                                {fp.orgName}
                              </Link>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-300">{fp.invoiceNumber}</td>
                            <td className="px-4 py-2.5 font-mono uppercase text-slate-300">{fp.plan}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-300">{formatDate(fp.failedAt)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {attentionTab === "failures" && (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Company</th>
                        <th className="px-4 py-2.5 text-right">Failed Imports</th>
                        <th className="px-4 py-2.5 text-right">Failed Jobs</th>
                        <th className="px-4 py-2.5 text-right">Latest Failure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {attention.failedImportsAndJobs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                            No failed imports or background jobs across organizations.
                          </td>
                        </tr>
                      ) : (
                        attention.failedImportsAndJobs.map((row) => (
                          <tr key={row.orgId} className="hover:bg-slate-800/40">
                            <td className="px-4 py-2.5">
                              <Link
                                href={`/admin/organizations?orgId=${encodeURIComponent(row.orgId)}`}
                                className="font-medium text-emerald-300 hover:underline"
                              >
                                {row.orgName}
                              </Link>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-amber-300 tabular-nums">
                              {row.failedImportsCount}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-300 tabular-nums">
                              {row.failedJobsCount}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-400">
                              {formatDate(row.latestFailedAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}

                {attentionTab === "suspended" && (
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Company</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5 text-right">Paid Until</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {attention.suspendedCompanies.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                            No suspended companies.
                          </td>
                        </tr>
                      ) : (
                        attention.suspendedCompanies.map((org) => (
                          <tr key={org.orgId} className="hover:bg-slate-800/40">
                            <td className="px-4 py-2.5">
                              <Link
                                href={`/admin/organizations?orgId=${encodeURIComponent(org.orgId)}`}
                                className="font-medium text-emerald-300 hover:underline"
                              >
                                {org.orgName}
                              </Link>
                              <div className="font-mono text-[10px] text-slate-500">{org.slug}</div>
                            </td>
                            <td className="px-4 py-2.5 font-mono uppercase text-slate-300">{org.plan}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-400">
                              {formatDate(org.paidUntil)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          )}

          {/* 2. Company Search & Quick Actions */}
          {canSearchOrgs && (
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">Company Search &amp; Quick Actions</h2>
                  <p className="text-xs text-slate-400">
                    Every change requires password + TOTP re-auth, an audit reason, and displays the company name before confirming.
                  </p>
                </div>
                <div className="relative min-w-[260px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search company name, slug, owner email..."
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {searching ? (
                  <p className="py-4 text-center font-mono text-xs text-slate-400">Searching companies...</p>
                ) : searchResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No companies matched your search.</p>
                ) : (
                  searchResults.map((org) => {
                    const customDate = customDates[org.id] ?? addDaysIsoDate(org.paidUntil, 30);
                    return (
                      <div
                        key={org.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080D13] px-4 py-3 text-xs"
                      >
                        <div className="min-w-[200px]">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/admin/organizations?orgId=${encodeURIComponent(org.id)}`}
                              className="font-semibold text-white hover:text-emerald-300 hover:underline"
                            >
                              {org.name}
                            </Link>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                              {org.plan}
                            </span>
                            {org.suspended && (
                              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                            {org.slug} · {org.ownerEmail} · paidUntil: {formatDate(org.paidUntil)} · {org.memberCount} member(s)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {canEditPlan && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({
                                    kind: "extend_paid_until",
                                    org,
                                    nextDate: addDaysIsoDate(org.paidUntil, 7),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 hover:border-emerald-500/60"
                              >
                                <CalendarPlus className="h-3.5 w-3.5" /> +7d
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({
                                    kind: "extend_paid_until",
                                    org,
                                    nextDate: addDaysIsoDate(org.paidUntil, 30),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 hover:border-emerald-500/60"
                              >
                                <CalendarPlus className="h-3.5 w-3.5" /> +30d
                              </button>
                              <input
                                type="date"
                                aria-label={`Custom paidUntil date for ${org.name}`}
                                value={customDate}
                                onChange={(e) =>
                                  setCustomDates((prev) => ({ ...prev, [org.id]: e.target.value }))
                                }
                                className="rounded-lg border border-slate-700 bg-[#0D141C] px-2 py-1 font-mono text-[11px] text-slate-200 focus:border-emerald-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({
                                    kind: "extend_paid_until",
                                    org,
                                    nextDate: customDate,
                                  })
                                }
                                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/20"
                              >
                                Set Date
                              </button>
                            </>
                          )}

                          {canSuspend && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  kind: "toggle_suspend",
                                  org,
                                  nextSuspended: !org.suspended,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                                org.suspended
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                                  : "border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                              }`}
                            >
                              {org.suspended ? (
                                <>
                                  <PlayCircle className="h-3.5 w-3.5" /> Unsuspend
                                </>
                              ) : (
                                <>
                                  <PauseCircle className="h-3.5 w-3.5" /> Suspend
                                </>
                              )}
                            </button>
                          )}

                          {canRevokeOrgSessions && (
                            <button
                              type="button"
                              onClick={() => setPendingAction({ kind: "revoke_sessions", org })}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                            >
                              <LogOut className="h-3.5 w-3.5" /> Revoke Sessions
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* 3. Emergency Switches (super_admin only to toggle) */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white">Emergency Switches</h2>
                  <p className="text-xs text-slate-400">
                    Independently pause new signups, outbound alerts, and connector syncs across HTTP routes and background workers.{" "}
                    {canToggleSwitches ? "Re-auth + reason required." : "Read-only — super_admin required to toggle."}
                  </p>
                </div>
              </div>
              {data.controls.updatedAt && (
                <span className="font-mono text-[10px] text-slate-500">
                  Last updated {formatDate(data.controls.updatedAt)} by {data.controls.updatedByEmail}
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {(
                [
                  {
                    flag: "pauseSignups" as const,
                    label: "New Signups",
                    paused: data.controls.pauseSignups,
                    detail: "Blocks POST /api/auth/signup (503). Existing login, password reset, and team invites remain active.",
                  },
                  {
                    flag: "pauseOutboundAlerts" as const,
                    label: "Outbound Alerts",
                    paused: data.controls.pauseOutboundAlerts,
                    detail:
                      "Pauses weekly briefs, stockout alerts, claim emails/AI dispatches, Action Centre alerts, developer webhooks, billing dunning, and PIN alert emails. Paused items are never marked sent; password reset & invite emails stay active.",
                  },
                  {
                    flag: "pauseConnectorSyncs" as const,
                    label: "Connector Syncs",
                    paused: data.controls.pauseConnectorSyncs,
                    detail:
                      "Pauses connector scheduler ticks (keeps autoSync enabled), manual connector runs, catalog/inbox sync, live voucher pushes, marketplace pulls, and live PIN telemetry probes.",
                  },
                ] as const
              ).map((sw) => (
                <div
                  key={sw.flag}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    sw.paused
                      ? "border-rose-500/45 bg-rose-500/10"
                      : "border-slate-800 bg-[#080D13]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{sw.label}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          sw.paused
                            ? "bg-rose-500/25 text-rose-200"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {sw.paused ? "PAUSED" : "ACTIVE"}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{sw.detail}</p>
                  </div>

                  {canToggleSwitches && (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          kind: "toggle_switch",
                          flag: sw.flag,
                          nextValue: !sw.paused,
                          label: sw.label,
                          description: sw.paused
                            ? `Resume ${sw.label} across all backend routes and background schedulers.`
                            : `Immediately pause ${sw.label} across all backend routes and background schedulers. Paused items will not be marked sent.`,
                        })
                      }
                      className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        sw.paused
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                          : "border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
                      }`}
                    >
                      {sw.paused ? (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" /> Resume {sw.label}
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" /> Pause {sw.label}
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Plan Distribution & 14-day Signups */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
              <h2 className="text-sm font-semibold text-white">Plan Tier Distribution</h2>
              <p className="mt-1 text-xs text-slate-400">
                Workspace count across Pilot, Growth, Scale, and Partner tiers.
              </p>

              <div className="mt-5 space-y-3.5">
                {(["pilot", "growth", "scale", "partner"] as const).map((tier) => {
                  const count = data.planDistribution[tier] ?? 0;
                  const pct =
                    data.tenants.total > 0 ? Math.round((count / data.tenants.total) * 100) : 0;
                  return (
                    <div key={tier}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono uppercase text-slate-200">{tier}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {count} orgs ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-4">
                <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                  <p className="text-[11px] text-slate-400">Expired PaidUntil</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-amber-300 tabular-nums">
                    {data.churnIndicators.expiredPaidUntilCount}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                  <p className="text-[11px] text-slate-400">Suspended</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-rose-300 tabular-nums">
                    {data.churnIndicators.suspendedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                  <p className="text-[11px] text-slate-400">On Trial Pilot</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-200 tabular-nums">
                    {data.churnIndicators.pilotCount}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">14-Day Organization Signups</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Daily new customer workspace registrations (UTC).
                  </p>
                </div>
                <Users className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="mt-6 flex h-44 items-end gap-2">
                {data.signupsByDay.map((d) => {
                  const hPct = Math.max(6, Math.round((d.count / maxSignup) * 100));
                  return (
                    <div
                      key={d.date}
                      className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                      title={`${d.date}: ${d.count} signups`}
                    >
                      <span className="font-mono text-[10px] text-slate-400 opacity-0 transition group-hover:opacity-100 tabular-nums">
                        {d.count}
                      </span>
                      <div
                        className="w-full rounded-t-md bg-emerald-500/80 transition group-hover:bg-emerald-400"
                        style={{ height: `${hPct}%` }}
                      />
                      <span className="font-mono text-[9px] text-slate-500">
                        {d.date.slice(8)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Infrastructure Readiness Strip */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-6">
            <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3.5">
              <Database className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Infrastructure Readiness</h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-4">
                <p className="font-mono text-[11px] uppercase text-slate-400">Database</p>
                <p className="mt-1 font-mono text-sm font-semibold text-emerald-300">
                  {String(data.health.database.driver || "configured").toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-4">
                <p className="font-mono text-[11px] uppercase text-slate-400">Object Vault</p>
                <p className="mt-1 font-mono text-sm font-semibold text-emerald-300">
                  {data.health.storage.driver.toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase text-slate-400">Queue Worker</p>
                  {data.health.queue.failedJobs > 0 && (
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                  )}
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                  {data.health.queue.driver.toUpperCase()} · {data.health.queue.queuedJobs} queued /{" "}
                  {data.health.queue.failedJobs} failed
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      <ReauthModal
        open={Boolean(pendingAction)}
        title={modalTitle}
        description={modalDescription}
        confirmLabel={modalConfirmLabel}
        onCancel={() => setPendingAction(null)}
        onVerified={executePendingAction}
      />
    </AdminShell>
  );
}
