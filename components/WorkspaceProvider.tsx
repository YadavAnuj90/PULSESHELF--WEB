"use client";
import ReportDates from "./ReportDates"

import { Fragment, createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import AppShell, { type ShellOrganization, type ShellUser } from "@/components/AppShell";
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
  "/growth/collection","/growth/search-rank","/growth/pricing","/growth/ads","/financial-overview",
  "/intelligence",
  "/portfolio","/claims","/actions","/enterprise","/market",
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
  const [me, setMe] = useState<WorkspaceMeResponse | null>(() =>
    getCachedApi<WorkspaceMeResponse>("/api/auth/me"),
  );
  const [meFailed, setMeFailed] = useState(false);
  const [loadingMe, setLoadingMe] = useState<boolean>(() => !getCachedApi("/api/auth/me"));
  const [workspaceEpoch, setWorkspaceEpoch] = useState(0);
  const [headerTitle, setHeaderTitle] = useState<string | undefined>(undefined);
  const [headerSubtitle, setHeaderSubtitle] = useState<string | undefined>(undefined);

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

  // Warm adjacent workspace route bundles once authenticated so tab switches have zero lag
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
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#F7F8FA] text-[#0B0F14]/80">
        <Loader2 className="animate-spin text-[#059669]" size={22} /> Loading PulseShelf
        Workspace...
      </div>
    );
  }

  if (meFailed) return <WorkspaceLoadError retry={loadMe} />;
  if (!me) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F7F8FA] text-[#0B0F14]">
        <p className="text-sm text-slate-600">Your session expired or you are not logged in.</p>
        <Link href="/login" className="btn-brand rounded-xl px-5 py-3 text-sm">
          Log in
        </Link>
      </div>
    );
  }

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
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHeaderMeta(title, subtitle);
  }, [title, subtitle, setHeaderMeta]);

  useEffect(() => {
    setSlot(document.getElementById("workspace-header-actions"));
  }, []);

  return (
    <>
      <ReportDates/>
      {actions && slot ? createPortal(actions, slot) : null}
      {children}
    </>
  );
}

export function WorkspaceSectionLoader({ label }: { label: string }) {
  return (
    <div role="status" className="flex min-h-[52vh] items-center justify-center gap-3 text-sm font-medium text-slate-600">
      <Loader2 className="animate-spin text-[#059669]" size={20} />
      <span>{label}</span>
    </div>
  );
}

export function WorkspaceLoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="card-corp rounded-xl p-5 text-sm">
      <p>Workspace data could not be loaded. Check your connection and try again.</p>
      <button type="button" className="btn-primary mt-3 rounded-xl px-4 py-2" onClick={() => retry()}>
        Retry
      </button>
    </div>
  );
}

export function WorkspaceActionError({ message, dismiss }: { message: string; dismiss: () => void }) {
  return (
    <div role="alert" className="fixed right-4 bottom-4 z-[150] flex max-w-[min(90vw,30rem)] items-center gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 shadow-lg">
      <span>{message}</span>
      <button type="button" className="font-semibold underline" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
