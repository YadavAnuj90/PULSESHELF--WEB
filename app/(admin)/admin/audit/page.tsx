"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileCheck2, ShieldAlert, ShieldCheck } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import { usePlatformAuth } from "../../../../components/admin/PlatformAuthContext";
import {
  adminApiFetch,
  AdminApiError,
  adminDownloadCsv,
} from "../../../../lib/admin-api";
import { canPerformPlatformAction } from "../../../../lib/permissions";

interface AuditEntry {
  id: string;
  organizationId: string;
  sequence: number | null;
  actorType: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  reason: string | null;
  entryHash: string | null;
  createdAt: string;
}

export default function PlatformAuditPage() {
  const { operator } = usePlatformAuth();

  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [actorType, setActorType] = useState("ALL");
  const [orgId, setOrgId] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyResult, setVerifyResult] = useState<{
    chainOrgId: string;
    valid: boolean;
    checkedCount: number;
    brokenAtId?: string;
  } | null>(null);

  const canExport = operator
    ? canPerformPlatformAction(operator.role, "audit:export")
    : false;
  const canVerify = operator
    ? canPerformPlatformAction(operator.role, "audit:verify")
    : false;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        limit: "100",
        ...(actorType !== "ALL" ? { actorType } : {}),
        ...(orgId.trim() ? { orgId: orgId.trim() } : {}),
        ...(actionFilter.trim() ? { action: actionFilter.trim() } : {}),
      });
      const res = await adminApiFetch<{
        ok: boolean;
        logs: AuditEntry[];
        totalCount: number;
      }>(`/api/platform/audit?${qs.toString()}`);
      setLogs(res.logs ?? []);
      setTotalCount(res.totalCount ?? 0);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [actorType, orgId, actionFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVerify = async () => {
    setError(null);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        chainOrgId: string;
        valid: boolean;
        checkedCount: number;
        brokenAtId?: string;
      }>("/api/platform/audit/verify", {
        method: "POST",
        body: { orgId: orgId.trim() || "PLATFORM" },
      });
      setVerifyResult(res);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Chain verification failed.");
    }
  };

  const handleExport = async () => {
    setError(null);
    try {
      const qs = new URLSearchParams({
        ...(actorType !== "ALL" ? { actorType } : {}),
        ...(orgId.trim() ? { orgId: orgId.trim() } : {}),
        ...(actionFilter.trim() ? { action: actionFilter.trim() } : {}),
      });
      await adminDownloadCsv(
        `/api/platform/audit/export?${qs.toString()}`,
        "PulseShelf_Platform_Audit.csv",
      );
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "CSV export failed.");
    }
  };

  return (
    <AdminShell
      requiredPath="/admin/audit"
      title="Global Tamper-Evident Audit Log"
      subtitle="Sequenced SHA-256 hash-chained records across L0 Platform and Customer workspaces."
      actions={
        <div className="flex items-center gap-2">
          {canVerify && (
            <button
              type="button"
              onClick={() => void handleVerify()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Verify Hash Chain
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D141C] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {verifyResult && (
        <div
          className={`mb-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs ${
            verifyResult.valid
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          {verifyResult.valid ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>
            Chain <span className="font-mono font-semibold">{verifyResult.chainOrgId}</span>:{" "}
            {verifyResult.valid
              ? `INTACT (${verifyResult.checkedCount} hashed entries verified)`
              : `TAMPERING DETECTED at entry ${verifyResult.brokenAtId ?? "unknown"}`}
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
        <select
          value={actorType}
          onChange={(e) => setActorType(e.target.value)}
          className="rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-slate-200"
        >
          <option value="ALL">All Actor Types</option>
          <option value="platform">Platform (L0)</option>
          <option value="customer">Customer</option>
          <option value="system">System</option>
        </select>

        <input
          type="text"
          value={orgId}
          onChange={(e) => setOrgId(e.target.value)}
          placeholder="Filter Chain / Org ID (e.g. PLATFORM)"
          className="min-w-[200px] flex-1 rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500"
        />

        <input
          type="text"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Action code (e.g. PLATFORM_ORG_SUSPENDED)"
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500"
        />

        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {totalCount} matches
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D141C]">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Timestamp / Seq</th>
              <th className="px-4 py-3">Chain</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Entry Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center font-mono text-slate-400">
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  No audit events matched your filters.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-300 tabular-nums">
                    <div>{new Date(l.createdAt).toLocaleString("en-IN")}</div>
                    {l.sequence !== null && (
                      <div className="text-[10px] text-slate-500">seq #{l.sequence}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                    {l.organizationId}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-[11px] text-white">{l.actorEmail}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {l.actorType} · {l.actorRole}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                    {l.resourceType}
                    {l.resourceId ? ` · ${l.resourceId}` : ""}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-300">
                    {l.reason ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-slate-500">
                    {l.entryHash ? `${l.entryHash.slice(0, 12)}…` : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
