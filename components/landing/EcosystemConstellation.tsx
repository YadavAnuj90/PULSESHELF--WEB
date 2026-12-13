"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  Banknote,
  BookOpen,
  Calculator,
  Database,
  FileCheck2,
  FileMinus2,
  FileSpreadsheet,
  FileText,
  Hash,
  Inbox,
  Landmark,
  Mail,
  MessageCircle,
  Receipt,
  Sheet,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import Logo from "../Logo";
import VisualHeading from "./VisualHeading";
import styles from "./visuals.module.css";

// Coordinates are percentages of the same canvas used for the connector.
const integrations = [
  ["Excel", "Imports SKU masters and stock counts", Sheet, "#15803d", 19, 20],
  ["TallyPrime", "Exports balanced XML vouchers", Calculator, "#0369a1", 31, 12],
  ["Blinkit", "Syncs POs, GRNs, RTV notes and dark-store stock", "blinkit", "#166534", 44, 9],
  ["Zepto", "Imports hub receipts and settlement reports", "zepto", "#7e22ce", 56, 10],
  ["Zoho Books", "Posts reconciled journal entries", BookOpen, "#2563eb", 69, 13],
  ["Email", "Auto-forwards invoices and debit notes", Mail, "#dc2626", 81, 19],
  ["GSTN", "Matches GSTR-2B input tax credits", Landmark, "#1d4ed8", 10, 34],
  ["Swiggy Instamart", "Checks deductions against delivery proof", "instamart", "#ea580c", 27, 33],
  ["Flipkart Minutes", "Maps FSNs to SKUs and claims", "Minutes", "#1d4ed8", 73, 33],
  ["TRACES", "Checks TDS against Form 26AS", ShieldCheck, "#047857", 90, 34],
  ["HDFC Bank", "Matches bank feed UTRs to settlements", "HDFC", "#1e40af", 5, 52],
  ["PDF debit notes", "Extracts RTV amounts and note IDs", FileMinus2, "#be123c", 18, 51],
  ["NIC e-Invoicing", "Verifies invoice reference numbers", FileCheck2, "#0891b2", 82, 50],
  ["ICICI Bank", "Links deposits to settlement batches", "ICICI", "#b45309", 95, 51],
  ["CSV", "Imports channel payout files", FileSpreadsheet, "#047857", 11, 69],
  ["WhatsApp", "Sends stockout and expiry alerts", MessageCircle, "#16a34a", 27, 71],
  ["Slack", "Routes exceptions to finance teams", Hash, "#6b2179", 73, 70],
  ["Axis Bank", "Reconciles incoming bank transfers", Banknote, "#9d174d", 89, 69],
  ["Webhooks", "Receives new document events", Webhook, "#475569", 19, 82],
  ["GSTN GSTR-8", "Checks channel TCS collections", Receipt, "#0369a1", 31, 88],
  ["PO inbox", "Collects incoming purchase orders", Inbox, "#d97706", 44, 91],
  ["GRN files", "Compares received and dispatched units", FileText, "#0f766e", 56, 90],
  ["R2 Vault", "Stores source documents and proofs", Database, "#d97706", 69, 87],
  ["ZIP exports", "Bundles evidence for claims", Archive, "#475569", 81, 82],
] as const;

function compactPosition(index: number) {
  return [9 + (index % 6) * 16.4, [10, 27, 73, 90][Math.floor(index / 6)]];
}

function connector(x: number, y: number) {
  return `M50 50 C50 ${y}, ${(50 + x) / 2} 50, ${x} ${y}`;
}

export default function EcosystemConstellation() {
  const [active, setActive] = useState(2);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [name, sync, , , x, y] = integrations[active];
  const [mx, my] = compactPosition(active);

  useEffect(() => {
    if (hovered || focused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!reduced.matches && !document.hidden) setActive((i) => (i + 1) % integrations.length);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [hovered, focused]);

  return (
    <section id="ecosystem" className="overflow-hidden bg-white py-16 md:py-20">
      <VisualHeading label="Integrations" title="Connect your" accent="existing tools.">
        Bring orders, warehouse records, tax filings and bank feeds together. Select a source to see what
        syncs.
      </VisualHeading>
      <div className={styles.cloud}>
        <svg
          aria-hidden
          className="absolute inset-0 size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path className="hidden md:block" d={connector(x, y)} vectorEffect="non-scaling-stroke" />
          <path className="md:hidden" d={connector(mx, my)} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className={styles.tiles}>
          {integrations.map(([title, detail, Icon, color, left, top], i) => {
            const [smallX, smallY] = compactPosition(i);
            return (
              <button
                key={title}
                type="button"
                aria-label={title + ". " + detail}
                aria-pressed={active === i}
                className={styles.tile}
                style={
                  {
                    color,
                    left: left + "%",
                    top: top + "%",
                    "--mx": smallX + "%",
                    "--my": smallY + "%",
                  } as React.CSSProperties
                }
                onMouseEnter={() => {
                  setHovered(true);
                  setActive(i);
                }}
                onMouseLeave={() => setHovered(false)}
                onFocus={() => {
                  setFocused(true);
                  setActive(i);
                }}
                onBlur={() => setFocused(false)}
                onClick={() => setActive(i)}
              >
                {typeof Icon === "string" ? <span>{Icon}</span> : <Icon size={25} strokeWidth={1.8} />}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="flex rounded-2xl bg-white p-3 shadow-sm md:[&_span]:text-3xl">
            <Logo theme="light" size={40} />
          </div>
          <p className="max-w-[94%] rounded-full border border-emerald-100 bg-white px-4 py-2 text-center text-xs font-medium text-slate-600 shadow-sm md:max-w-[48%]">
            <strong className="text-emerald-700">{name} → </strong>
            {sync}
          </p>
        </div>
      </div>
    </section>
  );
}
