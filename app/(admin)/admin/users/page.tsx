"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LogOut, Search, ShieldCheck } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

interface CustomerUserSummary {
  id: string;
  email: string;
  name: string;
  accountType: string;
  activeOrganizationId: string;
  mfaEnabled: boolean;
  tokenVersion: number;
  membershipsSummary: Array<{ orgId: string; orgName: string; role: string }>;
  createdAt: string;
  lastLoginAt: string | null;
}

export default function PlatformCustomerUsersPage() {
  const [items, setItems] = useState<CustomerUserSummary[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [targetUser, setTargetUser] = useState<CustomerUserSummary | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        ...(q.trim() ? { q: q.trim() } : {}),
      });
      const res = await adminApiFetch<{
        ok: boolean;
        items: CustomerUserSummary[];
        pagination: { totalPages: number };
      }>(`/api/platform/users?${qs.toString()}`);
      setItems(res.items ?? []);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load customer users.");
    } finally {
      setLoading(false);
    }
  }, [page, q]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRevoke = async ({ reauthToken, reason }: ReauthResult) => {
    if (!targetUser) return;
    await adminApiFetch(
      `/api/platform/users/${encodeURIComponent(targetUser.id)}/revoke-sessions`,
      {
        method: "POST",
        reauthToken,
        body: { reason },
      },
    );
    setFeedback(
      `Revoked all active sessions for ${targetUser.email} (tokenVersion incremented).`,
    );
    setTargetUser(null);
    await load();
  };

  return (
    <AdminShell
      requiredPath="/admin/users"
      title="Customer Users Directory"
      subtitle="Search customer identities and force-revoke compromised sessions (password hashes and MFA secrets never exposed)."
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

      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0D141C] p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search customer email, full name, or user ID..."
            className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D141C]">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Memberships</th>
              <th className="px-4 py-3">MFA</th>
              <th className="px-4 py-3">Token Ver</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3 text-right">Session Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center font-mono text-slate-400">
                  Loading customer users...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  No customer users matched your search.
                </td>
              </tr>
            ) : (
              items.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{u.name}</div>
                    <div className="font-mono text-[11px] text-slate-400">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {u.membershipsSummary.map((m) => (
                        <span
                          key={`${u.id}-${m.orgId}`}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          {m.orgName} ({m.role})
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {u.mfaEnabled ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        ON
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-500">OFF</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                    v{u.tokenVersion}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setTargetUser(u)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                      <LogOut className="h-3 w-3" />
                      Revoke Sessions
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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

      <ReauthModal
        open={targetUser !== null}
        title="Revoke All Customer Sessions"
        description={`Increments tokenVersion for ${targetUser?.email ?? ""} so every active customer cookie and bearer JWT is immediately invalidated.`}
        confirmLabel="Verify & Revoke All Sessions"
        onCancel={() => setTargetUser(null)}
        onVerified={handleRevoke}
      />
    </AdminShell>
  );
}
