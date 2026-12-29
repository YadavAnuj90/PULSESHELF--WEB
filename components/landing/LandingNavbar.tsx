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
  const iconSize = showTagline ? 36 : 30;
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <img
        src="/brand/pulseshelf-mark.webp"
        alt=""
        width={iconSize}
        height={iconSize}
        style={{ width: iconSize, height: iconSize }}
        className="shrink-0 rounded-lg object-cover shadow-[0_4px_14px_rgba(108,82,255,0.28)]"
      />

      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[19px] font-bold tracking-[-0.02em] ${
            light ? "text-white" : "text-[#0F172A]"
          }`}
        >
          Pulse
          <span className={light ? "text-[#B8A8FF]" : "text-[#4F35E0]"}>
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
