"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Command,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  GitCompareArrows,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  TrendingUp,
  X,
} from "lucide-react";
import { apiFetch, clearToken, saveToken } from "@/lib/api";
import { dispatchTabChange } from "@/lib/use-tab-sync";
import { CommandPalette } from "./pulseshelf/CommandPalette";
import Logo from "./Logo";
import DeskTools from "./DeskTools"
import {Files,Landmark,ListChecks,ChartSpline,SlidersHorizontal,Warehouse,MapPin} from "lucide-react"

export interface ShellOrganization {
  id: string;
  name: string;
  slug: string;
  ingestEmail: string;
  plan: string;
  gstin?: string;
  workspaceMode?: "LIVE" | "SANDBOX";
  cogsHiddenForAgency?: boolean;
  whatsappNumber?: string;
  mondayBriefEnabled?: boolean;
  tallyLedgers?: {
    salesPrefix?: string;
    commissionLedger?: string;
    inputGstLedger?: string;
    adSpendLedger?: string;
    claimsSuspenseLedger?: string;
    sec52TcsLedger?: string;
    tds194OLedger?: string;
    bankClearingLedger?: string;
  };
  toleranceRules?: {
    minClaimInr: number;
    roundingTolerancePct: number;
    autoWriteOffWithinTolerance: boolean;
  };
}

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface NavSubItem {
  label: string;
  tab: string;
  href: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  roles: string[] | null;
  children?: NavSubItem[];
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Growth intelligence",
    items: [
      { href: "/dashboard", label: "Growth dashboard", icon: LayoutDashboard, roles: null },
      { href: "/portfolio", label: "Portfolio", icon: Building2, roles: null },
    ],
  },
  { label:"Availability",items:[
      { href: "/availability", label: "PIN availability", icon: MapPin, roles: ["founder", "ca", "ops"] },
      { href: "/dark-stores", label: "Dark stores", icon: Warehouse, roles: ["founder", "ca", "ops"] },
      { href: "/alerts", label: "Stockout alerts", icon: Bell, roles: ["founder", "ca", "ops"] },
  ]},
  {
    label: "Market & advertising",
    items: [
      { href: "/growth/search-rank", label: "Share of Shelf & Rank", icon: TrendingUp, roles: null },
      { href: "/growth/pricing", label: "Price & Discount Monitor", icon: Tag, roles: null },
      { href: "/growth/collection", label: "Data collection", icon: ListChecks, roles: ["founder","ca","ops"] },
      { href: "/growth/ads", label: "Ads & ROAS", icon: BarChart3, roles: null },
    ],
  },
  {
    label: "Supply & Ops",
    items: [
      { href: "/market", label: "Market intelligence", icon: MapPin, roles: ["founder", "ca"] },
      { href: "/planning", label: "Inventory planning", icon: Warehouse, roles: ["founder", "ca", "ops"] },
      { href: "/replenishment", label: "Auto replenishment", icon: ChartSpline, roles: ["founder", "ca", "ops"] },
      { href: "/oms", label: "Enterprise OMS", icon: Boxes, roles: ["founder", "ca", "ops"] },
      { href: "/wms", label: "Warehouse WMS", icon: Warehouse, roles: ["founder", "ca", "ops"] },
      { href: "/operations", label: "Orders & availability", icon: Boxes, roles: ["founder", "ca", "ops"] },
      { href: "/supply", label: "Supply desk", icon: Warehouse, roles: ["founder", "ca", "ops"] },
      { href: "/skus", label: "SKU Master", icon: Boxes, roles: null },
      {
        href: "/stockouts",
        label: "Supply & QC",
        icon: PackageCheck,
        roles: null,
        children: [
          { label: "PO & Shelf-Life Gate", tab: "allocator", href: "/stockouts?tab=allocator" },
          { label: "Batch Registry", tab: "batches", href: "/stockouts?tab=batches" },
          { label: "Ad-Waste Radar", tab: "radar", href: "/stockouts?tab=radar" },
          { label: "DRR Pick-Lists", tab: "replenish", href: "/stockouts?tab=replenish" },
          { label: "Dock QC Check", tab: "dockqc", href: "/stockouts?tab=dockqc" },
          { label: "Pin-Code Radar", tab: "pincodes", href: "/stockouts?tab=pincodes" },
        ],
      },
    ],
  },
  {
    label: "Revenue assurance",
    items: [
      {
        href: "/reconciliation",
        label: "Reconciliation",
        icon: GitCompareArrows,
        roles: null,
        children: [
          { label: "Exception ledger", tab: "claims", href: "/reconciliation?tab=claims" },
          { label: "Bank UTR Match", tab: "bank-utr", href: "/reconciliation?tab=bank-utr" },
          { label: "CN Reversals", tab: "cn-lifecycle", href: "/reconciliation?tab=cn-lifecycle" },
        ],
      },
      { href: "/claims",label:"Claims desk",icon:Files,roles:["founder","ca","ops"] },
      { href: "/actions", label: "Action centre", icon: ListChecks, roles: ["founder", "ca"] },
    ],
  },
  {label:"Finance",items:[
      {
        href: "/intelligence",
        label: "Finance AI",
        icon: Sparkles,
        roles: null,
        children: [
          { label: "AI Finance Copilot", tab: "copilot", href: "/intelligence?tab=copilot" },
          { label: "Predictive Radar", tab: "predictive", href: "/intelligence?tab=predictive" },
          { label: "Agreement AI", tab: "agreements", href: "/intelligence?tab=agreements" },
          { label: "Automation & Accuracy", tab: "automation", href: "/intelligence?tab=automation" },
        ],
      },
      { href: "/financial-overview", label: "Financial overview", icon: Landmark, roles: null },
      {
        href: "/profitability",
        label: "Margin & Ads",
        icon: BarChart3,
        roles: null,
        children: [
          { label: "SKU P&L Waterfall", tab: "pnl", href: "/profitability?tab=pnl" },
          { label: "Rate-Card Drift", tab: "drift", href: "/profitability?tab=drift" },
          { label: "What-If Simulator", tab: "whatif", href: "/profitability?tab=whatif" },
          { label: "Promo Co-Op ROI", tab: "promos", href: "/profitability?tab=promos" },
          { label: "Ad-Pause Rules", tab: "adguard", href: "/profitability?tab=adguard" },
        ],
      },
      { href: "/margins", label: "Profit intelligence", icon: ChartSpline, roles: ["founder", "ca"] },
      { href: "/finance", label: "Finance desk", icon: Landmark, roles: ["founder", "ca"] },
      { href: "/tax", label: "GST & 26AS Tax", icon: Scale, roles: ["founder", "ca"] },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/imports", label: "Imports & Vault", icon: FileSpreadsheet, roles: null },
      { href:"/revenue",label:"Revenue assurance",icon:ListChecks,roles:["founder","ca"] },
      { href:"/success",label:"Customer success",icon:ListChecks,roles:["founder","ca"] },
      { href:"/commerce",label:"India commerce",icon:ListChecks,roles:["founder","ca"] },
      { href:"/benchmarks",label:"Benchmarks",icon:ListChecks,roles:["founder","ca"] },
      { href: "/platform",label:"Enterprise hub",icon:SlidersHorizontal,roles:["founder","ca"] },
      { href: "/enterprise",label:"Control room",icon:SlidersHorizontal,roles:null },
      {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        roles: null,
        children: [
          { label: "Team & RBAC", tab: "team", href: "/settings?tab=team" },
          { label: "Rate Cards & GSTIN", tab: "ratecards", href: "/settings?tab=ratecards" },
          { label: "Marketplace & ERP Sync", tab: "connectors", href: "/settings?tab=connectors" },
          { label: "Alerts & Briefs", tab: "alerts", href: "/settings?tab=alerts" },
          { label: "Billing & GST", tab: "billing", href: "/settings?tab=billing" },
          { label: "Audit Trail", tab: "audit", href: "/settings?tab=audit" },
        ],
      },
    ],
  },
];

export interface ShellBillingAccess {
  end: string;
  status: string;
  days: number;
  graceDays?: number;
  graceEndsAt?: string | null;
  graceDaysLeft?: number;
  writable: boolean;
  plan: string;
}

export default function AppShell({
  title,
  subtitle,
  actions,
  user,
  activeOrganization,
  organizations,
  billing,
  onSwitchOrganization,
  onWorkspaceCreated,
  children,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  user: ShellUser;
  activeOrganization: ShellOrganization;
  organizations: ShellOrganization[];
  billing?: ShellBillingAccess | null;
  onSwitchOrganization: (orgId: string) => Promise<void> | void;
  onWorkspaceCreated?: () => Promise<void> | void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const routeRoles = pathname === "/reconciliation/investigate"
    ? ["founder", "ca", "ops"]
    : NAV_GROUPS.flatMap(group => group.items).find(item => item.href === pathname)?.roles;
  const liveOnly = activeOrganization.workspaceMode === "SANDBOX" && [
    "/growth/collection", "/actions", "/finance", "/margins", "/market", "/planning", "/replenishment", "/supply", "/operations", "/availability", "/dark-stores", "/alerts", "/oms", "/wms",
    "/revenue", "/commerce", "/success",
  ].includes(pathname);
  const restricted =
    routeRoles && !routeRoles.includes(user.role);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrand, setNewBrand] = useState("");
  const [workspaceError, setWorkspaceError] = useState("");
  const [creating, setCreating] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [desktopCollapsed, setCollapsed] = useState(false);
  const collapsed = desktopCollapsed && !mobileOpen;
  const [cmdOpen, setCmdOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [openModule, setOpenModule] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<string>("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const activeSectionLabel =
    NAV_GROUPS.find((group) =>
      group.items.some((item) => pathname === item.href || pathname.startsWith(item.href + "/")),
    )?.label ?? "Workspace";
  const rawPlanKey = (billing?.plan || activeOrganization.plan || "pilot").toLowerCase();
  const currentPlanLabel =
    rawPlanKey === "pilot" ? "TRIAL" : rawPlanKey.toUpperCase();

  useEffect(() => {
    setOpenModule(pathname);
    setMobileOpen(false);
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      setActiveSubTab((p.get("tab") ?? "").toLowerCase());
    }
  }, [pathname]);

  function toggleModuleDropdown(href: string) {
    setOpenModule((prev) => (prev === href ? null : href));
  }

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedCol = localStorage.getItem("ps_sidebar_collapsed") === "true";
      setCollapsed(savedCol);
      const savedDark = localStorage.getItem("ps_theme") === "dark";
      setDarkMode(savedDark);
      document.documentElement.classList.toggle("dark", savedDark);
      return () => document.documentElement.classList.remove("dark");
    } catch {
      // ignore
    }
  }, []);

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("ps_theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("ps_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node;
      if (switcherRef.current && !switcherRef.current.contains(target)) {
        setSwitcherOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (alertsRef.current && !alertsRef.current.contains(target)) {
        setAlertsOpen(false);
      }
    }
    function handleKeydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSwitcherOpen(false);
        setMobileOpen(false);
        setProfileOpen(false);
        setAlertsOpen(false);
        if (!loggingOut) setShowLogoutConfirm(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeydown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeydown);
    };
  }, [loggingOut]);

  function getMonogram(label: string) {
    const parts = label.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return label.trim().slice(0, 2).toUpperCase() || "PS";
  }

  const filteredOrganizations = brandSearch.trim()
    ? organizations.filter((org) => org.name.toLowerCase().includes(brandSearch.trim().toLowerCase()))
    : organizations;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      clearToken();
      setShowLogoutConfirm(false);
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    if (newBrand.trim().length < 2) return;
    setWorkspaceError("");
    setCreating(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>("/api/workspace/organizations", {
        method: "POST",
        body: JSON.stringify({ name: newBrand.trim() }),
      });
      saveToken(res.token);
      setNewBrand("");
      setShowAddBrand(false);
      if (onWorkspaceCreated) await onWorkspaceCreated();
      else router.refresh();
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Could not create the workspace.");
    } finally {
      setCreating(false);
    }
  }

  const sidebarContent = (
    <div className="workspace-sidebar flex h-full flex-col px-3 py-5 text-white">
      <div className="shrink-0 space-y-4">
        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between px-1.5"}`}>
          {!collapsed && (
            <Link href="/" aria-label="PulseShelf home">
              <Logo size={30} />
            </Link>
          )}
          <button
            type="button"
            aria-label="Close menu"
            className="p-2 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg border border-white/15 bg-white/[0.06] p-1.5 text-zinc-300 transition hover:bg-white/[0.12] hover:text-white lg:inline-flex"
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        {/* Custom Popover Multi-Brand Switcher */}
        {!collapsed && (
          <div ref={switcherRef} className="relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={switcherOpen}
              className={`w-full rounded-xl border p-2.5 text-left backdrop-blur-sm transition ${
                switcherOpen
                  ? "border-[#059669]/70 bg-white/[0.11] shadow-lg shadow-black/20"
                  : "border-white/15 bg-white/[0.06] hover:border-white/30 hover:bg-white/[0.09]"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-300/65">
                <span>Workspaces · {organizations.length}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                    activeOrganization.workspaceMode === "SANDBOX"
                      ? "bg-amber-400/20 text-amber-300"
                      : "bg-[#10B981]/25 text-[#34D399]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      activeOrganization.workspaceMode === "SANDBOX" ? "bg-amber-300" : "bg-[#34D399]"
                    }`}
                  />
                  {activeOrganization.workspaceMode === "SANDBOX" ? "SANDBOX" : "LIVE"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#047857] to-[#059669] font-mono text-[10px] font-bold text-white shadow-xs">
                    {getMonogram(activeOrganization.name)}
                  </span>
                  <span className="truncate text-xs font-semibold text-white">{activeOrganization.name}</span>
                </div>
                <ChevronsUpDown
                  size={13}
                  className={`shrink-0 text-zinc-300/60 transition-transform ${switcherOpen ? "rotate-180 text-white" : ""}`}
                />
              </div>
            </button>

            {switcherOpen && (
              <div
                role="listbox"
                aria-label="Brand workspaces"
                className="animate-dropdown-in absolute left-0 right-0 top-full z-[60] mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0B0F14] shadow-2xl"
              >
                {organizations.length > 3 && (
                  <div className="border-b border-slate-100 p-2">
                    <div className="relative">
                      <Search
                        size={12}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={brandSearch}
                        onChange={(e) => setBrandSearch(e.target.value)}
                        placeholder="Filter brands..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-7 pr-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div className="max-h-56 space-y-0.5 overflow-y-auto p-1.5">
                  {filteredOrganizations.map((org) => {
                    const isActive = org.id === activeOrganization.id;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => {
                          setSwitcherOpen(false);
                          setBrandSearch("");
                          if (!isActive) {
                            setWorkspaceError("");
                            Promise.resolve(onSwitchOrganization(org.id)).catch((err) =>
                              setWorkspaceError(err instanceof Error ? err.message : "Could not switch workspaces."),
                            );
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                          isActive
                            ? "bg-emerald-50 font-semibold text-[#047857]"
                            : "text-[#0B0F14] hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold ${
                              isActive ? "bg-[#059669] text-white" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {getMonogram(org.name)}
                          </span>
                          <span className="truncate">{org.name}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              org.workspaceMode === "SANDBOX"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-[#047857]"
                            }`}
                          >
                            {org.workspaceMode === "SANDBOX" ? "SBX" : "LIVE"}
                          </span>
                          {isActive && <Check size={13} className="text-[#059669]" />}
                        </div>
                      </button>
                    );
                  })}
                  {filteredOrganizations.length === 0 && (
                    <p className="px-3 py-3 text-center text-[11px] text-slate-400">
                      No matching brand workspaces.
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 bg-slate-50/70 p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      setShowAddBrand(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#047857] transition hover:bg-emerald-50"
                  >
                    <Plus size={13} /> Add New Brand Workspace
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5" aria-label="Workspace navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(user.role),
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-100/60">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(item.href+"/");
                  const hasChildren = Boolean(item.children && item.children.length > 0);
                  const isExpanded = openModule === item.href;

                  if (hasChildren && !collapsed) {
                    return (
                      <li key={item.href}>
                        <button
                          type="button"
                          onClick={() => toggleModuleDropdown(item.href)}
                          aria-expanded={isExpanded}
                          className={`relative flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition ${
                            active
                              ? "bg-emerald-200 text-emerald-950 font-semibold"
                              : "text-emerald-50/80 hover:bg-white/[0.07] hover:text-white"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              size={16}
                              className={
                                active ? "shrink-0 text-emerald-900" : "shrink-0 text-emerald-100/65"
                              }
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <ChevronDown
                            size={14}
                            className={`shrink-0 transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-current" : "text-zinc-400"
                            }`}
                          />
                        </button>

                        {isExpanded && item.children && (
                          <ul className="mt-1 ml-3.5 space-y-0.5 border-l border-white/12 pl-2.5">
                            {item.children.filter(sub => {
                              if (["billing", "audit", "drift"].includes(sub.tab)) return ["founder", "ca"].includes(user.role);
                              return sub.tab !== "connectors" || user.role !== "agency";
                            }).map((sub, idx) => {
                              const subActive =
                                active && (activeSubTab === sub.tab || (!activeSubTab && idx === 0));
                              return (
                                <li key={sub.tab}>
                                  <Link
                                    href={sub.href}
                                    aria-current={subActive ? "page" : undefined}
                                    prefetch={true}
                                    onClick={() => {
                                      setActiveSubTab(sub.tab);
                                      dispatchTabChange(item.href, sub.tab);
                                      setMobileOpen(false);
                                    }}
                                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                                      subActive
                                        ? "bg-white/[0.1] font-semibold text-[#34D399]"
                                        : "text-zinc-300/70 hover:bg-white/[0.05] hover:text-white"
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                        subActive ? "bg-[#34D399]" : "bg-zinc-500"
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={true}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`relative flex items-center ${
                          collapsed ? "justify-center px-2 py-2.5" : "gap-2.5 px-2.5 py-2"
                        } rounded-xl text-[13px] font-medium transition ${
                          active
                            ? "bg-emerald-200 text-emerald-950 font-semibold"
                            : "text-emerald-50/80 hover:bg-white/[0.07] hover:text-white"
                        }`}
                      >
                        <Icon size={16} className={active ? "text-emerald-900" : "text-emerald-100/65"} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Bottom Ingest Email + User Card */}
      <div className="mt-3 shrink-0 space-y-3 border-t border-white/10 pt-3.5">
        {!collapsed && (
          <div className="rounded-xl border border-white/12 bg-white/[0.05] p-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300/55">
              Import inbox
            </p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeOrganization.ingestEmail);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="mt-1 flex w-full items-center justify-between gap-2 text-left font-mono text-[11px] text-[#34D399] hover:opacity-90"
            >
              <span className="truncate">{activeOrganization.ingestEmail}</span>
              {copied ? <Check size={12} className="shrink-0" /> : <Copy size={12} className="shrink-0" />}
            </button>
          </div>
        )}

        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between gap-2 px-1"}`}>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <span title={user.name} className="truncate text-xs font-semibold text-white">
                  {user.name}
                </span>
                <span className="rounded bg-[#059669]/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-200">
                  {user.role}
                </span>
              </div>
              <p className="truncate text-[11px] text-zinc-300/55">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            title="Log out"
            aria-label="Log out"
            className="rounded-lg border border-white/15 bg-white/[0.04] p-2 text-zinc-200/70 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="workspace-mesh flex min-h-screen text-[#0B0F14]"><a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[90] focus:bg-white focus:p-3">Skip to workspace</a>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Dismiss menu"
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-dvh w-64 shrink-0 transition-[width] lg:sticky lg:top-0 lg:z-40 lg:block ${mobileOpen ? "block" : "hidden"} ${collapsed ? "lg:w-16" : "lg:w-[240px]"}`}
      >
        {sidebarContent}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_2px_rgba(11,15,20,0.03),0_4px_16px_-6px_rgba(11,15,20,0.05)] backdrop-blur-xl">
          <div className="h-[2px] w-full bg-gradient-to-r from-[#062119] via-[#059669] to-transparent opacity-80" aria-hidden="true" />
          <div className="mx-auto flex min-h-[64px] max-w-[1480px] items-center justify-between gap-3 px-3 py-2 sm:px-6 sm:py-2.5 xl:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B0F14] shadow-xs transition hover:border-slate-300 lg:hidden"
              >
                <Menu size={17} />
              </button>
              <div className="min-w-0">
                <div className="hidden items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 sm:flex">
                  <span className="truncate max-w-[160px] text-slate-500">{activeOrganization.name}</span>
                  <span className="text-slate-300">›</span>
                  <span className="text-emerald-700/80">{activeSectionLabel}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <h1 className="font-display truncate text-[16px] font-bold tracking-[-0.02em] text-[#0B0F14] sm:text-[18px]">
                    {title ?? activeOrganization.name}
                  </h1>
                  <span
                    title={
                      activeOrganization.workspaceMode === "SANDBOX"
                        ? "Workspace environment: Sandbox sample ledger"
                        : "Workspace environment: Live production data"
                    }
                    className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-[2px] font-mono text-[9.5px] font-bold tracking-wider sm:inline-flex ${
                      activeOrganization.workspaceMode === "SANDBOX"
                        ? "border-amber-300/90 bg-amber-50 text-amber-800"
                        : "border-emerald-200/90 bg-emerald-50/90 text-[#047857]"
                    }`}
                  >
                    <span className="relative flex h-1.5 w-1.5">
                      {activeOrganization.workspaceMode !== "SANDBOX" && (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span
                        className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                          activeOrganization.workspaceMode === "SANDBOX"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                      />
                    </span>
                    {activeOrganization.workspaceMode === "SANDBOX" ? "SANDBOX" : "LIVE"}
                  </span>
                  <Link
                    href="/settings?tab=billing"
                    className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-slate-50/80 px-2.5 py-[2px] font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-700 shadow-[0_1px_1px_rgba(11,15,20,0.03)] transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#047857] md:inline-flex"
                    title="Subscription tier — click to view billing & GST invoices"
                  >
                    <span className="font-medium text-slate-400">PLAN ·</span>
                    <span>{currentPlanLabel}</span>
                  </Link>
                </div>
                {subtitle && (
                  <p className="hidden truncate text-[11.5px] text-slate-500 md:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {/* Global ⌘K Command Search Trigger */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="group inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-[#F6F8F9] px-2.5 text-xs text-slate-500 shadow-[inset_0_1px_2px_rgba(11,15,20,0.03)] transition hover:border-emerald-400/70 hover:bg-white hover:text-[#0B0F14] sm:px-3 xl:min-w-[236px]"
                aria-label="Search workspace"
                title="Global Command Search (Ctrl+K / ⌘K)"
              >
                <Search size={13.5} className="shrink-0 text-slate-400 transition group-hover:text-emerald-600" />
                <span className="hidden sm:inline xl:hidden">Search</span>
                <span className="hidden flex-1 text-left text-[12px] text-slate-400 group-hover:text-slate-600 xl:inline">
                  Search POs, SKUs, pages...
                </span>
                <kbd className="hidden items-center gap-0.5 rounded-md border border-slate-200/90 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 shadow-[0_1px_0_rgba(11,15,20,0.06)] sm:inline-flex">
                  <Command size={9} />K
                </kbd>
              </button>

              {/* Quick Import Primary CTA */}
              <Link
                href="/imports"
                className="hidden h-9 items-center gap-1.5 rounded-xl bg-[#0B1714] px-3.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(11,15,20,0.16),inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:bg-[#112620] hover:shadow-[0_4px_12px_-4px_rgba(5,150,105,0.45)] sm:inline-flex"
                title="Upload POs, GRNs, Debit Notes or Payout sheets"
              >
                <Plus size={13.5} className="text-emerald-400" />
                Import
              </Link>

              {actions && <div className="hidden items-center gap-1.5 xl:flex">{actions}</div>}

              <span className="hidden h-5 w-px bg-slate-200/90 sm:block" aria-hidden="true" />

              {/* Unified Utility Capsule: Theme Toggle + Alerts Bell */}
              <div className="flex h-9 items-center gap-0.5 rounded-xl border border-slate-200/90 bg-[#F6F8F9] p-0.5 shadow-[inset_0_1px_1px_rgba(11,15,20,0.02)]">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                  aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                  className="flex h-8 w-8 items-center justify-center rounded-[10px] text-slate-500 transition hover:bg-white hover:text-[#0B0F14] hover:shadow-xs"
                >
                  {darkMode ? <Sun size={15} className="text-amber-500" /> : <Moon size={14.5} />}
                </button>

                {/* Urgent SLA Notification Bell */}
                <div ref={alertsRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAlertsOpen((prev) => !prev)}
                    aria-expanded={alertsOpen}
                    aria-label="Urgent SLA notifications"
                    className={`relative flex h-8 w-8 items-center justify-center rounded-[10px] transition ${
                      alertsOpen
                        ? "bg-white text-[#0B0F14] shadow-xs"
                        : "text-slate-500 hover:bg-white hover:text-[#0B0F14] hover:shadow-xs"
                    }`}
                  >
                    <Bell size={14.5} />
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E11D48] ring-[1.5px] ring-white" />
                    </span>
                  </button>

                  {alertsOpen && (
                    <div className="animate-dropdown-in absolute -right-12 top-full z-50 mt-2.5 w-80 max-w-[90vw] sm:right-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-12px_rgba(11,15,20,0.2)]">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-4 py-2.5">
                        <p className="text-xs font-bold text-[#0B0F14]">SLA &amp; Stockout Alerts</p>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 font-mono text-[9px] font-bold text-rose-700">
                          LIVE
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        <Link
                          href="/reconciliation"
                          onClick={() => setAlertsOpen(false)}
                          className="block px-4 py-3 transition hover:bg-slate-50"
                        >
                          <p className="font-semibold text-[#BE123C]">Expiring Claim Windows (&lt; 24h)</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Review open claims &amp; dispatch Proof ZIP before cutoff.
                          </p>
                        </Link>
                        <Link
                          href="/alerts"
                          onClick={() => setAlertsOpen(false)}
                          className="block px-4 py-3 transition hover:bg-slate-50"
                        >
                          <p className="font-semibold text-amber-700">Stockout Alert Automation</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Predictive 6–72h alerts, SLA incidents &amp; verified restock.
                          </p>
                        </Link>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2">
                        <Link
                          href="/actions"
                          onClick={() => setAlertsOpen(false)}
                          className="text-[11px] font-semibold text-[#047857] hover:underline"
                        >
                          Open Action Centre →
                        </Link>
                        <Link
                          href="/alerts"
                          onClick={() => setAlertsOpen(false)}
                          className="text-[11px] font-semibold text-slate-600 hover:text-[#0B0F14]"
                        >
                          All Alerts
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* User Profile & Quick Actions Dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-label="Account options"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className={`flex h-9 items-center gap-2 rounded-full border pl-1 pr-2 text-left transition sm:pr-2.5 ${
                    profileOpen
                      ? "border-emerald-400/70 bg-emerald-50/50 shadow-[0_2px_8px_-2px_rgba(5,150,105,0.25)]"
                      : "border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(11,15,20,0.04)] hover:border-emerald-300/80 hover:shadow-[0_2px_8px_-2px_rgba(11,15,20,0.08)]"
                  }`}
                >
                  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#061812] via-[#0B2E22] to-[#059669] font-mono text-[10px] font-bold text-white shadow-xs ring-1 ring-black/5">
                    {getMonogram(user.name)}
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  </span>
                  <span className="hidden min-w-0 leading-tight lg:block">
                    <span className="block max-w-28 truncate text-[11.5px] font-semibold text-[#0B0F14]">
                      {user.name}
                    </span>
                    <span className="block font-mono text-[8.5px] font-bold uppercase tracking-[0.08em] text-emerald-700/90">
                      {user.role}
                    </span>
                  </span>

                  <ChevronDown
                    size={13}
                    className={`hidden sm:block text-slate-400 transition-transform duration-150 ${profileOpen ? "rotate-180 text-[#0B0F14]" : ""}`}
                  />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="animate-dropdown-in absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                  >
                    <div className="border-b border-slate-100 bg-gradient-to-br from-[#0B1220] to-[#112233] px-4 py-3.5 text-white">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                          {getMonogram(user.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-bold text-white">{user.name}</p>
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-200">
                              {user.role}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-300">{user.email}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5 text-[10px] font-mono">
                        <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-slate-200 truncate max-w-[160px]">
                          {activeOrganization.name}
                        </span>
                        <span className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-200">
                          {currentPlanLabel}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-0.5 p-1.5">
                      <Link
                        href="/portfolio"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0B0F14]"
                      >
                        <Building2 size={14} className="text-[#059669]" />
                        Portfolio HQ (1–20 Brands)
                      </Link>
                      <Link
                        href="/settings?tab=billing"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0B0F14]"
                      >
                        <ReceiptText size={14} className="text-[#059669]" />
                        Billing &amp; GST Invoices
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0B0F14]"
                      >
                        <Settings size={14} className="text-[#047857]" />
                        Team, Rate Cards &amp; Settings
                      </Link>
                      <Link
                        href="/"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0B0F14]"
                      >
                        <span className="flex items-center gap-2.5">
                          <ExternalLink size={14} className="text-[#047857]" />
                          Public Website
                        </span>
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setShowLogoutConfirm(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#E11D48] transition hover:bg-rose-50"
                      >
                        <LogOut size={14} />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="border-t border-slate-100/90 bg-[#F8FAFB]/95 empty:hidden has-[#workspace-header-actions:empty]:hidden">
            <div
              id="workspace-header-actions"
              className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-2 px-3 py-2 sm:px-6 xl:px-8 empty:hidden [&_a]:inline-flex [&_a]:items-center [&_a]:gap-1.5 [&_a]:rounded-lg [&_a]:border [&_a]:border-slate-200/90 [&_a]:bg-white [&_a]:px-2.5 [&_a]:py-1 [&_a]:text-[11.5px] [&_a]:font-semibold [&_a]:text-slate-700 [&_a]:shadow-[0_1px_2px_rgba(11,15,20,0.03)] [&_a]:transition hover:[&_a]:border-emerald-300 hover:[&_a]:bg-emerald-50/70 hover:[&_a]:text-[#047857] [&_button]:inline-flex [&_button]:items-center [&_button]:gap-1.5 [&_button]:rounded-lg [&_button]:border [&_button]:border-slate-200/90 [&_button]:bg-white [&_button]:px-2.5 [&_button]:py-1 [&_button]:text-[11.5px] [&_button]:font-semibold [&_button]:text-slate-700 [&_button]:shadow-[0_1px_2px_rgba(11,15,20,0.03)] [&_button]:transition hover:[&_button]:border-emerald-300 hover:[&_button]:bg-emerald-50/70 hover:[&_button]:text-[#047857]"
            />
          </div>
        </header>

        <main id="workspace-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1480px] flex-1 space-y-5 px-3 py-4 sm:px-6 sm:py-6 xl:px-8">
          <DeskTools role={user.role}/>
          {billing && (billing.status === "suspended" || billing.status === "expired" || billing.status === "cancelled" || billing.status === "grace" || billing.status === "past_due" || billing.status === "cancelling" || (billing.status === "trial" && billing.days <= 5)) && (
            <div
              role="status"
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                billing.status === "expired" || billing.status === "cancelled" || billing.status === "suspended"
                  ? "border-rose-300 bg-rose-50 text-rose-900"
                  : billing.status === "grace" || billing.status === "past_due" || billing.status === "trial"
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-slate-300 bg-slate-100 text-slate-800"
              }`}
            >
              <span>
                {billing.status === "suspended"
                  ? "Workspace suspended by platform administrator. Contact support."
                  : billing.status === "expired" || billing.status === "cancelled"
                    ? "Read-Only Mode — Your subscription has ended. Renew in Billing to resume imports, claims & exports."
                    : billing.status === "grace"
                      ? `Grace Period Active — ${billing.graceDaysLeft ?? 1} day(s) left before workspace switches to read-only.`
                      : billing.status === "past_due"
                        ? "Payment Past Due — Update your Razorpay mandate or settle billing to prevent read-only lock."
                        : billing.status === "trial"
                          ? `14-Day Pilot ends in ${billing.days} day(s) — Activate a plan to keep write access.`
                          : `Subscription scheduled to end on ${billing.end.slice(0, 10)}.`}
              </span>
              {billing.status !== "suspended" && (
                <Link
                  href="/settings?tab=billing"
                  className="shrink-0 rounded-lg border border-current/25 bg-white/80 px-3 py-1 font-semibold transition hover:bg-white"
                >
                  {billing.status === "cancelling" ? "Resume Plan →" : "Manage Billing →"}
                </Link>
              )}
            </div>
          )}
          {restricted ? (
            <div className="card-corp rounded-xl p-6" role="status">
              <h2 className="font-semibold">Workspace access required</h2>
              <p className="my-3 text-sm">This page is available to {routeRoles.join(", ")} roles. Switch workspaces or ask the workspace owner for access.</p>
              <Link href="/dashboard" className="font-semibold text-emerald-700">Return to dashboard</Link>
            </div>
          ) : liveOnly ? (
            <div className="card-corp rounded-xl p-6" role="status">
              <h2 className="font-semibold">Live workspace required</h2>
              <p className="my-3 text-sm">This tool uses live records. Select a live workspace from the workspace menu to continue.</p>
              <Link href="/dashboard" className="font-semibold text-emerald-700">Return to sandbox dashboard</Link>
            </div>
          ) : children}
        </main>
      </div>

      {workspaceError && (
        <div role="alert" className="fixed bottom-5 right-5 z-[150] rounded-xl bg-rose-50 p-4 text-sm text-rose-800 shadow-lg">
          {workspaceError}
          <button className="ml-4 underline" onClick={() => setWorkspaceError("")}>Dismiss</button>
        </div>
      )}
      {/* Add Brand Workspace Modal */}
      {showAddBrand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateBrand}
            className="card-gradient-border w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B0F14]">Add Brand Workspace</h2>
              <button type="button" onClick={() => setShowAddBrand(false)}>
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Each brand gets strict{" "}
              <code className="rounded bg-emerald-50 px-1 py-0.5 text-[#047857]">organizationId</code> data
              isolation and its own{" "}
              <code className="rounded bg-teal-50 px-1 py-0.5 text-[#047857]">@ingest.pulseshelf.in</code>{" "}
              forwarder.
            </p>
            <input
              required
              autoFocus
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              placeholder="e.g. NutriPulse Foods Pvt Ltd"
              className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddBrand(false)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={creating}
                className="btn-primary rounded-xl px-5 py-2 text-xs disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create Workspace"}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
          onClick={() => {
            if (!loggingOut) setShowLogoutConfirm(false);
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#060A12]/70 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-dropdown-in w-full max-w-[420px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_80px_-16px_rgba(11,18,32,0.55)]"
          >
            {/* Obsidian Architectural Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#0B1220] via-[#0F1B2E] to-[#0B1220] px-6 pb-5 pt-6 text-white">
              <div className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-rose-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rounded-full bg-emerald-500/15 blur-3xl" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/25 to-rose-600/10 text-rose-300 ring-1 ring-rose-400/40 shadow-[0_0_24px_rgba(244,63,94,0.3)]">
                  <LogOut size={20} />
                </div>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setShowLogoutConfirm(false)}
                  aria-label="Close confirmation dialog"
                  className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="relative mt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-300/90">
                  Session Security
                </p>
                <h2
                  id="logout-dialog-title"
                  className="font-display mt-1 text-xl font-bold tracking-tight text-white"
                >
                  Sign out of PulseShelf?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300/85">
                  You&apos;ll need to sign in again to access your reconciliation ledger, claims, and GST workspace.
                </p>
              </div>
            </div>

            {/* Identity & Security Body */}
            <div className="space-y-4 px-6 py-5">
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1220] to-[#059669] font-mono text-xs font-bold text-white shadow-sm">
                    {getMonogram(user.name)}
                    <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-50 bg-emerald-500" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#0B0F14]">{user.name}</span>
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#047857]">
                        {user.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-[11px]">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-600">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        activeOrganization.workspaceMode === "SANDBOX"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                    />
                    <span className="truncate max-w-[190px] font-semibold text-[#0B0F14]">
                      {activeOrganization.name}
                    </span>
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                    {currentPlanLabel} · {activeOrganization.workspaceMode === "SANDBOX" ? "SANDBOX" : "LIVE"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2.5 text-[11px] text-emerald-900">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#059669]" />
                <span>
                  Your ledger, claims &amp; GST vault remain encrypted. This only ends your current
                  browser session.
                </span>
              </div>
            </div>

            {/* Balanced 2-Column Action Footer */}
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-4 text-xs font-semibold text-[#0B0F14] shadow-xs transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
              >
                Stay Signed In
                <kbd className="hidden rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[9px] font-medium text-slate-500 sm:inline">
                  Esc
                </kbd>
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#F43F5E] to-[#E11D48] px-4 text-xs font-semibold text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.55)] transition hover:from-[#FB7185] hover:to-[#E11D48] disabled:opacity-60"
              >
                {loggingOut ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Signing out...
                  </>
                ) : (
                  <>
                    <LogOut size={14} /> Yes, Log Out
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <CommandPalette key={activeOrganization.id + user.id + user.role} scope={activeOrganization.id + ":" + user.id + ":" + user.role} role={user.role}
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        darkMode={darkMode}
        onToggleDark={toggleDarkMode}
      />
    </div>
  );
}
