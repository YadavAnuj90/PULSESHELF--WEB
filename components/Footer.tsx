import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

const FOOTER_COLUMNS = [
  {
    h: "Command Engines",
    l: [
      ["Claims & Bank UTR OS", "/reconciliation"],
      ["Dock QC & DRR Pick-Lists", "/stockouts"],
      ["True SKU P&L & ACOS Guard", "/profitability"],
      ["GSTR-2B / 8 / 26AS Matcher", "/tax"],
      ["1-to-20 Portfolio HQ", "/portfolio"],
    ],
  },
  {
    h: "Platform & Compare",
    l: [
      ["2-Min Leakage Scanner", "/#scanner"],
      ["Six Service Suites", "/#services"],
      ["12-Point Matrix vs EasyEcom", "/#compare"],
      ["ROI & INR Pricing", "/#pricing"],
      ["FAQ & Security", "/#faq"],
    ],
  },
  {
    h: "Channels & ERP Sync",
    l: [
      ["Blinkit & Zepto Feeds", "/#scanner"],
      ["Swiggy Instamart", "/#scanner"],
      ["Flipkart Minutes (FSN)", "/imports"],
      ["Zoho Books OAuth Push", "/tax"],
      ["TallyPrime Multi-Slab XML", "/reconciliation"],
    ],
  },
  {
    h: "Workspace & Trust",
    l: [
      ["Start 14-Day Free Pilot", "/signup"],
      ["Client Log in", "/login"],
      ["Reset Password", "/forgot-password"],
      ["Contact Support", "/contact"],
      ["Privacy & Terms", "/privacy"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#0B0F14] text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-[#0B0F14] via-[#059669] to-[#D97706]" />

      {/* Pre-Footer Executive Conversion Ribbon */}
      <div className="border-b border-white/10 bg-white/[0.03]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
              Quick-Commerce Financial Operating System
            </p>
            <h2 className="font-display mt-1 text-lg font-bold text-white sm:text-xl">
              Stop leaking 2–6% GMV across Blinkit, Zepto, Instamart &amp; Minutes.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/#scanner"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Run 2-Min Free Scan
            </a>
            <Link
              href="/signup"
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-lg shadow-black/40"
            >
              Start 14-Day Pilot <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Directory Grid */}
      <div className="mx-auto grid max-w-[1360px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.65fr_repeat(4,1fr)] lg:px-8">
        <div>
          <Logo theme="dark" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300/80">
            End-to-end financial &amp; supply infrastructure for Indian D2C brands: N-to-M Bank UTR &amp; Claims OS, Dock QC &amp; DRR pick-lists, Breakeven ACOS guardrails, and Zoho/Tally statutory automation.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-[#34D399]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#34D399]" />
            4 Channel Adapters Live · Blinkit · Zepto · Instamart · Minutes
          </div>

          <div className="mt-5 grid gap-2 text-xs text-slate-300/80">
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="shrink-0 text-[#6EE7B7]" />
              <span>SHA-256 Encrypted Vault &amp; 0-Paisa Tally/Zoho Balance</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="shrink-0 text-[#34D399]" />
              <span>GSTR-2B, GSTR-8 Sec 52 TCS &amp; Form 26AS 194-O Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock size={14} className="shrink-0 text-[#34D399]" />
              <span>4-Role Tenant RBAC (COGS Masked from Media Buyers)</span>
            </div>
          </div>
        </div>

        {FOOTER_COLUMNS.map((c) => (
          <div key={c.h}>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-white/95">
              {c.h}
            </p>
            <ul className="mt-4 space-y-2.5">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  <Link
                    href={h}
                    className="inline-block text-sm text-slate-300/75 transition hover:translate-x-0.5 hover:text-white"
                  >
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10 bg-black/15">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-400 sm:px-6 md:flex-row lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <p>© {new Date().getFullYear()} PulseShelf (pulseshelf.in). Built in India for D2C Finance &amp; Ops.</p>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
          </div>
          <p className="text-center md:text-right">
            Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, Tally &amp; Zoho belong to their respective owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
