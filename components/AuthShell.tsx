import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarClock, FileSearch, Lock, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

const CAPABILITY_BADGES = ["Bank UTR", "GSTR-2B / 8 / 26AS", "Dock QC & DRR", "Zoho / Tally Push"];

const points = [
  {
    i: FileSearch,
    t: "N-to-M PO, GRN & Bank UTR Match",
    d: "Aggregate partial GRNs, net Credit Notes against RTV Debit Notes, and catch UTR short-credits across all 4 Q-Comm channels.",
  },
  {
    i: CalendarClock,
    t: "Dock QC, Gatekeeper & DRR Pick-Lists",
    d: "Audit EAN-13, FSSAI & MRP pre-dispatch, hold below-threshold lots, and trip Ad-Waste Circuit Breakers on OOS dark stores.",
  },
  {
    i: BadgeCheck,
    t: "GSTR-2B / 8 / 26AS & Zoho / Tally Push",
    d: "0.5% Section 52 TCS, 194-O TDS, 18% Input GST tie-out, direct Zoho Books OAuth push, and balanced TallyPrime XMLs.",
  },
];

export default function AuthShell({
  title,
  sub,
  badge = "Enterprise Financial Infrastructure",
  children,
  footer,
}: {
  title: string;
  sub: string;
  badge?: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-[#F7F8FA] text-[#0B0F14] lg:grid-cols-12">
      {/* Left Form Panel */}
      <div className="relative flex flex-col bg-white bg-[radial-gradient(at_15%_15%,rgba(5,150,105,0.045),transparent_55%)] px-6 py-8 sm:px-12 lg:col-span-6">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B0F14] via-[#059669] to-[#D97706]" />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="PulseShelf home">
              <Logo theme="light" />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-[#059669]/40 hover:bg-white hover:text-[#0B0F14] sm:inline-flex"
            >
              <ArrowLeft size={11} /> Back to Home
            </Link>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1 text-[11px] font-semibold text-[#047857]">
            <Lock size={11} className="text-[#10B981]" /> SHA-256 Vault
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center py-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-[11px] font-semibold text-[#047857]">
            <ShieldCheck size={12} /> {badge}
          </div>
          <h1 className="font-display mt-3.5 text-3xl font-bold tracking-tight text-[#0B0F14] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{sub}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} PulseShelf (pulseshelf.in)</span>
          <span>Strict orgId Isolation · DPDP India Compliant</span>
        </div>
      </div>

      {/* Right Executive Brand Panel with Nano Banana 3 Visual */}
      <aside className="band-navy-aurora relative hidden border-l border-zinc-800/80 text-white lg:sticky lg:top-0 lg:col-span-6 lg:block lg:h-screen lg:overflow-y-auto">
        <div className="bg-grid absolute inset-0" />
        <div className="relative flex min-h-full flex-col justify-between px-10 py-7 xl:px-14">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-300/70">
              <span className="font-mono uppercase tracking-widest text-[#34D399]">
                Blinkit · Zepto · Instamart · Minutes
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                Obsidian · Institutional Suite
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold leading-tight text-white xl:text-3xl">
              Recover every rupee{" "}
              <span className="text-gradient-on-dark">quick commerce owes you.</span>
            </h2>

            {/* Live PulseShelf OS Architecture Mini-Card (Replaces Static Image) */}
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white p-4 text-[#0B0F14] shadow-2xl shadow-black/50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 font-mono text-[10px]">
                <span className="flex items-center gap-1.5 font-bold text-[#047857]">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  PS / OS · AUDIT SPINE
                </span>
                <span className="font-semibold text-[#047857]">Dr === Cr Verified</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono">
                <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-2.5">
                  <p className="text-[9px] font-bold uppercase text-slate-400">Channels</p>
                  <p className="mt-1 text-sm font-extrabold text-[#0B0F14]">4 Live</p>
                  <p className="text-[9px] text-slate-500">BL · ZP · SW · MN</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                  <p className="text-[9px] font-bold uppercase text-[#047857]">Core Match</p>
                  <p className="mt-1 text-sm font-extrabold text-[#047857]">99.8%</p>
                  <p className="text-[9px] text-emerald-700">PO · GRN · UTR</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-2.5">
                  <p className="text-[9px] font-bold uppercase text-slate-400">ERP Push</p>
                  <p className="mt-1 text-sm font-extrabold text-[#0B0F14]">0 Paisa</p>
                  <p className="text-[9px] text-slate-500">Zoho &amp; Tally</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {CAPABILITY_BADGES.map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-zinc-200/90"
                >
                  {b}
                </span>
              ))}
            </div>

            <ul className="space-y-4">
              {points.map((p) => (
                <li key={p.t} className="flex gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07] text-[#34D399]">
                    <p.i size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{p.t}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-200/65">{p.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-4 backdrop-blur-md">
            <div>
              <p className="text-[11px] font-medium text-zinc-300/75">
                Sample Brand Audit · Monthly Recovery
              </p>
              <p className="font-display mt-0.5 text-2xl font-bold text-[#34D399]">₹4,82,910</p>
            </div>
            <div className="text-right text-[11px] text-zinc-200/75">
              <p className="font-mono font-semibold text-white">99.8% Claim SLA Catch</p>
              <p>Zero ERP Replacement</p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
