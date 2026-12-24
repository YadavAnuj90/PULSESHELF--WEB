"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";
import { trackLandingEvent } from "./analytics";
import { appUrl } from "./v2-data";

const NAV_LINKS = [
  { label: "Journey", href: "#journey" },
  { label: "Leaks", href: "#leaks" },
  { label: "Product tour", href: "#tour" },
  { label: "Controls", href: "#controls" },
  { label: "Plans", href: "#plans" },
  { label: "FAQ", href: "#faq" },
] as const;

export function V2BrandMark() {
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
          style={{ fill: "var(--v2-violet)" }}
        />
        <path d="M27.5 4H32V11.5L27.5 7V4Z" style={{ fill: "var(--v2-mint)" }} />
        <path d="M15.5 23H32L28.5 26.5H15.5V23Z" style={{ fill: "var(--v2-mint)" }} />
        <path d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z" style={{ fill: "var(--v2-amber)" }} />
      </svg>
      <span
        className="f-display text-[1.15rem] font-bold tracking-[-0.025em]"
        style={{ color: "var(--v2-text)" }}
      >
        PulseShelf
      </span>
    </span>
  );
}

export default function V2Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const root = document.getElementById("v2-root");
    const explicit = root?.getAttribute("data-theme");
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
    const root = document.getElementById("v2-root");
    if (root) {
      root.setAttribute("data-theme", next);
      window.dispatchEvent(new CustomEvent("pulseshelf:v2-theme", { detail: { theme: next } }));
    }
  }

  const loginHref = appUrl("/login");
  const isExternalApp = loginHref.startsWith("http");

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        borderColor: "var(--v2-rule)",
        backgroundColor: "var(--v2-nav)",
      }}
    >
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="PulseShelf home">
          <V2BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors"
              style={{ color: "var(--v2-muted)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "var(--v2-text)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "var(--v2-muted)";
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={theme === "light"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              borderColor: "var(--v2-edge)",
              color: "var(--v2-text)",
              backgroundColor: "transparent",
            }}
          >
            {theme === "dark" ? (
              <Sun size={17} aria-hidden="true" />
            ) : (
              <Moon size={17} aria-hidden="true" />
            )}
          </button>

          {isExternalApp ? (
            <a
              href={loginHref}
              rel="noopener noreferrer"
              onClick={() => trackLandingEvent("cta_click", { location: "navbar", label: "log_in" })}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium"
              style={{ color: "var(--v2-text)" }}
            >
              Log in
            </a>
          ) : (
            <Link
              href={loginHref}
              onClick={() => trackLandingEvent("cta_click", { location: "navbar", label: "log_in" })}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium"
              style={{ color: "var(--v2-text)" }}
            >
              Log in
            </Link>
          )}

          <a
            href="#scanner"
            onClick={() =>
              trackLandingEvent("cta_click", { location: "navbar", label: "try_free_scanner" })
            }
            className="btn btn-primary"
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
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border cursor-pointer"
            style={{ borderColor: "var(--v2-edge)", color: "var(--v2-text)" }}
          >
            {theme === "dark" ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="v2-mobile-nav"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border cursor-pointer"
            style={{ borderColor: "var(--v2-edge)", color: "var(--v2-text)" }}
          >
            {mobileOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="v2-mobile-nav"
          className="border-t lg:hidden"
          style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-ink)" }}
        >
          <nav aria-label="Mobile" className="wrap flex flex-col gap-1 py-4">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-2 text-base font-medium"
                style={{ color: "var(--v2-text)" }}
              >
                {item.label}
              </a>
            ))}
            <div
              className="mt-3 flex flex-col gap-2.5 border-t pt-4"
              style={{ borderColor: "var(--v2-rule)" }}
            >
              <a
                href="#scanner"
                onClick={() => {
                  setMobileOpen(false);
                  trackLandingEvent("cta_click", {
                    location: "mobile_menu",
                    label: "try_free_scanner",
                  });
                }}
                className="btn btn-primary w-full"
              >
                Try the free scanner
              </a>
              {isExternalApp ? (
                <a
                  href={loginHref}
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-ghost w-full"
                >
                  Log in
                </a>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-ghost w-full"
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
