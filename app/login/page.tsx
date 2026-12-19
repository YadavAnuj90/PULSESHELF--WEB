"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch, saveToken } from "@/lib/api";
import { isEmail } from "@/lib/validate";

export default function LoginPage() {
  const router = useRouter();
  const [expired, setExpired] = useState(false);
  const [sso, setSso] = useState(false);
  const [showMfa, setShowMfa] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setExpired(params.get("session") === "expired");
    const isSsoComplete = params.get("sso") === "complete";
    setSso(isSsoComplete);
    if (isSsoComplete) setShowMfa(true);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");

    const finish = new URLSearchParams(location.search).get("sso") === "complete";
    const code = String(f.get("code") || "").trim();
    const er: Record<string, string> = {};
    if (!finish && !isEmail(email)) er.email = "Enter a valid work email.";
    if (!finish && password.length < 8)
      er.password = "Password must be at least 8 characters.";
    setErrors(er);
    setServerError("");
    if (Object.keys(er).length > 0) return;

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>(
        finish ? "/api/auth/sso/finish" : "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify(finish ? { code } : { email, password, code }),
        },
      );
      saveToken(res.token);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setErrors(err.fieldErrors);
        setServerError(err.message);
        if (/authenticator|mfa|totp|code|2fa/i.test(err.message)) {
          setShowMfa(true);
        }
      } else {
        setServerError("Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="login"
      eyebrow="Workspace Sign In"
      title="Welcome back"
      sub="Sign in to access your reconciliation ledger, claims desk, and GST workspace."
      footer={
        <>
          New to PulseShelf?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#047857] hover:text-[#059669] hover:underline"
          >
            Start a free 14-day pilot
          </Link>
        </>
      }
    >
      {expired && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
        >
          Your session has expired. Please sign in again to continue.
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {sso ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
            Company identity verified via SSO. Enter your authenticator code if enabled, then
            continue.
          </div>
        ) : (
          <>
            <Field
              label="Work email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              icon={<Mail size={15} />}
              error={errors.email}
            />
            <Field
              label="Password"
              labelRight={
                <Link
                  href="/forgot-password"
                  className="text-[11.5px] font-semibold text-[#047857] transition hover:text-[#059669] hover:underline"
                >
                  Forgot password?
                </Link>
              }
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              icon={<Lock size={15} />}
              error={errors.password}
            />
          </>
        )}

        <div>
          {!sso && (
            <button
              type="button"
              onClick={() => setShowMfa((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 transition hover:text-[#0B1220]"
            >
              <KeyRound size={12} className="text-slate-400" />
              <span>Have an authenticator or recovery code?</span>
              <ChevronDown
                size={13}
                className={`transition-transform ${showMfa ? "rotate-180" : ""}`}
              />
            </button>
          )}
          {showMfa && (
            <div className="mt-2.5">
              <Field
                label="Authenticator or recovery code"
                name="code"
                type="text"
                autoComplete="one-time-code"
                placeholder="6-digit code or backup code"
                icon={<KeyRound size={15} />}
                className="font-mono tracking-wider"
              />
            </div>
          )}
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B1220] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(11,18,32,0.45)] transition hover:bg-[#132036] disabled:cursor-wait disabled:opacity-65"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="motion-safe:animate-spin" /> Signing in…
            </>
          ) : (
            <>
              Sign in <ArrowRight size={15} className="text-[#34D399]" />
            </>
          )}
        </button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 font-mono text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              or continue with
            </span>
          </div>
        </div>

        <button
          type="button"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300/90 bg-white px-4 text-xs font-semibold text-[#0B1220] shadow-[0_1px_2px_rgba(11,18,32,0.03)] transition hover:border-slate-400 hover:bg-slate-50"
          onClick={async () => {
            try {
              location.assign(
                (
                  await apiFetch<{ url: string }>("/api/auth/sso/start", {
                    method: "POST",
                  })
                ).url,
              );
            } catch (e) {
              setServerError(
                e instanceof Error ? e.message : "Company sign-in unavailable",
              );
            }
          }}
        >
          <Building2 size={14} className="text-[#059669]" />
          <span>Sign in with company SSO</span>
        </button>

        <div className="flex items-center justify-center gap-2 pt-1 font-mono text-[10px] text-slate-400">
          <ShieldCheck size={12} className="text-[#059669]" />
          <span>Argon2id · TLS 1.3 · Strict Tenant Isolation</span>
        </div>
      </form>
    </AuthShell>
  );
}
