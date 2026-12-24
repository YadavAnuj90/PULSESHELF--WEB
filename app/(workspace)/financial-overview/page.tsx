"use client";
import {reportPath} from "@/components/ReportDates"

import { useCallback, useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  CheckCircle2,
  Circle,
  ChevronDown,
  Clock3,
  Copy,
  Download,
  FileText,
  FileUp,
  Lock,
  MessageSquareText,
  X,
} from "lucide-react";
import type { ReconciliationRow, WorkspaceOverview } from "../dashboard/types";
import { Overview } from "../dashboard/Overview";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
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

export default function FinancialOverview() {
  const { me, workspaceEpoch, reloadMe, switchOrganization } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const finance = Boolean(me?.rbac?.canExportTally);
  const canOperate = finance || me?.rbac?.effectiveRole === "ops";

  const [data, setData] = useState<WorkspaceOverview | null>(() =>
    getCachedApi<WorkspaceOverview>(reportPath("/api/workspace/overview")),
  );
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(() =>
    getCachedApi<PortfolioResponse>(reportPath("/api/workspace/portfolio")),
  );
  const [posture, setPosture] = useState<PostureSnapshot>({
    taxGapInr: null,
    compliancePct: null,
    driftOverchargeInr: null,
    recoveryRatePct: null,
    connectorsCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi(reportPath("/api/workspace/overview")));
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [query,setQuery]=useState("")
  const [order,sortBy]=useState("original")
  const [channelFilter, setChannelFilter] = useState<
    "ALL" | "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket"
  >("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "OUTRIGHT" | "SOR" | "CLAIMS_SUSPENSE">(
    "ALL",
  );
  const [selectedRow, setSelectedRow] = useState<ReconciliationRow | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    setSelectedRow(null);
    setChannelFilter("ALL");
    setTrackFilter("ALL");setQuery("");sortBy("original")
  }, [workspaceEpoch]);

  const loadOverview = useCallback(async () => {
    try {
      const [res, portRes, taxRes, driftRes, reconRes, connRes] = await Promise.all([
        cachedApiFetch<WorkspaceOverview>(reportPath("/api/workspace/overview")),
        cachedApiFetch<PortfolioResponse>(reportPath("/api/workspace/portfolio")).catch(() => null),
        finance ? cachedApiFetch<{
          summary: { totalUnclaimedStatutoryCashInr: number; complianceScorePct: number };
        }>("/api/tax/reconcile").catch(() => null) : null,
        finance ? cachedApiFetch<{ summary: { totalOverchargeRecoverableInr: number } }>(
          "/api/rate-cards/drift-audit",
        ).catch(() => null) : null,
        cachedApiFetch<{ recoveryStats?: { recoveryRatePct: number } }>(
          "/api/reconciliation",
        ).catch(() => null),
        canOperate ? cachedApiFetch<{ connections: unknown[] }>("/api/connectors").catch(() => null) : null,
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
  }, [workspaceEpoch, finance, canOperate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleSwitchOrg(organizationId: string) {
    try {
      setSelectedRow(null);
      await switchOrganization(organizationId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function handleQuickUpload(file: File) {
    setUploading(true);
    try {
      const name=file.name.toLowerCase().replace(/[^a-z0-9]+/g," ");
 const platforms=[["Blinkit",/blinkit/],["Zepto",/zepto/],["Instamart",/instamart|swiggy/],["Minutes",/minutes|flipkart/],["BigBasket",/big ?basket/]] as const;
 const types=[["PO",/\b(po|purchase order)\b/],["GRN",/\b(grn|goods receipt)\b/],["PAYOUT",/\b(payout|settlement)\b/],["DEBIT_NOTE",/\b(dn|debit note)\b/],["CREDIT_NOTE",/\b(cn|credit note)\b/]] as const;
 const matches=platforms.filter(([,re])=>re.test(name)),docs=types.filter(([,re])=>re.test(name));
 if(matches.length!==1||docs.length!==1)throw new Error("Use Imports to confirm this file’s platform and report type.");
 const platform=matches[0][0],docType=docs[0][0];
      const fd = new FormData();
      fd.append("file", file);
      fd.append("platform", platform);
      fd.append("docType", docType);fd.append("autoReconcile","true");
      fd.append("fileName", file.name);

      await apiFetch("/api/imports/upload", {
        method: "POST",
        body: fd,
      });
      await loadOverview();
    }catch(e){setError(e instanceof Error?e.message:"Upload failed")} finally {
      setUploading(false);
    }
  }

  async function downloadProtectedCsv(path: string, fallbackName: string) {
    try {
      const token = getStoredToken();
      const res = await fetch(path, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fallbackName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function handleStatusChange(id: string, status: ReconciliationRow["status"]) {
    setActionError("");
    setUpdatingStatus(true);
    try {
      const res = await apiFetch<{ ok: true; item: ReconciliationRow }>(
        `/api/reconciliation/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );
      setSelectedRow(res.item);
      await loadOverview();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  if (loading && !data) {
    return (
      <WorkspacePageFrame title="Financial overview">
        <WorkspaceSectionLoader label="Loading PulseShelf Command Center..." />
      </WorkspacePageFrame>
    );
  }

  if (error || !data) {
    return (
      <WorkspacePageFrame title="Financial overview">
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
    try {
      await apiFetch("/api/workspace/sandbox", {
        method: "POST",
        body: JSON.stringify({ action: "load" }),
      });
      await reloadMe();
      await loadOverview();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  const filteredExceptions = data.exceptions.filter((row) => {
    if(query.trim()&&![row.poNumber,row.sku,row.internalSku,row.debitNoteNumber,row.issueType,row.id].join(" ").toLowerCase().includes(query.trim().toLowerCase()))return false
    if (channelFilter !== "ALL" && row.platform !== channelFilter) return false;
    if (trackFilter === "OUTRIGHT" && row.model !== "OUTRIGHT") return false;
    if (trackFilter === "SOR" && row.model !== "SOR") return false;
    if (trackFilter === "CLAIMS_SUSPENSE" && row.status !== "CLAIMS_SUSPENSE") return false;
    return true;
  });

  if(order==="due")filteredExceptions.sort((a,b)=>a.deadlineHours-b.deadlineHours)
  if(order==="balance")filteredExceptions.sort((a,b)=>(b.outstandingInr??b.amountInr)-(a.outstandingInr??a.amountInr))
  const channelStats = data.channelBreakdown ?? [];
  const setup = data.onboardingChecklist;

  return (
    <WorkspacePageFrame
      title="Financial overview"
      subtitle={data.activeOrganization.name}
      actions={
        <>
          <button disabled={!finance}
            type="button"
            onClick={() =>
              downloadProtectedCsv(
                "/api/reconciliation/export/tally",
                `PulseShelf_Tally_Sec52_${data.activeOrganization.slug}.csv`,
              )
            }
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Download size={14} className="text-[#047857]" /> Export Tally
          </button>
          <label className="btn-primary inline-flex cursor-pointer focus-within:ring-2 focus-within:ring-emerald-400 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs">
            <FileUp size={14} />
            {uploading ? "Uploading…" : "Upload file"}
            <input
              type="file"
              accept=".csv,.xlsx,.xls,.pdf"
              className="sr-only"
              disabled={!canOperate || uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleQuickUpload(f);
              }}
            />
          </label>
        </>
      }
    >
      {actionError && !selectedRow && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {/* Clean Live Onboarding Banner */}
      {isCleanLiveWorkspace && (
        <div className="onboardPanel card-gradient-border flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-white via-emerald-50/40 to-teal-50/40 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">Get started</p>
            <h2 className="font-display mt-1 text-lg font-bold text-[#0B0F14]">
              Start with your first settlement
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Map your SKUs, then bring in order, receipt and payout files.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/skus" className="btn-ghost rounded-xl px-4 py-2 text-xs">Set up SKUs</Link>
            <Link href="/imports" className="btn-primary rounded-xl px-4 py-2 text-xs">
              Import files →
            </Link>
            <button disabled={me?.rbac?.effectiveRole === "ops"}
              type="button"
              onClick={()=>{if(window.confirm("Load sample data into this workspace?"))void handleLoadSandbox()}}
              className="btn-ghost rounded-xl px-4 py-2 text-xs"
            >
              Explore sample workspace
            </button>
          </div>
        </div>
      )}

      <Overview
        data={data}
        channel={channelFilter}
        selectChannel={setChannelFilter}
        inspect={setSelectedRow}
        formatInr={formatInr}
      />
      {(data.kpis.adWasteBleedDailyInr ?? 0) > 0 && (
        <Link
          href="/stockouts?tab=radar"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-5 py-3.5 text-sm"
        >
          <AlertTriangle size={18} className="shrink-0 text-amber-600" />
          <span className="min-w-48 flex-1">
            <strong>
              {formatInr(data.kpis.adWasteBleedDailyInr ?? 0)}/day in ad spend at risk
            </strong>{" "}
            · {data.kpis.oosClustersCount ?? 0} clusters with low or no stock
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold">
            Review stockouts <ArrowUpRight size={14} />
          </span>
        </Link>
      )}

      {setup && setup.completedCount < setup.totalSteps && (
        <details
          className="workspace-disclosure card-corp rounded-2xl p-5"
          open={isCleanLiveWorkspace}
        >
          <summary className="flex items-center gap-3">
            <span className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2">
              <strong className="text-sm">Workspace setup</strong>
              <span className="workspace-note text-xs">
                {setup.completedCount} of {setup.totalSteps} complete
              </span>
              <span className="workspace-tint h-1.5 w-32 overflow-hidden rounded-full">
                <span
                  className="block h-full rounded-full bg-emerald-500"
                  style={{ width: setup.progressPct + "%" }}
                />
              </span>
              <span className="workspace-action text-xs font-medium">
                Next · {setup.steps.find((step) => !step.completed)?.title}
              </span>
            </span>
            <ChevronDown size={17} />
          </summary>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
            {finance && (<Link href="/success" className="text-sm font-semibold text-emerald-800">Open guided setup →</Link>)}
            {setup.steps.map((step, idx) => (
              <Link
                key={step.key}
                href={step.href}
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  step.completed
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "workspace-divider workspace-tint hover:border-[#059669]/50 hover:shadow-xs"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold text-slate-400">0{idx + 1}</span>
                  {step.completed ? (
                    <CheckCircle2 size={15} className="shrink-0 text-[#047857]" />
                  ) : (
                    <Circle
                      size={15}
                      className="shrink-0 text-slate-300 group-hover:text-[#059669]"
                    />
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
        </details>
      )}

      {portfolio && portfolio.totalBrands > 1 && (
        <details className="workspace-disclosure card-corp overflow-hidden rounded-2xl">
          <summary className="flex items-center gap-3 px-5 py-4">
            <span className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-1">
              <strong className="text-sm">Portfolio · {portfolio.totalBrands} workspaces</strong>
              <span className="workspace-note text-xs">
                {formatInr(portfolio.totalRecoverableInr)} in open claims ·{" "}
                {portfolio.totalUrgentDeadlines} urgent
              </span>
            </span>
            <ChevronDown size={17} />
          </summary>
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
                  <tr key={b.id} className={b.isActive ? "bg-emerald-500/5" : "hover:bg-slate-50"}>
                    <td className="px-5 py-2.5 font-semibold text-[#0B0F14]">
                      {b.name}
                      {b.isActive && (
                        <span className="ml-2 text-[10px] font-bold text-[#047857]">(Active)</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                      {b.workspaceMode} · {b.effectiveRole}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                      {b.skuCount}
                    </td>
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
        </details>
      )}
      {/* Top Channel Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "Blinkit", "Zepto", "Instamart", "Minutes","BigBasket"] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              aria-pressed={channelFilter === plat}
              onClick={() => setChannelFilter(plat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                channelFilter === plat
                  ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#059669]/40 hover:text-[#0B0F14]"
              }`}
            >
              {plat === "ALL" ? "All channels" : plat}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>{filteredExceptions.length} exceptions</span>
          <span>·</span>
          <Link href="/imports" className="font-semibold text-[#047857] hover:underline">
            Imports ({data.kpis.archivedBatchesCount ?? 0} batches) →
          </Link>
        </div>
      </div>

      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 workspace-tint px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Exception ledger
            </h2>
            <p className="text-xs text-slate-500">
              Select a row to review quantities, payouts and evidence.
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
                aria-pressed={trackFilter === val}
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

        <div className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
        <input aria-label="Search exceptions" type="search" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 basis-52 rounded-lg border border-slate-200 px-3 py-2" placeholder="Search PO, SKU, issue or debit note"/>
        <select aria-label="Sort exceptions" value={order} onChange={e=>sortBy(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2"><option value="original">Default order</option><option value="balance">Largest balance</option><option value="due">Deadline first</option></select></div>
        <div className="overflow-x-auto" tabIndex={0} aria-label="Exceptions">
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
              {!filteredExceptions.length && (
                <tr>
                  <td colSpan={7} className="workspace-note py-10 text-center">
                    No exceptions match these filters.
                  </td>
                </tr>
              )}
              {filteredExceptions.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => {setActionError(""); setSelectedRow(row)}}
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
                    {formatInr(row.outstandingInr ?? row.amountInr)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionError(""); setSelectedRow(row);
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

      <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/reconciliation?tab=cn-lifecycle" className="card-corp rounded-2xl p-5">
          <p className="workspace-note text-[11px] font-semibold uppercase tracking-wider">
            Pending credit notes
          </p>
          <p className="font-display mt-2 text-2xl font-bold">
            {formatInr(data.kpis.cnPendingInr ?? 0)}
          </p>
          <p className="workspace-note mt-3 text-xs">
            {formatInr(data.kpis.cnTiedGstr2bInr ?? 0)} matched in GSTR-2B
          </p>
        </Link>
        <Link
          href="/profitability"
          className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Net Contribution Margin
            </p>
            <ArrowUpRight
              size={14}
              className="text-slate-400 transition group-hover:text-[#059669]"
            />
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#0B0F14] sm:text-[26px]">
            {data.rbac.canViewCogs && netPct !== null ? `${netPct}%` : "Restricted"}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {data.rbac.canViewCogs && netInr !== null
              ? `${formatCompactLakhs(netInr)} net profit after COGS & ads`
              : "Margin unavailable for this role"}
          </p>
        </Link>

        <Link
          href="/skus"
          className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              SKU &amp; Supply Coverage
            </p>
            <Boxes size={14} className="text-[#059669]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#0B0F14] sm:text-[26px]">
            {skuCount} <span className="text-base font-medium text-slate-500">SKUs</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-500">
              {outrightCount} Outright · {sorCount} SOR
            </span>
            <span
              className={
                unmappedCount > 0 ? "font-semibold text-amber-700" : "font-semibold text-[#047857]"
              }
            >
              {unmappedCount > 0 ? `${unmappedCount} unmapped →` : "All mapped"}
            </span>
          </div>
        </Link>

        {finance && (<Link
          href="/tax"
          className="card-corp card-interactive relative flex flex-col justify-between overflow-hidden rounded-2xl p-5"
        >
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
            TDS 194-O: {formatInr(data.kpis.section194OTdsInr)} · Suspense:{" "}
            {formatCompactLakhs(data.kpis.claimsSuspenseInr)}
          </p>
        </Link>)}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {finance && (<Link
          href="/tax"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[11px] font-semibold workspace-note">GST &amp; 26AS Unclaimed</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#0B0F14]">
              {posture.taxGapInr !== null ? formatInr(posture.taxGapInr) : "Unavailable"}
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
            {posture.compliancePct !== null ? `${posture.compliancePct}% Match` : "Tax Matcher →"}
          </span>
        </Link>)}

        <Link
          href="/profitability"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[11px] font-semibold workspace-note">Commission overcharges</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#E11D48]">
              {posture.driftOverchargeInr !== null
                ? formatInr(posture.driftOverchargeInr)
                : "Unavailable"}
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
            <p className="text-[11px] font-semibold workspace-note">Claim recovery rate</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#047857]">
              {posture.recoveryRatePct !== null ? `${posture.recoveryRatePct}%` : "0%"}
            </p>
          </div>
          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
            Claims →
          </span>
        </Link>

        <Link
          href="/settings"
          className="card-corp card-interactive flex items-center justify-between rounded-xl px-4 py-3 text-xs"
        >
          <div>
            <p className="text-[11px] font-semibold workspace-note">Connected tools</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#059669]">
              {posture.connectorsCount} Active
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#059669]">
            Zoho / Tally →
          </span>
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="card-corp rounded-2xl p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B0F14]">Sales breakdown</h2>
              <p className="text-xs text-slate-500">Gross sales by channel</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" /> After deductions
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
            {!channelStats.length && <p className="workspace-note text-sm">No sales data yet.</p>}
            {channelStats.map((ch) => {
              const hasGross = ch.grossSalesInr > 0;
              const realizedInr = Math.max(
                0,
                ch.grossSalesInr - ch.commissionInr - ch.adSpendInr - ch.leakageInr,
              );
              const netPctBar = hasGross
                ? Math.max(0, Math.round((realizedInr / ch.grossSalesInr) * 100))
                : 0;
              const feePctBar = hasGross
                ? Math.max(
                    0,
                    Math.round(((ch.commissionInr + ch.adSpendInr) / ch.grossSalesInr) * 100),
                  )
                : 0;
              const leakPctBar = hasGross
                ? Math.max(0, (100 * ch.leakageInr) / ch.grossSalesInr)
                : 0;

              return (
                <div key={ch.platform} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0B0F14]">{ch.platform}</span>
                      <span className="text-slate-500">
                        Gross {formatCompactLakhs(ch.grossSalesInr)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono">
                      <span className="font-medium text-rose-600">
                        -{formatInr(ch.leakageInr)} leak
                      </span>
                      <span className="font-semibold text-[#047857]">
                        {data.rbac.canViewCogs && ch.netMarginInr !== null
                          ? "Margin " + formatCompactLakhs(ch.netMarginInr)
                          : "Margin hidden"}
                      </span>
                    </div>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${netPctBar}%` }}
                      className="bg-gradient-to-r from-[#10B981] to-[#047857]"
                      title={formatInr(realizedInr)}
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

        <div className="card-corp xl:col-span-4 rounded-2xl border-teal-200 bg-gradient-to-br from-white to-teal-50/50 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857]">
              <MessageSquareText size={14} /> Weekly WhatsApp preview
            </span>
            <Link href="/settings?tab=alerts" className="text-xs font-semibold workspace-action">
              Configure
            </Link>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            “{data.activeOrganization.name}: {formatInr(data.kpis.recoverableInr)} recoverable
            across {data.kpis.openDisputes} claims · {data.kpis.urgentDeadlines} expiring &lt;24h.”
          </p>
        </div>
      </div>
      {selectedRow && (
        <ClaimDrawer
          row={selectedRow}
          canOperate={canOperate}
          busy={updatingStatus}
          close={() => setSelectedRow(null)}
          update={(status) => handleStatusChange(selectedRow.id, status)}
          download={() => downloadProtectedCsv(
            `/api/reconciliation/${selectedRow.id}/evidence`,
            `PulseShelf_Dispute_${selectedRow.poNumber}.csv`,
          )}
          error={actionError}
        />
      )}
    </WorkspacePageFrame>
  );
}

function ClaimDrawer({
  row,
  canOperate,
  busy,
  close,
  update,
  download,
  error,
}: {
  row: ReconciliationRow;
  canOperate: boolean;
  busy: boolean;
  close: () => void;
  update: (status: ReconciliationRow["status"]) => void;
  download: () => void;
  error: string;
}) {
  const [closing, setClosing] = useState(false);
  const [next, setNext] = useState<ReconciliationRow["status"] | "">("");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      close();
    }, 170);
  }, [close]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [handleClose]);

  const copyValue = (key: string, val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const outstanding = row.outstandingInr ?? row.amountInr;
  const short = row.invoicedQty - row.grnAcceptedQty;
  const acceptancePct =
    row.invoicedQty > 0
      ? Math.max(0, Math.min(100, Math.round((row.grnAcceptedQty / row.invoicedQty) * 100)))
      : 100;
  const payoutGap = Math.max(0, row.expectedPayoutInr - row.actualPayoutInr);

  const steps = [
    ["DISPUTE_READY", "Ready for dispute"],
    ["DISPUTE_SUBMITTED", "Dispute submitted"],
    ["CLAIMS_SUSPENSE", "Park in Tally suspense"],
    ["RECOVERED", "Mark recovered"],
  ] as const;
  const states: string[] = [
    "OPEN",
    "DISPUTE_READY",
    "DISPUTE_SUBMITTED",
    "CLAIMS_SUSPENSE",
    "PARTIAL_RECOVERED",
    "RECOVERED",
  ];
  const choices = steps.filter(
    ([key]) => states.includes(row.status) && states.indexOf(key) > states.indexOf(row.status),
  );
  const statusLabel =
    steps.find(([key]) => key === row.status)?.[1] ??
    row.status.replaceAll("_", " ").toLowerCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-title"
      onClick={handleClose}
      className={`fixed inset-0 z-50 flex items-stretch justify-end bg-[#0B0F14]/55 backdrop-blur-[3px] ${
        closing ? "ps-drawer-backdrop-exit" : "ps-drawer-backdrop-enter"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex h-dvh w-full flex-col overflow-hidden bg-white text-sm text-[#0B0F14] shadow-[0_24px_64px_-12px_rgba(11,15,20,0.34),0_4px_16px_-4px_rgba(11,15,20,0.12)] sm:my-3 sm:mr-3 sm:h-[calc(100dvh-1.5rem)] sm:w-[530px] sm:rounded-2xl sm:border sm:border-slate-200/90 ${
          closing ? "ps-drawer-sheet-exit" : "ps-drawer-sheet-enter"
        }`}
      >
        {/* Top Inspector Bar */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-50 text-emerald-700 shadow-2xs">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                Claim Inspector
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <h2
                  id="claim-title"
                  className="truncate font-mono text-[15px] font-bold tracking-tight text-[#0B0F14]"
                >
                  {row.poNumber}
                </h2>
                <button
                  type="button"
                  onClick={() => copyValue("po", row.poNumber)}
                  title="Copy PO reference"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  {copiedKey === "po" ? (
                    <Check size={12} className="text-emerald-600" />
                  ) : (
                    <Copy size={12} />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline-block">
              ESC
            </kbd>
            <button
              type="button"
              aria-label="Close claim details"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-[#0B0F14]"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* Scrollable Audit Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
          {/* Context Metadata & Title */}
          <section>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {row.platform}
              </span>
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {row.model === "SOR" ? "SOR Consignment" : "Outright PO"}
              </span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 first-letter:uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {statusLabel}
              </span>
            </div>

            <h3 className="font-display mt-3 text-lg font-bold tracking-tight text-[#0B0F14]">
              {row.issueType}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{row.sku}</span>
              <span>·</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                {row.internalSku}
              </span>
            </p>
          </section>

          {/* Obsidian-Emerald Exposure & Variance Card */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="relative bg-gradient-to-br from-[#0B0F14] via-[#0F1820] to-[#082C24] px-5 py-4.5 text-white">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-emerald-300/80 uppercase">
                    Net Outstanding Claim
                  </p>
                  <p className="font-mono mt-1.5 text-3xl font-bold tracking-tight text-white tabular-nums">
                    {formatInr(outstanding)}
                  </p>
                </div>
                {outstanding > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                      Dispute Window
                    </p>
                    <span
                      className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        row.deadlineHours > 24
                          ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                          : row.deadlineHours > 0
                            ? "border-amber-400/30 bg-amber-500/15 text-amber-200"
                            : "border-rose-400/30 bg-rose-500/15 text-rose-200"
                      }`}
                    >
                      <Clock3 size={12} />
                      {row.deadlineHours > 0 ? `${row.deadlineHours}h left` : "Window Expired"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200/80 bg-[#F8FAFC] py-3.5">
              <div className="px-4">
                <p className="text-[11px] font-medium text-slate-500">Expected</p>
                <p className="font-mono mt-0.5 text-[13px] font-semibold text-[#0B0F14] tabular-nums">
                  {formatInr(row.expectedPayoutInr)}
                </p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-slate-500">Actual Paid</p>
                <p className="font-mono mt-0.5 text-[13px] font-semibold text-[#0B0F14] tabular-nums">
                  {formatInr(row.actualPayoutInr)}
                </p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-slate-500">Variance Gap</p>
                <p className="font-mono mt-0.5 text-[13px] font-bold text-rose-600 tabular-nums">
                  {formatInr(payoutGap)}
                </p>
              </div>
            </div>
          </section>

          {/* 3-Way Quantity Reconciliation */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold tracking-wide text-[#0B0F14] uppercase">
                Quantity Reconciliation
              </h4>
              {short > 0 ? (
                <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
                  -{short} units short
                </span>
              ) : (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                  100% matched
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {(
                [
                  ["Ordered", row.poQty, "text-slate-700"],
                  ["Invoiced", row.invoicedQty, "text-slate-900"],
                  ["Accepted", row.grnAcceptedQty, short > 0 ? "text-rose-600" : "text-emerald-700"],
                ] as const
              ).map(([label, n, tone]) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5 text-center"
                >
                  <p className="text-[11px] font-medium text-slate-500">{label}</p>
                  <p className={`font-mono mt-0.5 text-lg font-bold tabular-nums ${tone}`}>{n}</p>
                </div>
              ))}
            </div>

            {/* Acceptance Ratio Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>GRN acceptance fill rate</span>
                <span className="font-mono font-semibold text-slate-700">{acceptancePct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    acceptancePct < 75 ? "bg-rose-500" : acceptancePct < 100 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${acceptancePct}%` }}
                />
              </div>
            </div>

            {short > 0 && /short.receipt/i.test(row.issueType) && (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <span>
                  {short} units short. Verify contracted unit landing rate and settlement credit
                  notes before disputing the full payout gap.
                </span>
              </div>
            )}
          </section>

          {/* Custom Animated Source Records Accordion */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
            <button
              type="button"
              onClick={() => setSourcesOpen((prev) => !prev)}
              aria-expanded={sourcesOpen}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold tracking-wide text-[#0B0F14] uppercase transition hover:bg-slate-50"
            >
              <span>Source Audit Trail</span>
              <ChevronDown
                size={15}
                className={`text-slate-400 transition-transform duration-200 ${
                  sourcesOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {sourcesOpen && (
              <dl className="grid grid-cols-2 gap-3 border-t border-slate-200/80 bg-[#F8FAFC] p-4 text-xs">
                {[
                  ["Import Batch", row.batchId],
                  ["Source Row", `#${row.sourceRowNumber}`],
                  ["Parser Engine", row.parserVersion],
                  ["Debit Note", row.debitNoteNumber || "Not supplied"],
                ].map(([k, v]) => (
                  <div
                    key={String(k)}
                    className="rounded-lg border border-slate-200/70 bg-white px-3 py-2"
                  >
                    <dt className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      {k}
                    </dt>
                    <dd className="font-mono mt-0.5 truncate text-xs font-medium text-[#0B0F14]">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {/* Workflow / RBAC Section */}
          {!canOperate ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              <Lock size={14} className="mt-0.5 shrink-0 text-slate-400" />
              <span>
                Read-only workspace permission. Ask a Founder, CA, or Ops owner to advance claim
                statuses.
              </span>
            </div>
          ) : (
            choices.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4">
                <label
                  htmlFor="claim-state"
                  className="text-xs font-bold tracking-wide text-[#0B0F14] uppercase"
                >
                  Advance Workflow Stage
                </label>
                <div className="mt-2.5 flex gap-2">
                  <select
                    id="claim-state"
                    value={next}
                    disabled={busy}
                    onChange={(e) => setNext(e.target.value as typeof next)}
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14] outline-none focus:border-emerald-600"
                  >
                    <option value="">Select next status…</option>
                    {choices.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!next || busy}
                    onClick={() => {
                      if (next) {
                        update(next);
                        setNext("");
                      }
                    }}
                    className="rounded-xl bg-[#0B0F14] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
                  >
                    {busy ? "Saving…" : "Apply"}
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        {/* Sticky Translucent Action Footer */}
        <footer className="shrink-0 border-t border-slate-200/80 bg-slate-50/90 px-6 py-3.5 backdrop-blur-sm">
          {error && (
            <p role="alert" className="mb-2.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>
            <Link
              href={`/reconciliation?tab=claims`}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
            >
              Full Desk <ArrowUpRight size={13} />
            </Link>
            <button
              type="button"
              onClick={download}
              className="ml-auto inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#047857]"
            >
              <Download size={14} /> Download evidence CSV
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
