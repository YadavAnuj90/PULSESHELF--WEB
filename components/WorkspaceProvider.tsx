"use client";

import ReportDates from "./ReportDates";
import { Fragment, createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import AppShell, { type ShellOrganization, type ShellUser } from "@/components/AppShell";
import { AppShellV2, DateRangePicker, PageHeader } from "@/components/ui-v2";
import { findGroupByPath, findNavItemByPath } from "@/lib/nav-registry";
import { normalizeRole } from "@/lib/rbac";
import { applyUiTheme, isUiV2Enabled, readStoredThemePref } from "@/lib/ui-v2";
import {
  ApiClientError,
  apiFetch,
  cachedApiFetch,
  clearToken,
  getCachedApi,
  invalidateApiCache,
  saveToken,
} from "@/lib/api";

export interface WorkspaceBillingAccess {
  end: string;
  status: string;
  days: number;
  graceDays?: number;
  graceEndsAt?: string | null;
  graceDaysLeft?: number;
  writable: boolean;
  plan: string;
}

export interface WorkspaceMeResponse {
  rbac?: { canExportTally: boolean; effectiveRole?: string };
  billing?: WorkspaceBillingAccess | null;
  user: ShellUser;
  activeOrganization: ShellOrganization;
  organizations: ShellOrganization[];
}

interface WorkspaceContextValue {
  me: WorkspaceMeResponse | null;
  loadingMe: boolean;
  workspaceEpoch: number;
  reloadMe: () => Promise<void>;
  switchOrganization: (organizationId: string) => Promise<void>;
  setHeaderMeta: (title: string, subtitle?: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const WORKSPACE_ROUTES = [
  "/dashboard",
  "/growth/collection",
  "/growth/search-rank",
  "/growth/pricing",
  "/growth/ads",
  "/financial-overview",
  "/intelligence",
  "/portfolio",
  "/claims",
  "/actions",
  "/enterprise",
  "/market",
  "/imports",
  "/reconciliation",
  "/profitability",
  "/margins",
  "/finance",
  "/skus",
  "/alerts",
  "/oms",
  "/wms",
  "/replenishment",
  "/dark-stores",
  "/availability",
  "/stockouts",
  "/supply",
  "/tax",
  "/settings",
];

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const v2 = isUiV2Enabled();
  const [me, setMe] = useState<WorkspaceMeResponse | null>(() =>
    getCachedApi<WorkspaceMeResponse>("/api/auth/me"),
  );
  const [meFailed, setMeFailed] = useState(false);
  const [loadingMe, setLoadingMe] = useState<boolean>(() => !getCachedApi("/api/auth/me"));
  const [workspaceEpoch, setWorkspaceEpoch] = useState(0);
  const [headerTitle, setHeaderTitle] = useState<string | undefined>(undefined);
  const [headerSubtitle, setHeaderSubtitle] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (v2) {
      applyUiTheme(readStoredThemePref());
    }
  }, [v2]);

  const loadMe = useCallback(async () => {
    setLoadingMe(true);
    setMeFailed(false);
    try {
      const res = await cachedApiFetch<WorkspaceMeResponse>("/api/auth/me");
      setMe(res);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearToken();
        setMe(null);
        router.replace("/login?session=expired");
      } else {
        setMeFailed(true);
      }
    } finally {
      setLoadingMe(false);
    }
  }, [router]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  useEffect(() => {
    if (!me) return;
    const timer = setTimeout(() => {
      for (const href of WORKSPACE_ROUTES) {
        router.prefetch(href);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [me, router]);

  const reloadMe = useCallback(async () => {
    invalidateApiCache();
    await loadMe();
    setWorkspaceEpoch((e) => e + 1);
  }, [loadMe]);

  const switchOrganization = useCallback(
    async (organizationId: string) => {
      const res = await apiFetch<{ ok: true; token: string }>("/api/workspace/switch", {
        method: "POST",
        body: JSON.stringify({ organizationId }),
      });
      saveToken(res.token);
      await loadMe();
      setWorkspaceEpoch((e) => e + 1);
    },
    [loadMe],
  );

  const setHeaderMeta = useCallback((title: string, subtitle?: string) => {
    setHeaderTitle(title);
    setHeaderSubtitle(subtitle);
  }, []);

  if (loadingMe && !me) {
    return (
      <div
        data-ui-v2={v2 ? "true" : undefined}
        className="flex min-h-screen items-center justify-center gap-3 text-sm"
        style={v2 ? { backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-muted)" } : undefined}
      >
        <Loader2 className="animate-spin" size={18} style={v2 ? { color: "var(--ui-brand-text)" } : undefined} />
        <span>Loading PulseShelf workspace...</span>
      </div>
    );
  }

  if (meFailed) return <WorkspaceLoadError retry={loadMe} />;
  if (!me) {
    return (
      <div
        data-ui-v2={v2 ? "true" : undefined}
        className="flex min-h-screen flex-col items-center justify-center gap-4"
        style={v2 ? { backgroundColor: "var(--ui-canvas)", color: "var(--ui-text-primary)" } : undefined}
      >
        <p className="text-sm" style={v2 ? { color: "var(--ui-text-muted)" } : undefined}>
          Your session expired or you are not logged in.
        </p>
        <Link href="/login" className={v2 ? "ui-btn-primary" : "btn-brand rounded-xl px-5 py-3 text-sm"}>
          Log in
        </Link>
      </div>
    );
  }

  const effectiveRole = normalizeRole(me.rbac?.effectiveRole ?? me.user.role);

  return (
    <WorkspaceContext.Provider
      value={{
        me,
        loadingMe,
        workspaceEpoch,
        reloadMe,
        switchOrganization,
        setHeaderMeta,
      }}
    >
      {v2 ? (
        <AppShellV2
          user={{ ...me.user, role: effectiveRole }}
          activeOrganization={me.activeOrganization}
          organizations={me.organizations}
          billing={me.billing ?? null}
          onSwitchOrganization={switchOrganization}
        >
          <Fragment key={me.activeOrganization.id + ":" + effectiveRole}>
            {children}
          </Fragment>
        </AppShellV2>
      ) : (
        <AppShell
          title={headerTitle ?? me.activeOrganization.name}
          subtitle={headerSubtitle}
          user={{ ...me.user, role: me.rbac?.effectiveRole ?? me.user.role }}
          activeOrganization={me.activeOrganization}
          organizations={me.organizations}
          billing={me.billing ?? null}
          onSwitchOrganization={switchOrganization}
          onWorkspaceCreated={reloadMe}
        >
          <Fragment key={me.activeOrganization.id + ":" + me.rbac?.effectiveRole}>
            {children}
          </Fragment>
        </AppShell>
      )}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return ctx;
}

const DATE_FILTER_PATHS = ["/portfolio", "/financial-overview", "/enterprise"];

function InlineReportDateFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const [range, setRange] = useState({ from: "", to: "" });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const saved = new URLSearchParams(sessionStorage.getItem("ps:dates") || "");
    setRange({
      from: urlParams.get("from") || saved.get("from") || "",
      to: urlParams.get("to") || saved.get("to") || "",
    });
  }, [pathname]);

  function apply(next: { from: string; to: string }) {
    setRange(next);
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    const saved = new URLSearchParams();
    if (next.from) {
      q.set("from", next.from);
      saved.set("from", next.from);
    } else {
      q.delete("from");
    }
    if (next.to) {
      q.set("to", next.to);
      saved.set("to", next.to);
    } else {
      q.delete("to");
    }
    if (saved.toString()) sessionStorage.setItem("ps:dates", saved.toString());
    else sessionStorage.removeItem("ps:dates");
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    window.dispatchEvent(new CustomEvent("ps:dates-change", { detail: next }));
  }

  return (
    <DateRangePicker
      from={range.from}
      to={range.to}
      onChange={apply}
      placeholder="All dates (IST)"
      className="w-52"
    />
  );
}

export function WorkspacePageFrame({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { setHeaderMeta } = useWorkspace();
  const pathname = usePathname();
  const v2 = isUiV2Enabled();
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHeaderMeta(title, subtitle);
  }, [title, subtitle, setHeaderMeta]);

  useEffect(() => {
    if (!v2) {
      setSlot(document.getElementById("workspace-header-actions"));
    }
  }, [v2]);

  if (v2) {
    const navItem = findNavItemByPath(pathname);
    const navGroup = findGroupByPath(pathname);
    const nextItem = navItem?.nextHref ? findNavItemByPath(navItem.nextHref) : undefined;
    const canonicalTitle = navItem?.label ?? title;
    const purposeText = navItem?.purpose ?? subtitle;
    const showDateRange = DATE_FILTER_PATHS.includes(pathname);

    return (
      <>
        <PageHeader
          eyebrow={navGroup?.label}
          title={canonicalTitle}
          purpose={purposeText}
          guide={navItem?.guide}
          nextHref={nextItem?.href}
          nextLabel={nextItem?.label}
          inlineControl={showDateRange ? <InlineReportDateFilter /> : undefined}
          actions={actions}
        />
        {children}
      </>
    );
  }

  return (
    <>
      <ReportDates />
      {actions && slot ? createPortal(actions, slot) : null}
      {children}
    </>
  );
}

export function WorkspaceSectionLoader({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex min-h-[42vh] items-center justify-center gap-3 text-sm font-medium"
      style={{ color: "var(--ui-text-muted)" }}
    >
      <Loader2 className="animate-spin" size={18} style={{ color: "var(--ui-brand-text)" }} />
      <span>{label}</span>
    </div>
  );
}

export function WorkspaceLoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="ui-surface-1 p-5 text-sm">
      <p style={{ color: "var(--ui-text-primary)" }}>
        Workspace data could not be loaded. Check your connection and try again.
      </p>
      <button type="button" className="ui-btn-primary mt-3" onClick={() => retry()}>
        Retry
      </button>
    </div>
  );
}

export function WorkspaceActionError({ message, dismiss }: { message: string; dismiss: () => void }) {
  return (
    <div
      role="alert"
      className="fixed right-4 bottom-4 z-[150] flex max-w-[min(90vw,30rem)] items-center gap-4 rounded-xl border p-4 text-sm shadow-lg"
      style={{
        backgroundColor: "var(--ui-coral-wash)",
        borderColor: "var(--ui-coral-text)",
        color: "var(--ui-coral-text)",
      }}
    >
      <span>{message}</span>
      <button type="button" className="font-semibold underline" onClick={dismiss}>
        Dismiss
      </button>
    </div>
  );
}
