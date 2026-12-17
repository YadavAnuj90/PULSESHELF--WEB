"use client";
import {reportPath} from "@/components/ReportDates"

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Radar,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  WorkspaceLoadError,
} from "@/components/WorkspaceProvider";
import { ApiClientError, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";

interface PortfolioBrand {
  id: string;
  name: string;
  slug: string;
  plan: string;
  workspaceMode: "LIVE" | "SANDBOX";
  isActive: boolean;
  effectiveRole: string;
  canViewCogs: boolean;
  skuCount: number;
  openDisputes: number;
  urgentDeadlines: number;
  recoverableInr: number;
  recoveredInr: number;
  winRatePct: number;
  dailyAdWasteInr: number;
  commissionOverchargeInr: number | null;
  unclaimedTaxCashInr: number | null;
  taxCompliancePct: number | null;
  healthScorePct: number;
  grossSalesInr: number;
  netContributionInr: number | null;
}

interface CrossBrandAlert {
  kind: "CLAIM_SLA" | "DARK_STORE_OOS";
  brandId: string;
  brandName: string;
  platform: string;
  reference: string;
  issue: string;
  impactInr: number;
  deadlineHours: number;
}

interface PortfolioPayload {
  ok: true;
  totalBrands: number;
  totalSkus: number;
  totalRecoverableInr: number;
  totalRecoveredInr: number;
  avgWinRatePct: number;
  totalUrgentDeadlines: number;
  totalDailyAdWasteInr: number;
  totalTaxGapInr: number | null;
  totalCommissionCreepInr: number | null;
  crossBrandUrgentQueue: CrossBrandAlert[];
  brands: PortfolioBrand[];
}

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Math.round(n));
}

export default function PortfolioHqPage() {
  const router = useRouter();
  const { workspaceEpoch, switchOrganization } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const [data, setData] = useState<PortfolioPayload | null>(() =>
    getCachedApi<PortfolioPayload>(reportPath("/api/workspace/portfolio")),
  );
  const [loading, setLoading] = useState(() => !getCachedApi(reportPath("/api/workspace/portfolio")));
  const [refreshing, setRefreshing] = useState(false);
  const [agencyName, setAgencyName] = useState("PulseShelf Agency Advisory");
  const [downloadingOrgId, setDownloadingOrgId] = useState<string | null>(null);
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null);

  const loadPortfolio = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      setLoading(true);
    try {
        const res = await cachedApiFetch<PortfolioPayload>(reportPath("/api/workspace/portfolio"));
        setData(res);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) return;
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [workspaceEpoch],
  );

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  async function handleDownloadExecutivePdf(brand: PortfolioBrand) {
    const token = getStoredToken();
    setDownloadingOrgId(brand.id);
    try {
      const qs = agencyName.trim() ? `?agencyName=${encodeURIComponent(agencyName.trim())}` : "";
      const res = await fetch(`/api/workspace/portfolio/${brand.id}/executive-pdf${qs}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_Client_Executive_${brand.slug}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setDownloadingOrgId(null);
    }
  }

  async function handleSwitchAndGo(orgId: string, dest = "/dashboard") {
    setSwitchingOrgId(orgId);
    try {
      await switchOrganization(orgId);
      router.push(dest);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setSwitchingOrgId(null);
    }
  }

  if (!loading && !data) return <WorkspaceLoadError retry={loadPortfolio} />;
  if (loading && !data) {
    return (
      <WorkspacePageFrame title="Portfolio" subtitle="Claims and recovery across your workspaces">
        <WorkspaceSectionLoader label="Aggregating Multi-Brand Portfolio Telemetry..." />
      </WorkspacePageFrame>
    );
  }

  if (!data) return null;

  return (
    <WorkspacePageFrame
      title="Portfolio"
      subtitle="Claims and recovery across your workspaces"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={agencyName}
            onChange={(e) => setAgencyName(e.target.value)}
            placeholder="White-Label Prepared By..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B0F14] outline-none focus:border-[#059669]"
            title="Shown as Prepared By header in exported White-Label Client Executive PDFs"
          />
          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadPortfolio(true)}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#047857] ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh Rollup
          </button>
        </div>
      }
    >
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {/* Portfolio Executive KPI Strip */}
      <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Managed Brand Portfolio
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#047857]">
              <Building2 size={16} />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#0B0F14] tabular-nums sm:text-[26px]">
            {data.totalBrands}{" "}
            <span className="text-sm font-medium text-slate-500">/ 20 slots</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {data.totalSkus.toLocaleString("en-IN")} total SKUs tracked across Q-Comm
          </p>
        </div>

        <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#10B981]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Portfolio Open Leakage
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#047857]">
              <ShieldCheck size={16} />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#047857] tabular-nums sm:text-[26px]">
            {formatInr(data.totalRecoverableInr)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Won: {formatInr(data.totalRecoveredInr)} ({data.avgWinRatePct}%)
            </span>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#E11D48]">
              {data.totalUrgentDeadlines} &lt;24h
            </span>
          </div>
        </div>

        <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Portfolio Ad-Waste Bleed
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-[#E11D48]">
              <Radar size={16} />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#E11D48] tabular-nums sm:text-[26px]">
            {formatInr(data.totalDailyAdWasteInr)}/day
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {formatInr(data.totalDailyAdWasteInr * 30)}/mo wasted on OOS / low-DOH dark stores
          </p>
        </div>

        <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tax &amp; Rate-Card Exposure
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
              <TrendingUp size={16} />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#0B0F14] tabular-nums sm:text-[26px]">
            {data.totalTaxGapInr !== null
              ? formatInr(data.totalTaxGapInr + (data.totalCommissionCreepInr ?? 0))
              : "Role Restricted"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {data.totalTaxGapInr !== null
              ? `Tax Gap: ${formatInr(data.totalTaxGapInr)} · Drift: ${formatInr(data.totalCommissionCreepInr ?? 0)}`
              : "Statutory & Commission drift visible to Founder / CA seats"}
          </p>
        </div>
      </div>

      {/* Consolidated Brand Matrix */}
      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-[#0B0F14]">
              Client Brand Health &amp; Retainer Scorecards
            </h2>
            <p className="text-xs text-slate-500">
              Each workspace enforces strict per-brand RBAC &amp; COGS masking automatically
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Client Brand</th>
                <th className="px-3 py-3.5">Health Score</th>
                <th className="px-3 py-3.5 text-right">Gross Sales</th>
                <th className="px-3 py-3.5 text-right">Open Leakage</th>
                <th className="px-3 py-3.5 text-right">Win Rate</th>
                <th className="px-3 py-3.5 text-right">Ad Bleed / Day</th>
                <th className="px-3 py-3.5 text-right">Tax / Drift</th>
                <th className="px-5 py-3.5 text-right">Client Report &amp; Switch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.brands.map((b) => (
                <tr key={b.id} className={b.isActive ? "bg-emerald-50/35" : "hover:bg-slate-50/75"}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0B0F14]">{b.name}</span>
                      {b.isActive && (
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold uppercase text-slate-600">
                        {b.workspaceMode}
                      </span>
                      <span className="uppercase">{b.effectiveRole}</span>
                      <span>· {b.skuCount} SKUs</span>
                    </div>
                  </td>

                  <td className="min-w-[140px] px-3 py-4">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span
                        className={`font-bold ${
                          b.healthScorePct >= 80
                            ? "text-[#047857]"
                            : b.healthScorePct >= 60
                              ? "text-amber-700"
                              : "text-[#E11D48]"
                        }`}
                      >
                        {b.healthScorePct}/100
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${b.healthScorePct}%` }}
                        className={`h-full rounded-full ${
                          b.healthScorePct >= 80
                            ? "bg-[#047857]"
                            : b.healthScorePct >= 60
                              ? "bg-amber-500"
                              : "bg-[#E11D48]"
                        }`}
                      />
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-semibold text-[#0B0F14] tabular-nums">
                    {formatInr(b.grossSalesInr)}
                    <div className="text-[10px] font-normal text-slate-400">
                      {b.canViewCogs && b.netContributionInr !== null
                        ? `Net ${formatInr(b.netContributionInr)}`
                        : "COGS Masked"}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-bold text-[#047857] tabular-nums">
                    {formatInr(b.recoverableInr)}
                    <div className="text-[10px] font-semibold text-[#E11D48]">
                      {b.openDisputes} open ({b.urgentDeadlines} &lt;24h)
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-right font-mono tabular-nums">
                    <span className="font-bold text-[#047857]">{b.winRatePct}%</span>
                    <div className="text-[10px] text-slate-400">
                      {formatInr(b.recoveredInr)} won
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-semibold text-[#E11D48] tabular-nums">
                    {b.dailyAdWasteInr > 0 ? `${formatInr(b.dailyAdWasteInr)}/d` : "₹0"}
                  </td>

                  <td className="whitespace-nowrap px-3 py-4 text-right font-mono tabular-nums">
                    {b.unclaimedTaxCashInr !== null ? (
                      <div>
                        <span className="font-semibold text-[#0B0F14]">
                          {formatInr(b.unclaimedTaxCashInr)}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          {b.taxCompliancePct}% GST · {formatInr(b.commissionOverchargeInr ?? 0)}{" "}
                          drift
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Restricted</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={downloadingOrgId === b.id}
                        onClick={() => handleDownloadExecutivePdf(b)}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                      >
                        <Download size={12} />
                        {downloadingOrgId === b.id ? "Building..." : "Client PDF"}
                      </button>
                      {!b.isActive && (
                        <button
                          type="button"
                          disabled={switchingOrgId === b.id}
                          onClick={() => handleSwitchAndGo(b.id)}
                          className="btn-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] text-[#0B0F14]"
                        >
                          {switchingOrgId === b.id ? "..." : "Open"}
                          <ArrowRight size={11} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-Brand Urgent Action Queue */}
      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-[#0B0F14]">
              Cross-Portfolio Urgent SLA &amp; OOS Action Queue ({data.crossBrandUrgentQueue.length}
              )
            </h2>
            <p className="text-xs text-slate-500">
              Highest-priority expiring claims &amp; stockout ad-bleed alerts across all client
              brands
            </p>
          </div>
        </div>

        {data.crossBrandUrgentQueue.length === 0 ? (
          <div className="flex items-center justify-center gap-2 p-8 text-xs font-medium text-[#047857]">
            <CheckCircle2 size={16} /> Zero critical SLA or OOS stockout emergencies across your
            portfolio.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.crossBrandUrgentQueue.map((item, idx) => (
              <div
                key={`${item.brandId}-${item.reference}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-emerald-50/35"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      item.kind === "DARK_STORE_OOS"
                        ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                    }`}
                  >
                    {item.kind === "DARK_STORE_OOS" ? (
                      <AlertTriangle size={10} />
                    ) : (
                      <Clock size={10} />
                    )}
                    {item.kind === "DARK_STORE_OOS" ? "OOS BLEED" : `${item.deadlineHours}h SLA`}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0B0F14]">{item.brandName}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {item.platform}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#047857]">
                        {item.reference}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-600">{item.issue}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#E11D48]">
                    {formatInr(item.impactInr)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSwitchAndGo(
                        item.brandId,
                        item.kind === "DARK_STORE_OOS" ? "/stockouts" : "/reconciliation",
                      )
                    }
                    className="btn-ghost inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] text-[#0B0F14]"
                  >
                    Resolve in Brand <ArrowRight size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
