"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { trackLandingEvent } from "./analytics";
import { appUrl } from "./v2-data";

interface NavItem {
  label: string;
  href: string;
  /** Section id on the landing page, used for scroll-spy. */
  section?: string;
  /** Standalone page, highlighted by pathname. */
  page?: string;
}

const NAV_LINKS: readonly NavItem[] = [
  { label: "Journey", href: "/#journey", section: "journey" },
  { label: "Leaks", href: "/#leaks", section: "leaks" },
  { label: "Controls", href: "/#controls", section: "controls" },
  { label: "Pricing", href: "/pricing", page: "/pricing" },
  { label: "FAQ", href: "/#faq", section: "faq" },
];

const SPY_IDS = NAV_LINKS.flatMap((l) => (l.section ? [l.section] : []));

export function V2BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4 4H22.5L27.5 9V16.5L22.5 21.5H12V32H4V4ZM12 10.5H20L21.5 12V14.5L20 16H12V10.5Z"
          style={{ fill: "var(--v2-violet)" }}
        />
        <path d="M27.5 4H32V11.5L27.5 7V4Z" style={{ fill: "var(--v2-mint)" }} />
        <path d="M15.5 23H32L28.5 26.5H15.5V23Z" style={{ fill: "var(--v2-mint)" }} />
        <path d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z" style={{ fill: "var(--v2-amber)" }} />
      </svg>
      <span className="f-display text-[1.15rem] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-text)" }}>
        PulseShelf
      </span>
    </span>
  );
}

export default function V2Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const explicit = document.getElementById("v2-root")?.getAttribute("data-theme");
    setTheme(explicit === "light" || explicit === "dark" ? explicit : prefersLight ? "light" : "dark");
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      shellRef.current?.style.setProperty("--sp", String(Math.min(1, window.scrollY / max)));
      setScrolled(window.scrollY > 12);
      if (isHome) {
        let current = "";
        for (const id of SPY_IDS) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
        }
        setActiveSection(current);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isHome]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const root = document.getElementById("v2-root");
    if (root) {
      root.setAttribute("data-theme", next);
      window.dispatchEvent(new CustomEvent("pulseshelf:v2-theme", { detail: { theme: next } }));
    }
  }

  const loginHref = appUrl("/login");
  const isExternalApp = loginHref.startsWith("http");

  const currentFor = (item: NavItem): "page" | "location" | undefined => {
    if (item.page && pathname.startsWith(item.page)) return "page";
    if (item.section && isHome && activeSection === item.section) return "location";
    return undefined;
  };

  const loginLink = (cls: string, onClick?: () => void) =>
    isExternalApp ? (
      <a
        href={loginHref}
        rel="noopener noreferrer"
        onClick={() => {
          trackLandingEvent("cta_click", { location: "navbar", label: "log_in" });
          onClick?.();
        }}
        className={cls}
      >
        Log in
      </a>
    ) : (
      <Link
        href={loginHref}
        onClick={() => {
          trackLandingEvent("cta_click", { location: "navbar", label: "log_in" });
          onClick?.();
        }}
        className={cls}
      >
        Log in
      </Link>
    );

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        ref={shellRef}
        className="nav-shell mx-auto max-w-[1200px] rounded-2xl"
        data-scrolled={scrolled}
      >
        <div className="flex h-[60px] items-center justify-between gap-3 pl-4 pr-2.5">
          <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="PulseShelf home">
            <V2BrandMark />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="nav-link" aria-current={currentFor(item)}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "light"}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:bg-[var(--v2-violet-wash)]"
              style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
            >
              {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>

            {loginLink("nav-link")}

            <Link
              href="/#scanner"
              onClick={() => trackLandingEvent("cta_click", { location: "navbar", label: "try_free_scanner" })}
              className="btn btn-primary btn-shine !min-h-[44px] !rounded-xl"
            >
              <span>Try the free scanner</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "light"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border"
              style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
            >
              {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="v2-mobile-nav"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border"
              style={{ borderColor: "var(--v2-rule)", color: "var(--v2-text)" }}
            >
              {mobileOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <span className="nav-progress" aria-hidden="true" />
      </div>

      {mobileOpen && (
        <div
          id="v2-mobile-nav"
          className="drawer-in nav-shell mx-auto mt-2 max-w-[1200px] rounded-2xl lg:hidden"
          data-scrolled="true"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1 p-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={currentFor(item)}
                className="nav-link !text-base !justify-between"
              >
                <span>{item.label}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2.5 border-t pt-3" style={{ borderColor: "var(--v2-rule)" }}>
              <Link
                href="/#scanner"
                onClick={() => {
                  setMobileOpen(false);
                  trackLandingEvent("cta_click", { location: "mobile_menu", label: "try_free_scanner" });
                }}
                className="btn btn-primary btn-shine w-full"
              >
                Try the free scanner
              </Link>
              {loginLink("btn btn-ghost w-full", () => setMobileOpen(false))}
              <Link href="/signup" onClick={() => setMobileOpen(false)} className="btn btn-ghost w-full">
                Create account
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
