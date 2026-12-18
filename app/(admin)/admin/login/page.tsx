"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import Logo from "../../../../components/Logo";
import { usePlatformAuth } from "../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

export default function PlatformAdminLoginPage() {
  const router = useRouter();
  const { operator, loading, setPendingChallenge } = usePlatformAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("expired") === "1") {
        setExpiredNotice(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!loading && operator) {
      router.replace("/admin");
    }
  }, [loading, operator, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        mfaRequired: boolean;
        enrollRequired: boolean;
        challengeToken: string;
      }>("/api/platform/auth/login", {
        method: "POST",
        redirectOnUnauthorized: false,
        body: {
          email: email.trim().toLowerCase(),
          password,
        },
      });

      setPendingChallenge({
        challengeToken: res.challengeToken,
        email: email.trim().toLowerCase(),
        enrollRequired: res.enrollRequired,
      });

      if (res.enrollRequired) {
        router.push("/admin/mfa/setup");
      } else {
        router.push("/admin/mfa");
      }
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else {
        setError("Unable to verify platform operator credentials.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070B10] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Logo size={28} theme="dark" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            L0 CONTROL PLANE
          </span>
        </div>

        <div className="mt-7">
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Platform Operator Sign In
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Restricted to authorized PulseShelf staff. Hardware/TOTP MFA is mandatory on every session.
          </p>
        </div>

        {expiredNotice && (
          <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            Your platform session expired due to idle timeout (30 min) or revocation. Sign in again.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="platform-email"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Operator Email
            </label>
            <input
              id="platform-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@pulseshelf.in"
              className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="platform-password"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="platform-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter operator password"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting ? "Validating..." : "Continue to MFA Verification"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-800/80 pt-4 text-[11px] leading-relaxed text-slate-500">
          Public registration and email password reset are disabled on this portal. For lost credentials or MFA recovery, contact an active Super Admin or use the server CLI.
        </div>
      </div>
    </div>
  );
}
