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
      sub="Pick up where you left off: reconciliations, claims and your next recovery actions."
      footer={
        <>
          New to PulseShelf?{" "}
          <Link href="/signup" className="auth-link">
            Start a free 14-day pilot
          </Link>
        </>
      }
    >
      {expired && (
        <div role="status" className="auth-alert auth-alert-warn mb-4">
          Your session has expired. Please sign in again to continue.
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {sso ? (
          <div className="auth-alert auth-alert-ok">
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
                <Link href="/forgot-password" className="auth-link text-[11.5px]">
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
              className="t-muted inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 text-[11.5px] font-medium transition hover:text-[var(--v2-text)]"
            >
              <KeyRound size={12} aria-hidden="true" />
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
          <div role="alert" className="auth-alert auth-alert-err">
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="auth-btn"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="motion-safe:animate-spin" /> Signing in…
            </>
          ) : (
            <>
              Sign in <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>

        <div className="auth-divider f-mono py-1">or continue with</div>

        <button
          type="button"
          className="auth-btn-ghost"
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
          <Building2 size={15} className="t-violet" aria-hidden="true" />
          <span>Sign in with company SSO</span>
        </button>

        <div className="f-mono t-muted flex items-center justify-center gap-2 pt-1 text-[10px]">
          <ShieldCheck size={12} className="t-mint" aria-hidden="true" />
          <span>Encrypted in transit · Strict tenant isolation</span>
        </div>
      </form>
    </AuthShell>
  );
}
