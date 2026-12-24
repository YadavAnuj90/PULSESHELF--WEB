"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";
import { trackLandingEvent } from "./analytics";
import { appUrl } from "./ledger-data";

const NAV_LINKS = [
  { label: "Features", href: "#layers" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Security", href: "#security" },
  { label: "Plans", href: "#plans" },
  { label: "FAQ", href: "#faq" },
] as const;

export function LedgerBrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4 4H22.5L27.5 9V16.5L22.5 21.5H12V32H4V4ZM12 10.5H20L21.5 12V14.5L20 16H12V10.5Z"
          style={{ fill: "var(--brand)" }}
        />
        <path d="M27.5 4H32V11.5L27.5 7V4Z" style={{ fill: "var(--mint)" }} />
        <path d="M15.5 23H32L28.5 26.5H15.5V23Z" style={{ fill: "var(--mint)" }} />
        <path d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z" style={{ fill: "var(--amber)" }} />
      </svg>
      <span
        className="ledger-display text-[1.125rem] font-bold tracking-[-0.02em]"
        style={{ color: "var(--text)" }}
      >
        PulseShelf
      </span>
    </span>
  );
}

export default function LedgerNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const root = document.getElementById("ledger-root");
    const explicit = root?.getAttribute("data-ledger-theme");
    if (explicit === "light" || explicit === "dark") {
      setTheme(explicit);
    } else {
      setTheme(prefersLight ? "light" : "dark");
    }
  }, []);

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
    const root = document.getElementById("ledger-root");
    if (root) {
      root.setAttribute("data-ledger-theme", next);
    }
  }

  const loginHref = appUrl("/login");
  const isExternalApp = loginHref.startsWith("http");

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        borderColor: "var(--rule)",
        backgroundColor: "var(--nav-bg)",
      }}
    >
      <div className="ledger-wrap flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center"
          aria-label="PulseShelf home"
        >
          <LedgerBrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors hover:opacity-100"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "var(--text)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "var(--text-muted)";
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={theme === "light"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer"
            style={{
              borderColor: "var(--rule)",
              color: "var(--text-muted)",
              backgroundColor: "transparent",
            }}
          >
            {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>

          {isExternalApp ? (
            <a
              href={loginHref}
              rel="noopener noreferrer"
              onClick={() => trackLandingEvent("cta_click", { location: "navbar", label: "log_in" })}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-md px-3 text-sm font-medium"
              style={{ color: "var(--text)" }}
            >
              Log in
            </a>
          ) : (
            <Link
              href={loginHref}
              onClick={() => trackLandingEvent("cta_click", { location: "navbar", label: "log_in" })}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-md px-3 text-sm font-medium"
              style={{ color: "var(--text)" }}
            >
              Log in
            </Link>
          )}

          <a
            href="#scanner"
            onClick={() =>
              trackLandingEvent("cta_click", { location: "navbar", label: "try_free_scanner" })
            }
            className="ledger-btn-primary whitespace-nowrap"
          >
            Try the free scanner
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={theme === "light"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border cursor-pointer"
            style={{
              borderColor: "var(--rule)",
              color: "var(--text)",
            }}
          >
            {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-ledger-nav"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border cursor-pointer"
            style={{
              borderColor: "var(--rule)",
              color: "var(--text)",
            }}
          >
            {mobileOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-ledger-nav"
          className="border-t lg:hidden"
          style={{
            borderColor: "var(--rule)",
            backgroundColor: "var(--ink)",
          }}
        >
          <nav aria-label="Mobile" className="ledger-wrap flex flex-col gap-1 py-4">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-2 text-base font-medium"
                style={{ color: "var(--text)" }}
              >
                {item.label}
              </a>
            ))}
            <div
              className="mt-3 flex flex-col gap-2.5 border-t pt-4"
              style={{ borderColor: "var(--rule)" }}
            >
              <a
                href="#scanner"
                onClick={() => {
                  setMobileOpen(false);
                  trackLandingEvent("cta_click", { location: "mobile_menu", label: "try_free_scanner" });
                }}
                className="ledger-btn-primary w-full"
              >
                Try the free scanner
              </a>
              {isExternalApp ? (
                <a
                  href={loginHref}
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="ledger-btn-secondary w-full"
                >
                  Log in
                </a>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setMobileOpen(false)}
                  className="ledger-btn-secondary w-full"
                >
                  Log in
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
