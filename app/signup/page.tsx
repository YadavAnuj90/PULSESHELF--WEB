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
  "#ff8a98",
  "#ff8a98",
  "#ffb224",
  "#3dffb0",
  "#3dffb0",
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
      sub="Reconcile payouts, claims and GST in one ledger. No credit card required."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="auth-link">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-3.5">
        {selectedPlan && (
          <div className="auth-alert auth-alert-ok flex items-center justify-between">
            <span>
              Pilot pre-selected for{" "}
              <strong className="uppercase">{selectedPlan}</strong> plan
            </span>
            <span className="f-mono text-[10px] font-bold">No card upfront</span>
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
          <legend className="auth-label mb-1.5">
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
                  <span className="auth-tile peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--v2-violet)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#09080f]" data-selected={selected}>
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        size={15}
                        className={selected ? "t-violet" : "t-muted"}
                        aria-hidden="true"
                      />
                      {selected && (
                        <span
                          className="flex h-4 w-4 items-center justify-center rounded-full"
                          style={{ backgroundColor: "var(--v2-solid)", color: "var(--v2-on-solid)" }}
                        >
                          <Check size={10} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 text-[11.5px] font-bold leading-tight">{label}</span>
                    <span className="t-muted mt-0.5 text-[10px]">{desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role && (
            <p role="alert" className="mt-1.5 text-xs font-medium" style={{ color: "#ffb9c2" }}>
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
            className="t-muted mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]"
          >
            {[
              [hasMinLen, "8+ chars"],
              [hasLetter, "Letter"],
              [hasNumber, "Number"],
            ].map(([met, rule]) => (
              <span
                key={String(rule)}
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium"
                style={{
                  borderColor: met ? "var(--v2-mint)" : "var(--v2-rule)",
                  backgroundColor: met ? "var(--v2-mint-wash)" : "transparent",
                  color: met ? "var(--v2-mint)" : "var(--v2-muted)",
                }}
              >
                <CheckCircle2 size={10} aria-hidden="true" /> {rule}
              </span>
            ))}
            {pw && (
              <span
                className="f-mono t-text ml-auto text-[10px] font-bold uppercase"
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
                  className="h-1 flex-1 rounded-full transition-colors"
                  style={{ backgroundColor: i < strength ? strengthColors[strength] : "var(--v2-rule)" }}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="t-muted flex cursor-pointer items-start gap-2.5 text-xs">
            <input
              type="checkbox"
              name="terms"
              className="mt-0.5 h-4 w-4 rounded"
              style={{ accentColor: "#6a45ff" }}
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="auth-link">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="auth-link">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 text-xs font-medium" style={{ color: "#ffb9c2" }}>
              {errors.terms}
            </p>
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
              <Loader2 size={16} className="motion-safe:animate-spin" /> Creating workspace…
            </>
          ) : (
            <>
              Create Free Workspace <ArrowRight size={15} />
            </>
          )}
        </button>

        <p className="f-mono t-muted text-center text-[10px]">
          Setup in 2 minutes · Tally &amp; Zoho ready · Cancel anytime
        </p>
      </form>
    </AuthShell>
  );
}
