"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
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

const strengthLabels = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const strengthColors = [
  "bg-rose-500",
  "bg-rose-500",
  "bg-amber-400",
  "bg-[#10B981]",
  "bg-[#059669]",
];

const WORKSPACE_ROLES = [
  {
    value: "brand",
    label: "Brand / D2C",
    desc: "Single brand",
    icon: Sparkles,
  },
  {
    value: "ca",
    label: "CA / Finance",
    desc: "Audit & GST",
    icon: Calculator,
  },
  {
    value: "agency",
    label: "Agency",
    desc: "1–20 brands",
    icon: Building2,
  },
] as const;

export default function SignupPage() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [role, setRole] = useState<string>("brand");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search).get("plan")?.toLowerCase() ?? "";
    if (["growth", "scale", "partner", "agency"].includes(p)) {
      const normalized = p === "agency" ? "partner" : p;
      setSelectedPlan(normalized);
      if (normalized === "partner") {
        setRole("agency");
      }
    }
  }, []);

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
    if (!f.get("terms")) {
      er.terms = "Please accept the Terms and Privacy Policy.";
    }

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
      router.push(
        selectedPlan
          ? `/settings?tab=billing&plan=${encodeURIComponent(selectedPlan)}`
          : "/dashboard",
      );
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
      mode="signup"
      eyebrow="14-Day Free Pilot"
      title="Create your workspace"
      sub="Launch your quick-commerce FinOps ledger in 2 minutes. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#047857] hover:text-[#059669] hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-3.5">
        {selectedPlan && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
            <span>
              Pilot pre-selected for{" "}
              <strong className="uppercase">{selectedPlan}</strong> plan
            </span>
            <span className="font-mono text-[10px] font-bold text-[#047857]">No card upfront</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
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
            name="brandName"
            autoComplete="organization"
            placeholder="Acme Fresh Pvt Ltd"
            icon={<Building2 size={15} />}
            error={errors.brandName}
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
          <legend className="mb-1.5 text-[12px] font-semibold tracking-tight text-slate-800">
            Workspace type
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {WORKSPACE_ROLES.map(({ value, label, desc, icon: Icon }) => {
              const selected = role === value;
              return (
                <label key={value} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={selected}
                    onChange={() => setRole(value)}
                    className="peer sr-only"
                  />
                  <span
                    className={`relative flex h-full flex-col items-start rounded-xl border p-2.5 text-left transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#10B981] peer-focus-visible:ring-offset-2 ${
                      selected
                        ? "border-[#059669] bg-emerald-50/70 text-[#0B1220] shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        size={15}
                        className={selected ? "text-[#059669]" : "text-slate-400"}
                      />
                      {selected && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#059669] text-white">
                          <Check size={10} />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 text-[11.5px] font-bold leading-tight">{label}</span>
                    <span className="mt-0.5 text-[10px] text-slate-500">{desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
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
            placeholder="Create a strong password"
            aria-describedby="password-requirements"
            icon={<Lock size={15} />}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            error={errors.password}
          />
          <div
            id="password-requirements"
            className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500"
          >
            {[
              [hasMinLen, "8+ chars"],
              [hasLetter, "Letter"],
              [hasNumber, "Number"],
            ].map(([met, rule]) => (
              <span
                key={String(rule)}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                  met
                    ? "border-emerald-200 bg-emerald-50 text-[#047857]"
                    : "border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                <CheckCircle2 size={10} /> {rule}
              </span>
            ))}
            {pw && (
              <span
                className="ml-auto font-mono text-[10px] font-bold uppercase text-slate-600"
                aria-live="polite"
              >
                {strengthLabels[strength]}
              </span>
            )}
          </div>
          {pw && (
            <div className="mt-2 flex gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i < strength ? strengthColors[strength] : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
            <input
              type="checkbox"
              name="terms"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#059669]"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/terms"
                className="font-semibold text-[#047857] hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-semibold text-[#047857] hover:underline"
              >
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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(5,150,105,0.5)] transition hover:bg-[#047857] disabled:cursor-wait disabled:opacity-65"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="motion-safe:animate-spin" /> Creating workspace…
            </>
          ) : (
            <>
              Create Free Workspace <ArrowRight size={15} />
            </>
          )}
        </button>

        <p className="text-center font-mono text-[10px] text-slate-400">
          Setup in 2 minutes · Tally &amp; Zoho ready · Cancel anytime
        </p>
      </form>
    </AuthShell>
  );
}
