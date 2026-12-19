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
  Loader2,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  UserCog,
  X,
} from "lucide-react";
import Logo from "../Logo";
import {
  ADMIN_NAV_ITEMS,
  ADMIN_ROLE_META,
  canAccessAdminRoute,
} from "../../lib/permissions";
import { usePlatformAuth } from "./PlatformAuthContext";

const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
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

  useEffect(() => {
    if (!showLogoutConfirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loggingOut) {
        setShowLogoutConfirm(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showLogoutConfirm, loggingOut]);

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
      <div className="flex min-h-screen items-center justify-center bg-[#070B10]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-400" />
          <p className="font-mono text-xs tracking-wider text-slate-400 uppercase">
            Verifying L0 Platform Session...
          </p>
        </div>
      </div>
    );
  }

  if (!operator) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B10]">
        <p className="font-mono text-xs text-slate-400">
          Redirecting to Platform Operator Sign In...
        </p>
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
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <Link href="/admin" className="focus:outline-none">
            <Logo size={26} theme="dark" />
          </Link>
          <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300">
            L0
          </span>
        </div>

        <div className="px-3 py-4">
          {sections.map((section) => {
            const items = visibleNav.filter((i) => i.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section} className="mb-5 last:mb-0">
                <p className="mb-2 px-3 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                  {section}
                </p>
                <nav className="space-y-1">
                  {items.map((item) => {
                    const Icon = NAV_ICONS[item.href] ?? LayoutDashboard;
                    const active = checkPath === item.href || pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileNavOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                          active
                            ? "border border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                            : "border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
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

      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-[#0A1017] p-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${roleMeta.badgeClass}`}
            >
              {roleMeta.shortLabel}
            </span>
            <span className="font-mono text-[10px] text-emerald-400">MFA ACTIVE</span>
          </div>
          <p className="mt-2 truncate text-xs font-medium text-white">{operator.name}</p>
          <p className="truncate font-mono text-[11px] text-slate-400">{operator.email}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out Operator
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#070B10] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#0B1118] lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-[#0B1118] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#070B10]/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                    {title}
                  </h1>
                  <span className="hidden rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block">
                    AGGREGATE METADATA ONLY
                  </span>
                </div>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {actions}
              {session && (
                <Link
                  href="/admin/security"
                  className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D141C] px-2.5 py-1.5 font-mono text-[11px] text-slate-400 transition hover:border-slate-700 hover:text-slate-200 md:inline-flex"
                >
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span>Session {session.id.slice(0, 10)}</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8">
          {authorized ? (
            children
          ) : (
            <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-rose-500/30 bg-[#0D141C] p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">
                Role Access Restricted (403)
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Your current L0 operator role (<span className="font-mono text-slate-200">{operator.role}</span>)
                does not have permission to view this control plane module.
              </p>
              <Link
                href="/admin"
                className="mt-5 inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Return to Overview
              </Link>
            </div>
          )}
        </main>
      </div>

      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-logout-title"
          onClick={() => {
            if (!loggingOut) setShowLogoutConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-dropdown-in w-full max-w-[420px] overflow-hidden rounded-3xl border border-slate-800 bg-[#0D141C] shadow-[0_28px_80px_-16px_rgba(0,0,0,0.85)]"
          >
            <div className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-br from-[#0B1220] via-[#131C2B] to-[#0B1220] px-6 pb-5 pt-6">
              <div className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-rose-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rounded-full bg-emerald-500/12 blur-3xl" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/25 to-rose-600/10 text-rose-300 ring-1 ring-rose-400/40 shadow-[0_0_24px_rgba(244,63,94,0.3)]">
                  <LogOut className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setShowLogoutConfirm(false)}
                  aria-label="Close sign out dialog"
                  className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-300/90">
                  L0 Operator Session
                </p>
                <h2 id="admin-logout-title" className="mt-1 text-xl font-bold tracking-tight text-white">
                  Sign out operator console?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  This revokes your active platform session cookie on this device. MFA will be
                  required to sign back in.
                </p>
              </div>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div className="rounded-2xl border border-slate-800 bg-[#080D13] p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">{operator.name}</span>
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[9px] font-semibold ${roleMeta.badgeClass}`}
                  >
                    {roleMeta.shortLabel}
                  </span>
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                  {operator.email}
                </p>
                {session && (
                  <p className="mt-3 border-t border-slate-800 pt-2.5 font-mono text-[10px] text-slate-500">
                    Session ID: <span className="text-slate-300">{session.id.slice(0, 12)}</span>
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5 text-[11px] text-emerald-200/90">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>All operator actions remain sealed in the hash-chained audit trail.</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 bg-[#080D13]/80 px-6 py-4">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
                <kbd className="hidden rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono text-[9px] font-medium text-slate-400 sm:inline">
                  Esc
                </kbd>
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleConfirmLogout()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-rose-500 to-rose-600 px-4 text-xs font-semibold text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.55)] transition hover:from-rose-400 hover:to-rose-600 disabled:opacity-60"
              >
                {loggingOut ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signing out...
                  </>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" /> Yes, Sign Out
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
