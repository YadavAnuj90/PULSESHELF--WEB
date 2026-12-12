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
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { apiFetch, clearToken, saveToken } from "@/lib/api";
import { dispatchTabChange } from "@/lib/use-tab-sync";
import { CommandPalette } from "./pulseshelf/CommandPalette";
import Logo from "./Logo";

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
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Command Center", icon: LayoutDashboard, roles: null },
      { href: "/portfolio", label: "Portfolio HQ", icon: Building2, roles: null },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        href: "/reconciliation",
        label: "Reconciliation",
        icon: GitCompareArrows,
        roles: null,
        children: [
          { label: "Disputes & Claims", tab: "claims", href: "/reconciliation?tab=claims" },
          { label: "Bank UTR Match", tab: "bank-utr", href: "/reconciliation?tab=bank-utr" },
          { label: "CN Reversals", tab: "cn-lifecycle", href: "/reconciliation?tab=cn-lifecycle" },
        ],
      },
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
      { href: "/imports", label: "Imports & Vault", icon: FileSpreadsheet, roles: null },
      { href: "/tax", label: "GST & 26AS Tax", icon: Scale, roles: ["founder", "ca"] },
    ],
  },
  {
    label: "Supply & Ops",
    items: [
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
    label: "Governance",
    items: [
      {
        href: "/settings",
        label: "Settings",
        icon: Settings,
        roles: null,
        children: [
          { label: "Team & RBAC", tab: "team", href: "/settings?tab=team" },
          { label: "Rate Cards & GSTIN", tab: "ratecards", href: "/settings?tab=ratecards" },
          { label: "ERP & Inbox Sync", tab: "connectors", href: "/settings?tab=connectors" },
          { label: "Alerts & Briefs", tab: "alerts", href: "/settings?tab=alerts" },
          { label: "Billing & GST", tab: "billing", href: "/settings?tab=billing" },
          { label: "Audit Trail", tab: "audit", href: "/settings?tab=audit" },
        ],
      },
    ],
  },
];

export default function AppShell({
  title,
  subtitle,
  actions,
  user,
  activeOrganization,
  organizations,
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
  onSwitchOrganization: (orgId: string) => Promise<void> | void;
  onWorkspaceCreated?: () => Promise<void> | void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrand, setNewBrand] = useState("");
  const [creating, setCreating] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [openModule, setOpenModule] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<string>("");

  useEffect(() => {
    setOpenModule(pathname);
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
        setProfileOpen(false);
        setAlertsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeydown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeydown);
    };
  }, []);

  function getMonogram(label: string) {
    const parts = label.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return label.trim().slice(0, 2).toUpperCase() || "PS";
  }

  const filteredOrganizations = brandSearch.trim()
    ? organizations.filter((org) =>
        org.name.toLowerCase().includes(brandSearch.trim().toLowerCase())
      )
    : organizations;

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    clearToken();
    router.push("/login");
  }

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    if (newBrand.trim().length < 2) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ ok: true; token: string }>(
        "/api/workspace/organizations",
        {
          method: "POST",
          body: JSON.stringify({ name: newBrand.trim() }),
        }
      );
      saveToken(res.token);
      setNewBrand("");
      setShowAddBrand(false);
      if (onWorkspaceCreated) await onWorkspaceCreated();
      else router.refresh();
    } finally {
      setCreating(false);
    }
  }

  const sidebarContent = (
    <div className="band-navy-aurora flex h-full flex-col px-3 py-4 text-white">
      <div className="shrink-0 space-y-4">
        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between px-1.5"}`}>
          {!collapsed && (
            <Link href="/" aria-label="PulseShelf home">
              <Logo size={26} />
            </Link>
          )}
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
              <span>Workspace ({organizations.length})</span>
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
                <span className="truncate text-xs font-semibold text-white">
                  {activeOrganization.name}
                </span>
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
                        if (!isActive) onSwitchOrganization(org.id);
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
                            isActive
                              ? "bg-[#059669] text-white"
                              : "bg-slate-100 text-slate-600"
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
      <nav
        className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5"
        aria-label="Workspace navigation"
      >
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(user.role)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-300/45">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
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
                              ? "border-l-2 border-[#34D399] bg-gradient-to-r from-[#047857] to-[#059669] text-white shadow-md shadow-black/45"
                              : "text-zinc-300/80 hover:bg-white/[0.07] hover:text-white"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              size={16}
                              className={active ? "shrink-0 text-[#34D399]" : "shrink-0 text-zinc-300/60"}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <ChevronDown
                            size={14}
                            className={`shrink-0 transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-[#34D399]" : "text-zinc-400"
                            }`}
                          />
                        </button>

                        {isExpanded && item.children && (
                          <ul className="mt-1 ml-3.5 space-y-0.5 border-l border-white/12 pl-2.5">
                            {item.children.map((sub, idx) => {
                              const subActive =
                                active &&
                                (activeSubTab === sub.tab || (!activeSubTab && idx === 0));
                              return (
                                <li key={sub.tab}>
                                  <Link
                                    href={sub.href}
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
                        title={collapsed ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`relative flex items-center ${
                          collapsed ? "justify-center px-2 py-2.5" : "gap-2.5 px-2.5 py-2"
                        } rounded-xl text-[13px] font-medium transition ${
                          active
                            ? "border-l-2 border-[#34D399] bg-gradient-to-r from-[#047857] to-[#059669] text-white shadow-md shadow-black/45"
                            : "text-zinc-300/75 hover:bg-white/[0.07] hover:text-white"
                        }`}
                      >
                        <Icon size={16} className={active ? "text-[#34D399]" : "text-zinc-300/60"} />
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
            Email Auto-Forwarder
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
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-white">{user.name}</span>
              <span className="rounded bg-[#059669]/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-200">
                {user.role}
              </span>
            </div>
            <p className="truncate text-[11px] text-zinc-300/55">{user.email}</p>
          </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="rounded-lg border border-white/15 bg-white/[0.04] p-2 text-zinc-200/70 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="workspace-mesh flex min-h-screen text-[#0B0F14]">
      {/* Fixed Executive Obsidian Sidebar (Collapsible 252px <-> 64px) */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-800/40 transition-all duration-200 lg:block ${
          collapsed ? "w-16" : "w-[252px]"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#0B0F14]/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky 56px Luminous Command Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 shadow-[0_1px_2px_rgba(11,31,75,0.03)] backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-slate-200 bg-white p-2 text-[#0B0F14] lg:hidden"
              >
                <Menu size={18} />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-display truncate text-sm font-bold text-[#0B0F14] sm:text-base">
                    {title ?? activeOrganization.name}
                  </h1>
                  <span
                    className={`hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold sm:inline-flex ${
                      activeOrganization.workspaceMode === "SANDBOX"
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-[#047857]"
                    }`}
                  >
                    <ShieldCheck size={10} />
                    {activeOrganization.workspaceMode === "SANDBOX" ? "SANDBOX" : "LIVE"}
                  </span>
                </div>
                {subtitle && (
                  <p className="hidden truncate text-[11px] text-slate-500 xl:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Global ⌘K Command Search Trigger */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-500 transition hover:border-[#059669]/40 hover:bg-white hover:text-[#0B0F14] md:inline-flex"
                title="Global Command Search (Ctrl+K / ⌘K)"
              >
                <Search size={13} />
                <span className="hidden lg:inline">Search...</span>
                <kbd className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                  <Command size={9} />K
                </kbd>
              </button>

              {actions}
              <div id="workspace-header-actions" className="flex shrink-0 items-center gap-2" />

              {/* Light / Obsidian Dark Mode Toggle */}
              <button
                type="button"
                onClick={toggleDarkMode}
                title={darkMode ? "Switch to Light Mode" : "Switch to Obsidian Dark Mode"}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-[#059669]/40 hover:text-[#0B0F14]"
              >
                {darkMode ? <Sun size={15} className="text-amber-500" /> : <Moon size={15} />}
              </button>

              {/* Urgent SLA Notification Bell */}
              <div ref={alertsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsOpen((prev) => !prev)}
                  aria-label="Urgent SLA notifications"
                  className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-[#059669]/40 hover:text-[#0B0F14]"
                >
                  <Bell size={15} />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E11D48]" />
                </button>

                {alertsOpen && (
                  <div className="animate-dropdown-in absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                    <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                      <p className="text-xs font-bold text-[#0B0F14]">
                        SLA &amp; Circuit Breaker Alerts
                      </p>
                    </div>
                    <div className="divide-y divide-slate-100 text-xs">
                      <Link
                        href="/reconciliation"
                        onClick={() => setAlertsOpen(false)}
                        className="block px-4 py-3 hover:bg-slate-50"
                      >
                        <p className="font-semibold text-[#BE123C]">Expiring Claim Windows (&lt; 24h)</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Review open claims &amp; dispatch Proof ZIP before cutoff.
                        </p>
                      </Link>
                      <Link
                        href="/stockouts"
                        onClick={() => setAlertsOpen(false)}
                        className="block px-4 py-3 hover:bg-slate-50"
                      >
                        <p className="font-semibold text-amber-700">Dark-Store OOS &amp; Ad-Waste Radar</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Poll PIN hubs &amp; pause empty-shelf sponsored ads.
                        </p>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile & Quick Actions Dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                    profileOpen
                      ? "border-[#059669]/50 bg-emerald-50/60 shadow-xs"
                      : "border-slate-200 bg-white hover:border-[#059669]/35 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B0F14] to-[#065F46] font-mono text-[11px] font-bold text-white">
                    {getMonogram(user.name)}
                  </span>
                  <span className="hidden text-xs font-semibold text-[#0B0F14] xl:inline">
                    {user.name}
                  </span>
                  <span className="hidden rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#059669] sm:inline">
                    {user.role}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`text-slate-400 transition-transform ${profileOpen ? "rotate-180 text-[#0B0F14]" : ""}`}
                  />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="animate-dropdown-in absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                  >
                    <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#0B0F14]">{user.name}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                            activeOrganization.workspaceMode === "SANDBOX"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-[#047857]"
                          }`}
                        >
                          {activeOrganization.workspaceMode === "SANDBOX" ? "Sandbox" : "Live Mode"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">{user.email}</p>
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
                        href="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0B0F14]"
                      >
                        <Settings size={14} className="text-[#047857]" />
                        RBAC, Rate Cards &amp; Billing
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
                          handleLogout();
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
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-5 py-6 sm:px-7">
          {children}
        </main>
      </div>

      {/* Add Brand Workspace Modal */}
      {showAddBrand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateBrand}
            className="card-gradient-border w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-[#0B0F14]">
                Add Brand Workspace
              </h2>
              <button type="button" onClick={() => setShowAddBrand(false)}>
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Each brand gets strict <code className="rounded bg-emerald-50 px-1 py-0.5 text-[#047857]">organizationId</code> data isolation and its own <code className="rounded bg-teal-50 px-1 py-0.5 text-[#047857]">@ingest.pulseshelf.in</code> forwarder.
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
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        darkMode={darkMode}
        onToggleDark={toggleDarkMode}
      />
    </div>
  );
}
