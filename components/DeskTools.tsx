"use client";
import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronRight, Rows3, StretchVertical, X } from "lucide-react";

const modules: Record<string, [string, string, string, string]> = {
  dashboard:["Growth","Growth dashboard","Start with a product and location. Check report dates and review the highest priority gaps before changing inventory or ad spend.","growth/search-rank"],
  "growth/search-rank":["Growth","Search rank","Track a keyword and upload observed search results. Include other brands to measure your share of the observed shelf.","growth/pricing"],
  "growth/pricing":["Growth","Competitor prices","Match comparable packs and check promotion dates before responding to price differences.","growth/ads"],
  "growth/ads":["Growth","Advertising","Upload campaign reports, review recommendations, then apply approved changes in the marketplace console.","dashboard"],
  "financial-overview": [
    "Finance",
    "Financial overview",
    "Review open claims and the nearest recorded deadlines. Pick a channel to narrow the queue. The date filter applies to claims across this tab.",
    "reconciliation",
  ],
  portfolio: [
    "Overview",
    "Client portfolio",
    "Compare client balances and switch into the right brand before reviewing its records.",
    "enterprise",
  ],
  reconciliation: [
    "Revenue",
    "Reconciliation",
    "Match the PO and SKU, check expected and actual payouts, then inspect references before updating a case.",
    "claims",
  ],
  "reconciliation/investigate": [
    "Revenue",
    "Investigation",
    "Read the source timeline and check the agreement and goods receipt before deciding how to handle a deduction.",
    "reconciliation",
  ],
  claims: [
    "Revenue",
    "Claims desk",
    "Select a case, check required documents and assign an owner. Verify the recorded deadline before submission.",
    "reconciliation",
  ],
  actions: [
    "Revenue",
    "Action centre",
    "Review the source and calculation before assigning a task. Messages and claim drafts need a second approver.",
    "claims",
  ],
  finance: [
    "Finance",
    "Finance desk",
    "Review invoice balances and allocation references against the bank UTR before recording payments.",
    "tax",
  ],
  tax: [
    "Finance",
    "Tax records",
    "Select the period and check imported tax records against source entries before exporting.",
    "finance",
  ],
  profitability: [
    "Finance",
    "Margin & ads",
    "Choose a product and check cost coverage before interpreting contribution or changing scenario assumptions.",
    "margins",
  ],
  margins: [
    "Finance",
    "Profit intelligence",
    "Check the reporting month and resolve missing costs before comparing SKU contributions.",
    "profitability",
  ],
  market: [
    "Operations",
    "Market intelligence",
    "Review the source, store and observation period. Missing observations may limit a comparison.",
    "supply",
  ],
  stockouts: [
    "Operations",
    "Supply & QC",
    "Check batch availability, expiry and receiving requirements before preparing a dispatch.",
    "supply",
  ],
  supply: [
    "Operations",
    "Supply desk",
    "Review batch quantities, the dispatch date and shelf life. Use replenishment forecasts as planning estimates.",
    "skus",
  ],
  skus: [
    "Operations",
    "SKU master",
    "Link each internal SKU to its marketplace identifier and verify the supply model before importing orders.",
    "imports",
  ],
  imports: [
    "Workspace",
    "Imports",
    "Choose a channel and file type, then use the matching template. Review rejected rows and check import history before retrying.",
    "skus",
  ],
  settings: [
    "Workspace",
    "Settings",
    "Manage workspace access and configuration. Check the active organization before changing users or connections.",
    "enterprise",
  ],
  enterprise: [
    "Workspace",
    "Control room",
    "Follow the guided setup, configure two-factor authentication and save frequently used report filters.",
    "settings",
  ],
};
export default function DeskTools({ role }: { role: string }) {
  const path = usePathname().slice(1),
    [density, set] = useState(false),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    set(localStorage.getItem("ps:compact") === "1");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dense", density);
    return () => document.documentElement.classList.remove("dense");
  }, [density]);
  const item = modules[path];
  if (!item) return null;
  const [section, title, help, next] = item,
    related = modules[next];
  return (
    <div className="deskTools">
      <span>{section}</span>
      <ChevronRight size={13} />
      <strong>{title}</strong>
      <button
        onClick={() => {
          localStorage.setItem("ps:compact", density ? "0" : "1");
          set(!density);
        }}
        aria-pressed={density}
        title="Adjust table row spacing"
      >
        {density ? <StretchVertical size={15} /> : <Rows3 size={15} />}
        <span>{density ? "Comfortable rows" : "Compact rows"}</span>
      </button>
      <button onClick={() => dialog.current?.showModal()}>
        <BookOpen size={15} />
        Guide
      </button>
      <dialog
        ref={dialog}
        aria-label={title + " guide"}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <form method="dialog">
            <button aria-label="Close guide">
              <X size={18} />
            </button>
          </form>
          <small>WORKSPACE GUIDE</small>
          <h2>{title}</h2>
          <p>{help}</p>
          {(["founder", "ca"].includes(role) ||
            !["supply", "finance", "claims", "margins", "actions", "tax", "market"].includes(
              next,
            )) && (
            <Link href={"/" + next}>
              {related[1]}
              <ArrowUpRight size={16} />
            </Link>
          )}
          <Link href="/help">
            Help centre <ArrowUpRight size={16} />
          </Link>
          <p>Press Ctrl K or ⌘ K to find a workspace tool.</p>
        </div>
      </dialog>
    </div>
  );
}
