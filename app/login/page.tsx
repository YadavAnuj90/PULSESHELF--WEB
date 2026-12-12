"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch, saveToken } from "@/lib/api";
import { isEmail } from "@/lib/validate";

export default function LoginPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");

    const er: Record<string, string> = {};
    if (!isEmail(email)) er.email = "Enter a valid work email.";
    if (password.length < 8) er.password = "Password must be at least 8 characters.";
    setErrors(er);
    setServerError("");
    if (Object.keys(er).length > 0) return;

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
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
      badge="Executive Command Sign-In"
      sub="Sign in to open your reconciliation ledger, shelf-life gatekeeper, and Tally exports."
      footer={
        <>
          New to PulseShelf?{" "}
          <Link href="/signup" className="font-semibold text-[#047857] hover:underline">
            Start a 14-day pilot
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field
          label="Work email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="founder@yourbrand.in"
          icon={<Mail size={16} />}
          error={errors.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          icon={<Lock size={16} />}
          error={errors.password}
        />
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-600">
            <input type="checkbox" name="remember" className="h-4 w-4 accent-[#059669]" />{" "}
            Remember this browser
          </label>
          <Link href="/forgot-password" className="font-semibold text-[#047857] hover:underline">
            Forgot password?
          </Link>
        </div>

        {serverError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {serverError}
          </p>
        )}

        <button
          disabled={loading}
          className="btn-brand flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <>
              Log in to Command Center <ArrowRight size={17} />
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-[11px] font-medium text-slate-600">
          <ShieldCheck size={14} className="text-[#10B981]" />
          4-Role RBAC · Multi-Brand Workspace Switching Protected
        </div>
        <p className="text-center text-xs text-slate-500">
          Just want to preview?{" "}
          <Link href="/#scanner" className="font-semibold text-[#059669] hover:underline">
            Try 2-Min Free Scanner →
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
