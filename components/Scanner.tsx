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
    <section id="pilot" className="bg-[#082d28] px-5 py-16 text-white sm:px-8 md:py-20">
      <Reveal className="mx-auto grid max-w-[1100px] items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-[11px] font-bold tracking-[.15em] text-emerald-300 uppercase">14-day pilot</p>
          <h2 className="font-display mt-4 text-4xl leading-tight font-bold tracking-[-.045em] text-balance md:text-5xl">
            What’s missing from your last payout?
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-emerald-50/80">
            Request a free audit of last month’s Blinkit and Zepto files. We’ll help you trace deductions and
            prepare your first claims.
          </p>
          <p className="mt-6 flex items-center gap-2 text-sm text-emerald-200">
            <Lock size={15} /> No credit card required
          </p>
        </div>
        {leadId ? (
          <div className="flex flex-col items-center rounded-2xl bg-white p-10 text-center text-[#0B0F14] shadow-2xl">
            <CheckCircle2 size={44} className="text-[#10B981]" />
            <p className="font-display mt-4 text-2xl font-bold text-[#0B0F14]">Pilot audit booked</p>
            <p className="mt-2 text-sm text-slate-600">
              Request ID <span className="font-mono font-semibold text-[#047857]">{leadId}</span>. We&apos;ll
              reach out within one business day.
            </p>
            <Link href="/signup" className="btn-brand mt-6 rounded-xl px-5 py-3 text-sm">
              Create workspace now
            </Link>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="space-y-3.5 rounded-2xl bg-white p-6 text-[#0B0F14] shadow-2xl"
          >
            <input
              required
              name="name"
              aria-label="Full name"
              autoComplete="name"
              placeholder="Your full name"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
            />
            <input
              required
              name="email"
              aria-label="Work email"
              autoComplete="email"
              type="email"
              placeholder="Work email"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15"
            />
            <select
              name="role"
              aria-label="Your role"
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
                  Request my free audit <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        )}
      </Reveal>
    </section>
  );
}
