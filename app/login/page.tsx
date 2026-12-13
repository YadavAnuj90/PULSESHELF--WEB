"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, KeyRound, Loader2, Lock, Mail } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch, saveToken } from "@/lib/api";
import { isEmail } from "@/lib/validate";

export default function LoginPage() {
  const router = useRouter();
  const [expired, setExpired] = useState(false);
  const [sso, setSso] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setExpired(params.get("session") === "expired");
    setSso(params.get("sso") === "complete");
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");

    const finish = new URLSearchParams(location.search).get("sso") === "complete";
    const code = String(f.get("code") || "");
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
      } else {
        setServerError("Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      sub="Log in to your PulseShelf FinOps workspace."
      footer={
        <>
          New to PulseShelf?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#34D399] hover:underline"
          >
            Start a free pilot
          </Link>
        </>
      }
    >
      {expired && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/15 p-3 text-sm text-amber-200"
        >
          Your session has ended. Log in to continue.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {sso ? (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            Company identity verified. Enter your authenticator code if enabled,
            then sign in.
          </p>
        ) : (
          <>
            <Field
              label="Work email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              icon={<Mail size={16} />}
              error={errors.email}
            />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              icon={<Lock size={16} />}
              error={errors.password}
            />
            <div className="flex justify-end text-xs">
              <Link
                href="/forgot-password"
                className="font-semibold text-[#34D399] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </>
        )}

        <Field
          label="Authenticator or recovery code (if enabled)"
          name="code"
          type="text"
          autoComplete="one-time-code"
          placeholder="6-digit code (optional)"
          icon={<KeyRound size={15} />}
        />

        {serverError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200"
          >
            {serverError}
          </p>
        )}

        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <Loader2 size={18} className="motion-safe:animate-spin" /> Logging
              in…
            </>
          ) : (
            <>
              Log in <ArrowRight size={17} />
            </>
          )}
        </button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-[#050B0F] px-3 font-mono text-[10px] tracking-wider text-slate-500 uppercase">
              or continue with
            </span>
          </div>
        </div>

        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-emerald-500/45 hover:bg-white/[0.08] hover:text-white"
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
          <Building2 size={15} className="text-[#34D399]" />
          <span>Sign in with company SSO</span>
        </button>
      </form>
    </AuthShell>
  );
}
