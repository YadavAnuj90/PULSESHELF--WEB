"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, Lock } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api";
import Reveal from "./Reveal";

export default function Scanner() {
  const [loading, setLoading] = useState(false);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const role = String(f.get("role") ?? "").trim();

    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: true; leadId: string }>("/api/leads/pilot", {
        method: "POST",
        body: JSON.stringify({ name, email, role }),
      });
      setLeadId(res.leadId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Submission failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="pilot" className="bg-white px-4 py-16 sm:px-6 md:py-20 lg:px-8">
      <Reveal>
        <div className="band-navy-aurora relative mx-auto max-w-[1360px] overflow-hidden rounded-3xl p-8 shadow-[0_30px_90px_-24px_rgba(11,31,75,0.45)] md:p-12 lg:p-14">
          <div className="bg-grid absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#10B981]/20 blur-[100px]" />

          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <div>
              <span className="inline-flex items-center rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                ₹50,000 Leakage Discovery Guarantee
              </span>
              <h2 className="font-display mt-4 text-3xl font-bold leading-tight tracking-tight text-white md:text-5xl">
                Find out what you&apos;re owed.{" "}
                <span className="text-gradient-on-dark">Start free.</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-slate-300">
                Book your 14-day pilot audit on last month&apos;s Blinkit and Zepto files—or jump straight into your workspace.
              </p>
              {/* Live Recovery Waterfall Telemetry Card (Replaces Static Image) */}
              <div className="mt-6 space-y-3 rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  <span>14-Day Pilot Audit Snapshot</span>
                  <span className="text-[#34D399]">● Live Recovery Funnel</span>
                </div>
                {[
                  { label: "Gross Q-Comm Sales Audited", val: "₹42,80,000", pct: "100%", bar: "bg-zinc-500" },
                  { label: "Recoverable Leakage Detected", val: "₹4,82,910", pct: "68%", bar: "bg-[#10B981]" },
                  { label: "Statutory GSTR-2B / 8 Cash Unlocked", val: "₹1,07,800", pct: "44%", bar: "bg-[#D97706]" },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300">{row.label}</span>
                      <span className="font-mono font-bold text-white">{row.val}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className={`h-full rounded-full ${row.bar}`} style={{ width: row.pct }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-400">
                <Lock size={14} className="text-[#34D399]" />
                No credit card. Files remain strictly isolated to your workspace.
              </p>
            </div>

            {leadId ? (
              <div className="flex flex-col items-center rounded-2xl bg-white p-10 text-center text-[#0B0F14] shadow-2xl">
                <CheckCircle2 size={44} className="text-[#10B981]" />
                <p className="font-display mt-4 text-2xl font-bold text-[#0B0F14]">
                  Pilot audit booked
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Queue ID: <span className="font-mono font-semibold text-[#047857]">{leadId}</span>. We&apos;ll reach out within one business day.
                </p>
                <Link href="/signup" className="btn-brand mt-6 rounded-xl px-5 py-3 text-sm">
                  Create workspace now
                </Link>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-3.5 rounded-2xl bg-white p-6 text-[#0B0F14] shadow-2xl">
                <input
                  required
                  name="name"
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
                />
                <input
                  required
                  name="email"
                  type="email"
                  placeholder="Work email"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
                />
                <select
                  name="role"
                  defaultValue=""
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
                >
                  <option value="" disabled>
                    I am a…
                  </option>
                  <option value="Brand / Founder">D2C Brand / Founder</option>
                  <option value="Chartered Accountant">Chartered Accountant / Finance Lead</option>
                  <option value="Q-Comm Agency">Q-Comm Agency Partner</option>
                </select>
                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {error}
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
                      Get 14-day free pilot <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
