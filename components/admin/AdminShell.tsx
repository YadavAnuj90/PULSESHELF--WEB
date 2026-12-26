"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  CreditCard,
  FileSearch,
  HeadphonesIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { BrandMarkV2, ConfirmDialog, StatusPill } from "@/components/ui-v2";
import {
  ADMIN_NAV_ITEMS,
  ADMIN_ROLE_META,
  canAccessAdminRoute,
} from "../../lib/permissions";
import { usePlatformAuth } from "./PlatformAuthContext";

const NAV_ICONS: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  "/admin": LayoutDashboard,
  "/admin/organizations": Building2,
  "/admin/users": Users,
  "/admin/staff": UserCog,
  "/admin/billing": CreditCard,
  "/admin/support": HeadphonesIcon,
  "/admin/system": Activity,
  "/admin/audit": FileSearch,
  "/admin/security": ShieldCheck,
};

const ADMIN_THEME_KEY = "ps_admin_theme_v2";

export default function AdminShell({
  title,
  subtitle,
  requiredPath,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  requiredPath?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { operator, session, loading, logout } = usePlatformAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(ADMIN_THEME_KEY);
      if (saved === "light" || saved === "dark") setTheme(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.uiTheme = theme;
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ADMIN_THEME_KEY, next);
      }
      return next;
    });
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  useEffect(() => {
    if (!loading && !operator) {
      router.replace("/admin/login");
    }
  }, [loading, operator, router]);

  if (loading) {
    return (
      <div
        data-ui-v2="true"
        data-ui-theme={theme}
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-muted)" }}
      >
        <p className="ui-font-mono text-xs">Verifying L0 platform session...</p>
      </div>
    );
  }

  if (!operator) {
    return (
      <div
        data-ui-v2="true"
        data-ui-theme={theme}
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-muted)" }}
      >
        <p className="ui-font-mono text-xs">Redirecting to platform operator sign in...</p>
      </div>
    );
  }

  const checkPath = requiredPath || pathname || "/admin";
  const authorized = canAccessAdminRoute(operator.role, checkPath);
  const roleMeta = ADMIN_ROLE_META[operator.role];
  const visibleNav = ADMIN_NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(operator.role),
  );
  const sections = ["Control Plane", "Operations", "Governance"] as const;

  const renderSidebarContent = () => (
    <div
      className="flex h-full flex-col justify-between border-r"
      style={{ backgroundColor: "var(--ui-sidebar)", borderColor: "var(--ui-rule)" }}
    >
      <div>
        <div
          className="flex h-[54px] items-center justify-between border-b px-4"
          style={{ borderColor: "var(--ui-rule)" }}
        >
          <Link href="/admin" className="focus:outline-none">
            <BrandMarkV2 />
          </Link>
          <StatusPill label="L0" tone="brand" hideIcon />
        </div>

        <div className="px-3 py-4">
          {sections.map((section) => {
            const items = visibleNav.filter((i) => i.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section} className="mb-4 last:mb-0">
                <p
                  className="mb-1.5 px-2.5 text-[11px] font-semibold"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  {section}
                </p>
                <nav className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = NAV_ICONS[item.href] ?? LayoutDashboard;
                    const active = checkPath === item.href || pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileNavOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors"
                        style={{
                          backgroundColor: active ? "var(--ui-brand-wash)" : "transparent",
                          color: active ? "var(--ui-brand-text)" : "var(--ui-text-muted)",
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        <Icon size={15} className="shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t p-3" style={{ borderColor: "var(--ui-rule)" }}>
        <div className="ui-surface-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleMeta.badgeClass}`}>
              {roleMeta.shortLabel}
            </span>
            <span className="ui-font-mono text-[10px] font-medium" style={{ color: "var(--ui-mint-text)" }}>
              MFA on
            </span>
          </div>
          <p className="mt-2 truncate text-[12.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
            {operator.name}
          </p>
          <p className="ui-font-mono truncate text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
            {operator.email}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="ui-btn-secondary mt-2.5 w-full justify-center text-[12px]"
          style={{ color: "var(--ui-coral-text)" }}
        >
          <LogOut size={13.5} />
          Sign out operator
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-ui-v2="true"
      data-ui-theme={theme}
      data-admin-portal="true"
      className="flex min-h-screen"
      style={{ backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-primary)" }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 border-0"
            style={{ backgroundColor: "var(--ui-backdrop)" }}
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-[248px]">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5"
              style={{ color: "var(--ui-text-muted)" }}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-20 flex min-h-[56px] flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-7"
          style={{ backgroundColor: "var(--ui-surface-1)", borderColor: "var(--ui-rule)" }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="ui-btn-secondary px-2 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={16} />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className="ui-font-display truncate text-[18px] font-semibold tracking-tight sm:text-[20px]"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {title}
                </h1>
                <StatusPill label="Aggregate only" tone="neutral" hideIcon className="hidden sm:inline-flex" />
              </div>
              {subtitle && (
                <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="ui-btn-secondary px-2"
              style={{ minHeight: "34px" }}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            {session && (
              <Link
                href="/admin/security"
                className="ui-btn-secondary hidden px-2.5 md:inline-flex"
                style={{ minHeight: "34px", color: "var(--ui-text-muted)" }}
              >
                <Lock size={12.5} style={{ color: "var(--ui-mint-text)" }} />
                <span className="ui-font-mono text-[11px]">{session.id.slice(0, 10)}</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-7">
          {authorized ? (
            children
          ) : (
            <div className="ui-surface-1 mx-auto mt-10 max-w-lg p-6 text-center">
              <h2 className="ui-font-display text-[17px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Role access restricted (403)
              </h2>
              <p className="mt-2 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
                Your L0 operator role (<span className="ui-font-mono">{operator.role}</span>) does not have permission for this module.
              </p>
              <Link href="/admin" className="ui-btn-primary mt-4">
                Return to overview
              </Link>
            </div>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={showLogoutConfirm}
        title="Sign out operator console?"
        description="This revokes your active platform session cookie on this device. MFA is required to sign back in."
        confirmLabel={loggingOut ? "Signing out..." : "Sign out"}
        cancelLabel="Cancel"
        destructive
        busy={loggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </div>
  );
}
