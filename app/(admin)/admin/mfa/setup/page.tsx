"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, Check, Copy, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import Logo from "../../../../../components/Logo";
import { usePlatformAuth } from "../../../../../components/admin/PlatformAuthContext";
import { adminApiFetch, AdminApiError } from "../../../../../lib/admin-api";

export default function PlatformMfaSetupPage() {
  const router = useRouter();
  const { pendingChallenge, setPendingChallenge, refreshMe } = usePlatformAuth();

  const [secret, setSecret] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [code, setCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [loadingStart, setLoadingStart] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingChallenge) return;
    let active = true;

    async function beginEnroll() {
      try {
        const res = await adminApiFetch<{
          ok: boolean;
          secret: string;
          otpauthUri: string;
        }>("/api/platform/auth/mfa/enroll/start", {
          method: "POST",
          redirectOnUnauthorized: false,
          body: { challengeToken: pendingChallenge?.challengeToken },
        });
        if (!active) return;
        setSecret(res.secret);
        setOtpauthUri(res.otpauthUri);
        const qr = await QRCode.toDataURL(res.otpauthUri, {
          width: 192,
          margin: 1,
          color: { dark: "#070B10", light: "#FFFFFF" },
        });
        if (active) setQrDataUrl(qr);
      } catch (err) {
        if (active) {
          setError(err instanceof AdminApiError ? err.message : "Failed to initialize TOTP setup.");
        }
      } finally {
        if (active) setLoadingStart(false);
      }
    }

    void beginEnroll();
    return () => {
      active = false;
    };
  }, [pendingChallenge]);

  if (!pendingChallenge && !backupCodes) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B10] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-8 text-center">
          <Logo size={26} theme="dark" />
          <h1 className="mt-6 text-lg font-semibold text-white">
            MFA Enrollment Challenge Required
          </h1>
          <p className="mt-2 text-xs text-slate-400">
            Start from Operator Sign In or an active staff invite link to enroll your authenticator.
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

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingChallenge) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        backupCodes: string[];
      }>("/api/platform/auth/mfa/enroll/confirm", {
        method: "POST",
        redirectOnUnauthorized: false,
        body: {
          challengeToken: pendingChallenge.challengeToken,
          code: code.trim(),
        },
      });
      setBackupCodes(res.backupCodes);
      setPendingChallenge(null);
      await refreshMe();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Invalid 6-digit authenticator code.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async (val: string, kind: "secret" | "backup") => {
    await navigator.clipboard.writeText(val);
    if (kind === "secret") {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } else {
      setCopiedBackup(true);
      setTimeout(() => setCopiedBackup(false), 2000);
    }
  };

  if (backupCodes) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B10] px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D141C] p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <Logo size={26} theme="dark" />
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              MFA ENROLLED
            </span>
          </div>

          <div className="mt-6 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <h1 className="text-sm font-semibold text-amber-100">
                  Save Your 10 Single-Use Backup Codes Now
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-amber-200/80">
                  These recovery codes are shown ONCE and never stored in plaintext. Save them in your password manager before entering the Control Plane.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-[#080D13] p-4">
            {backupCodes.map((b) => (
              <div
                key={b}
                className="rounded-lg border border-slate-800 bg-[#0D141C] px-3 py-1.5 text-center font-mono text-xs text-emerald-300"
              >
                {b}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void copyText(backupCodes.join("\n"), "backup")}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            {copiedBackup ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedBackup ? "Copied All 10 Backup Codes" : "Copy All Backup Codes"}
          </button>

          <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={savedConfirmed}
              onChange={(e) => setSavedConfirmed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-[#080D13] text-emerald-500 focus:ring-emerald-500"
            />
            I have stored these 10 single-use backup codes in a secure vault.
          </label>

          <button
            type="button"
            disabled={!savedConfirmed}
            onClick={() => router.replace("/admin")}
            className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue to L0 Control Plane →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070B10] px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D141C] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Logo size={26} theme="dark" />
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] text-amber-300">
            MANDATORY SETUP
          </span>
        </div>

        <h1 className="mt-6 text-xl font-semibold text-white">
          Enroll TOTP Authenticator
        </h1>
        <p className="mt-1.5 text-xs text-slate-400">
          Scan this QR code in Google Authenticator, 1Password, or Authy for{" "}
          <span className="font-mono text-slate-200">{pendingChallenge?.email}</span>.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {loadingStart ? (
          <div className="my-10 flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-400" />
          </div>
        ) : (
          <>
            <div className="mt-5 flex flex-col items-center gap-4 rounded-2xl border border-slate-800 bg-[#080D13] p-5 sm:flex-row">
              {qrDataUrl && (
                <div className="shrink-0 rounded-xl bg-white p-2.5">
                  <img
                    src={qrDataUrl}
                    alt="PulseShelf Platform TOTP QR Code"
                    width={160}
                    height={160}
                    className="h-40 w-40"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-2.5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Manual Base32 Key
                  </p>
                  <p className="mt-1 break-all rounded-lg border border-slate-800 bg-[#0D141C] px-2.5 py-1.5 font-mono text-xs text-emerald-300">
                    {secret}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText(secret, "secret")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    {copiedSecret ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedSecret ? "Key Copied" : "Copy Key"}
                  </button>
                  {otpauthUri && (
                    <a
                      href={otpauthUri}
                      className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      Open Authenticator App
                    </a>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirm} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="enroll-code"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Confirm 6-Digit Code from Authenticator
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    id="enroll-code"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="000000"
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080D13] py-2.5 pl-10 pr-3.5 font-mono text-base tracking-widest text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {submitting ? "Activating MFA..." : "Confirm MFA & Generate Backup Codes"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
