"use client";

import React, { useState } from "react";
import { KeyRound, ShieldAlert, X } from "lucide-react";
import { adminApiFetch, AdminApiError } from "../../lib/admin-api";

export interface ReauthResult {
  reauthToken: string;
  reason: string;
}

interface ReauthModalProps {
  open: boolean;
  title: string;
  description: string;
  requireReason?: boolean;
  minReasonLength?: number;
  defaultReason?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onVerified: (result: ReauthResult) => Promise<void> | void;
}

export default function ReauthModal({
  open,
  title,
  description,
  requireReason = true,
  minReasonLength = 5,
  defaultReason = "",
  confirmLabel = "Verify & Execute",
  onCancel,
  onVerified,
}: ReauthModalProps) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [reason, setReason] = useState(defaultReason);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (requireReason && reason.trim().length < minReasonLength) {
      setError(`Audit reason must be at least ${minReasonLength} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApiFetch<{ ok: boolean; reauthToken: string }>(
        "/api/platform/auth/reauth",
        {
          method: "POST",
          body: {
            password,
            code: code.trim(),
          },
        },
      );
      await onVerified({
        reauthToken: res.reauthToken,
        reason: reason.trim(),
      });
      setPassword("");
      setCode("");
      setReason("");
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Re-authentication failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reauth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 id="reauth-modal-title" className="text-base font-semibold text-white">
                {title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Step-up password + TOTP verification required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close verification modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-300">{description}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {requireReason && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Audit Reason <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={2}
                required
                minLength={minReasonLength}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={`Document ticket reference or business justification (min ${minReasonLength} chars)...`}
                className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Operator Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter platform operator password"
              className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              6-Digit TOTP or Backup Code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456 or PS-XXXX-XXXX"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2 pl-9 pr-3 font-mono text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? "Verifying..." : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
