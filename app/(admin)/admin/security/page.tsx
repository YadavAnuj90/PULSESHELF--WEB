"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound, Laptop, RefreshCw, Trash2 } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { usePlatformAuth } from "../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";
import type { PlatformSessionSummary } from "../../../../lib/permissions";

export default function PlatformSecurityPage() {
  const { operator, session: currentSession, refreshMe } = usePlatformAuth();

  const [sessions, setSessions] = useState<PlatformSessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newBackupCodes, setNewBackupCodes] = useState<string[] | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [reauthMode, setReauthMode] = useState<"password" | "backup" | null>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await adminApiFetch<{ ok: boolean; sessions: PlatformSessionSummary[] }>(
        "/api/platform/auth/sessions",
      );
      setSessions(res.sessions ?? []);
    } catch (err) {
      if (err instanceof AdminApiError) {
        setFeedback({ kind: "err", text: err.message });
      }
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleRevokeSession = async (id: string) => {
    setFeedback(null);
    try {
      await adminApiFetch(`/api/platform/auth/sessions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      setFeedback({ kind: "ok", text: `Revoked session ${id.slice(0, 12)}.` });
      await loadSessions();
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof AdminApiError ? err.message : "Failed to revoke session.",
      });
    }
  };

  const handleReauthVerified = async ({ reauthToken }: ReauthResult) => {
    setFeedback(null);
    if (reauthMode === "password") {
      await adminApiFetch("/api/platform/auth/password/change", {
        method: "POST",
        reauthToken,
        body: {
          currentPassword,
          newPassword,
        },
      });
      setCurrentPassword("");
      setNewPassword("");
      setFeedback({
        kind: "ok",
        text: "Password updated and all other operator sessions revoked.",
      });
      await loadSessions();
    } else if (reauthMode === "backup") {
      const res = await adminApiFetch<{ ok: boolean; backupCodes: string[] }>(
        "/api/platform/auth/backup-codes/regenerate",
        {
          method: "POST",
          reauthToken,
        },
      );
      setNewBackupCodes(res.backupCodes);
      await refreshMe();
      setFeedback({
        kind: "ok",
        text: "Generated 10 fresh single-use backup codes. Store them immediately.",
      });
    }
    setReauthMode(null);
  };

  return (
    <AdminShell
      requiredPath="/admin/security"
      title="Operator Security & Sessions"
      subtitle="Manage active host-only sessions, password rotation, and single-use backup codes."
    >
      {feedback && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-xs ${
            feedback.kind === "ok"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Sessions */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0D141C] p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-2.5">
              <Laptop className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Active Platform Sessions</h2>
            </div>
            <button
              type="button"
              onClick={() => void loadSessions()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>

          {loadingSessions ? (
            <p className="py-8 text-center font-mono text-xs text-slate-400">
              Loading sessions...
            </p>
          ) : sessions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No active sessions found.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {sessions.map((s) => {
                const isCurrent = currentSession?.id === s.id;
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080D13] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-medium text-white">
                          {s.id}
                        </span>
                        {isCurrent && (
                          <span className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-400">
                        IP: {s.ip} · Seen {new Date(s.lastSeenAt).toLocaleString("en-IN")}
                      </p>
                      <p className="font-mono text-[10px] text-slate-500">
                        Expires {new Date(s.absoluteExpiresAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => void handleRevokeSession(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                        Revoke
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Password & Backup Codes */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800/90 bg-[#0D141C] p-6">
            <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Rotate Operator Password</h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setReauthMode("password");
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs text-slate-300">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  New Password (12+ chars, mixed case, digit, symbol)
                </label>
                <input
                  type="password"
                  required
                  minLength={12}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Step-Up Verify & Change Password
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-800/90 bg-[#0D141C] p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
              <div>
                <h2 className="text-sm font-semibold text-white">Single-Use Backup Codes</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Remaining unused codes:{" "}
                  <span className="font-mono font-semibold text-emerald-300">
                    {operator?.backupCodesRemaining ?? 0}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReauthMode("backup")}
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                Regenerate 10 Codes
              </button>
            </div>

            {newBackupCodes && (
              <div className="mt-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-emerald-500/30 bg-[#080D13] p-3">
                  {newBackupCodes.map((c) => (
                    <div
                      key={c}
                      className="rounded-md border border-slate-800 bg-[#0D141C] px-2 py-1 text-center font-mono text-xs text-emerald-300"
                    >
                      {c}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(newBackupCodes.join("\n"));
                    setCopiedCodes(true);
                    setTimeout(() => setCopiedCodes(false), 2000);
                  }}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                >
                  {copiedCodes ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCodes ? "Copied!" : "Copy All New Codes"}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      <ReauthModal
        open={reauthMode !== null}
        requireReason={false}
        title={
          reauthMode === "password"
            ? "Confirm Password Rotation"
            : "Confirm Backup Code Regeneration"
        }
        description={
          reauthMode === "password"
            ? "Changing your platform password increments your tokenVersion and revokes all other sessions."
            : "Regenerating backup codes invalidates all previous unused backup codes."
        }
        confirmLabel="Verify & Apply"
        onCancel={() => setReauthMode(null)}
        onVerified={handleReauthVerified}
      />
    </AdminShell>
  );
}
