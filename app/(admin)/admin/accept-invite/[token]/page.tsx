"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Eye, EyeOff, ShieldCheck } from "lucide-react";
import Logo from "../../../../../components/Logo";
import { usePlatformAuth } from "../../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../../lib/admin-api";

export default function PlatformAcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const router = useRouter();
  const { setPendingChallenge } = usePlatformAuth();

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checks = [
    { label: "At least 12 characters", ok: password.length >= 12 },
    { label: "Uppercase letter (A-Z)", ok: /[A-Z]/.test(password) },
    { label: "Lowercase letter (a-z)", ok: /[a-z]/.test(password) },
    { label: "Number (0-9)", ok: /\d/.test(password) },
    { label: "Special character (!@#$...)", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  const allStrong = checks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!allStrong) {
      setError("Password must meet all strong-credential requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        enrollRequired: boolean;
        challengeToken: string;
        user: { email: string };
      }>("/api/platform/auth/invite/accept", {
        method: "POST",
        redirectOnUnauthorized: false,
        body: {
          token: decodeURIComponent(token),
          name: name.trim(),
          password,
        },
      });

      setPendingChallenge({
        challengeToken: res.challengeToken,
        email: res.user.email,
        enrollRequired: true,
      });
      router.push("/admin/mfa/setup");
    } catch (err) {
      setError(
        err instanceof AdminApiError
          ? err.message
          : "Unable to accept platform operator invitation.",
      );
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
            STAFF INVITE
          </span>
        </div>

        <h1 className="mt-6 text-xl font-semibold text-white">
          Activate Platform Operator Account
        </h1>
        <p className="mt-1.5 text-xs text-slate-400">
          Set a strong Argon2id-protected password, then complete mandatory TOTP MFA enrolment.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Mehta"
              className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Operator Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 12 characters"
                className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-2.5 space-y-1">
              {checks.map((c) => (
                <div
                  key={c.label}
                  className={`flex items-center gap-2 text-[11px] ${
                    c.ok ? "text-emerald-400" : "text-slate-500"
                  }`}
                >
                  {c.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter operator password"
              className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? "Activating Account..." : "Activate & Enroll MFA →"}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-800/80 pt-4 text-center text-xs">
          <Link href="/admin/login" className="text-slate-400 hover:text-white">
            Already activated? Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
