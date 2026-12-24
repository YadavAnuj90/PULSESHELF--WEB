"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  isRoute?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Growth intelligence", href: "/#growth-preview" },
  { label: "Products", href: "/product", isRoute: true },
  { label: "Services", href: "/services", isRoute: true },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Teams", href: "/#roles" },
  { label: "Pricing", href: "/pricing", isRoute: true },
];

export function PulseShelfBrandMark({
  light = false,
  showTagline = false,
}: {
  light?: boolean;
  showTagline?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <svg
        width={showTagline ? "36" : "30"}
        height={showTagline ? "36" : "30"}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_14px_rgba(16,185,129,0.28)]"
      >
        {/* Sculptural Chamfered "P" Spine & Upper Shelf Tier */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4 4H22.5L27.5 9V16.5L22.5 21.5H12V32H4V4ZM12 10.5H20L21.5 12V14.5L20 16H12V10.5Z"
          fill={light ? "#34D399" : "#059669"}
        />
        {/* Kinetic Upper Signal Shard (45° Chamfer Parallel) */}
        <path
          d="M27.5 4H32V11.5L27.5 7V4Z"
          fill={light ? "#6EE7B7" : "#10B981"}
        />
        {/* Middle & Bottom Precision Shelf Ledger Bars */}
        <path
          d="M15.5 23H32L28.5 26.5H15.5V23Z"
          fill={light ? "#0D9488" : "#0F766E"}
        />
        <path
          d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z"
          fill={light ? "#10B981" : "#047857"}
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[19px] font-extrabold tracking-[0.06em] uppercase ${
            light ? "text-white" : "text-[#0F172A]"
          }`}
        >
          Pulse
          <span className={light ? "text-[#34D399]" : "text-[#059669]"}>
            Shelf
          </span>
        </span>
        {showTagline && (
          <span className="mt-1 font-mono text-[9px] font-semibold tracking-[0.22em] text-[#2DD4BF]/90 uppercase">
            Quick-Commerce Growth Intelligence
          </span>
        )}
      </span>
    </span>
  );
}

export default function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#060E12]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
          aria-label="PulseShelf Home"
        >
          <PulseShelfBrandMark light />
        </Link>

        {/* Centered Glass Pill Nav */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.isRoute && pathname === item.href;
            const classes = `rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              isActive
                ? "bg-emerald-500/20 font-semibold text-[#34D399]"
                : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
            }`;

            return item.isRoute ? (
              <Link key={item.label} href={item.href} className={classes}>
                {item.label}
              </Link>
            ) : (
              <a key={item.label} href={item.href} className={classes}>
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="rounded-full px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Log in
          </Link>
          <Link
            href="/demo"
            className="btn-sheen group inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-sm font-bold text-[#041210] shadow-md shadow-emerald-500/20 transition-all hover:bg-[#34D399]"
          >
            <span>Book a demo</span>
            <ArrowUpRight
              size={15}
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-white md:hidden"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#071117] px-4 pt-3 pb-5 shadow-2xl md:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.isRoute && pathname === item.href;
              const classes = `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                isActive
                  ? "bg-emerald-500/15 font-semibold text-[#34D399]"
                  : "text-slate-200 hover:bg-white/5 hover:text-white"
              }`;
              return item.isRoute ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={classes}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={classes}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Log in
            </Link>
            <Link
              href="/demo"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-[#041210]"
            >
              Book a demo
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
