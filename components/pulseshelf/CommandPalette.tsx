"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Boxes,
  Building2,
  CornerDownLeft,
  FileSpreadsheet,
  GitCompareArrows,
  LayoutDashboard,
  Moon,
  PackageCheck,
  Scale,
  Search,
  Settings,
  Sun,
  Tag,
  TrendingUp,
  X,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: "Navigate" | "Quick Actions";
  href?: string;
  onRun?: () => void;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

export function CommandPalette({role,
  open,
  onClose,
  darkMode,
  onToggleDark,
}: {
  role:string;open: boolean;
  onClose: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "dashboard",
        label: "Growth dashboard",
        hint: "/dashboard · Availability, growth priorities and setup",
        group: "Navigate",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "growth-search-rank",
        label: "Share of Shelf & Search Rank Intelligence",
        hint: "/growth/search-rank · Organic vs Sponsored Rank, Top-10 SoS & Rank Drops",
        group: "Navigate",
        href: "/growth/search-rank",
        icon: TrendingUp,
      },
      {
        id: "growth-pricing",
        label: "Competitor Price & Discount Monitor",
        hint: "/growth/pricing · Per-100g/ml Parity, Undercuts & City Dispersion",
        group: "Navigate",
        href: "/growth/pricing",
        icon: Tag,
      },
      ...(["founder","ca","ops"].includes(role)?[{id:"growth-collection",label:"Data collection",hint:"Marketplace schedules, freshness and coverage",href:"/growth/collection",group:"Navigate" as const,icon:TrendingUp}]:[]),
      {id:"growth-ads",label:"Advertising & ROAS",hint:"Campaigns, recommendations and fees",href:"/growth/ads",group:"Navigate",icon:TrendingUp},
      {id:"financial-overview",label:"Financial overview",hint:"Settlements and recovery",href:"/financial-overview",group:"Navigate",icon:LayoutDashboard},
      ...[["enterprise","Control room","Security and support"],["claims","Claims desk","Evidence and disputes"],["help","Help centre","Guides and onboarding"],["finance","Finance desk","Invoices and receivables"],["margins","Profit intelligence","Contribution and costs"],["actions","Action centre","Copilot and approvals"],["market","Market intelligence","Stores and campaigns"],["supply","Supply desk","Stock and batches"]].filter(([key])=>["founder","ca"].includes(role)||["enterprise","help"].includes(key)||role==="ops"&&["claims","supply"].includes(key)).map(([id,label,hint])=>({id,label,hint,group:"Navigate" as const,href:"/"+id,icon:LayoutDashboard})),
      {
        id: "reconciliation",
        label: "3-Way Reconciliation, Bank UTRs & CN Lifecycle",
        hint: "/reconciliation · Claims OS, Proof ZIP & HDFC/ICICI Matcher",
        group: "Navigate",
        href: "/reconciliation",
        icon: GitCompareArrows,
      },
      {
        id: "imports",
        label: "Imports, R2 Vault & Gmail/Outlook Auto-Pull",
        hint: "/imports · Upload CSV/XLSX/PDF or Sample Templates",
        group: "Navigate",
        href: "/imports",
        icon: FileSpreadsheet,
      },
      {
        id: "profitability",
        label: "True SKU P&L, Breakeven ACOS & Ad-Pause Guardrails",
        hint: "/profitability · Margin Waterfall, Rate Drift & What-If Sim",
        group: "Navigate",
        href: "/profitability",
        icon: BarChart3,
      },
      {
        id: "stockouts",
        label: "Shelf-Life Gatekeeper, Dock QC, ASN PDF & PIN Radar",
        hint: "/stockouts · FEFO Lots, DRR Pick-Lists & OOS Telemetry",
        group: "Navigate",
        href: "/stockouts",
        icon: PackageCheck,
      },
      {
        id: "tax",
        label: "GST & Form 26AS Statutory Matcher",
        hint: "/tax · GSTR-2B ITC, GSTR-8 Sec 52 TCS & Working Paper",
        group: "Navigate",
        href: "/tax",
        icon: Scale,
      },
      {
        id: "skus",
        label: "SKU & Supply Master (EAN / FSSAI / COGS)",
        hint: "/skus · Outright & SOR Catalog",
        group: "Navigate",
        href: "/skus",
        icon: Boxes,
      },
      {
        id: "portfolio",
        label: "Portfolio",
        hint: "/portfolio · Consolidated Agency & CFO Cockpit",
        group: "Navigate",
        href: "/portfolio",
        icon: Building2,
      },
      {
        id: "settings",
        label: "RBAC, Rate Cards, ERP Connectors & Billing",
        hint: "/settings · Zoho Books, TallyPrime, Audit Explorer",
        group: "Navigate",
        href: "/settings",
        icon: Settings,
      },
      {
        id: "toggle-theme",
        label: darkMode
          ? "Switch to light mode"
          : "Switch to dark mode",
        hint: "Toggle workspace surface theme",
        group: "Quick Actions",
        onRun: onToggleDark,
        icon: darkMode ? Sun : Moon,
      },
    ],
    [darkMode, onToggleDark,role]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allowed = items.filter(item => item.href !== "/tax" || ["founder", "ca"].includes(role));
    if (!q) return allowed;
    return allowed.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.hint.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [items, query, role]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        const item = filtered[activeIdx];
        onClose();
        setQuery("");
        if (item.href) router.push(item.href);
        else if (item.onRun) item.onRun();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIdx, onClose, router]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[#0B0F14]/55 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Search"
    >
      <div
        className="animate-dropdown-in w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0B0F14] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            autoFocus aria-label="Search pages and actions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages and actions"
            className="w-full bg-transparent text-sm text-[#0B0F14] outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose} aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0B0F14]"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              No matching commands or pages.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onClose();
                    setQuery("");
                    if (item.href) router.push(item.href);
                    else if (item.onRun) item.onRun();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    isSelected
                      ? "bg-emerald-50 text-[#047857]"
                      : "text-[#0B0F14] hover:bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-[#047857] text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{item.label}</p>
                      <p className="truncate text-[11px] text-slate-500">{item.hint}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <CornerDownLeft size={13} className="shrink-0 text-[#047857]" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 font-mono text-[10px] text-slate-400">
          <span>↑↓ Navigate · ↵ Select · Esc Close</span>
          <span>PulseShelf ⌘K</span>
        </div>
      </div>
    </div>
  );
}
