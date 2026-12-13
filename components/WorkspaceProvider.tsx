"use client";
import ReportDates from "./ReportDates"

import { createContext, useCallback, useContext, useEffect, useState } from "react";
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

export interface WorkspaceMeResponse {
  rbac?: { canExportTally: boolean; effectiveRole?: string };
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
  "/portfolio","/claims","/actions","/enterprise","/market",
  "/imports",
  "/reconciliation",
  "/profitability",
  "/margins",
  "/finance",
  "/skus",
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
  const [loadingMe, setLoadingMe] = useState<boolean>(() => !getCachedApi("/api/auth/me"));
  const [workspaceEpoch, setWorkspaceEpoch] = useState(0);
  const [headerTitle, setHeaderTitle] = useState<string | undefined>(undefined);
  const [headerSubtitle, setHeaderSubtitle] = useState<string | undefined>(undefined);

  const loadMe = useCallback(async () => {
    try {
      const res = await cachedApiFetch<WorkspaceMeResponse>("/api/auth/me");
      setMe(res);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearToken();
        setMe(null);
        router.replace("/login?session=expired");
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
        onSwitchOrganization={switchOrganization}
        onWorkspaceCreated={reloadMe}
      >
        {children}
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
