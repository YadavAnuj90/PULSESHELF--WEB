"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  ChevronDown,
  FileSpreadsheet,
  GitCompareArrows,
  Inbox,
  Landmark,
  LayoutDashboard,
  Menu,
  PackageCheck,
  Radar,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import Logo from "./Logo";

const CORE_ENGINES = [
  {
    title: "Claims & Bank UTR OS",
    desc: "N-to-M PO/GRN, CN net & UTR tie-out",
    href: "/reconciliation",
    icon: GitCompareArrows,
  },
  {
    title: "Dock QC & DRR Pick-Lists",
    desc: "EAN-13, FSSAI, 65% gate & ASN PDF",
    href: "/stockouts",
    icon: PackageCheck,
  },
  {
    title: "True SKU P&L & ACOS Guard",
    desc: "Rate-card drift & OOS ad breaker",
    href: "/profitability",
    icon: BarChart3,
  },
  {
    title: "GSTR-2B / 8 / 26AS Tax",
    desc: "Sec 52 TCS, 194-O TDS & Zoho push",
    href: "/tax",
    icon: Scale,
  },
  {
    title: "1-to-20 Portfolio HQ",
    desc: "Multi-brand cockpit & COGS privacy",
    href: "/portfolio",
    icon: Building2,
  },
];

const CHANNELS_AND_ERPS = [
  { label: "Blinkit", meta: "PO · GRN · SOR · DN", href: "/imports", icon: FileSpreadsheet },
  { label: "Zepto", meta: "Settlement & RTV", href: "/imports", icon: FileSpreadsheet },
  { label: "Swiggy Instamart", meta: "Deductions & POD", href: "/imports", icon: FileSpreadsheet },
  { label: "Flipkart Minutes", meta: "FSN & Claim Amt", href: "/imports", icon: Sparkles },
  { label: "Zoho Books OAuth", meta: "Direct Journal Push", href: "/tax", icon: Calculator },
  { label: "TallyPrime XML", meta: "0-Paisa Multi-Slab", href: "/reconciliation", icon: Landmark },
  { label: "R2 Vault & Webhooks", meta: "SHA-256 Auto-Ingest", href: "/imports", icon: Inbox },
];

const SOLUTIONS_BY_TEAM = [
  {
    title: "D2C Brand Founders & CFOs",
    desc: "Command net contribution & stop 2–6% GMV leakage",
    href: "/#audience",
    icon: Users,
  },
  {
    title: "Chartered Accountants",
    desc: "Close GSTR-2B/8/26AS & Tally books in minutes",
    href: "/tax",
    icon: Calculator,
  },
  {
    title: "Q-Comm Agencies (1–20 Brands)",
    desc: "Unified HQ switcher with strict COGS RBAC lock",
    href: "/portfolio",
    icon: Building2,
  },
  {
    title: "Warehouse & Supply Ops",
    desc: "Pre-dispatch Dock QC, FEFO shelf-life & DRR pick-lists",
    href: "/stockouts",
    icon: ShieldCheck,
  },
];

const SOLUTIONS_BY_USE_CASE = [
  { label: "Stop double-counted RTV debit notes", href: "/reconciliation", icon: GitCompareArrows },
  { label: "Tie out short-settled NEFT Bank UTRs", href: "/reconciliation", icon: Landmark },
  { label: "Halt ad spend on OOS dark stores", href: "/profitability", icon: Radar },
  { label: "Unlock Sec 52 TCS & GSTR-2B cash", href: "/tax", icon: Scale },
  { label: "Eliminate short shelf-life gate rejections", href: "/stockouts", icon: PackageCheck },
];

type OpenMenu = "platform" | "solutions" | null;

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    apiFetch<{ ok: true; user: { name: string } }>("/api/auth/me")
      .then((res) => setUserName(res.user.name))
      .catch(() => setUserName(null));
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-200 ${
        scrolled || mobileOpen
          ? "border-b border-white/10 bg-[#070E11]/95 shadow-xl shadow-black/30 backdrop-blur-xl"
          : "border-b border-white/[0.06] bg-[#070E11]/70 backdrop-blur-md"
      }`}
    >
      <div
        ref={navRef}
        className="relative mx-auto flex h-[68px] max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        {/* Brand Logo */}
        <Link href="/" aria-label="PulseShelf home" className="shrink-0">
          <Logo theme="dark" />
        </Link>

        {/* Centered Floating Glass Pill Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 backdrop-blur-md lg:flex"
        >
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "platform" ? null : "platform"))}
            onMouseEnter={() => setOpenMenu("platform")}
            aria-expanded={openMenu === "platform"}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              openMenu === "platform"
                ? "bg-white/12 text-white"
                : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            Platform
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${openMenu === "platform" ? "rotate-180 text-[#34D399]" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "solutions" ? null : "solutions"))}
            onMouseEnter={() => setOpenMenu("solutions")}
            aria-expanded={openMenu === "solutions"}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              openMenu === "solutions"
                ? "bg-white/12 text-white"
                : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            Solutions
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${openMenu === "solutions" ? "rotate-180 text-[#34D399]" : ""}`}
            />
          </button>

          <a
            href="/#compare"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
          >
            Compare
          </a>
          <a
            href="/#pricing"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
          >
            Pricing
          </a>
          <a
            href="/#faq"
            onMouseEnter={() => setOpenMenu(null)}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
          >
            FAQ
          </a>
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {userName ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#10B981] px-4 py-2 text-xs font-bold text-[#05100D] shadow-lg shadow-emerald-950/50 transition hover:bg-[#34D399]"
            >
              <LayoutDashboard size={14} /> Command Center
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 hover:text-white"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#10B981] px-4 py-2 text-xs font-bold text-[#05100D] shadow-lg shadow-emerald-950/50 transition hover:bg-[#34D399]"
              >
                Start 14-day pilot <ArrowRight size={14} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="rounded-lg border border-white/15 bg-white/5 p-2 text-zinc-200 hover:bg-white/10 lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Rich Dark Obsidian Mega-Dropdowns */}
        {openMenu === "platform" && (
          <div
            onMouseLeave={() => setOpenMenu(null)}
            className="animate-dropdown-in absolute left-1/2 top-full hidden w-[820px] -translate-x-1/2 pt-3 lg:block"
          >
            <div className="grid grid-cols-12 gap-5 rounded-2xl border border-white/12 bg-[#0B1218]/98 p-6 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
              <div className="col-span-5 space-y-2 border-r border-white/10 pr-4">
                <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Core Financial &amp; Supply Engines
                </p>
                {CORE_ENGINES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-white/[0.06]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-[#34D399]">
                        <Icon size={15} />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-[#34D399]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">{item.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="col-span-4 space-y-1.5 border-r border-white/10 pr-4">
                <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Channels &amp; ERP Sync
                </p>
                {CHANNELS_AND_ERPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition hover:bg-white/[0.06]"
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold text-zinc-200 group-hover:text-white">
                        <Icon size={13} className="text-[#34D399]" />
                        {item.label}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">{item.meta}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="col-span-3 flex flex-col justify-between gap-3">
                <div>
                  <p className="pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    Try It Live
                  </p>
                  <a
                    href="/#scanner"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] p-4 text-[#05100D] shadow-lg transition hover:brightness-105"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-950">
                      Instant Audit
                    </p>
                    <p className="mt-1 text-sm font-bold leading-snug">
                      2-Min Free Leakage Scanner →
                    </p>
                  </a>
                </div>
                <div className="space-y-1.5 border-t border-white/10 pt-3 text-xs">
                  <a
                    href="/#services"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-lg px-2 py-1.5 font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
                  >
                    Explore 6 Service Suites
                  </a>
                  <a
                    href="/#compare"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-lg px-2 py-1.5 font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
                  >
                    Compare vs. EasyEcom
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {openMenu === "solutions" && (
          <div
            onMouseLeave={() => setOpenMenu(null)}
            className="animate-dropdown-in absolute left-1/2 top-full hidden w-[780px] -translate-x-1/2 pt-3 lg:block"
          >
            <div className="grid grid-cols-12 gap-5 rounded-2xl border border-white/12 bg-[#0B1218]/98 p-6 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
              <div className="col-span-5 space-y-2 border-r border-white/10 pr-4">
                <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  By Team &amp; Role
                </p>
                {SOLUTIONS_BY_TEAM.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-white/[0.06]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-[#34D399]">
                        <Icon size={15} />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-[#34D399]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">{item.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="col-span-4 space-y-1.5 border-r border-white/10 pr-4">
                <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  By Use Case
                </p>
                {SOLUTIONS_BY_USE_CASE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <Icon size={13} className="shrink-0 text-[#34D399]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="col-span-3 flex flex-col justify-between">
                <div>
                  <p className="pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    Launch Fast
                  </p>
                  <Link
                    href="/signup"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] p-4 text-[#05100D] shadow-lg transition hover:brightness-105"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-950">
                      Zero ERP Lock-In
                    </p>
                    <p className="mt-1 text-sm font-bold leading-snug">
                      Start 14-Day Clean LIVE Pilot →
                    </p>
                  </Link>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-400">
                  Includes ₹50k leakage guarantee &amp; sample CSV templates.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Dark Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-4.25rem)] overflow-y-auto border-t border-white/10 bg-[#070E11] px-5 pb-6 pt-4 shadow-2xl lg:hidden">
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Command Engines
          </p>
          <div className="mb-4 grid gap-1.5 sm:grid-cols-2">
            {CORE_ENGINES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <Icon size={14} className="shrink-0 text-[#34D399]" />
                  <span className="truncate">{item.title}</span>
                </Link>
              );
            })}
          </div>
          <div className="space-y-1 border-t border-white/10 pt-3">
            {[
              ["Services", "/#services"],
              ["Compare vs. EasyEcom", "/#compare"],
              ["Pricing", "/#pricing"],
              ["FAQ", "/#faq"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white"
              >
                {label}
              </a>
            ))}
          </div>
          {userName ? (
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="mt-4 flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 py-3 text-sm font-bold text-[#05100D]"
            >
              <LayoutDashboard size={16} /> Command Center
            </Link>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2.5 text-sm font-bold text-[#05100D]"
              >
                Start pilot <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
