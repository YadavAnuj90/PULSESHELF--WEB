"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound, ShieldAlert, UserPlus } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";
import {
  ADMIN_ROLE_META,
  type PlatformRole,
  type PlatformUserProfile,
} from "../../../../lib/permissions";

interface PendingInvite {
  id: string;
  email: string;
  role: PlatformRole;
  expiresAt: string;
  createdBy: string;
  createdAt: string;
}

type PendingStaffAction =
  | { kind: "invite"; email: string; role: PlatformRole }
  | { kind: "role"; staff: PlatformUserProfile; nextRole: PlatformRole }
  | { kind: "deactivate"; staff: PlatformUserProfile }
  | { kind: "activate"; staff: PlatformUserProfile }
  | { kind: "resetMfa"; staff: PlatformUserProfile };

export default function PlatformStaffPage() {
  const [staff, setStaff] = useState<PlatformUserProfile[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<PlatformRole>("support");
  const [createdInviteUrl, setCreatedInviteUrl] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [pendingAction, setPendingAction] = useState<PendingStaffAction | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        staff: PlatformUserProfile[];
        pendingInvites: PendingInvite[];
      }>("/api/platform/staff");
      setStaff(res.staff ?? []);
      setPendingInvites(res.pendingInvites ?? []);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load platform staff.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const executePendingAction = async ({ reauthToken, reason }: ReauthResult) => {
    if (!pendingAction) return;
    setError(null);
    setFeedback(null);

    if (pendingAction.kind === "invite") {
      const res = await adminApiFetch<{
        ok: boolean;
        invitePath: string;
        invite: { email: string; role: PlatformRole };
      }>("/api/platform/staff/invite", {
        method: "POST",
        reauthToken,
        body: {
          email: pendingAction.email,
          role: pendingAction.role,
          reason,
        },
      });
      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${res.invitePath}`
          : res.invitePath;
      setCreatedInviteUrl(fullUrl);
      setInviteEmail("");
      setFeedback(`Issued single-use 24h invite for ${res.invite.email}.`);
    } else if (pendingAction.kind === "role") {
      await adminApiFetch(
        `/api/platform/staff/${encodeURIComponent(pendingAction.staff.id)}/role`,
        {
          method: "PATCH",
          reauthToken,
          body: { role: pendingAction.nextRole, reason },
        },
      );
      setFeedback(
        `Changed role for ${pendingAction.staff.email} to ${pendingAction.nextRole}.`,
      );
    } else if (pendingAction.kind === "deactivate") {
      await adminApiFetch(
        `/api/platform/staff/${encodeURIComponent(pendingAction.staff.id)}/deactivate`,
        {
          method: "POST",
          reauthToken,
          body: { reason },
        },
      );
      setFeedback(`Deactivated operator ${pendingAction.staff.email}.`);
    } else if (pendingAction.kind === "activate") {
      await adminApiFetch(
        `/api/platform/staff/${encodeURIComponent(pendingAction.staff.id)}/activate`,
        {
          method: "POST",
          reauthToken,
          body: { reason },
        },
      );
      setFeedback(`Reactivated operator ${pendingAction.staff.email}.`);
    } else if (pendingAction.kind === "resetMfa") {
      await adminApiFetch(
        `/api/platform/staff/${encodeURIComponent(pendingAction.staff.id)}/reset-mfa`,
        {
          method: "POST",
          reauthToken,
          body: { reason },
        },
      );
      setFeedback(
        `Cleared MFA & revoked active sessions for ${pendingAction.staff.email}. Next login will require fresh TOTP setup.`,
      );
    }

    setPendingAction(null);
    await load();
  };

  return (
    <AdminShell
      requiredPath="/admin/staff"
      title="Platform Staff Governance"
      subtitle="Invite L0 staff, assign least-privilege roles, reset operator MFA, and enforce the Last-Super-Admin guard."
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

      {createdInviteUrl && (
        <div className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="text-xs font-semibold text-amber-100">
                  One-Time Invite Link (Shown Once — Expires in 24h)
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-amber-200">
                  {createdInviteUrl}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(createdInviteUrl);
                setCopiedInvite(true);
                setTimeout(() => setCopiedInvite(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/30"
            >
              {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedInvite ? "Copied" : "Copy Invite Link"}
            </button>
          </div>
        </div>
      )}

      {/* Invite Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPendingAction({
            kind: "invite",
            email: inviteEmail.trim().toLowerCase(),
            role: inviteRole,
          });
        }}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-800 bg-[#0D141C] p-5"
      >
        <div className="min-w-[240px] flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Invite New Operator Email
          </label>
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="analyst@pulseshelf.in"
            className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="w-52">
          <label className="mb-1 block text-xs font-medium text-slate-300">L0 Role</label>
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as PlatformRole)}
            className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-white"
          >
            <option value="support">Support</option>
            <option value="billing">Billing</option>
            <option value="engineer_readonly">Engineer (Read-Only)</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Issue Invite
        </button>
      </form>

      {/* Staff Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D141C]">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Operator</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">MFA</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3 text-right">Governance Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center font-mono text-slate-400">
                  Loading platform operators...
                </td>
              </tr>
            ) : (
              staff.map((u) => {
                const roleMeta = ADMIN_ROLE_META[u.role];
                return (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{u.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          setPendingAction({
                            kind: "role",
                            staff: u,
                            nextRole: e.target.value as PlatformRole,
                          })
                        }
                        className={`rounded-lg border px-2 py-1 font-mono text-[11px] ${roleMeta.badgeClass} bg-[#080D13]`}
                      >
                        <option value="super_admin">super_admin</option>
                        <option value="support">support</option>
                        <option value="billing">billing</option>
                        <option value="engineer_readonly">engineer_readonly</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {u.status === "ACTIVE" ? (
                        <span className="text-emerald-300">ACTIVE</span>
                      ) : (
                        <span className="text-rose-300">{u.status}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                      {u.mfaEnabled ? "ENROLLED" : "PENDING"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                        : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ kind: "resetMfa", staff: u })}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200 hover:bg-amber-500/20"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset MFA
                        </button>
                        {u.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({ kind: "deactivate", staff: u })
                            }
                            className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({ kind: "activate", staff: u })
                            }
                            className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/20"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pendingInvites.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pending Unused Invites ({pendingInvites.length})
          </h2>
          <div className="mt-3 space-y-2">
            {pendingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#080D13] px-4 py-2.5 text-xs"
              >
                <span className="font-mono text-slate-200">{inv.email}</span>
                <span className="font-mono text-[11px] text-emerald-300">{inv.role}</span>
                <span className="font-mono text-[11px] text-slate-500">
                  Expires {new Date(inv.expiresAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <ReauthModal
        open={pendingAction !== null}
        title="Verify Super Admin Action"
        description="Staff provisioning, role mutations, MFA resets, and operator deactivation require 5-minute step-up verification and an audit reason."
        confirmLabel="Verify & Apply"
        onCancel={() => setPendingAction(null)}
        onVerified={executePendingAction}
      />
    </AdminShell>
  );
}
