"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch } from "@/lib/api";
import { isEmail } from "@/lib/validate";

export default function ForgotPasswordPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [devToken, setDevToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [newPassword, setNewPassword] = useState("");

  async function onRequestReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!isEmail(email)) return setError("Enter a valid email address.");

    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; devResetToken?: string }>(
        "/api/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email }),
        }
      );
      if (res.devResetToken) {
        setDevToken(res.devResetToken);
        setTokenInput(res.devResetToken);
      }
      setStep("reset");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  async function onConfirmReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token: tokenInput, password: newPassword }),
      });
      setStep("done");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not reset password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="reset"
      eyebrow="Account Recovery"
      title="Reset your password"
      sub="Enter your email to generate a 15-minute reset token."
      footer={
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
        >
          <ArrowLeft size={15} /> Back to log in
        </Link>
      }
    >
      {step === "request" && (
        <form onSubmit={onRequestReset} noValidate className="space-y-5">
          <Field
            label="Work email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="founder@yourbrand.in"
            error={error}
          />
          <button
            disabled={loading}
            className="btn-brand flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : "Send reset link"}
          </button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={onConfirmReset} noValidate className="space-y-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-emerald-700">
              <MailCheck size={16} /> Reset instructions generated
            </div>
            {devToken ? (
              <p className="mt-2 font-mono text-[11px] text-slate-600">
                Dev mode token auto-filled: <span className="font-semibold text-emerald-700">{devToken}</span>
              </p>
            ) : (
              <p className="mt-1 text-slate-600">
                If an account exists for that email, paste the token from your inbox below.
              </p>
            )}
          </div>
          <Field
            label="Reset token"
            name="token"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste reset token"
          />
          <Field
            label="New password"
            name="password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="8+ characters with letters & numbers"
            error={error}
          />
          <button
            disabled={loading}
            className="btn-brand flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : "Update password"}
          </button>
        </form>
      )}

      {step === "done" && (
        <div className="card-corp flex flex-col items-center rounded-2xl p-10 text-center">
          <CheckCircle2 size={44} className="text-emerald-600" />
          <p className="font-display mt-4 text-2xl font-bold text-slate-950">Password updated</p>
          <p className="mt-2 text-sm text-slate-600">
            You can now log in with your new password.
          </p>
          <Link href="/login" className="btn-brand mt-6 rounded-xl px-6 py-3 text-sm">
            Go to Log in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
