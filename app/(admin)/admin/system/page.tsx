"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, Cpu, Database, Plug, RefreshCw } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

interface SystemDashboardResponse {
  ok: boolean;
  health: {
    database: { driver?: string; connected?: boolean };
    storage: { driver: string };
    queue: { driver: string; redisConfigured: boolean };
    uptimeSec: number;
    version: string;
  };
  telemetry: {
    requests: number;
    errors: number;
    p95Ms: number;
    sample: number;
    rss: number;
    uptime: number;
  };
  queueStats: {
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    deadLettered: number;
  };
  failedJobsByCategory: Array<{ category: string; count: number }>;
  importFailuresByReason: Array<{ reasonKey: string; count: number }>;
  connectorHealthCounts: Array<{
    provider: string;
    connected: number;
    disconnected: number;
    failing: number;
  }>;
}

export default function PlatformSystemPage() {
  const [data, setData] = useState<SystemDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApiFetch<SystemDashboardResponse>("/api/platform/system");
      setData(res);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load system health.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell
      requiredPath="/admin/system"
      title="System Health & Telemetry"
      subtitle="Redacted queue depth, worker failures, import failure categories, and connector fleet health."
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

      {loading || !data ? (
        <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-[#0D141C]" />
      ) : (
        <div className="space-y-6">
          {/* Runtime & Queue Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
              <p className="font-mono text-[10px] uppercase text-slate-400">Queued</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                {data.queueStats.queued}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
              <p className="font-mono text-[10px] uppercase text-slate-400">Processing</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-sky-300 tabular-nums">
                {data.queueStats.processing}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
              <p className="font-mono text-[10px] uppercase text-slate-400">Completed</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                {data.queueStats.completed}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
              <p className="font-mono text-[10px] uppercase text-slate-400">Failed</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-rose-300 tabular-nums">
                {data.queueStats.failed}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
              <p className="font-mono text-[10px] uppercase text-slate-400">Dead-Lettered</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                {data.queueStats.deadLettered}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Database className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">Driver Readiness</h2>
              </div>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">Database Driver</dt>
                  <dd className="font-mono text-emerald-300">
                    {String(data.health.database.driver || "unknown").toUpperCase()}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">Object Vault Driver</dt>
                  <dd className="font-mono text-emerald-300">
                    {data.health.storage.driver.toUpperCase()}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">Queue Driver</dt>
                  <dd className="font-mono text-slate-200">
                    {data.health.queue.driver.toUpperCase()} (Redis:{" "}
                    {data.health.queue.redisConfigured ? "YES" : "NO"})
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">Process Runtime</h2>
              </div>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">HTTP p95 Latency</dt>
                  <dd className="font-mono text-white tabular-nums">{data.telemetry.p95Ms} ms</dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">Total Requests / 5xx</dt>
                  <dd className="font-mono text-white tabular-nums">
                    {data.telemetry.requests} / {data.telemetry.errors}
                  </dd>
                </div>
                <div className="flex justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5">
                  <dt className="text-slate-400">Memory RSS / Uptime</dt>
                  <dd className="font-mono text-slate-200 tabular-nums">
                    {Math.round(data.telemetry.rss / (1024 * 1024))} MB · {data.health.uptimeSec}s
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Failure Categories & Connector Counts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Activity className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-semibold text-white">
                  Failed Jobs & Import Categories
                </h2>
              </div>
              <div className="mt-4 space-y-2 text-xs">
                {[
                  ...data.failedJobsByCategory.map((f) => ({
                    label: `JOB · ${f.category}`,
                    count: f.count,
                  })),
                  ...data.importFailuresByReason.map((f) => ({
                    label: `IMPORT · ${f.reasonKey}`,
                    count: f.count,
                  })),
                ].length === 0 ? (
                  <p className="py-6 text-center text-slate-400">No failure categories logged.</p>
                ) : (
                  [
                    ...data.failedJobsByCategory.map((f) => ({
                      label: `JOB · ${f.category}`,
                      count: f.count,
                    })),
                    ...data.importFailuresByReason.map((f) => ({
                      label: `IMPORT · ${f.reasonKey}`,
                      count: f.count,
                    })),
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5"
                    >
                      <span className="font-mono text-slate-200">{item.label}</span>
                      <span className="font-mono font-semibold text-rose-300 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Plug className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">
                  Connector Fleet Counts (Redacted)
                </h2>
              </div>
              <div className="mt-4 space-y-2 text-xs">
                {data.connectorHealthCounts.length === 0 ? (
                  <p className="py-6 text-center text-slate-400">No connectors configured yet.</p>
                ) : (
                  data.connectorHealthCounts.map((c) => (
                    <div
                      key={c.provider}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5"
                    >
                      <span className="font-mono font-medium text-white">{c.provider}</span>
                      <div className="flex gap-2 font-mono text-[11px] tabular-nums">
                        <span className="text-emerald-300">{c.connected} ok</span>
                        <span className="text-slate-400">{c.disconnected} off</span>
                        <span className="text-rose-300">{c.failing} err</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
