"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Search, SlidersHorizontal, X } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { usePlatformAuth } from "../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";
import { canPerformPlatformAction } from "../../../../lib/permissions";

interface OrgSummary {
  id: string;
  name: string;
  slug: string;
  plan: "pilot" | "growth" | "scale" | "partner";
  workspaceMode: "LIVE" | "SANDBOX";
  suspended: boolean;
  paidUntil: string | null;
  ownerEmail: string;
  workspaceCount: number;
  memberCount: number;
  createdAt: string;
}

interface OrgDetailResponse {
  ok: boolean;
  organization: OrgSummary;
  counts: {
    importBatchCount: number;
    failedBatchCount: number;
    openJobCount: number;
    connectorCount: number;
  };
}

export default function PlatformOrganizationsPage() {
  const { operator } = usePlatformAuth();

  const [items, setItems] = useState<OrgSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [q, setQ] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [selectedOrg, setSelectedOrg] = useState<OrgDetailResponse | null>(null);
  const [editPlan, setEditPlan] = useState<"pilot" | "growth" | "scale" | "partner">("pilot");
  const [editPaidUntil, setEditPaidUntil] = useState("");
  const [editMode, setEditMode] = useState<"LIVE" | "SANDBOX">("LIVE");
  const [editSuspended, setEditSuspended] = useState(false);

  const [reauthOpen, setReauthOpen] = useState(false);

  const canEditPlan = operator
    ? canPerformPlatformAction(operator.role, "org:edit_plan_paid_until")
    : false;
  const canSuspendOrMode = operator
    ? canPerformPlatformAction(operator.role, "org:suspend_or_mode")
    : false;

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(planFilter !== "all" ? { plan: planFilter } : {}),
        ...(modeFilter !== "ALL" ? { mode: modeFilter } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      });
      const res = await adminApiFetch<{
        ok: boolean;
        items: OrgSummary[];
        pagination: { page: number; totalPages: number; total: number };
      }>(`/api/platform/organizations?${qs.toString()}`);
      setItems(res.items ?? []);
      setTotalPages(res.pagination?.totalPages ?? 1);
      setTotal(res.pagination?.total ?? 0);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load organizations.");
    } finally {
      setLoading(false);
    }
  }, [page, q, planFilter, modeFilter, statusFilter]);

  useEffect(() => {
    void loadOrgs();
  }, [loadOrgs]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const targetOrgId = params.get("orgId")?.trim();
    if (targetOrgId) {
      void openDetail(targetOrgId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = async (id: string) => {
    setFeedback(null);
    setError(null);
    try {
      const detail = await adminApiFetch<OrgDetailResponse>(
        `/api/platform/organizations/${encodeURIComponent(id)}`,
      );
      setSelectedOrg(detail);
      setEditPlan(detail.organization.plan);
      setEditPaidUntil(
        detail.organization.paidUntil ? detail.organization.paidUntil.slice(0, 10) : "",
      );
      setEditMode(detail.organization.workspaceMode);
      setEditSuspended(detail.organization.suspended);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to open organization.");
    }
  };

  const applyUpdate = async ({ reauthToken, reason }: ReauthResult) => {
    if (!selectedOrg) return;
    const payload: Record<string, unknown> = {
      reason,
      plan: editPlan,
      ...(editPaidUntil.trim() ? { paidUntil: editPaidUntil.trim() } : {}),
    };
    if (canSuspendOrMode) {
      payload.workspaceMode = editMode;
      payload.suspended = editSuspended;
    }

    const res = await adminApiFetch<{ ok: boolean; organization: OrgSummary }>(
      `/api/platform/organizations/${encodeURIComponent(selectedOrg.organization.id)}`,
      {
        method: "PATCH",
        reauthToken,
        body: payload,
      },
    );
    setReauthOpen(false);
    setSelectedOrg((prev) =>
      prev ? { ...prev, organization: res.organization } : null,
    );
    setFeedback(`Updated governance controls for ${res.organization.name}.`);
    await loadOrgs();
  };

  return (
    <AdminShell
      requiredPath="/admin/organizations"
      title="Customer Organizations"
      subtitle="Tenant metadata, subscription plan, LIVE/SANDBOX mode, and suspension governance."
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

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search org name, slug, owner email, or ID..."
            className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <select
          value={planFilter}
          onChange={(e) => {
            setPage(1);
            setPlanFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
        >
          <option value="all">All Plans</option>
          <option value="pilot">Pilot</option>
          <option value="growth">Growth</option>
          <option value="scale">Scale</option>
          <option value="partner">Partner</option>
        </select>

        <select
          value={modeFilter}
          onChange={(e) => {
            setPage(1);
            setModeFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
        >
          <option value="ALL">All Modes</option>
          <option value="LIVE">LIVE</option>
          <option value="SANDBOX">SANDBOX</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>

        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {total} orgs
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D141C]">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Members</th>
              <th className="px-4 py-3">Paid Until</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center font-mono text-slate-400">
                  Loading organizations...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  No organizations matched your filters.
                </td>
              </tr>
            ) : (
              items.map((org) => (
                <tr key={org.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{org.name}</div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {org.slug} · {org.id}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                    {org.ownerEmail}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] uppercase text-slate-200">
                      {org.plan}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    <span
                      className={
                        org.workspaceMode === "LIVE" ? "text-emerald-300" : "text-sky-300"
                      }
                    >
                      {org.workspaceMode}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                    {org.memberCount}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-400 tabular-nums">
                    {org.paidUntil ? org.paidUntil.slice(0, 10) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {org.suspended ? (
                      <span className="rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-200">
                        SUSPENDED
                      </span>
                    ) : (
                      <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                        ACTIVE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openDetail(org.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
        <span className="font-mono tabular-nums">
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-800 bg-[#0D141C] px-3 py-1.5 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-800 bg-[#0D141C] px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* Detail Slide-Over Drawer */}
      {selectedOrg && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/70 backdrop-blur-xs">
          <div className="h-full w-full max-w-md overflow-y-auto border-l border-slate-800 bg-[#0B1118] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-emerald-400" />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {selectedOrg.organization.name}
                  </h2>
                  <p className="font-mono text-[11px] text-slate-400">
                    {selectedOrg.organization.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrg(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                <p className="text-[11px] text-slate-400">Import Batches</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                  {selectedOrg.counts.importBatchCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                <p className="text-[11px] text-slate-400">Failed Batches</p>
                <p className="mt-1 font-mono text-lg font-semibold text-rose-300 tabular-nums">
                  {selectedOrg.counts.failedBatchCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                <p className="text-[11px] text-slate-400">Open Jobs</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                  {selectedOrg.counts.openJobCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3">
                <p className="text-[11px] text-slate-400">Connectors</p>
                <p className="mt-1 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
                  {selectedOrg.counts.connectorCount}
                </p>
              </div>
            </div>

            {canEditPlan ? (
              <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Governance Actions (Re-Auth Required)
                </h3>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">Subscription Plan</label>
                  <select
                    value={editPlan}
                    onChange={(e) =>
                      setEditPlan(e.target.value as OrgSummary["plan"])
                    }
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-xs text-white"
                  >
                    <option value="pilot">Pilot (Trial)</option>
                    <option value="growth">Growth Brand</option>
                    <option value="scale">Scale Command</option>
                    <option value="partner">Agency & CA Partner</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Paid Until (YYYY-MM-DD)
                  </label>
                  <input
                    type="date"
                    value={editPaidUntil}
                    onChange={(e) => setEditPaidUntil(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-xs text-white"
                  />
                </div>

                {canSuspendOrMode && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">
                        Workspace Mode
                      </label>
                      <select
                        value={editMode}
                        onChange={(e) =>
                          setEditMode(e.target.value as "LIVE" | "SANDBOX")
                        }
                        className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-xs text-white"
                      >
                        <option value="LIVE">LIVE</option>
                        <option value="SANDBOX">SANDBOX</option>
                      </select>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#080D13] px-3.5 py-2.5 text-xs">
                      <span className="text-slate-200">Suspend Organization Access</span>
                      <input
                        type="checkbox"
                        checked={editSuspended}
                        onChange={(e) => setEditSuspended(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-700 text-rose-500"
                      />
                    </label>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setReauthOpen(true)}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Authenticate & Save Organization Changes
                </button>
              </div>
            ) : (
              <p className="mt-6 rounded-xl border border-slate-800 bg-[#080D13] p-4 text-xs text-slate-400">
                Read-only inspection view for your role. Contact Super Admin or Billing to modify plans or suspension.
              </p>
            )}
          </div>
        </div>
      )}

      <ReauthModal
        open={reauthOpen}
        title="Confirm Organization Mutation"
        description={`Updating ${selectedOrg?.organization.name ?? "organization"} writes a tamper-evident audit entry (and notifies the Org Owner on suspension changes).`}
        confirmLabel="Confirm & Apply"
        onCancel={() => setReauthOpen(false)}
        onVerified={applyUpdate}
      />
    </AdminShell>
  );
}
