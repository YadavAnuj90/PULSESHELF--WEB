"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  FileCheck2,
  FileUp,
  MessageSquareText,
  Sparkles,
  X,
} from "lucide-react";
import type { ShellOrganization, ShellUser } from "@/components/AppShell";
import {
  useWorkspace,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
} from "@/components/WorkspaceProvider";
import {
  ApiClientError,
  apiFetch,
  cachedApiFetch,
  getCachedApi,
  getStoredToken,
} from "@/lib/api";

interface ReconciliationRow {
  id: string;
  batchId: string;
  sourceRowNumber: number;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes";
  poNumber: string;
  debitNoteNumber?: string;
  sku: string;
  internalSku: string;
  model: "OUTRIGHT" | "SOR";
  issueType: string;
  poQty: number;
  invoicedQty: number;
  grnAcceptedQty: number;
  soldUnits?: number;
  closingStock?: number;
  expectedPayoutInr: number;
  actualPayoutInr: number;
  amountInr: number;
  deadlineHours: number;
  parserVersion: string;
  status: "OPEN" | "DISPUTE_READY" | "DISPUTE_SUBMITTED" | "CLAIMS_SUSPENSE" | "RECOVERED";
}

interface ChannelStat {
  platform: "Blinkit" | "Zepto" | "Instamart";
  grossSalesInr: number;
  commissionInr: number;
  adSpendInr: number;
  leakageInr: number;
  netMarginInr: number | null;
}

interface WorkspaceOverview {
  user: ShellUser;
  activeOrganization: ShellOrganization;
  organizations: ShellOrganization[];
  rbac: {
    effectiveRole?: string;
    canViewCogs: boolean;
    canExportTally: boolean;
    canSwitchBrands: boolean;
  };
  kpis: {
    recoverableInr: number;
    openDisputes: number;
    urgentDeadlines: number;
    section52TcsInr: number;
    section194OTdsInr: number;
    claimsSuspenseInr: number;
    netContributionPct?: number | null;
    netContributionInr?: number | null;
    skuCount?: number;
    outrightCount?: number;
    sorCount?: number;
    unmappedCount?: number;
    archivedBatchesCount?: number;
    adWasteBleedDailyInr?: number;
    oosClustersCount?: number;
    adSavingsDailyInr?: number;
    pausedCampaignsCount?: number;
    bankUtrShortfallInr?: number;
    bankUtrMatchedCount?: number;
    cnPendingInr?: number;
    cnTiedGstr2bInr?: number;
    pinCodeOosCount?: number;
  };
  onboardingChecklist?: {
    completedCount: number;
    totalSteps: number;
    progressPct: number;
    steps: Array<{
      key: "gstin" | "rate_cards" | "skus" | "imports" | "recovery_or_erp";
      title: string;
      description: string;
      completed: boolean;
      href: string;
    }>;
  };
  channelBreakdown?: ChannelStat[];
  exceptions: ReconciliationRow[];
}

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatCompactLakhs(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  return formatInr(n);
}

const STATUS_STYLE: Record<string, string> = {
  OPEN: "border border-amber-200 bg-amber-50 text-amber-700",
  DISPUTE_READY: "border border-rose-200 bg-rose-50 text-rose-700",
  DISPUTE_SUBMITTED: "border border-teal-200 bg-teal-50 text-[#047857]",
  CLAIMS_SUSPENSE: "border border-emerald-200 bg-emerald-50 text-[#047857]",
  RECOVERED: "border border-slate-200 bg-slate-100 text-slate-600",
};

interface PortfolioResponse {
  ok: true;
  totalBrands: number;
  totalSkus: number;
  totalRecoverableInr: number;
  totalUrgentDeadlines: number;
  brands: {
    id: string;
    name: string;
    slug: string;
    workspaceMode: "LIVE" | "SANDBOX";
    isActive: boolean;
    effectiveRole: string;
    skuCount: number;
    openDisputes: number;
    urgentDeadlines: number;
    recoverableInr: number;
    grossSalesInr: number;
    netContributionInr: number | null;
  }[];
}

interface PostureSnapshot {
  taxGapInr: number | null;
  compliancePct: number | null;
  driftOverchargeInr: number | null;
  recoveryRatePct: number | null;
  connectorsCount: number;
}

export default function DashboardPage() {
  const { workspaceEpoch, reloadMe, switchOrganization } = useWorkspace();
  const [checklistDismissed, setChecklistDismissed] = useState(false);
  const [data, setData] = useState<WorkspaceOverview | null>(() =>
    getCachedApi<WorkspaceOverview>("/api/workspace/overview")
  );
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(() =>
    getCachedApi<PortfolioResponse>("/api/workspace/portfolio")
  );
  const [posture, setPosture] = useState<PostureSnapshot>({
    taxGapInr: null,
    compliancePct: null,
    driftOverchargeInr: null,
    recoveryRatePct: null,
    connectorsCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(
    () => !getCachedApi("/api/workspace/overview")
  );
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [channelFilter, setChannelFilter] = useState<
    "ALL" | "Blinkit" | "Zepto" | "Instamart" | "Minutes"
  >("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "OUTRIGHT" | "SOR" | "CLAIMS_SUSPENSE">("ALL");
  const [selectedRow, setSelectedRow] = useState<ReconciliationRow | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [res, portRes, taxRes, driftRes, reconRes, connRes] = await Promise.all([
        cachedApiFetch<WorkspaceOverview>("/api/workspace/overview"),
        cachedApiFetch<PortfolioResponse>("/api/workspace/portfolio").catch(() => null),
        cachedApiFetch<{
          summary: { totalUnclaimedStatutoryCashInr: number; complianceScorePct: number };
        }>("/api/tax/reconcile").catch(() => null),
        cachedApiFetch<{ summary: { totalOverchargeRecoverableInr: number } }>(
          "/api/rate-cards/drift-audit"
        ).catch(() => null),
        cachedApiFetch<{ recoveryStats?: { recoveryRatePct: number } }>(
          "/api/reconciliation"
        ).catch(() => null),
        cachedApiFetch<{ connections: unknown[] }>("/api/connectors").catch(() => null),
      ]);
      setData(res);
      setPortfolio(portRes);
      setPosture({
        taxGapInr: taxRes?.summary.totalUnclaimedStatutoryCashInr ?? null,
        compliancePct: taxRes?.summary.complianceScorePct ?? null,
        driftOverchargeInr: driftRes?.summary.totalOverchargeRecoverableInr ?? null,
        recoveryRatePct: reconRes?.recoveryStats?.recoveryRatePct ?? null,
        connectorsCount: connRes?.connections?.length ?? 0,
      });
      setError("");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        return;
      }
      setError(err instanceof ApiClientError ? err.message : "Failed to load workspace.");
    } finally {
      setLoading(false);
    }
  }, [workspaceEpoch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleSwitchOrg(organizationId: string) {
    setSelectedRow(null);
    await switchOrganization(organizationId);
  }

  async function handleQuickUpload(file: File) {
    setUploading(true);
    try {
      const platform = file.name.toLowerCase().includes("zepto")
        ? "Zepto"
        : file.name.toLowerCase().includes("instamart")
          ? "Instamart"
          : "Blinkit";
      const docType = file.name.toLowerCase().endsWith(".pdf")
        ? "DEBIT_NOTE"
        : "GRN";

      const fd = new FormData();
      fd.append("file", file);
      fd.append("platform", platform);
      fd.append("docType", docType);
      fd.append("fileName", file.name);

      await apiFetch("/api/imports/upload", {
        method: "POST",
        body: fd,
      });
      await loadOverview();
    } finally {
      setUploading(false);
    }
  }

  async function downloadProtectedCsv(path: string, fallbackName: string) {
    const token = getStoredToken();
    const res = await fetch(path, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fallbackName;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleStatusChange(
    id: string,
    status: ReconciliationRow["status"]
  ) {
    setUpdatingStatus(true);
    try {
      const res = await apiFetch<{ ok: true; item: ReconciliationRow }>(
        `/api/reconciliation/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      setSelectedRow(res.item);
      await loadOverview();
    } finally {
      setUpdatingStatus(false);
    }
  }

  if (loading && !data) {
    return (
      <WorkspacePageFrame title="Command Center">
        <WorkspaceSectionLoader label="Loading PulseShelf Command Center..." />
      </WorkspacePageFrame>
    );
  }

  if (error || !data) {
    return (
      <WorkspacePageFrame title="Command Center">
        <div className="glass flex flex-col items-center justify-center gap-4 rounded-2xl p-8 text-center">
          <p className="text-danger">{error || "Could not load dashboard."}</p>
          <button
            type="button"
            onClick={() => loadOverview()}
            className="btn-primary rounded-xl px-5 py-2.5 text-sm"
          >
            Retry
          </button>
        </div>
      </WorkspacePageFrame>
    );
  }

  const skuCount = data.kpis.skuCount ?? 0;
  const outrightCount = data.kpis.outrightCount ?? 0;
  const sorCount = data.kpis.sorCount ?? 0;
  const unmappedCount = data.kpis.unmappedCount ?? 0;
  const netPct = data.kpis.netContributionPct ?? null;
  const netInr = data.kpis.netContributionInr ?? null;
  const isCleanLiveWorkspace =
    data.activeOrganization.workspaceMode !== "SANDBOX" &&
    skuCount === 0 &&
    data.exceptions.length === 0;

  async function handleLoadSandbox() {
    await apiFetch("/api/workspace/sandbox", {
      method: "POST",
      body: JSON.stringify({ action: "load" }),
    });
    await reloadMe();
    await loadOverview();
  }

  const filteredExceptions = data.exceptions.filter((row) => {
    if (channelFilter !== "ALL" && row.platform !== channelFilter) return false;
    if (trackFilter === "OUTRIGHT" && row.model !== "OUTRIGHT") return false;
    if (trackFilter === "SOR" && row.model !== "SOR") return false;
    if (trackFilter === "CLAIMS_SUSPENSE" && row.status !== "CLAIMS_SUSPENSE") return false;
    return true;
  });

  const channelStats = data.channelBreakdown ?? [];

  return (
    <WorkspacePageFrame
      title="Command Center"
      subtitle={`${data.activeOrganization.name} · Outright/SOR Reconciliation & Section 52 TCS`}
      actions={
        <>
          <button
            type="button"
            onClick={() =>
              downloadProtectedCsv(
                "/api/reconciliation/export/tally",
                `PulseShelf_Tally_Sec52_${data.activeOrganization.slug}.csv`
              )
            }
            className="btn-ghost hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:inline-flex"
          >
            <Download size={14} className="text-[#047857]" /> Export Tally CSV
          </button>
          <label className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs">
            <FileUp size={14} />
            {uploading ? "Ingesting..." : "Upload Portal File"}
            <input
              type="file"
              accept=".csv,.xlsx,.xls,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleQuickUpload(f);
              }}
            />
          </label>
        </>
      }
    >
      {/* 1-to-20 Agency & CA Portfolio Cockpit */}
      {portfolio && portfolio.totalBrands > 1 && (
        <div className="card-corp overflow-hidden rounded-2xl border-emerald-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-emerald-50/40 px-5 py-3.5 text-xs">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                Agency &amp; CA Multi-Brand Cockpit ({portfolio.totalBrands} Workspaces)
              </h2>
              <p className="text-[11px] text-slate-600">
                Aggregate Open Leakage: <strong className="text-[#047857]">{formatInr(portfolio.totalRecoverableInr)}</strong> · Urgent &lt;24h: {portfolio.totalUrgentDeadlines}
              </p>
            </div>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
              1-to-20 Brand Hub
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="px-5 py-2.5 font-semibold">Brand Workspace</th>
                  <th className="px-3 py-2.5 font-semibold">Mode &amp; Role</th>
                  <th className="px-3 py-2.5 text-right font-semibold">SKUs</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Open Claims</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Switch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {portfolio.brands.map((b) => (
                  <tr key={b.id} className={b.isActive ? "bg-emerald-50/40" : "hover:bg-slate-50"}>
                    <td className="px-5 py-2.5 font-semibold text-[#0B0F14]">
                      {b.name}
                      {b.isActive && <span className="ml-2 text-[10px] font-bold text-[#047857]">(Active)</span>}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                      {b.workspaceMode} · {b.effectiveRole}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700">{b.skuCount}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#047857]">
                      {formatInr(b.recoverableInr)} ({b.openDisputes})
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      {!b.isActive && (
                        <button
                          type="button"
                          onClick={() => handleSwitchOrg(b.id)}
                          className="btn-ghost rounded-lg px-2.5 py-1 text-[11px] text-[#047857]"
                        >
                          Switch →
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clean Live Onboarding Banner */}
      {isCleanLiveWorkspace && (
        <div className="card-gradient-border flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-white via-emerald-50/40 to-teal-50/40 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Clean Live Workspace · Zero Demo Noise
            </p>
            <h2 className="font-display mt-1 text-lg font-bold text-[#0B0F14]">
              Ready for your real Blinkit, Zepto &amp; Instamart settlements
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Upload real PO, GRN, Debit Note, or Payout files via Vault, or load a sample brand dataset to evaluate 3-way reconciliation &amp; Tally exports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/imports" className="btn-primary rounded-xl px-4 py-2 text-xs">
              Upload Portal Files →
            </Link>
            <button
              type="button"
              onClick={handleLoadSandbox}
              className="btn-ghost rounded-xl px-4 py-2 text-xs"
            >
              Load Sample Brand Sandbox
            </button>
          </div>
        </div>
      )}

      {/* Interactive 5-Step Launch Readiness Strip */}
      {data.onboardingChecklist &&
        data.onboardingChecklist.completedCount < data.onboardingChecklist.totalSteps &&
        !checklistDismissed && (
          <div className="card-gradient-border rounded-2xl bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                    Launch Readiness
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#047857]">
                    {data.onboardingChecklist.completedCount}/{data.onboardingChecklist.totalSteps} Complete ({data.onboardingChecklist.progressPct}%)
                  </span>
                </div>
                <h2 className="font-display mt-1 text-base font-bold text-[#0B0F14]">
                  Complete these 5 setup milestones to activate automated recovery &amp; Tally sync
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setChecklistDismissed(true)}
                className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] text-slate-500"
                title="Collapse checklist for this session"
              >
                <X size={13} /> Hide
              </button>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#047857] via-[#047857] to-[#059669] transition-all duration-500"
                style={{ width: `${Math.max(8, data.onboardingChecklist.progressPct)}%` }}
              />
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {data.onboardingChecklist.steps.map((step, idx) => (
                <Link
                  key={step.key}
                  href={step.href}
                  className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                    step.completed
                      ? "border-emerald-200/80 bg-emerald-50/50"
                      : "border-slate-200 bg-slate-50/60 hover:border-[#059669]/50 hover:bg-white hover:shadow-xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      0{idx + 1}
                    </span>
                    {step.completed ? (
                      <CheckCircle2 size={15} className="shrink-0 text-[#047857]" />
                    ) : (
                      <Circle size={15} className="shrink-0 text-slate-300 group-hover:text-[#059669]" />
                    )}
                  </div>
                  <div className="mt-2">
                    <p
                      className={`text-xs font-bold leading-snug ${
                        step.completed ? "text-[#047857]" : "text-[#0B0F14]"
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      {/* Ad-Waste Circuit Breaker Strip when dark-store OOS/low-DOH clusters burn ad spend */}
      {(data.kpis.adWasteBleedDailyInr ?? 0) > 0 && (
        <div className="card-corp flex flex-wrap items-center justify-between gap-3 rounded-2xl border-rose-200 bg-rose-50/80 px-5 py-3.5 text-xs">
          <div className="flex items-center gap-2.5 text-rose-700">
            <AlertTriangle size={16} className="shrink-0" />
            <span>
              <strong>Ad-Waste Circuit Breaker Tripped:</strong>{" "}
              {data.kpis.oosClustersCount ?? 0} dark-store clusters out of stock / low DOH burning{" "}
              <strong className="font-mono">{formatInr(data.kpis.adWasteBleedDailyInr ?? 0)}/day</strong>{" "}
              ({formatInr((data.kpis.adWasteBleedDailyInr ?? 0) * 30)}/mo) in unproductive ad spend.
            </span>
          </div>
          <Link href="/stockouts" className="btn-ghost rounded-xl px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:border-rose-300">
            Inspect Ad-Waste Radar →
          </Link>
        </div>
      )}

      {/* Executive Obsidian Cash-Command Hero Banner */}
      <div className="band-navy-aurora relative overflow-hidden rounded-2xl border border-zinc-800/80 p-5 text-white shadow-xl sm:p-6">
        <div className="bg-grid absolute inset-0 opacity-45" />
        <div className="relative grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
              {data.activeOrganization.name} · Executive Cash Pulse
            </div>
            <h2 className="font-display mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {formatInr(
                data.kpis.recoverableInr +
                  (data.kpis.bankUtrShortfallInr ?? 0) +
                  (data.kpis.adSavingsDailyInr ?? 0) * 30
              )}
              <span className="ml-2 text-xs font-medium text-emerald-300">
                cash &amp; monthly ad-savings under command
              </span>
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/reconciliation"
                className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-3.5 py-1.5 text-[11px] font-bold text-[#05100D] transition hover:bg-[#34D399]"
              >
                Claims &amp; Bank UTRs <ArrowUpRight size={12} />
              </Link>
              <Link
                href="/profitability"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/[0.12]"
              >
                Ad-Pause Guardrails
              </Link>
              <Link
                href="/stockouts"
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/[0.12]"
              >
                PIN-Code Radar
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7 xl:grid-cols-4">
            <Link
              href="/reconciliation"
              className="rounded-xl border border-white/12 bg-white/[0.05] p-3.5 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.09]"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Open Claims
              </p>
              <p className="font-mono mt-1.5 text-lg font-extrabold tabular-nums text-[#34D399]">
                {formatInr(data.kpis.recoverableInr)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                {data.kpis.openDisputes} active · {data.kpis.urgentDeadlines} urgent
              </p>
            </Link>

            <Link
              href="/reconciliation"
              className="rounded-xl border border-white/12 bg-white/[0.05] p-3.5 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.09]"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Bank UTR Gap
              </p>
              <p className="font-mono mt-1.5 text-lg font-extrabold tabular-nums text-amber-300">
                {formatInr(data.kpis.bankUtrShortfallInr ?? 0)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                {data.kpis.bankUtrMatchedCount ?? 0} NEFT/RTGS tied
              </p>
            </Link>

            <Link
              href="/profitability"
              className="rounded-xl border border-white/12 bg-white/[0.05] p-3.5 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.09]"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Ad-Pause Savings
              </p>
              <p className="font-mono mt-1.5 text-lg font-extrabold tabular-nums text-white">
                {formatInr(data.kpis.adSavingsDailyInr ?? 0)}/d
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                {data.kpis.pausedCampaignsCount ?? 0} OOS campaigns paused
              </p>
            </Link>

            <Link
              href="/stockouts"
              className="rounded-xl border border-white/12 bg-white/[0.05] p-3.5 backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.09]"
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                CN &amp; PIN Pulse
              </p>
              <p className="font-mono mt-1.5 text-lg font-extrabold tabular-nums text-rose-300">
                {data.kpis.pinCodeOosCount ?? 0} PIN OOS
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                CN Pending: {formatInr(data.kpis.cnPendingInr ?? 0)}
              </p>
            </Link>
          </div>
        </div>
      </div>

      {/* Channel Leakage Waterfall Bar Chart */}
      {(data.channelBreakdown ?? []).length > 0 && (
        <div className="card-corp rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                Channel Leakage Distribution (Blinkit · Zepto · Instamart · Minutes)
              </h2>
              <p className="text-[11px] text-slate-500">
                Click any channel row to filter the urgent action queue below.
              </p>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-[#047857]">
              Total: {formatInr(data.kpis.recoverableInr)}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {(() => {
              const rows = data.channelBreakdown ?? [];
              const maxLeak = Math.max(1, ...rows.map((r) => r.leakageInr));
              return rows.map((ch) => {
                const widthPct = Math.max(4, Math.round((ch.leakageInr / maxLeak) * 100));
                const selected = channelFilter === ch.platform;
                return (
                  <button
                    key={ch.platform}
                    type="button"
                    onClick={() =>
                      setChannelFilter(
                        selected ? "ALL" : (ch.platform as typeof channelFilter)
                      )
                    }
                    className={`block w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-[#059669] bg-emerald-50/50"
                        : "border-slate-100 bg-[#F7F8FA]/60 hover:border-slate-200 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0B0F14]">{ch.platform}</span>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className="text-[11px] text-slate-500">
                          Sales: {formatInr(ch.grossSalesInr)}
                        </span>
                        <span className="font-bold text-[#047857]">
                          {formatInr(ch.leakageInr)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#10B981] transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Top Channel Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "Blinkit", "Zepto", "Instamart", "Minutes"] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => setChannelFilter(plat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                channelFilter === plat
                  ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#059669]/40 hover:text-[#0B0F14]"
              }`}
            >
              {plat === "ALL" ? "All Channels" : plat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Cycle: Current 30 Days</span>
          <span>·</span>
          <Link href="/imports" className="font-semibold text-[#047857] hover:underline">
            Manage Raw Archive ({data.kpis.archivedBatchesCount ?? 0} batches) →
          </Link>
        </div>
      </div>

      {/* Row 1: 4 High-Craft Executive KPI Cards */}
      <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1 */}
        <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-white to-teal-50/45 p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#10B981]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recoverable Leakage
            </p>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
              {data.kpis.urgentDeadlines} urgent &lt;24h
            </span>
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#047857] sm:text-[26px]">
            {formatInr(data.kpis.recoverableInr)}
          </p>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-xs text-slate-500">
              Across {data.kpis.openDisputes} flagged POs/DNs
            </span>
            <svg width="68" height="22" viewBox="0 0 68 22" className="text-[#10B981]">
              {[7, 12, 9, 16, 14, 21, 18].map((h, i) => (
                <rect
                  key={i}
                  x={i * 10}
                  y={22 - h}
                  width="6"
                  height={h}
                  rx="2"
                  fill="currentColor"
                  opacity={i === 6 ? 1 : 0.35 + i * 0.09}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* KPI 2 */}
        <Link href="/profitability" className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Net Contribution Margin
            </p>
            <ArrowUpRight size={14} className="text-slate-400 transition group-hover:text-[#059669]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#0B0F14] sm:text-[26px]">
            {data.rbac.canViewCogs && netPct !== null ? `${netPct}%` : "Restricted"}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {data.rbac.canViewCogs && netInr !== null
              ? `${formatCompactLakhs(netInr)} net profit after COGS & ads`
              : "COGS & margin restricted by RBAC policy"}
          </p>
        </Link>

        {/* KPI 3 */}
        <Link href="/skus" className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              SKU &amp; Supply Coverage
            </p>
            <Boxes size={14} className="text-[#059669]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#0B0F14] sm:text-[26px]">
            {skuCount} <span className="text-base font-medium text-slate-500">SKUs</span>
          </p>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {outrightCount} Outright · {sorCount} SOR
            </span>
            <span className={unmappedCount > 0 ? "font-semibold text-amber-700" : "font-semibold text-[#047857]"}>
              {unmappedCount > 0 ? `${unmappedCount} unmapped →` : "All mapped"}
            </span>
          </div>
        </Link>

        {/* KPI 4 */}
        <Link href="/tax" className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Section 52 TCS &amp; Books
            </p>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
              CA Ready
            </span>
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#0B0F14] sm:text-[26px]">
            {formatInr(data.kpis.section52TcsInr)}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            TDS 194-O: {formatInr(data.kpis.section194OTdsInr)} · Suspense: {formatCompactLakhs(data.kpis.claimsSuspenseInr)}
          </p>
        </Link>
      </div>

      {/* Executive Finance, Tax & Integration Posture Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/tax"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-400">
              GST &amp; 26AS Unclaimed
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#0B0F14]">
              {posture.taxGapInr !== null ? formatInr(posture.taxGapInr) : "CA / Founder Only"}
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
            {posture.compliancePct !== null ? `${posture.compliancePct}% Match` : "Tax Matcher →"}
          </span>
        </Link>

        <Link
          href="/profitability"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-400">
              Commission Drift Creep
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#E11D48]">
              {posture.driftOverchargeInr !== null ? formatInr(posture.driftOverchargeInr) : "Audit Protected"}
            </p>
          </div>
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#E11D48]">
            Drift Auditor →
          </span>
        </Link>

        <Link
          href="/reconciliation"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-400">
              Claim Win Rate
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#047857]">
              {posture.recoveryRatePct !== null ? `${posture.recoveryRatePct}%` : "0%"}
            </p>
          </div>
          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
            Claims OS →
          </span>
        </Link>

        <Link
          href="/settings"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase text-slate-400">
              ERP &amp; OMS Bridge
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#059669]">
              {posture.connectorsCount} Active
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#059669]">
            Zoho / Tally →
          </span>
        </Link>
      </div>

      {/* Row 2: Channel Margin Waterfall + Urgent SLA & WhatsApp Brief */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 7 Cols: Channel Economics Breakdown */}
        <div className="card-corp rounded-2xl p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Channel Revenue vs. Deduction Leakage
              </h2>
              <p className="text-xs text-slate-500">
                Where gross Q-Comm sales erode before hitting your bank account
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Net Realized
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-300" /> Fees &amp; Ads
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Leakage
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {channelStats.map((ch) => {
              const hasGross = ch.grossSalesInr > 0;
              const realizedInr = ch.netMarginInr ?? Math.max(0, ch.grossSalesInr - ch.commissionInr - ch.adSpendInr - ch.leakageInr);
              const netPctBar = hasGross ? Math.max(0, Math.round((realizedInr / ch.grossSalesInr) * 100)) : 0;
              const feePctBar = hasGross ? Math.max(0, Math.round(((ch.commissionInr + ch.adSpendInr) / ch.grossSalesInr) * 100)) : 0;
              const leakPctBar = hasGross ? Math.max(0, 100 - netPctBar - feePctBar) : 0;

              return (
                <div key={ch.platform} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0B0F14]">{ch.platform}</span>
                      <span className="text-slate-500">
                        Gross {formatCompactLakhs(ch.grossSalesInr)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="font-medium text-rose-600">-{formatInr(ch.leakageInr)} leak</span>
                      <span className="font-semibold text-[#047857]">
                        {ch.netMarginInr !== null ? formatCompactLakhs(ch.netMarginInr) : "Protected"}
                      </span>
                    </div>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${netPctBar}%` }}
                      className="bg-gradient-to-r from-[#10B981] to-[#047857]"
                      title={ch.netMarginInr !== null ? `Net Realized: ${formatInr(ch.netMarginInr)}` : "Protected by RBAC"}
                    />
                    <div
                      style={{ width: `${feePctBar}%` }}
                      className="bg-slate-300"
                      title={`Fees & Ads: ${formatInr(ch.commissionInr + ch.adSpendInr)}`}
                    />
                    <div
                      style={{ width: `${leakPctBar}%` }}
                      className="bg-rose-500"
                      title={`Recoverable Leakage: ${formatInr(ch.leakageInr)}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Priority SLA Queue + Monday Brief Preview */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="card-corp flex-1 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Urgent Dispute Deadlines
              </h2>
              <Link href="/reconciliation" className="text-xs font-semibold text-[#047857] hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {data.exceptions
                .slice()
                .sort((a, b) => a.deadlineHours - b.deadlineHours)
                .slice(0, 3)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedRow(item)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-left transition hover:border-[#059669]/50 hover:bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0B0F14]">
                          {item.poNumber}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500">{item.platform}</span>
                      </div>
                      <p className="truncate text-xs text-slate-700">{item.issueType}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-bold text-[#0B0F14]">
                        {formatInr(item.amountInr)}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                          item.deadlineHours <= 24 ? "text-rose-600" : "text-amber-700"
                        }`}
                      >
                        <Clock size={10} /> {item.deadlineHours}h left
                      </span>
                    </div>
                  </button>
                ))}
            </div>
          </div>

          <div className="card-corp rounded-2xl border-teal-200 bg-gradient-to-br from-white to-teal-50/50 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857]">
                <MessageSquareText size={14} /> Monday 9:00 AM WhatsApp Brief
              </span>
              <Link href="/settings" className="text-[11px] font-medium text-slate-500 hover:text-[#0B0F14]">
                Configure
              </Link>
            </div>
            <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-700">
              “{data.activeOrganization.name}: {formatInr(data.kpis.recoverableInr)} recoverable across {data.kpis.openDisputes} claims · {data.kpis.urgentDeadlines} expiring &lt;24h · Top leak: Blinkit RTV DN-4419.”
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Dual-Track 3-Way Reconciliation Ledger */}
      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Dual-Track 3-Way Reconciliation Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Click any PO or Debit Note to inspect line-level variance and download Dispute Evidence
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", "All Exceptions"],
                ["OUTRIGHT", "Outright Track"],
                ["SOR", "SOR Track"],
                ["CLAIMS_SUSPENSE", "Claims Suspense"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTrackFilter(val)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  trackFilter === val
                    ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:text-[#0B0F14]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-4 py-3 font-semibold">PO / Ref</th>
                <th className="px-3 py-3 font-semibold">Channel &amp; Track</th>
                <th className="px-3 py-3 font-semibold">SKU &amp; Exception</th>
                <th className="px-3 py-3 font-semibold">3-Way Qty</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 text-right font-semibold">Claim</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExceptions.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedRow(row)}
                  className="cursor-pointer transition hover:bg-emerald-50/35"
                >
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <p className="font-mono font-semibold text-[#0B0F14]">{row.poNumber}</p>
                    <p className="font-mono text-[10px] text-slate-500">{row.parserVersion}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B0F14]">
                        {row.platform}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          row.model === "SOR"
                            ? "bg-emerald-50 text-[#059669]"
                            : "bg-teal-50 text-[#047857]"
                        }`}
                      >
                        {row.model}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="font-semibold text-[#0B0F14]">{row.issueType}</p>
                    <p className="text-[11px] text-slate-500">{row.sku}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 font-mono text-slate-700">
                    {row.model === "SOR"
                      ? `Sold: ${row.soldUnits ?? 0} · Close: ${row.closingStock ?? 0}`
                      : `${row.poQty} / ${row.invoicedQty} / ${row.grnAcceptedQty}`}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        STATUS_STYLE[row.status] ?? "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {row.status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-bold tabular-nums text-[#0B0F14]">
                    {formatInr(row.amountInr)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRow(row);
                      }}
                      className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] text-[#047857]"
                    >
                      Inspect <ArrowRight size={11} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Inspection Drawer */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0B0F14]/45 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#047857]">
                      {selectedRow.poNumber}
                    </span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                      {selectedRow.platform} · {selectedRow.model}
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-lg font-bold text-[#0B0F14]">
                    {selectedRow.issueType}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRow(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Recoverable Claim</p>
                  <p className="font-display mt-1 text-2xl font-bold text-[#047857]">
                    {formatInr(selectedRow.amountInr)}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Dispute SLA</p>
                  <p className="font-display mt-1 text-2xl font-bold text-amber-700">
                    {selectedRow.deadlineHours}h left
                  </p>
                </div>
              </div>

              {/* 3-Way Match Breakdown */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-[#0B0F14]">
                  <Sparkles size={13} className="text-[#059669]" /> 3-Way Match Audit
                </p>
                <div className="flex justify-between text-slate-600">
                  <span>SKU</span>
                  <span className="font-semibold text-[#0B0F14]">{selectedRow.sku}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>PO Qty → Invoiced → GRN Accepted</span>
                  <span className="font-mono font-semibold text-[#0B0F14]">
                    {selectedRow.poQty} → {selectedRow.invoicedQty} → {selectedRow.grnAcceptedQty}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Expected Payout vs. Actual</span>
                  <span className="font-mono font-semibold text-[#0B0F14]">
                    {formatInr(selectedRow.expectedPayoutInr)} vs.{" "}
                    {formatInr(selectedRow.actualPayoutInr)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-mono text-[11px] text-slate-500">
                  <span>Batch: {selectedRow.batchId}</span>
                  <span>Row #{selectedRow.sourceRowNumber} · {selectedRow.parserVersion}</span>
                </div>
              </div>

              {/* Status Controls */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0B0F14]">Update Claim Status</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["DISPUTE_SUBMITTED", "Dispute Submitted"],
                      ["CLAIMS_SUSPENSE", "Park in Tally Suspense"],
                      ["RECOVERED", "Mark Recovered"],
                      ["DISPUTE_READY", "Reset to Ready"],
                    ] as const
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus || selectedRow.status === st}
                      onClick={() => handleStatusChange(selectedRow.id, st)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        selectedRow.status === st
                          ? "border-[#10B981] bg-teal-50 text-[#047857]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() =>
                  downloadProtectedCsv(
                    `/api/reconciliation/${selectedRow.id}/evidence`,
                    `PulseShelf_Dispute_${selectedRow.poNumber}.csv`
                  )
                }
                className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs"
              >
                <FileCheck2 size={15} /> Download Dispute Evidence Packet (CSV)
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
