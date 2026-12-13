"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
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
      sub="Log in to your PulseShelf workspace."
      footer={
        <>
          New to PulseShelf?{" "}
          <Link href="/signup" className="font-semibold text-[#047857] hover:underline">
            Start a free pilot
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
        <div className="flex justify-end text-sm">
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

        <button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <Loader2 size={18} className="motion-safe:animate-spin" /> Logging in…
            </>
          ) : (
            <>
              Log in <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
