"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Copy,
  FileSpreadsheet,
  Home,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Rows3,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  StretchVertical,
  Sun,
  X,
} from "lucide-react";
import { CommandPalette } from "@/components/pulseshelf/CommandPalette";
import { cachedApiFetch, clearToken } from "@/lib/api";
import { deriveBillingUiState, type BillingAccessLike } from "@/lib/billing-ui";
import {
  UI_NAV_GROUPS,
  findGroupByPath,
  findNavItemByPath,
  type NavItemConfig,
} from "@/lib/nav-registry";
import { canRoleAccess, normalizeRole, roleDisplayLabel } from "@/lib/rbac";
import {
  applyUiTheme,
  persistDensity,
  persistNavGroups,
  persistThemePref,
  readStoredDensity,
  readStoredNavGroups,
  readStoredThemePref,
  type ResolvedUiTheme,
  type UiDensity,
  type UiThemePref,
} from "@/lib/ui-v2";
import { dispatchTabChange } from "@/lib/use-tab-sync";
import { BrandMarkV2 } from "./BrandMarkV2";
import { ConfirmDialog } from "./ConfirmDialog";
import { StatusPill } from "./StatusPill";

export interface ShellV2User {
  id: string;
  name: string;
  email: string;
  role: string;
  isSuperAdmin?: boolean;
}

export interface ShellV2Organization {
  id: string;
  name: string;
  slug: string;
  workspaceMode?: "SANDBOX" | "LIVE";
  ingestEmail?: string;
  plan?: string;
}

function initials(name: string): string {
  const parts = (name || "U").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase();
}

export function AppShellV2({
  user,
  activeOrganization,
  organizations,
  billing,
  onSwitchOrganization,
  children,
}: {
  user: ShellV2User;
  activeOrganization: ShellV2Organization;
  organizations: ShellV2Organization[];
  billing?: BillingAccessLike | null;
  onSwitchOrganization?: (organizationId: string) => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const role = normalizeRole(user.role);
  const billingState = useMemo(
    () => deriveBillingUiState(billing, activeOrganization.plan),
    [billing, activeOrganization.plan],
  );

  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [themePref, setThemePref] = useState<UiThemePref>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedUiTheme>("light");
  const [density, setDensity] = useState<UiDensity>("comfortable");
  const [openGroups, setOpenGroups] = useState<string[]>(() =>
    UI_NAV_GROUPS.filter((g) => g.defaultOpenForRoles.includes(role)).map((g) => g.id),
  );
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<string>("");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [urgentCount, setUrgentCount] = useState<number>(0);

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  const activeGroup = useMemo(() => findGroupByPath(pathname), [pathname]);
  const activeItem = useMemo(() => findNavItemByPath(pathname), [pathname]);
  const routeAllowed = activeItem ? canRoleAccess(role, activeItem.allowedRoles) : true;
  const collapsed = desktopCollapsed && !mobileOpen;

  // Hydrate theme, density, sidebar collapsed, and group open state
  useEffect(() => {
    const pref = readStoredThemePref();
    setThemePref(pref);
    setResolvedTheme(applyUiTheme(pref));

    const d = readStoredDensity(user.id);
    setDensity(d);
    document.documentElement.dataset.density = d;
    document.documentElement.classList.toggle("dense", d === "compact");

    if (typeof window !== "undefined") {
      setDesktopCollapsed(window.localStorage.getItem("ps_sidebar_collapsed") === "true");
    }

    const stored = readStoredNavGroups(user.id);
    if (stored && stored.length > 0) {
      setOpenGroups(stored);
    }
  }, [user.id]);

  // Listen to OS theme changes when preference is "system"
  useEffect(() => {
    if (themePref !== "system" || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setResolvedTheme(applyUiTheme("system"));
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [themePref]);

  // Auto-open active route's group & sync active sub-tab
  useEffect(() => {
    setMobileOpen(false);
    if (activeGroup) {
      setOpenGroups((prev) => {
        if (prev.includes(activeGroup.id)) return prev;
        const next = [...prev, activeGroup.id];
        persistNavGroups(next, user.id);
        return next;
      });
    }
    if (activeItem?.children) {
      setExpandedItem(activeItem.href);
    }
    if (typeof window !== "undefined") {
      setActiveSubTab((new URLSearchParams(window.location.search).get("tab") ?? "").toLowerCase());
    }
  }, [pathname, activeGroup, activeItem, user.id]);

  // Global keyboard shortcuts + click-outside dropdown dismissal
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSwitcherOpen(false);
        setProfileOpen(false);
        setAlertsOpen(false);
        setMobileOpen(false);
      }
    }
    function onClick(e: MouseEvent) {
      const target = e.target as Node;
      if (switcherRef.current && !switcherRef.current.contains(target)) setSwitcherOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (alertsRef.current && !alertsRef.current.contains(target)) setAlertsOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  // Truthful urgent alerts count (NO fake pulsing dot when 0)
  useEffect(() => {
    let active = true;
    cachedApiFetch<{ slaAlerts?: { critical24hCount?: number } }>("/api/reconciliation")
      .then((res) => {
        if (active) setUrgentCount(Number(res?.slaAlerts?.critical24hCount ?? 0));
      })
      .catch(() => {
        if (active) setUrgentCount(0);
      });
    return () => {
      active = false;
    };
  }, [activeOrganization.id]);

  function toggleGroup(groupId: string) {
    setOpenGroups((prev) => {
      const next = prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId];
      persistNavGroups(next, user.id);
      return next;
    });
  }

  function cycleTheme() {
    const order: UiThemePref[] = ["light", "dark", "system"];
    const next = order[(order.indexOf(themePref) + 1) % order.length];
    setThemePref(next);
    setResolvedTheme(persistThemePref(next));
  }

  function toggleDensity() {
    const next: UiDensity = density === "comfortable" ? "compact" : "comfortable";
    setDensity(next);
    persistDensity(next, user.id);
  }

  function toggleCollapse() {
    setDesktopCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("ps_sidebar_collapsed", String(next));
      }
      return next;
    });
  }

  async function handleSignOut() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
      clearToken();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  }

  async function copyIngestEmail() {
    if (!activeOrganization.ingestEmail) return;
    try {
      await navigator.clipboard.writeText(activeOrganization.ingestEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  }

  function renderNavItem(item: NavItemConfig) {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.href === "/reconciliation" && pathname.startsWith("/reconciliation/"));
    const visibleChildren = (item.children ?? []).filter((c) => canRoleAccess(role, c.allowedRoles));
    const hasChildren = visibleChildren.length > 0;
    const isExpanded = expandedItem === item.href;

    if (collapsed) {
      return (
        <li key={item.href} className="group relative">
          <Link
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? "page" : undefined}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-all"
            style={{
              background: isActive ? "var(--ui-rail-active-bg)" : "transparent",
              boxShadow: isActive ? "var(--ui-rail-active-shadow)" : "none",
              color: isActive ? "var(--ui-on-brand)" : "var(--ui-rail-muted)",
            }}
          >
            <Icon size={16} />
          </Link>
          {/* Hover/focus flyout preserves child sub-tabs when collapsed */}
          <div
            className="invisible absolute left-full top-0 z-50 ml-2 w-52 rounded-xl p-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
            style={{
              backgroundColor: "var(--ui-surface-1)",
              boxShadow: "var(--ui-shadow-pop)",
            }}
          >
            <Link
              href={item.href}
              className="block rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {item.label}
            </Link>
            {hasChildren && (
              <ul className="mt-1 space-y-0.5 border-t pt-1" style={{ borderColor: "var(--ui-rule)" }}>
                {visibleChildren.map((child) => (
                  <li key={child.tab}>
                    <Link
                      href={child.href}
                      onClick={() => {
                        setActiveSubTab(child.tab);
                        dispatchTabChange(item.href, child.tab);
                      }}
                      className="block rounded-md px-2.5 py-1 text-[12px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      {child.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      );
    }

    return (
      <li key={item.href}>
        <div className="flex items-center">
          <Link
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] transition-all"
            style={{
              background: isActive ? "var(--ui-rail-active-bg)" : "transparent",
              boxShadow: isActive ? "var(--ui-rail-active-shadow)" : "none",
              color: isActive ? "var(--ui-on-brand)" : "var(--ui-rail-muted)",
              fontWeight: isActive ? 600 : 500,
              minHeight: "36px",
            }}
          >
            <Icon size={15} className="shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
          {hasChildren && (
            <button
              type="button"
              aria-label={`Toggle ${item.label} sub-pages`}
              aria-expanded={isExpanded}
              onClick={() => setExpandedItem((prev) => (prev === item.href ? null : item.href))}
              className="ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
              style={{ color: "var(--ui-rail-subtle)" }}
            >
              <ChevronDown
                size={13}
                className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <ul
            className="mt-0.5 ml-4 space-y-0.5 border-l pl-2.5"
            style={{ borderColor: "var(--ui-rail-border)" }}
          >
            {visibleChildren.map((child, idx) => {
              const subActive =
                isActive && (activeSubTab === child.tab || (!activeSubTab && idx === 0));
              return (
                <li key={child.tab}>
                  <Link
                    href={child.href}
                    aria-current={subActive ? "page" : undefined}
                    onClick={() => {
                      setActiveSubTab(child.tab);
                      dispatchTabChange(item.href, child.tab);
                      setMobileOpen(false);
                    }}
                    className="block rounded-md px-2 py-1 text-[12px] transition-colors"
                    style={{
                      color: subActive ? "var(--ui-rail-text)" : "var(--ui-rail-subtle)",
                      fontWeight: subActive ? 600 : 400,
                    }}
                  >
                    {child.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  }

  const sidebarContent = (
    <div className="ui-exec-rail flex h-full flex-col">
      {/* Brand + Collapse */}
      <div
        className={`flex h-[58px] shrink-0 items-center border-b px-3.5 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
        style={{ borderColor: "var(--ui-rail-border)" }}
      >
        <Link href="/dashboard" aria-label="PulseShelf overview">
          <BrandMarkV2
            compact={collapsed}
            inverted
            subtitle="Growth Intelligence"
          />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label="Collapse sidebar"
            className="hidden h-7 w-7 items-center justify-center rounded-md lg:inline-flex"
            style={{ color: "var(--ui-rail-subtle)" }}
          >
            <PanelLeftClose size={15} />
          </button>
        )}
        {mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md lg:hidden"
            style={{ color: "var(--ui-rail-muted)" }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Workspace switcher */}
      {!collapsed && (
        <div ref={switcherRef} className="relative px-3 pt-3 pb-2">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={switcherOpen}
            onClick={() => setSwitcherOpen((v) => !v)}
            className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border px-2.5 text-left transition-colors"
            style={{
              borderColor: "var(--ui-rail-border)",
              backgroundColor: "var(--ui-rail-surface)",
            }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
                style={{
                  background: "var(--ui-rail-active-bg)",
                  color: "var(--ui-on-brand)",
                }}
              >
                {initials(activeOrganization.name)}
              </span>
              <span
                className="truncate text-[12.5px] font-semibold"
                style={{ color: "var(--ui-rail-text)" }}
              >
                {activeOrganization.name}
              </span>
            </span>
            <ChevronsUpDown
              size={13}
              className="shrink-0"
              style={{ color: "var(--ui-rail-subtle)" }}
            />
          </button>

          {switcherOpen && (
            <div
              className="absolute left-3 right-3 top-full z-40 mt-1 overflow-hidden rounded-xl p-1"
              style={{
                backgroundColor: "var(--ui-surface-1)",
                boxShadow: "var(--ui-shadow-pop)",
              }}
            >
              {organizations.map((org) => {
                const selected = org.id === activeOrganization.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={async () => {
                      setSwitcherOpen(false);
                      if (!selected && onSwitchOrganization) {
                        await onSwitchOrganization(org.id);
                      }
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px]"
                    style={{
                      backgroundColor: selected ? "var(--ui-brand-wash)" : "transparent",
                      color: selected ? "var(--ui-brand-text)" : "var(--ui-text-primary)",
                    }}
                  >
                    <span className="truncate font-medium">{org.name}</span>
                    {selected && <Check size={13} />}
                  </button>
                );
              })}
              <Link
                href="/portfolio"
                onClick={() => setSwitcherOpen(false)}
                className="mt-1 flex items-center gap-1.5 border-t px-2.5 py-2 text-[12px] font-medium"
                style={{
                  borderColor: "var(--ui-rule)",
                  color: "var(--ui-brand-text)",
                }}
              >
                <FileSpreadsheet size={13} />
                Open portfolio switcher
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Single scroll navigation */}
      <nav
        aria-label="Workspace navigation"
        className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 py-2"
      >
        {collapsed && (
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label="Expand sidebar"
            className="mx-auto mb-2 hidden h-9 w-9 items-center justify-center rounded-lg lg:flex"
            style={{ color: "var(--ui-rail-subtle)" }}
          >
            <PanelLeftOpen size={16} />
          </button>
        )}

        {UI_NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (i) => !i.hiddenFromMainList && canRoleAccess(role, i.allowedRoles),
          );
          if (visibleItems.length === 0) return null;
          const isOpen = openGroups.includes(group.id) || collapsed;
          return (
            <div key={group.id}>
              {!collapsed && (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between px-2.5 py-1 text-[11px] font-semibold tracking-wide"
                  style={{ color: "var(--ui-rail-subtle)" }}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
              )}
              {isOpen && (
                <ul className={collapsed ? "space-y-1" : "mt-0.5 space-y-0.5"}>
                  {visibleItems.map(renderNavItem)}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom user & ingest footer */}
      <div
        className="shrink-0 border-t p-2.5"
        style={{ borderColor: "var(--ui-rail-border)" }}
      >
        {!collapsed && activeOrganization.ingestEmail && (
          <button
            type="button"
            onClick={copyIngestEmail}
            title="Copy inbound email address"
            className="mb-2 flex w-full items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-left text-[11px]"
            style={{
              borderColor: "var(--ui-rail-border)",
              backgroundColor: "var(--ui-rail-surface)",
              color: "var(--ui-rail-muted)",
            }}
          >
            <span className="ui-font-mono truncate">{activeOrganization.ingestEmail}</span>
            {copiedEmail ? (
              <Check size={12} className="shrink-0" style={{ color: "var(--ui-donut-bigbasket)" }} />
            ) : (
              <Copy size={12} className="shrink-0" />
            )}
          </button>
        )}

        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between gap-2"}`}>
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="ui-font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
              style={{
                background: "var(--ui-rail-active-bg)",
                color: "var(--ui-on-brand)",
              }}
            >
              {initials(user.name)}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p
                  className="truncate text-[12px] font-semibold leading-4"
                  style={{ color: "var(--ui-rail-text)" }}
                >
                  {user.name}
                </p>
                <p
                  className="truncate text-[11px] leading-4"
                  style={{ color: "var(--ui-rail-subtle)" }}
                >
                  {roleDisplayLabel(role)}
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              aria-label="Sign out"
              className="rounded-md p-1.5"
              style={{ color: "var(--ui-rail-subtle)" }}
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-ui-v2="true"
      data-ui-theme={resolvedTheme}
      data-density={density}
      className="flex min-h-screen w-full"
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:px-3 focus:py-2 ui-btn-primary"
      >
        Skip to content
      </a>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Dismiss menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 border-0 lg:hidden"
          style={{ backgroundColor: "var(--ui-backdrop)" }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-dvh shrink-0 transition-[transform,width] duration-200 lg:sticky lg:top-0 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 w-[248px]" : "-translate-x-full w-[248px]"
        } ${desktopCollapsed ? "lg:w-[64px]" : "lg:w-[248px]"}`}
      >
        {sidebarContent}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Executive Frosted Top Bar (NO duplicate h1 so titles never crush at 768px) */}
        <header className="ui-topbar sticky top-0 z-30 flex h-[58px] shrink-0 items-center justify-between gap-2 px-3 sm:px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="ui-btn-secondary px-2 lg:hidden"
              style={{ minHeight: "34px" }}
            >
              <Menu size={16} />
            </button>
            <Link href="/dashboard" className="lg:hidden" aria-label="PulseShelf">
              <BrandMarkV2 compact />
            </Link>
            {/* Workspace Breadcrumb Trail */}
            <div className="hidden min-w-0 items-center gap-1.5 text-[12.5px] lg:flex">
              <Link
                href="/dashboard"
                aria-label="Home overview"
                className="flex h-7 w-7 items-center justify-center rounded-lg border transition-colors"
                style={{
                  borderColor: "var(--ui-rule)",
                  backgroundColor: "var(--ui-surface-2)",
                  color: "var(--ui-brand-text)",
                }}
              >
                <Home size={13.5} />
              </Link>
              <ChevronRight size={13} style={{ color: "var(--ui-text-subtle)" }} />
              <span className="truncate font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                {activeOrganization.name}
              </span>
              {(activeItem || activeGroup) && (
                <>
                  <span style={{ color: "var(--ui-text-subtle)" }}>/</span>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--ui-brand-wash)",
                      color: "var(--ui-brand-text)",
                    }}
                  >
                    {activeItem?.label ?? activeGroup?.label}
                  </span>
                </>
              )}
              {activeOrganization.workspaceMode === "SANDBOX" && (
                <StatusPill label="Sandbox" tone="amber" className="ml-0.5" />
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Elevated Search ⌘K Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Search workspace"
              className="ui-btn-secondary px-3 text-[12px] xl:w-64 xl:justify-between"
              style={{
                minHeight: "34px",
                color: "var(--ui-text-muted)",
                backgroundColor: "color-mix(in srgb, var(--ui-surface-2) 55%, var(--ui-surface-1))",
              }}
            >
              <span className="flex items-center gap-2 truncate">
                <Search size={13.5} className="shrink-0" />
                <span className="hidden md:inline xl:hidden">Search</span>
                <span className="hidden truncate xl:inline" style={{ color: "var(--ui-text-subtle)" }}>
                  Search SKUs, orders, PINs…
                </span>
              </span>
              <kbd
                className="ui-font-mono hidden shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium md:inline"
                style={{
                  borderColor: "var(--ui-rule)",
                  backgroundColor: "var(--ui-surface-1)",
                  color: "var(--ui-text-subtle)",
                }}
              >
                ⌘K
              </kbd>
            </button>

            {/* Single-truth Plan Chip */}
            <Link
              href={canRoleAccess(role, ["founder", "ca"]) ? "/settings?tab=billing" : "/enterprise"}
              className="hidden sm:inline-flex"
            >
              <StatusPill label={billingState.chipLabel} tone={billingState.chipTone} />
            </Link>

            {/* Elevated Primary Quick Action (+ Import) */}
            {billingState.writable && canRoleAccess(role, ["founder", "ca", "ops"]) && (
              <Link
                href="/imports"
                className="ui-btn-primary hidden px-3 text-[12px] sm:inline-flex"
                style={{ minHeight: "34px" }}
              >
                <Plus size={13.5} />
                <span>Import</span>
              </Link>
            )}

            {/* Grouped Utility Capsule (Density + Theme + Truthful Alerts + AI Sparkle) */}
            <div className="ui-utility-capsule">
              {canRoleAccess(role, ["founder", "ca"]) && (
                <Link
                  href="/intelligence"
                  aria-label="Open AI Finance Copilot"
                  title="AI Finance Copilot"
                  className="ui-capsule-btn hidden sm:inline-flex"
                  style={{ color: "var(--ui-brand-text)" }}
                >
                  <Sparkles size={14} />
                </Link>
              )}

              <button
                type="button"
                onClick={toggleDensity}
                aria-label={density === "compact" ? "Switch to comfortable density" : "Switch to compact density"}
                title={density === "compact" ? "Compact rows" : "Comfortable rows"}
                className="ui-capsule-btn hidden md:inline-flex"
              >
                {density === "compact" ? <StretchVertical size={14} /> : <Rows3 size={14} />}
              </button>

              <button
                type="button"
                onClick={cycleTheme}
                aria-label={`Theme: ${themePref} (click to switch)`}
                title={`Theme: ${themePref}`}
                className="ui-capsule-btn"
              >
                {themePref === "system" ? (
                  <Monitor size={14} />
                ) : resolvedTheme === "dark" ? (
                  <Moon size={14} />
                ) : (
                  <Sun size={14} />
                )}
              </button>

              <div ref={alertsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsOpen((v) => !v)}
                  aria-expanded={alertsOpen}
                  aria-label={
                    urgentCount > 0 ? `${urgentCount} urgent claim alerts` : "No urgent alerts"
                  }
                  className="ui-capsule-btn relative"
                >
                  <Bell size={14} />
                  {urgentCount > 0 && (
                    <span
                      className="ui-font-mono ml-1 rounded-full px-1.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--ui-coral-wash)",
                        color: "var(--ui-coral-text)",
                      }}
                    >
                      {urgentCount}
                    </span>
                  )}
                </button>

                {alertsOpen && (
                  <div
                    className="ui-pop-in absolute right-0 top-full z-50 mt-2.5 w-80 overflow-hidden rounded-xl p-3 backdrop-blur-xl"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--ui-surface-1) 96%, transparent)",
                      boxShadow: "var(--ui-shadow-pop)",
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Alerts
                      </p>
                      <StatusPill
                        tone={urgentCount > 0 ? "coral" : "mint"}
                        label={urgentCount > 0 ? `${urgentCount} urgent` : "Clear"}
                        hideIcon
                      />
                    </div>
                    {urgentCount === 0 ? (
                      <p className="mt-2 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        No expiring claims under 24 hours right now.
                      </p>
                    ) : (
                      <Link
                        href="/reconciliation"
                        onClick={() => setAlertsOpen(false)}
                        className="mt-2.5 block rounded-lg p-2.5 text-[12px] font-medium"
                        style={{ backgroundColor: "var(--ui-coral-wash)", color: "var(--ui-coral-text)" }}
                      >
                        {urgentCount} claim{urgentCount === 1 ? "" : "s"} expiring within 24 hours. Review →
                      </Link>
                    )}
                    <div
                      className="mt-3 flex justify-between border-t pt-2.5 text-[12px]"
                      style={{ borderColor: "var(--ui-rule)" }}
                    >
                      <Link
                        href="/alerts"
                        onClick={() => setAlertsOpen(false)}
                        style={{ color: "var(--ui-brand-text)", fontWeight: 500 }}
                      >
                        Stockout alerts
                      </Link>
                      <Link
                        href="/actions"
                        onClick={() => setAlertsOpen(false)}
                        style={{ color: "var(--ui-text-muted)" }}
                      >
                        Action centre
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Premium Profile Pill & Rich Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                aria-label="Account menu"
                className="ui-btn-secondary gap-2 px-1.5 sm:pr-2.5"
                style={{ minHeight: "36px", borderRadius: "999px" }}
              >
                <span
                  className="ui-font-mono flex h-6.5 w-6.5 items-center justify-center rounded-full text-[10px] font-semibold"
                  style={{
                    backgroundColor: "var(--ui-brand-bg)",
                    color: "var(--ui-on-brand)",
                    boxShadow: "0 0 0 2px var(--ui-brand-wash)",
                  }}
                >
                  {initials(user.name)}
                </span>
                <span className="hidden text-left xl:block">
                  <span className="block max-w-[110px] truncate text-[12px] font-semibold leading-tight" style={{ color: "var(--ui-text-primary)" }}>
                    {user.name}
                  </span>
                  <span className="block text-[10px] leading-tight" style={{ color: "var(--ui-text-subtle)" }}>
                    {roleDisplayLabel(role)}
                  </span>
                </span>
                <ChevronDown
                  size={12}
                  className={`hidden transition-transform duration-150 sm:block ${profileOpen ? "rotate-180" : ""}`}
                  style={{ color: "var(--ui-text-subtle)" }}
                />
              </button>

              {profileOpen && (
                <div
                  className="ui-pop-in absolute right-0 top-full z-50 mt-2.5 w-64 overflow-hidden rounded-xl p-1.5 backdrop-blur-xl"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--ui-surface-1) 96%, transparent)",
                    boxShadow: "var(--ui-shadow-pop)",
                  }}
                >
                  <div className="border-b px-2.5 py-2.5" style={{ borderColor: "var(--ui-rule)" }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {user.name}
                      </p>
                      <StatusPill label={roleDisplayLabel(role)} tone="brand" hideIcon />
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {user.email}
                    </p>
                  </div>

                  {/* Inline Segmented Theme Control */}
                  <div className="border-b px-2.5 py-2.5" style={{ borderColor: "var(--ui-rule)" }}>
                    <p className="mb-1.5 text-[11px] font-medium" style={{ color: "var(--ui-text-subtle)" }}>
                      Appearance
                    </p>
                    <div
                      className="grid grid-cols-3 gap-1 rounded-lg p-0.5"
                      style={{ backgroundColor: "var(--ui-surface-2)" }}
                    >
                      {(["light", "dark", "system"] as UiThemePref[]).map((opt) => {
                        const active = themePref === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setThemePref(opt);
                              setResolvedTheme(persistThemePref(opt));
                            }}
                            className="flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium capitalize transition-colors"
                            style={{
                              backgroundColor: active ? "var(--ui-surface-1)" : "transparent",
                              color: active ? "var(--ui-brand-text)" : "var(--ui-text-muted)",
                              boxShadow: active ? "var(--ui-shadow-sm)" : "none",
                            }}
                          >
                            {opt === "light" ? <Sun size={11} /> : opt === "dark" ? <Moon size={11} /> : <Monitor size={11} />}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={toggleDensity}
                      className="mt-2 flex w-full items-center justify-between rounded-md px-1.5 py-1 text-[11.5px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      <span>Row density</span>
                      <span className="font-semibold capitalize" style={{ color: "var(--ui-text-primary)" }}>
                        {density}
                      </span>
                    </button>
                  </div>

                  <Link
                    href="/enterprise"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px]"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    <ShieldCheck size={14} style={{ color: "var(--ui-text-muted)" }} />
                    Security and preferences
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px]"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    <Settings size={14} style={{ color: "var(--ui-text-muted)" }} />
                    Settings
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setShowLogoutConfirm(true);
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg border-t px-2.5 py-2 text-left text-[12.5px]"
                    style={{
                      borderColor: "var(--ui-rule)",
                      color: "var(--ui-coral-text)",
                    }}
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Single Slim Conditional Billing Status Bar */}
        {billingState.banner && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-[12px] font-medium sm:px-5 lg:px-7"
            style={{
              backgroundColor:
                billingState.banner.tone === "coral"
                  ? "var(--ui-coral-wash)"
                  : "var(--ui-amber-wash)",
              color:
                billingState.banner.tone === "coral"
                  ? "var(--ui-coral-text)"
                  : "var(--ui-amber-text)",
              borderColor: "var(--ui-rule)",
            }}
          >
            <span>{billingState.banner.message}</span>
            {billingState.banner.ctaHref && billingState.banner.ctaLabel && (
              <Link
                href={billingState.banner.ctaHref}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                {billingState.banner.ctaLabel} →
              </Link>
            )}
          </div>
        )}

        {/* Workspace Main */}
        <main
          id="workspace-content"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[1480px] flex-1 px-3 py-4 sm:px-5 sm:py-5 lg:px-7"
        >
          {!routeAllowed && activeItem ? (
            <div className="ui-surface-1 p-6" role="status">
              <h2 className="text-[16px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Workspace access required
              </h2>
              <p className="mt-1.5 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
                This page is restricted to {activeItem.allowedRoles.join(", ")} roles. Switch workspaces or ask the workspace owner for access.
              </p>
              <Link href="/dashboard" className="ui-btn-primary mt-4">
                Return to overview
              </Link>
            </div>
          ) : (
            <div className="min-w-0" style={{ display: "flex", flexDirection: "column", gap: "var(--ui-section-gap)" }}>
              {children}
            </div>
          )}
        </main>
      </div>

      <CommandPalette key={activeOrganization.id + user.id + user.role} scope={activeOrganization.id + ":" + user.id + ":" + user.role}
        role={role}
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        darkMode={resolvedTheme === "dark"}
        onToggleDark={() => {
          const next: UiThemePref = resolvedTheme === "dark" ? "light" : "dark";
          setThemePref(next);
          setResolvedTheme(persistThemePref(next));
        }}
      />

      {/* Floating Round AI Finance Copilot Bubble with Smooth Hover Reveal */}
      {canRoleAccess(role, ["founder", "ca"]) && pathname !== "/intelligence" && (
        <div
          data-testid="ai-copilot-floating-orb"
          className="group fixed right-5 bottom-5 z-40 flex flex-col items-end"
        >
          {/* Hover / Focus Popover Card (pb-3 keeps seamless pointer bridge to the round orb) */}
          <div className="pointer-events-none invisible absolute right-0 bottom-full pb-3 opacity-0 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100">
            <div className="ui-ai-hover-card w-72 translate-y-2 scale-95 rounded-2xl p-4 backdrop-blur-xl transition-transform duration-200 ease-out group-hover:translate-y-0 group-hover:scale-100 group-focus-within:translate-y-0 group-focus-within:scale-100">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{
                      background: "var(--ui-rail-active-bg)",
                      color: "var(--ui-on-brand)",
                    }}
                  >
                    <Sparkles size={14} />
                  </span>
                  <span
                    className="text-[12px] font-semibold"
                    style={{ color: "var(--ui-rail-muted)" }}
                  >
                    AI Finance Copilot
                  </span>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: "var(--ui-rail-surface)",
                    color: "var(--ui-donut-bigbasket)",
                  }}
                >
                  Cited AI
                </span>
              </div>

              <p
                className="mt-2 text-[13px] font-semibold leading-snug"
                style={{ color: "var(--ui-rail-text)" }}
              >
                Get deeper insights with cited ledger answers
              </p>
              <p
                className="mt-1 text-[11.5px] leading-4"
                style={{ color: "var(--ui-rail-subtle)" }}
              >
                Ask about margin shifts, expiring SLA disputes, or rate-card overcharges.
              </p>

              <Link
                href="/intelligence"
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-semibold transition-opacity hover:opacity-95"
                style={{
                  background: "var(--ui-rail-active-bg)",
                  boxShadow: "var(--ui-rail-active-shadow)",
                  color: "var(--ui-on-brand)",
                }}
              >
                <span>Ask AI</span>
                <ArrowRight size={13.5} />
              </Link>
            </div>
          </div>

          {/* Round Floating Orb Trigger */}
          <Link
            href="/intelligence"
            aria-label="Ask AI Finance Copilot"
            className="relative flex h-13 w-13 items-center justify-center rounded-full transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-105"
          >
            <span
              aria-hidden="true"
              className="ui-ai-orb-ring pointer-events-none absolute inset-0 rounded-full"
            />
            <span className="ui-ai-orb relative flex h-13 w-13 items-center justify-center rounded-full">
              <Sparkles size={21} />
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full border-2"
                style={{
                  backgroundColor: "var(--ui-donut-bigbasket)",
                  borderColor: "var(--ui-rail-text)",
                }}
              />
            </span>
          </Link>
        </div>
      )}

      <ConfirmDialog
        open={showLogoutConfirm}
        title="Sign out of PulseShelf?"
        description={`You will need to sign in again to access ${activeOrganization.name}.`}
        confirmLabel={loggingOut ? "Signing out..." : "Sign out"}
        cancelLabel="Stay signed in"
        destructive
        busy={loggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={handleSignOut}
      />
    </div>
  );
}
