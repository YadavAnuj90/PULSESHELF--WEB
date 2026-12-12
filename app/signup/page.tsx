"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch, saveToken } from "@/lib/api";
import { isEmail, passwordStrength } from "@/lib/validate";

const labels = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const colors = [
  "bg-rose-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-[#047857]",
  "bg-[#10B981]",
];

const WORKSPACE_ROLES = [
  {
    value: "brand",
    label: "D2C Brand / Founder",
    desc: "Full reconciliation, P&L & Tally",
    icon: Sparkles,
  },
  {
    value: "ca",
    label: "CA / Finance Lead",
    desc: "GST vouchers, Sec 52 & audit",
    icon: Calculator,
  },
  {
    value: "agency",
    label: "Q-Comm Agency",
    desc: "1-to-20 brand ops cockpit",
    icon: Building2,
  },
] as const;

export default function SignupPage() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [role, setRole] = useState<string>("brand");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(pw);
  const hasMinLen = pw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /\d/.test(pw);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const brandName = String(f.get("brandName") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const selectedRole = String(f.get("role") ?? role).trim();

    const er: Record<string, string> = {};
    if (name.length < 2) er.name = "Enter your full name.";
    if (!isEmail(email)) er.email = "Enter a valid work email.";
    if (!selectedRole) er.role = "Choose how you'll use PulseShelf.";
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
      er.password = "Use 8+ characters with letters and numbers.";
    }
    if (!f.get("terms")) er.terms = "Please accept the Terms and Privacy Policy.";

    setErrors(er);
    setServerError("");
    if (Object.keys(er).length > 0) return;

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name,
          brandName,
          email,
          role: selectedRole,
          password: pw,
        }),
      });
      saveToken(res.token);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setErrors(err.fieldErrors);
        setServerError(err.message);
      } else {
        setServerError("Could not create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your workspace"
      badge="14-Day Free Pilot · Clean LIVE Mode"
      sub="Provision an isolated quick-commerce finance vault and receive your @ingest.pulseshelf.in email instantly."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#047857] hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field
            label="Full name"
            name="name"
            autoComplete="name"
            placeholder="Aarav Sharma"
            icon={<User size={15} />}
            error={errors.name}
          />
          <Field
            label="Brand or Firm name"
            name="brandName"
            placeholder="NutriPulse Foods / CA Firm"
            icon={<Building2 size={15} />}
          />
        </div>

        <Field
          label="Work email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="aarav@nutripulse.in"
          icon={<Mail size={15} />}
          error={errors.email}
        />

        {/* Visual Role Cards + Accessible Select Sync */}
        <div>
          <label htmlFor="role" className="mb-1.5 block text-xs font-semibold tracking-wide text-[#0B0F14]">
            Workspace profile (I am a…)
          </label>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {WORKSPACE_ROLES.map((opt) => {
              const Icon = opt.icon;
              const active = role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRole(opt.value)}
                  className={`relative flex h-full flex-col items-start rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-[#059669] bg-emerald-50/70 ring-2 ring-[#059669]/15"
                      : "border-slate-200 bg-[#F7F8FA] hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        active ? "bg-[#059669] text-white" : "bg-white text-[#047857] shadow-2xs"
                      }`}
                    >
                      <Icon size={14} />
                    </span>
                    {active && <CheckCircle2 size={15} className="text-[#047857]" />}
                  </div>
                  <span className="mt-2 text-xs font-bold text-[#0B0F14]">{opt.label}</span>
                  <span className="mt-0.5 text-[10px] leading-tight text-slate-500">{opt.desc}</span>
                </button>
              );
            })}
          </div>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="I am a…"
            className="sr-only"
          >
            <option value="" disabled>
              Select workspace type
            </option>
            <option value="brand">D2C Brand / Founder</option>
            <option value="ca">Chartered Accountant / Finance Lead</option>
            <option value="agency">Q-Comm Growth Agency (Multi-Brand)</option>
          </select>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.role}
            </p>
          )}
        </div>

        <div>
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters with letters & numbers"
            icon={<Lock size={15} />}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            error={errors.password}
          />
          {pw && (
            <div className="mt-2 space-y-1.5">
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i < strength ? colors[strength] : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-600">{labels[strength]}</span>
                <div className="flex items-center gap-2 font-medium">
                  <span className={hasMinLen ? "text-[#047857]" : "text-slate-400"}>
                    {hasMinLen ? "✓" : "○"} 8+ chars
                  </span>
                  <span className={hasLetter ? "text-[#047857]" : "text-slate-400"}>
                    {hasLetter ? "✓" : "○"} Letter
                  </span>
                  <span className={hasNumber ? "text-[#047857]" : "text-slate-400"}>
                    {hasNumber ? "✓" : "○"} Number
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 sm:text-sm">
            <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-[#059669]" />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="font-semibold text-[#047857] hover:underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-[#047857] hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.terms}
            </p>
          )}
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
              Create workspace <ArrowRight size={17} />
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-[11px] font-medium text-slate-600">
          <ShieldCheck size={14} className="shrink-0 text-[#10B981]" />
          Zero credit card · Instant @ingest email · Clean LIVE mode
        </div>
      </form>
    </AuthShell>
  );
}
