"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calculator,
  Loader2,
  Lock,
  Mail,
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
  "bg-amber-400",
  "bg-[#10B981]",
  "bg-[#34D399]",
];

const WORKSPACE_ROLES = [
  {
    value: "brand",
    label: "Brand",
    icon: Sparkles,
  },
  {
    value: "ca",
    label: "CA / Finance",
    icon: Calculator,
  },
  {
    value: "agency",
    label: "Agency",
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
    if (!f.get("terms"))
      er.terms = "Please accept the Terms and Privacy Policy.";

    setErrors(er);
    setServerError("");
    if (Object.keys(er).length > 0) return;

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>(
        "/api/auth/signup",
        {
          method: "POST",
          body: JSON.stringify({
            name,
            brandName,
            email,
            role: selectedRole,
            password: pw,
          }),
        },
      );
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
      sub="Start your free 14-day pilot. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#34D399] hover:underline"
          >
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
            label="Brand or firm"
            autoComplete="organization"
            error={errors.brandName}
            name="brandName"
            placeholder="Your company"
            icon={<Building2 size={15} />}
          />
        </div>

        <Field
          label="Work email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={<Mail size={15} />}
          error={errors.email}
        />

        <fieldset>
          <legend className="mb-1.5 text-xs font-semibold tracking-wide text-slate-300">
            Workspace type
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {WORKSPACE_ROLES.map(({ value, label, icon: Icon }) => (
              <label key={value} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value={value}
                  checked={role === value}
                  onChange={() => setRole(value)}
                  className="peer sr-only"
                />
                <span className="flex h-full flex-col items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#0B151C] px-1 py-2.5 text-center text-xs font-semibold text-slate-300 transition-all hover:border-emerald-400/50 hover:text-white peer-checked:border-[#10B981] peer-checked:bg-emerald-500/15 peer-checked:text-[#34D399] peer-focus-visible:ring-2 peer-focus-visible:ring-[#10B981] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#050B0F]">
                  <Icon size={17} />
                  {label}
                </span>
              </label>
            ))}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
              {errors.role}
            </p>
          )}
        </fieldset>

        <div>
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            aria-describedby="password-requirements"
            icon={<Lock size={15} />}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            error={errors.password}
          />
          <div
            id="password-requirements"
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400"
          >
            {[
              [hasMinLen, "8+ characters"],
              [hasLetter, "Letter"],
              [hasNumber, "Number"],
            ].map(([met, rule]) => (
              <span
                key={String(rule)}
                className={met ? "font-medium text-[#34D399]" : undefined}
              >
                {met ? "✓" : "○"} {rule}
              </span>
            ))}
            {pw && (
              <span
                className="ml-auto font-semibold text-slate-200"
                aria-live="polite"
              >
                {labels[strength]}
              </span>
            )}
          </div>
          {pw && (
            <div className="mt-2 flex gap-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i < strength ? colors[strength] : "bg-white/10"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-300 sm:text-sm">
            <input
              type="checkbox"
              name="terms"
              className="mt-0.5 h-4 w-4 accent-[#10B981]"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/terms"
                className="font-semibold text-[#34D399] hover:underline"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-semibold text-[#34D399] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
              {errors.terms}
            </p>
          )}
        </div>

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
              <Loader2 size={18} className="motion-safe:animate-spin" /> Creating
              workspace…
            </>
          ) : (
            <>
              Create workspace <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
