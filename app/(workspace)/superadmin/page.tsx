"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  FileWarning,
  HardDrive,
  KeyRound,
  Layers,
  Lock,
  Mail,
  PauseCircle,
  PlayCircle,
  ReceiptIndianRupee,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import { SlideOverDrawer } from "@/components/pulseshelf/SlideOverDrawer";
import { ApiClientError, apiFetch } from "@/lib/api";
import { useTabSync } from "@/lib/use-tab-sync";

type TabId = "overview" | "workspaces" | "pipeline" | "growth" | "security";
const ALLOWED_TABS: readonly TabId[] = [
  "overview",
  "workspaces",
  "pipeline",
  "growth",
  "security",
];

interface SuperOverview {
  ok: true;
  generatedAt: string;
  infrastructure: {
    nodeEnv: string;
    uptimeSec: number;
    rssMb: number;
    requestsObserved: number;
    serverErrorsObserved: number;
    p95LatencyMs: number;
    database: {
      activeDriver: "mongodb" | "json";
      mongoConnected: boolean;
      transactionsEnabled: boolean;
      ready: boolean;
    };
    storage: { driver: string };
    queue: { driver: string; redisConfigured: boolean };
    integrations: {
      razorpayLive: boolean;
      razorpayWebhookProtected: boolean;
      resendEmail: boolean;
      inboundEmailHmacProtected: boolean;
      whatsappCloud: boolean;
      googleOAuth: boolean;
      microsoftOAuth: boolean;
    };
  };
  kpis: {
    totalOrganizations: number;
    liveOrganizations: number;
    sandboxOrganizations: number;
    suspendedOrganizations: number;
    paidTierOrganizations: number;
    tierCounts: { pilot: number; growth: number; scale: number; partner: number };
    estimatedMrrInr: number;
    estimatedArrInr: number;
    paidInvoicesInr: number;
    totalUsers: number;
    recentSignups30d: number;
    mfaEnabledUsers: number;
    totalSkus: number;
    activeClaimsCount: number;
    openClaimInr: number;
    recoveredClaimInr: number;
    totalImportBatches: number;
    failedBatchesCount: number;
    totalJobs: number;
    failedJobsCount: number;
    totalConnectors: number;
    failingConnectorsCount: number;
    totalAiDecisions: number;
    pilotLeadsCount: number;
    contactMessagesCount: number;
    publicScansCount: number;
  };
  recentFailures: Array<{
    id: string;
    organizationId: string;
    platform: string;
    fileName: string;
    errorCategory: string;
    failureReason: string;
    createdAt: string;
  }>;
  recentAudit: Array<{
    id: string;
    organizationId: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    resourceType: string;
    createdAt: string;
  }>;
}

interface TenantWorkspace {
  id: string;
  name: string;
  slug: string;
  ingestEmail: string;
  plan: "pilot" | "growth" | "scale" | "partner";
  workspaceMode: "LIVE" | "SANDBOX";
  gstin: string | null;
  channels: string[];
  memberCount: number;
  skuCount: number;
  batchCount: number;
  failedBatchCount: number;
  claimCount: number;
  openClaimInr: number;
  paidInvoicesInr: number;
  paidUntil: string | null;
  supportDays: number | null;
  suspended: boolean;
  createdAt: string;
}

interface PipelineData {
  batches: Array<{
    id: string;
    batchId: string;
    organizationName: string;
    platform: string;
    docType: string;
    fileName: string;
    status: string;
    rowCount: number;
    skippedDuplicateRows: number;
    errorCategory: string | null;
    failureReason: string | null;
    createdAt: string;
  }>;
  jobs: Array<{
    id: string;
    organizationName: string;
    type: string;
    status: string;
    attempts: number;
    errorCategory: string | null;
    errorMessage: string | null;
    createdAt: string;
  }>;
  connectors: Array<{
    id: string;
    organizationName: string;
    provider: string;
    accountLabel: string;
    status: string;
    autoSync: boolean;
    failures: number;
    lastError: string | null;
    lastTestedAt: string | null;
  }>;
}

interface GrowthData {
  pilotLeads: Array<{ id: string; name: string; email: string; role: string; createdAt: string }>;
  contactMessages: Array<{
    id: string;
    name: string;
    email: string;
    message: string;
    createdAt: string;
  }>;
  scans: Array<{
    id: string;
    fileName: string;
    platform: string;
    exceptionsCount: number;
    recoverableInr: number;
    createdAt: string;
  }>;
  invoices: Array<{
    id: string;
    organizationName: string;
    invoiceNumber: string;
    plan: string;
    billingCycle: string;
    totalAmountInr: number;
    status: string;
    issuedAt: string;
  }>;
}

interface GlobalUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
  tokenVersion: number;
  activeOrganizationName: string;
  createdAt: string;
  lastLoginAt: string | null;
}

interface GlobalAuditRow {
  id: string;
  organizationId: string;
  organizationName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  entryHash?: string;
  createdAt: string;
}

function fmtInr(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function fmtUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${sec % 60}s`;
}

const PLAN_BADGE: Record<string, string> = {
  partner: "border-emerald-300 bg-emerald-50 text-emerald-800",
  scale: "border-teal-300 bg-teal-50 text-teal-800",
  growth: "border-sky-300 bg-sky-50 text-sky-800",
  pilot: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function SuperAdminDashboardPage() {
  const { me, loadingMe } = useWorkspace();
  const [tab, setTab] = useState<TabId>("overview");
  useTabSync<TabId>("/superadmin", ALLOWED_TABS, setTab);

  const [overview, setOverview] = useState<SuperOverview | null>(null);
  const [workspaces, setWorkspaces] = useState<TenantWorkspace[]>([]);
  const [pipeline, setPipeline] = useState<PipelineData | null>(null);
  const [growth, setGrowth] = useState<GrowthData | null>(null);
  const [users, setUsers] = useState<GlobalUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<GlobalAuditRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [banner, setBanner] = useState("");

  // Filters
  const [wsSearch, setWsSearch] = useState("");
  const [wsPlanFilter, setWsPlanFilter] = useState("ALL");
  const [userSearch, setUserSearch] = useState("");

  // Tenant governance drawer
  const [selectedWs, setSelectedWs] = useState<TenantWorkspace | null>(null);
  const [govPlan, setGovPlan] = useState<TenantWorkspace["plan"]>("pilot");
  const [govMode, setGovMode] = useState<"LIVE" | "SANDBOX">("LIVE");
  const [govPaidUntil, setGovPaidUntil] = useState("");
  const [govSuspended, setGovSuspended] = useState(false);
  const [govReason, setGovReason] = useState("");
  const [savingGov, setSavingGov] = useState(false);

  // User session revoke modal/bar
  const [revokingUser, setRevokingUser] = useState<GlobalUserRow | null>(null);
  const [revokeReason, setRevokeReason] = useState("SuperAdmin security session reset");
  const [revokingBusy, setRevokingBusy] = useState(false);

  const isSuperAdmin = Boolean(me?.user?.isSuperAdmin || me?.rbac?.isSuperAdmin);

  const loadAll = useCallback(async (isManual = false) => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setErrorMsg("");
    try {
      const [ov, ws, pip, gr, us, al] = await Promise.all([
        apiFetch<SuperOverview>("/api/superadmin/overview"),
        apiFetch<{ ok: true; workspaces: TenantWorkspace[] }>("/api/superadmin/workspaces"),
        apiFetch<PipelineData & { ok: true }>("/api/superadmin/jobs-and-health"),
        apiFetch<GrowthData & { ok: true }>("/api/superadmin/leads-and-billing"),
        apiFetch<{ ok: true; users: GlobalUserRow[] }>("/api/superadmin/users"),
        apiFetch<{ ok: true; logs: GlobalAuditRow[] }>("/api/superadmin/audit-logs?limit=80"),
      ]);
      setOverview(ov);
      setWorkspaces(ws.workspaces);
      setPipeline(pip);
      setGrowth(gr);
      setUsers(us.users);
      setAuditLogs(al.logs);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : "Failed to load SuperAdmin telemetry.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!loadingMe) {
      void loadAll(false);
    }
  }, [loadingMe, loadAll]);

  const openGovernanceDrawer = (ws: TenantWorkspace) => {
    setSelectedWs(ws);
    setGovPlan(ws.plan);
    setGovMode(ws.workspaceMode);
    setGovPaidUntil(ws.paidUntil ? ws.paidUntil.slice(0, 10) : "");
    setGovSuspended(ws.suspended);
    setGovReason("");
  };

  const handleSaveGovernance = async () => {
    if (!selectedWs || govReason.trim().length < 3) {
      setErrorMsg("Provide a governance audit reason (min 3 characters).");
      return;
    }
    setSavingGov(true);
    setErrorMsg("");
    setBanner("");
    try {
      await apiFetch(`/api/superadmin/workspaces/${selectedWs.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          plan: govPlan,
          workspaceMode: govMode,
          paidUntil: govPaidUntil ? `${govPaidUntil}T23:59:59.000Z` : "",
          suspended: govSuspended,
          reason: govReason.trim(),
        }),
      });
      setBanner(`Updated governance for ${selectedWs.name} (${govPlan.toUpperCase()}).`);
      setSelectedWs(null);
      await loadAll(true);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : "Could not update workspace governance.",
      );
    } finally {
      setSavingGov(false);
    }
  };

  const handleRevokeUserSessions = async () => {
    if (!revokingUser || revokeReason.trim().length < 3) return;
    setRevokingBusy(true);
    setErrorMsg("");
    setBanner("");
    try {
      const res = await apiFetch<{ ok: true; email: string; tokenVersion: number }>(
        `/api/superadmin/users/${revokingUser.id}/revoke-sessions`,
        {
          method: "POST",
          body: JSON.stringify({ reason: revokeReason.trim() }),
        },
      );
      setBanner(
        `Revoked all active sessions for ${res.email} (new tokenVersion: v${res.tokenVersion}).`,
      );
      setRevokingUser(null);
      await loadAll(true);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : "Could not revoke user sessions.",
      );
    } finally {
      setRevokingBusy(false);
    }
  };

  const filteredWorkspaces = useMemo(() => {
    const q = wsSearch.trim().toLowerCase();
    return workspaces.filter((w) => {
      if (wsPlanFilter !== "ALL" && w.plan !== wsPlanFilter) return false;
      if (q) {
        const hay = `${w.name} ${w.slug} ${w.id} ${w.gstin ?? ""} ${w.ingestEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspaces, wsSearch, wsPlanFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.name} ${u.email} ${u.role} ${u.activeOrganizationName}`.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  if (!loadingMe && !isSuperAdmin) {
    return (
      <WorkspacePageFrame
        title="SuperAdmin Control Plane"
        subtitle="Zero-trust platform operations"
      >
        <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600">
            <Lock size={22} />
          </div>
          <h2 className="font-display mt-4 text-xl font-bold text-[#0B0F14]">
            SuperAdmin Clearance Required
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            This control plane is strictly restricted to platform operators listed in{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              SUPERADMIN_EMAILS
            </code>{" "}
            or granted{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              isSuperAdmin
            </code>{" "}
            in the identity store.
          </p>
          <Link
            href="/dashboard"
            className="btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
          >
            Return to Workspace Dashboard
          </Link>
        </div>
      </WorkspacePageFrame>
    );
  }

  return (
    <WorkspacePageFrame
      title="SuperAdmin Control Plane"
      subtitle="Platform revenue, tenant governance, queue health & global audit"
      actions={
        <button
          type="button"
          onClick={() => void loadAll(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0F14] transition hover:border-emerald-300 hover:text-[#047857] disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          Refresh Telemetry
        </button>
      }
    >
      <div className="space-y-6">
        {/* Top Obsidian-Emerald Platform Infrastructure Ribbon */}
        {overview && (
          <section className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-[#071117] via-[#0A1820] to-[#082B22] p-5 text-white shadow-lg">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-[#34D399]">
                  <Server size={19} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#34D399] uppercase">
                      PulseShelf Platform Plane
                    </span>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                      {overview.infrastructure.nodeEnv.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Uptime {fmtUptime(overview.infrastructure.uptimeSec)} · RSS{" "}
                    {overview.infrastructure.rssMb} MB · p95 latency{" "}
                    {overview.infrastructure.p95LatencyMs} ms ·{" "}
                    {overview.infrastructure.requestsObserved.toLocaleString("en-IN")} reqs
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                    overview.infrastructure.database.ready
                      ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-400/30 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  <Database size={12} />
                  DB: {overview.infrastructure.database.activeDriver.toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-slate-200">
                  <HardDrive size={12} className="text-[#34D399]" />
                  Vault: {overview.infrastructure.storage.driver.toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-slate-200">
                  <Cpu size={12} className="text-[#34D399]" />
                  Queue: {overview.infrastructure.queue.driver.toUpperCase()}
                </span>
              </div>
            </div>
          </section>
        )}

        {banner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{banner}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            <AlertTriangle size={15} className="shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading && !overview ? (
          <WorkspaceSectionLoader label="Loading global SuperAdmin telemetry…" />
        ) : overview ? (
          <>
            {/* 4 Executive Platform KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Active Run-Rate (MRR)</span>
                  <ReceiptIndianRupee size={16} className="text-[#059669]" />
                </div>
                <p className="font-mono mt-2 text-2xl font-bold text-[#0B0F14] tabular-nums">
                  {fmtInr(overview.kpis.estimatedMrrInr)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  ARR {fmtInr(overview.kpis.estimatedArrInr)} · Collected{" "}
                  {fmtInr(overview.kpis.paidInvoicesInr)}
                </p>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Tenant Workspaces</span>
                  <Building2 size={16} className="text-[#059669]" />
                </div>
                <p className="font-mono mt-2 text-2xl font-bold text-[#0B0F14] tabular-nums">
                  {overview.kpis.totalOrganizations}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {overview.kpis.liveOrganizations} LIVE · {overview.kpis.paidTierOrganizations} Paid ·{" "}
                  {overview.kpis.suspendedOrganizations} Suspended
                </p>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Claims &amp; Catalog Volume</span>
                  <Wallet size={16} className="text-[#059669]" />
                </div>
                <p className="font-mono mt-2 text-2xl font-bold text-[#0B0F14] tabular-nums">
                  {fmtInr(overview.kpis.openClaimInr)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {overview.kpis.activeClaimsCount} active claims · {overview.kpis.totalSkus} SKUs
                </p>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Users, Pipeline &amp; Funnel</span>
                  <Users size={16} className="text-[#059669]" />
                </div>
                <p className="font-mono mt-2 text-2xl font-bold text-[#0B0F14] tabular-nums">
                  {overview.kpis.totalUsers}{" "}
                  <span className="text-xs font-medium text-emerald-700">
                    (+{overview.kpis.recentSignups30d} / 30d)
                  </span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {overview.kpis.failedBatchesCount + overview.kpis.failedJobsCount} failed jobs ·{" "}
                  {overview.kpis.pilotLeadsCount} leads · {overview.kpis.publicScansCount} scans
                </p>
              </div>
            </div>

            {/* 5-Tab Sub-Navigation */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              {(
                [
                  ["overview", "Overview & Infra", Activity],
                  ["workspaces", `Tenants (${workspaces.length})`, Building2],
                  ["pipeline", "Ingestion & Connectors", Layers],
                  ["growth", "Leads, Scans & Billing", Sparkles],
                  ["security", `Users (${users.length}) & Audit`, ShieldCheck],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[#059669] bg-emerald-50 text-[#047857] shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0B0F14]"
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: OVERVIEW & INFRASTRUCTURE */}
            {tab === "overview" && (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Plan Tier Distribution & Integration Matrix */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Plan Distribution Across Tenants
                    </h3>
                    <div className="mt-4 space-y-3">
                      {(
                        [
                          ["Partner (₹39,999/mo)", overview.kpis.tierCounts.partner, "bg-emerald-600"],
                          ["Scale (₹24,999/mo)", overview.kpis.tierCounts.scale, "bg-teal-500"],
                          ["Growth (₹14,999/mo)", overview.kpis.tierCounts.growth, "bg-sky-500"],
                          ["Pilot (Free Trial)", overview.kpis.tierCounts.pilot, "bg-slate-400"],
                        ] as const
                      ).map(([label, count, color]) => {
                        const pct =
                          overview.kpis.totalOrganizations > 0
                            ? Math.round((count / overview.kpis.totalOrganizations) * 100)
                            : 0;
                        return (
                          <div key={label}>
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-700">{label}</span>
                              <span className="font-mono font-semibold text-[#0B0F14]">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                              <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Live Integration &amp; Security Gates
                    </h3>
                    <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
                      {[
                        ["Razorpay Live Keys", overview.infrastructure.integrations.razorpayLive],
                        ["Razorpay HMAC Guard", overview.infrastructure.integrations.razorpayWebhookProtected],
                        ["Resend Email API", overview.infrastructure.integrations.resendEmail],
                        ["@ingest HMAC Guard", overview.infrastructure.integrations.inboundEmailHmacProtected],
                        ["WhatsApp Cloud API", overview.infrastructure.integrations.whatsappCloud],
                        ["Redis BullMQ", overview.infrastructure.queue.redisConfigured],
                        ["Gmail OAuth Client", overview.infrastructure.integrations.googleOAuth],
                        ["Microsoft OAuth", overview.infrastructure.integrations.microsoftOAuth],
                      ].map(([label, ready]) => (
                        <div
                          key={String(label)}
                          className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2"
                        >
                          <span className="truncate font-medium text-slate-700">{String(label)}</span>
                          <span
                            className={`ml-2 shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              ready
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {ready ? "LIVE" : "OFF"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent Ingestion Failures & Latest Platform Audit Events */}
                <div className="space-y-6 lg:col-span-7">
                  <div className="card-corp rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                        Recent Failed Batches (Triage Queue)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("pipeline")}
                        className="text-xs font-semibold text-[#047857] hover:underline"
                      >
                        Inspect Pipeline →
                      </button>
                    </div>
                    {overview.recentFailures.length === 0 ? (
                      <p className="mt-4 rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-4 py-3 text-xs text-emerald-800">
                        Zero failed ingestion batches across all tenant workspaces.
                      </p>
                    ) : (
                      <div className="mt-3 divide-y divide-slate-100">
                        {overview.recentFailures.map((f) => (
                          <div key={f.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#0B0F14]">
                                {f.fileName} <span className="font-mono text-slate-400">({f.platform})</span>
                              </p>
                              <p className="mt-0.5 truncate text-rose-700">{f.failureReason}</p>
                            </div>
                            <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                              {f.errorCategory}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="card-corp rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                        Latest Hash-Chained Platform Events
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("security")}
                        className="text-xs font-semibold text-[#047857] hover:underline"
                      >
                        Full Audit Log →
                      </button>
                    </div>
                    <div className="mt-3 divide-y divide-slate-100">
                      {overview.recentAudit.slice(0, 7).map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                          <div className="min-w-0">
                            <span className="font-mono font-semibold text-[#047857]">{a.action}</span>
                            <span className="ml-2 text-slate-600">{a.actorEmail}</span>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-slate-400">
                            {new Date(a.createdAt).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TENANT WORKSPACES */}
            {tab === "workspaces" && (
              <div className="card-corp overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="relative min-w-[240px] flex-1 max-w-sm">
                    <Search
                      size={14}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={wsSearch}
                      onChange={(e) => setWsSearch(e.target.value)}
                      placeholder="Search brand, slug, GSTIN, @ingest…"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 text-xs text-[#0B0F14] outline-none focus:border-[#059669]"
                    />
                  </div>
                  <select
                    value={wsPlanFilter}
                    onChange={(e) => setWsPlanFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14]"
                  >
                    <option value="ALL">All Plan Tiers</option>
                    <option value="partner">Partner</option>
                    <option value="scale">Scale</option>
                    <option value="growth">Growth</option>
                    <option value="pilot">Pilot</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-[#F8FAFC] font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Workspace</th>
                        <th className="px-4 py-3">Plan &amp; Mode</th>
                        <th className="px-4 py-3">Footprint</th>
                        <th className="px-4 py-3">Open Claims</th>
                        <th className="px-4 py-3">Collected</th>
                        <th className="px-4 py-3">State</th>
                        <th className="px-5 py-3 text-right">Governance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredWorkspaces.map((ws) => (
                        <tr key={ws.id} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#0B0F14]">{ws.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {ws.slug} · {ws.gstin || "No GSTIN"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                PLAN_BADGE[ws.plan] ?? PLAN_BADGE.pilot
                              }`}
                            >
                              {ws.plan}
                            </span>
                            <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                              {ws.workspaceMode}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] text-slate-700">
                            {ws.memberCount} users · {ws.skuCount} SKUs · {ws.batchCount} batches
                          </td>
                          <td className="px-4 py-3.5 font-mono font-semibold text-[#0B0F14]">
                            {fmtInr(ws.openClaimInr)} ({ws.claimCount})
                          </td>
                          <td className="px-4 py-3.5 font-mono font-semibold text-emerald-700">
                            {fmtInr(ws.paidInvoicesInr)}
                          </td>
                          <td className="px-4 py-3.5">
                            {ws.suspended ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                                <PauseCircle size={11} /> SUSPENDED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                                <PlayCircle size={11} /> ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openGovernanceDrawer(ws)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0F14] transition hover:border-emerald-400 hover:text-[#047857]"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: INGESTION PIPELINE, JOBS & CONNECTORS */}
            {tab === "pipeline" && pipeline && (
              <div className="space-y-6">
                <div className="card-corp overflow-hidden rounded-2xl">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Recent Import Batches Across Workspaces ({pipeline.batches.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-[#F8FAFC] font-mono text-[10px] text-slate-500 uppercase">
                        <tr>
                          <th className="px-5 py-2.5">Workspace</th>
                          <th className="px-4 py-2.5">File &amp; Channel</th>
                          <th className="px-4 py-2.5">Rows</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-5 py-2.5">Diagnostic</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pipeline.batches.slice(0, 20).map((b) => (
                          <tr key={b.id}>
                            <td className="px-5 py-3 font-medium text-[#0B0F14]">
                              {b.organizationName}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-800">{b.fileName}</p>
                              <p className="font-mono text-[10px] text-slate-500">
                                {b.platform} · {b.docType}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-mono">
                              {b.rowCount}
                              {b.skippedDuplicateRows > 0 && (
                                <span className="ml-1 text-slate-400">
                                  ({b.skippedDuplicateRows} dup)
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                  b.status === "FAILED"
                                    ? "bg-rose-50 text-rose-700"
                                    : b.status === "COMPLETED"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-slate-600">
                              {b.failureReason || "Clean ingest"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Background Queue Jobs ({pipeline.jobs.length})
                    </h3>
                    <div className="mt-3 divide-y divide-slate-100 text-xs">
                      {pipeline.jobs.slice(0, 10).map((j) => (
                        <div key={j.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0B0F14]">
                              {j.type} · {j.organizationName}
                            </p>
                            {j.errorMessage && (
                              <p className="truncate text-rose-600">{j.errorMessage}</p>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-bold text-slate-700">
                            {j.status}
                          </span>
                        </div>
                      ))}
                      {pipeline.jobs.length === 0 && (
                        <p className="py-4 text-slate-500">No async jobs queued yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      ERP &amp; Inbox OAuth Connectors ({pipeline.connectors.length})
                    </h3>
                    <div className="mt-3 divide-y divide-slate-100 text-xs">
                      {pipeline.connectors.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0B0F14]">
                              {c.provider} · {c.organizationName}
                            </p>
                            <p className="truncate text-slate-500">
                              {c.lastError || `${c.accountLabel} · Failures: ${c.failures}`}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              c.failures > 0 || c.lastError
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>
                      ))}
                      {pipeline.connectors.length === 0 && (
                        <p className="py-4 text-slate-500">No external connectors configured.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: LEADS, PUBLIC SCANS & BILLING */}
            {tab === "growth" && growth && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="card-corp rounded-2xl p-5 lg:col-span-6">
                  <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                    Subscription GST Invoices ({growth.invoices.length})
                  </h3>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {growth.invoices.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div>
                          <p className="font-semibold text-[#0B0F14]">
                            {inv.organizationName} ·{" "}
                            <span className="font-mono uppercase">{inv.plan}</span>
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {inv.invoiceNumber} · {inv.billingCycle}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-bold text-[#0B0F14]">
                            {fmtInr(inv.totalAmountInr)}
                          </p>
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              inv.status === "PAID" ? "text-emerald-700" : "text-amber-700"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </div>
                      </div>
                    ))}
                    {growth.invoices.length === 0 && (
                      <p className="py-4 text-slate-500">No billing invoices recorded yet.</p>
                    )}
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-6">
                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Pilot Leads &amp; Contact Inquiries (
                      {growth.pilotLeads.length + growth.contactMessages.length})
                    </h3>
                    <div className="mt-3 divide-y divide-slate-100 text-xs">
                      {growth.pilotLeads.slice(0, 8).map((l) => (
                        <div key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div>
                            <p className="font-semibold text-[#0B0F14]">
                              {l.name} <span className="text-slate-500">({l.role})</span>
                            </p>
                            <p className="inline-flex items-center gap-1 font-mono text-[11px] text-[#047857]">
                              <Mail size={11} /> {l.email}
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                            PILOT
                          </span>
                        </div>
                      ))}
                      {growth.contactMessages.slice(0, 5).map((m) => (
                        <div key={m.id} className="py-2.5">
                          <p className="font-semibold text-[#0B0F14]">
                            {m.name} · <span className="font-mono text-[#047857]">{m.email}</span>
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-slate-600">{m.message}</p>
                        </div>
                      ))}
                      {growth.pilotLeads.length === 0 && growth.contactMessages.length === 0 && (
                        <p className="py-4 text-slate-500">No incoming leads yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="card-corp rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      2-Min Public CSV Leakage Scans ({growth.scans.length})
                    </h3>
                    <div className="mt-3 divide-y divide-slate-100 text-xs">
                      {growth.scans.slice(0, 8).map((s) => (
                        <div key={s.id} className="flex items-center justify-between gap-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#0B0F14]">{s.fileName}</p>
                            <p className="font-mono text-[10px] text-slate-500">
                              {s.platform} · {s.exceptionsCount} exceptions flagged
                            </p>
                          </div>
                          <span className="font-mono shrink-0 font-bold text-rose-600">
                            {fmtInr(s.recoverableInr)}
                          </span>
                        </div>
                      ))}
                      {growth.scans.length === 0 && (
                        <p className="py-4 text-slate-500">No public CSV scans submitted yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: USERS & GLOBAL AUDIT TRAIL */}
            {tab === "security" && (
              <div className="space-y-6">
                {revokingUser && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-rose-900">
                          Emergency Kill-Switch · Revoke all active JWT sessions for{" "}
                          <span className="font-mono">{revokingUser.email}</span>
                        </p>
                        <p className="text-[11px] text-rose-700">
                          Increments tokenVersion immediately (cannot be undone; user must log back
                          in).
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={revokeReason}
                          onChange={(e) => setRevokeReason(e.target.value)}
                          placeholder="Security reason…"
                          className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs text-[#0B0F14]"
                        />
                        <button
                          type="button"
                          disabled={revokingBusy || revokeReason.trim().length < 3}
                          onClick={() => void handleRevokeUserSessions()}
                          className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          {revokingBusy ? "Revoking…" : "Confirm Revoke"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevokingUser(null)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="card-corp overflow-hidden rounded-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Global User Accounts ({filteredUsers.length})
                    </h3>
                    <div className="relative min-w-[220px]">
                      <Search
                        size={14}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search user email, name, org…"
                        className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-[#0B0F14]"
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-[#F8FAFC] font-mono text-[10px] text-slate-500 uppercase">
                        <tr>
                          <th className="px-5 py-2.5">User</th>
                          <th className="px-4 py-2.5">Active Workspace</th>
                          <th className="px-4 py-2.5">Security</th>
                          <th className="px-4 py-2.5">Last Login</th>
                          <th className="px-5 py-2.5 text-right">Session Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredUsers.map((u) => (
                          <tr key={u.id}>
                            <td className="px-5 py-3">
                              <p className="font-semibold text-[#0B0F14]">
                                {u.name}{" "}
                                {u.isSuperAdmin && (
                                  <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-800">
                                    SUPERADMIN
                                  </span>
                                )}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {u.activeOrganizationName}{" "}
                              <span className="font-mono text-[10px] text-slate-400">
                                ({u.role})
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px]">
                              <span
                                className={`mr-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  u.mfaEnabled
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {u.mfaEnabled ? "MFA ON" : "NO MFA"}
                              </span>
                              <span className="text-slate-500">v{u.tokenVersion}</span>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                              {u.lastLoginAt
                                ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                                : "Never"}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setRevokingUser(u)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                <KeyRound size={11} /> Revoke Sessions
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card-corp overflow-hidden rounded-2xl">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                      Global Hash-Chained Audit Log ({auditLogs.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-[#F8FAFC] font-mono text-[10px] text-slate-500 uppercase">
                        <tr>
                          <th className="px-5 py-2.5">Timestamp</th>
                          <th className="px-4 py-2.5">Workspace</th>
                          <th className="px-4 py-2.5">Actor</th>
                          <th className="px-4 py-2.5">Action</th>
                          <th className="px-5 py-2.5">Chain Hash</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {auditLogs.map((l) => (
                          <tr key={l.id}>
                            <td className="px-5 py-2.5 font-mono text-[11px] text-slate-500">
                              {new Date(l.createdAt).toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-[#0B0F14]">
                              {l.organizationName}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                              {l.actorEmail} ({l.actorRole})
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#047857]">
                              {l.action}
                            </td>
                            <td className="px-5 py-2.5 font-mono text-[10px] text-slate-400">
                              {l.entryHash ? `${l.entryHash.slice(0, 12)}…` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Tenant Governance SlideOverDrawer */}
      <SlideOverDrawer
        open={Boolean(selectedWs)}
        onClose={() => setSelectedWs(null)}
        eyebrow="Tenant Governance Override"
        title={selectedWs?.name ?? ""}
        subtitle={selectedWs ? `${selectedWs.slug} · ${selectedWs.ingestEmail}` : undefined}
        icon={<Building2 size={18} />}
        footer={
          selectedWs ? (
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedWs(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingGov || govReason.trim().length < 3}
                onClick={() => void handleSaveGovernance()}
                className="btn-primary rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                {savingGov ? "Applying…" : "Save Governance Changes"}
              </button>
            </div>
          ) : undefined
        }
      >
        {selectedWs && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Org ID</p>
                <p className="mt-0.5 truncate font-semibold text-[#0B0F14]">{selectedWs.id}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Open Claims</p>
                <p className="mt-0.5 font-semibold text-[#047857]">
                  {fmtInr(selectedWs.openClaimInr)}
                </p>
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#0B0F14]">Subscription Tier</label>
              <select
                value={govPlan}
                onChange={(e) => setGovPlan(e.target.value as TenantWorkspace["plan"])}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14]"
              >
                <option value="pilot">Pilot (Free Trial)</option>
                <option value="growth">Growth (₹14,999/mo)</option>
                <option value="scale">Scale (₹24,999/mo)</option>
                <option value="partner">Partner (₹39,999/mo · 1–20 Brands)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#0B0F14]">Workspace Mode</label>
              <select
                value={govMode}
                onChange={(e) => setGovMode(e.target.value as "LIVE" | "SANDBOX")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14]"
              >
                <option value="LIVE">LIVE</option>
                <option value="SANDBOX">SANDBOX</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-[#0B0F14]">Paid Until (Optional ISO Date)</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="date"
                  value={govPaidUntil}
                  onChange={(e) => setGovPaidUntil(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#0B0F14]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setGovPaidUntil(
                      new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  +30d
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGovPaidUntil(
                      new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10),
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  +1yr
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-rose-200/80 bg-rose-50/50 px-3.5 py-3">
              <div>
                <p className="font-semibold text-rose-900">Suspend Tenant Access</p>
                <p className="text-[11px] text-rose-700">
                  Immediately blocks all API &amp; dashboard requests for this workspace.
                </p>
              </div>
              <input
                type="checkbox"
                checked={govSuspended}
                onChange={(e) => setGovSuspended(e.target.checked)}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <div>
              <label className="font-semibold text-[#0B0F14]">
                Mandatory Audit Reason <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={2}
                value={govReason}
                onChange={(e) => setGovReason(e.target.value)}
                placeholder="e.g., Activated Scale tier after NEFT payment #UTR-9021"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0B0F14] outline-none focus:border-[#059669]"
              />
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <FileWarning size={13} className="text-amber-600" />
              Logged permanently to the workspace&apos;s hash-chained AuditLog.
            </p>
          </div>
        )}
      </SlideOverDrawer>
    </WorkspacePageFrame>
  );
}
