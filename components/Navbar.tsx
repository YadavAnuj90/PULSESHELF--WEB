"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import Logo from "./Logo";

const links = [
  ["Product", "/#services"],
  ["Free scanner", "/#scanner"],
  ["Integrations", "/#ecosystem"],
  ["Pricing", "/pricing"],
  ["FAQ", "/#faq"],
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    apiFetch<{ ok: boolean }>("/api/auth/me")
      .then((data) => setSignedIn(data.ok))
      .catch(() => setSignedIn(false));
  }, []);

  return (
    <header
      className="sticky top-0 z-50 border-b border-emerald-950/8 bg-white/95 backdrop-blur-xl"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="mx-auto flex h-17 max-w-7xl items-center justify-between px-4 sm:px-8 lg:h-20">
        <Link
          href="/"
          aria-label="PulseShelf home"
          onClick={() => setOpen(false)}
          className="flex items-center max-[360px]:[&_span]:text-base sm:[&_span]:text-xl"
        >
          <Logo theme="light" size={34} />
        </Link>
        <button
          ref={toggle}
          type="button"
          aria-label="Toggle navigation"
          aria-controls="navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="order-last rounded-full p-2 lg:hidden"
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="navigation"
          aria-label="Main"
          onClick={() => setOpen(false)}
          className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-5 border-b border-slate-200 bg-white p-6 text-sm font-medium text-slate-700 shadow-lg lg:static lg:flex lg:flex-row lg:gap-7 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none xl:gap-9`}
        >
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="hover:text-emerald-700 aria-[current=page]:text-emerald-700 aria-[current=page]:font-bold"
            >
              {label}
            </Link>
          ))}
          <Link className="lg:hidden" href={signedIn ? "/dashboard" : "/login"}>
            {signedIn ? "Dashboard" : "Log in"}
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-6 lg:ml-0">
          <Link
            className="hidden text-sm font-medium hover:text-emerald-700 lg:block"
            href={signedIn ? "/dashboard" : "/login"}
          >
            {signedIn ? "Dashboard" : "Log in"}
          </Link>
          <Link
            href="/signup"
            className="mr-1 flex items-center gap-2 rounded-full bg-[#082d28] px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 sm:px-5 sm:py-3 sm:text-sm"
          >
            Start free pilot <ArrowUpRight size={16} className="hidden sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}
