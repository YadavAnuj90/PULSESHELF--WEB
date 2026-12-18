"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, Building2, Database, Layers, RefreshCw, ShieldAlert, TrendingUp, Users } from "lucide-react";
import AdminShell from "../../../components/admin/AdminShell";
import { adminApiFetch, AdminApiError } from "../../../lib/admin-api";

interface OverviewResponse {
  ok: boolean;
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

function formatInr(amount: number | null): string {
  if (amount === null) return "Redacted";
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export default function PlatformOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    void load();
  }, [load]);

  const maxSignup = Math.max(
    1,
    ...(data?.signupsByDay.map((d) => d.count) ?? [1]),
  );

  return (
    <AdminShell
      requiredPath="/admin"
      title="L0 Platform Overview"
      subtitle="Aggregate tenant counts, SaaS MRR/ARR, signup velocity, and infrastructure telemetry (zero row-level customer financials)."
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
        <div className="mb-5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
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
                  <p className="mt-2 font-mono text-lg font-semibold text-amber-300">
                    REDACTED
                  </p>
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
                    data.tenants.total > 0
                      ? Math.round((count / data.tenants.total) * 100)
                      : 0;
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
    </AdminShell>
  );
}
