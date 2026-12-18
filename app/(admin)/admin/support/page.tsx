"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Mail, Sparkles } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

interface SupportDashboardResponse {
  ok: boolean;
  leads: Array<{ id: string; name: string; email: string; role: string; createdAt: string }>;
  inquiries: Array<{
    id: string;
    name: string;
    email: string;
    message: string;
    createdAt: string;
  }>;
  scannerStats: {
    totalScans: number;
    last24hScans: number;
    byPlatform: Record<string, number>;
  };
  orgErrorSummaries: Array<{
    orgId: string;
    orgName: string;
    failedImportCount: number;
    failedJobCount: number;
    errorCategories: Record<string, number>;
    lastFailureAt: string | null;
  }>;
}

export default function PlatformSupportPage() {
  const [data, setData] = useState<SupportDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApiFetch<SupportDashboardResponse>("/api/platform/support");
      setData(res);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load support desk.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell
      requiredPath="/admin/support"
      title="Support Desk & Diagnostics"
      subtitle="Pilot leads, inbound inquiries, aggregate scanner telemetry, and tenant error counts (zero customer file payloads)."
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
          {/* Aggregate Scanner Stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Total Public Scans</span>
                <Sparkles className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {data.scannerStats.totalScans}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {data.scannerStats.last24hScans} in last 24h
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5 sm:col-span-2">
              <p className="text-xs text-slate-400">Scanner Breakdown by Channel Filter</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(data.scannerStats.byPlatform).length === 0 ? (
                  <span className="text-xs text-slate-500">No scans recorded yet.</span>
                ) : (
                  Object.entries(data.scannerStats.byPlatform).map(([platform, count]) => (
                    <span
                      key={platform}
                      className="rounded-lg border border-slate-700 bg-[#080D13] px-3 py-1 font-mono text-xs text-slate-200 tabular-nums"
                    >
                      {platform}: {count}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Organization Error Summaries */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-white">
                Organization Error Summaries (Counts & Categories Only)
              </h2>
            </div>

            {data.orgErrorSummaries.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Zero failed imports or jobs recorded across customer organizations.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {data.orgErrorSummaries.map((row) => (
                  <div
                    key={row.orgId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080D13] px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{row.orgName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{row.orgId}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] text-rose-200 tabular-nums">
                        {row.failedImportCount} failed batches
                      </span>
                      <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-200 tabular-nums">
                        {row.failedJobCount} failed jobs
                      </span>
                      {Object.entries(row.errorCategories).map(([cat, count]) => (
                        <span
                          key={cat}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          {cat}: {count}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Pilot Leads & Contact Inquiries */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <h2 className="border-b border-slate-800 pb-3 text-sm font-semibold text-white">
                Pilot Leads ({data.leads.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {data.leads.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No pilot leads yet.</p>
                ) : (
                  data.leads.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl border border-slate-800 bg-[#080D13] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">{l.name}</span>
                        <span className="rounded-md border border-slate-700 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                          {l.role}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-400">{l.email}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Mail className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">
                  Contact Inquiries ({data.inquiries.length})
                </h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {data.inquiries.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No messages yet.</p>
                ) : (
                  data.inquiries.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-800 bg-[#080D13] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">{m.name}</span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(m.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-emerald-300">{m.email}</p>
                      <p className="mt-1.5 text-slate-300">{m.message}</p>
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
