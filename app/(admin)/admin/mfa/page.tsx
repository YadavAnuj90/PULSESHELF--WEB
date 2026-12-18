"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import Logo from "../../../../components/Logo";
import { usePlatformAuth } from "../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

export default function PlatformMfaVerifyPage() {
  const router = useRouter();
  const { pendingChallenge, setPendingChallenge, refreshMe } = usePlatformAuth();

  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pendingChallenge) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B10] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-8 text-center">
          <Logo size={26} theme="dark" />
          <h1 className="mt-6 text-lg font-semibold text-white">MFA Challenge Missing</h1>
          <p className="mt-2 text-xs text-slate-400">
            Challenge tokens are single-use and held only in memory. Please start from Operator Sign In.
          </p>
          <Link
            href="/admin/login"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await adminApiFetch("/api/platform/auth/mfa/verify", {
        method: "POST",
        redirectOnUnauthorized: false,
        body: {
          challengeToken: pendingChallenge.challengeToken,
          code: code.trim(),
        },
      });
      setPendingChallenge(null);
      await refreshMe();
      router.replace("/admin");
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else {
        setError("MFA verification failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070B10] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Logo size={26} theme="dark" />
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            2FA STEP
          </span>
        </div>

        <h1 className="mt-6 text-xl font-semibold text-white">Authenticator Verification</h1>
        <p className="mt-1.5 text-xs text-slate-400">
          Verifying operator{" "}
          <span className="font-mono text-slate-200">{pendingChallenge.email}</span>. Enter a
          6-digit TOTP code or a single-use backup code.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="mfa-code"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              6-Digit Code or Backup Code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                id="mfa-code"
                type="text"
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456 or PS-XXXX-XXXX"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2.5 pl-10 pr-3.5 font-mono text-base tracking-wider text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? "Establishing Session..." : "Verify & Enter Control Plane"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs">
          <Link
            href="/admin/login"
            onClick={() => setPendingChallenge(null)}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Use another operator account
          </Link>
        </div>
      </div>
    </div>
  );
}
