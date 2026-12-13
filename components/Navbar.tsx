"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  ScanLine,
  Calculator,
  BookOpen,
  ShieldCheck,
  Mail,
  Activity,
} from "lucide-react";
import Logo from "./Logo";
import { products, solutions } from "@/lib/showcase";
const groups = {
  Product: products.map((x) => ({ ...x, href: "/product/" + x.slug })),
  Solutions: solutions.map((x) => ({ ...x, href: "/solutions/" + x.slug })),
  Resources: [
    { href: "/scanner", name: "Payout scanner", line: "Check a settlement CSV", icon: ScanLine },
    {
      href: "/calculator",
      name: "ROI calculator",
      line: "Estimate your opportunity",
      icon: Calculator,
    },
    { href: "/help", name: "Help centre", line: "Guides and FAQs", icon: BookOpen },
    { href: "/trust", name: "Trust centre", line: "Access and data handling", icon: ShieldCheck },
    { href: "/status", name: "System status", line: "Check connectivity", icon: Activity },
    { href: "/contact", name: "Contact us", line: "Talk to our team", icon: Mail },
  ],
};
export default function Navbar() {
  const [open, pick] = useState(""),
    [mobile, toggle] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        pick("");
        toggle(false);
      }
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, []);
  return (
    <header
      ref={ref}
      className="siteHead"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          ref.current
            ?.querySelector<HTMLButtonElement>(
              open ? 'button[aria-expanded="true"].drop' : "button.burger",
            )
            ?.focus();
          if (open) pick("");
          else toggle(false);
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) pick("");
      }}
    >
      <div className="wrap navBar">
        <Link href="/" aria-label="PulseShelf home">
          <Logo theme="light" size={34} />
        </Link>
        <nav
          aria-label="Main"
          className={mobile ? "links active" : "links"}
          onClick={(e) => {
            if ((e.target as Element).closest("a")) {
              pick("");
              toggle(false);
            }
          }}
        >
          {["Product", "Solutions", "Integrations", "Pricing", "Resources"].map((k) => {
            const rows = groups[k as keyof typeof groups];
            return rows ? (
              <div key={k}>
                <button
                  className="drop"
                  aria-expanded={open === k}
                  onClick={() => pick(open === k ? "" : k)}
                >
                  {k}
                  <ChevronDown size={14} />
                </button>
                {open === k && (
                  <div className="mega">
                    {rows.map((x) => (
                      <Link href={x.href} key={x.href}>
                        <x.icon size={19} />
                        <span>
                          {x.name}
                          <small>{x.line}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link key={k} href={"/" + k.toLowerCase()}>
                {k}
              </Link>
            );
          })}
          <Link href="/login" className="mobOnly">
            Log in
          </Link>
        </nav>
        <div className="navEnd">
          <Link className="login" href="/login">
            Log in
          </Link>
          <Link className="psBtn solid" href="/signup">
            Start free pilot
            <ArrowUpRight size={16} />
          </Link>
          <button
            className="burger"
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            onClick={() => toggle(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
