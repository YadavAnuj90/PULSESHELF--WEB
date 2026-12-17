"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  Download,
  Flame,
  Lock,
  Percent,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
  WorkspaceActionError,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";
import { useTabSync } from "@/lib/use-tab-sync";

const PROFIT_TABS = ["pnl", "drift", "whatif", "promos", "adguard"] as const;

interface PnlRow {
  id: string;
  internalSku: string;
  title: string;
  supplyModel: "OUTRIGHT" | "SOR";
  platforms: string[];
  unitsSold: number;
  grossSalesInr: number;
  commissionFeesInr: number;
  adSpendInr: number;
  leakageInr: number;
  cogsInr: number | null;
  preAdMarginInr: number | null;
  netMarginInr: number | null;
  netMarginPct: number | null;
  roas: number;
  actualAcosPct: number;
  breakevenAcosPct: number | null;
  minTargetRoas: number | null;
  acosStatus: "PROFITABLE" | "THIN_BUFFER" | "BURNING_MARGIN" | "COGS_MASKED";
}

interface ProfitabilityResponse {
  ok: true;
  effectiveRole?: "founder" | "ca" | "ops" | "agency";
  canViewCogs: boolean;
  summary: {
    totalGrossSalesInr: number;
    totalCommissionFeesInr: number;
    totalAdSpendInr: number;
    totalLeakageInr: number;
    totalWrittenOffInr: number;
    missingCosts?: string[];
    totalCogsInr?: number | null;
    totalNetMarginInr: number | null;
    avgNetMarginPct: number | null;
    blendedRoas: number;
    blendedAcosPct: number;
    burningAdSkusCount: number;
  };
  rows: PnlRow[];
}

function formatInr(n: number) {
  const abs = Math.abs(Math.round(n));
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(abs);
  return n < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

function pctOf(part: number, total: number) {
  if (total <= 0) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}

function getRowEffectiveStatus(row: PnlRow): PnlRow["acosStatus"] {
  if (!row.netMarginInr && row.netMarginInr !== 0) return row.acosStatus;
  if (row.netMarginInr < 0) return "BURNING_MARGIN";
  return row.acosStatus;
}

function acosBadge(status: PnlRow["acosStatus"], netMarginInr: number | null) {
  if (status === "BURNING_MARGIN" || (netMarginInr !== null && netMarginInr < 0)) {
    return {
      label: netMarginInr !== null && netMarginInr < 0 ? "Margin Loss" : "Burning Ads",
      cls: "border-rose-200 bg-rose-50 text-[#E11D48]",
      dot: "bg-[#E11D48]",
    };
  }
  switch (status) {
    case "THIN_BUFFER":
      return {
        label: "Thin Buffer",
        cls: "border-amber-200 bg-amber-50 text-amber-700",
        dot: "bg-amber-500",
      };
    case "PROFITABLE":
      return {
        label: "Healthy Guardrail",
        cls: "border-emerald-200 bg-emerald-50 text-[#047857]",
        dot: "bg-[#047857]",
      };
    default:
      return {
        label: "COGS Masked",
        cls: "border-slate-200 bg-slate-100 text-slate-600",
        dot: "bg-slate-400",
      };
  }
}

interface DriftAuditResponse {
  ok: true;
  summary: {
    auditedPayoutsCount: number;
    creepingRowsCount: number;
    noRateCardCount: number;
    totalActualCommissionInr: number;
    totalOverchargeRecoverableInr: number;
    avgDriftPct: number;
  };
  byPlatform: Array<{
    platform: string;
    payoutCount: number;
    grossSalesInr: number;
    avgActualCommissionPct: number;
    overchargeRecoverableInr: number;
    creepingCount: number;
  }>;
  driftRows: Array<{
    payoutId: string;
    poNumber: string;
    platform: string;
    internalSku: string;
    skuTitle: string;
    payoutDate: string;
    grossSalesInr: number;
    actualCommissionInr: number;
    actualCommissionPct: number;
    contractedCommissionPct: number | null;
    expectedCommissionInr: number | null;
    overchargeInr: number;
    driftPct: number;
    driftStatus: "COMMISSION_CREEP" | "WITHIN_CONTRACT" | "FAVORABLE_RATE" | "NO_RATE_CARD";
  }>;
}

interface WhatIfResponse {
  ok: true;
  canViewCogs: boolean;
  verdict: "SCALE_WINNER" | "THIN_MARGIN" | "LOSS_MAKING" | "COGS_MASKED";
  unitEconomics: {
    effectiveSellingPriceInr: number;
    taxableRevenueInr: number;
    gstOutputInr: number;
    commissionCostInr: number;
    handlingCostInr: number;
    leakageCostInr: number;
    adSpendPerUnitInr: number;
    cogsInr: number | null;
    preAdMarginPerUnitInr: number | null;
    netProfitPerUnitInr: number | null;
    netMarginPct: number | null;
    breakevenAcosPct: number | null;
    minTargetRoas: number | null;
    monthlyGrossInr: number;
    monthlyNetContributionInr: number | null;
  };
  sensitivityGrid: Array<{
    promoDiscountPct: number;
    cells: Array<{
      adAcosPct: number;
      netProfitPerUnitInr: number | null;
      netMarginPct: number | null;
      monthlyNetContributionInr: number | null;
    }>;
  }>;
}

interface PromoEventRow {
  id: string;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  eventName: string;
  internalSku: string;
  skuTitle: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  baselineDailyUnits: number;
  eventDailyUnits: number;
  incrementalUnits: number;
  liftPct: number;
  regularSellingPriceInr: number;
  promoSellingPriceInr: number;
  platformFundingPct: number;
  additionalAdSpendInr: number;
  grossPromoSalesInr: number;
  totalBrandCoopBurnInr: number;
  netPromoContributionInr: number | null;
  promoRoiPct: number | null;
  verdict: "ROI_POSITIVE" | "SUBSIDY_BLEED" | "COGS_MASKED";
  status: string;
}

interface PromosResponse {
  ok: true;
  canViewCogs: boolean;
  summary: {
    totalEvents: number;
    totalBrandBurnInr: number;
    totalIncrementalUnits: number;
    totalNetPromoProfitInr: number | null;
    bleedingPromosCount: number;
  };
  promos: PromoEventRow[];
}

export default function ProfitabilityPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const user = me?.user ?? null;
  const activeOrganization = me?.activeOrganization ?? null;

  const [subTab, setSubTab] = useState<"pnl" | "drift" | "whatif" | "promos" | "adguard">("pnl");
  useTabSync("/profitability", PROFIT_TABS, setSubTab);
  const [adGuardData, setAdGuardData] = useState<{
    summary: {
      totalRules: number;
      activeRules: number;
      pausedCampaigns: number;
      dailySavingsInr: number;
      monthlySavingsInr: number;
      cumulativeSavedInr: number;
    };
    rules: Array<{
      id: string;
      platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
      internalSku: string;
      campaignName: string;
      minDohThreshold: number;
      maxAcosPct: number;
      dailyBudgetInr: number;
      status: "ACTIVE" | "PAUSE_RECOMMENDED";
      lastReason?: string;
      totalSavedInr: number;
    }>;
    executionLogs: Array<{
      id: string;
      platform: string;
      campaignName: string;
      internalSku: string;
      action: "PAUSE" | "RESUME";
      reason: string;
      estimatedDailySavingsInr: number;
      driver: string;
      createdAt: string;
    }>;
  } | null>(null);
  const [agPlatform, setAgPlatform] = useState<"Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket">(
    "Blinkit",
  );
  const [agCampaign, setAgCampaign] = useState("Blinkit Brand Search - Protein Bar");
  const [agSku, setAgSku] = useState("NP-BAR-PRO60");
  const [agMinDoh, setAgMinDoh] = useState("1.5");
  const [agMaxAcos, setAgMaxAcos] = useState("35");
  const [agBudget, setAgBudget] = useState("2400");
  const [savingAg, setSavingAg] = useState(false);
  const [evaluatingAg, setEvaluatingAg] = useState(false);
  const [agBanner, setAgBanner] = useState("");
  const [promosData, setPromosData] = useState<PromosResponse | null>(null);
  const [savingPromo, setSavingPromo] = useState(false);
  const [promoPlatform, setPromoPlatform] = useState<"Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket">(
    "Blinkit",
  );
  const [promoName, setPromoName] = useState("Blinkit Super-Saver Weekend");
  const [promoSku, setPromoSku] = useState("NP-BAR-PRO60");
  const [promoBaseUnits, setPromoBaseUnits] = useState("120");
  const [promoEventUnits, setPromoEventUnits] = useState("240");
  const [promoRegPrice, setPromoRegPrice] = useState("499");
  const [promoSalePrice, setPromoSalePrice] = useState("429");
  const [promoPlatFund, setPromoPlatFund] = useState("30");
  const [promoAdSpend, setPromoAdSpend] = useState("15000");
  const [data, setData] = useState<ProfitabilityResponse | null>(() =>
    getCachedApi<ProfitabilityResponse>("/api/profitability"),
  );
  const [driftData, setDriftData] = useState<DriftAuditResponse | null>(null);
  const [driftError, setDriftError] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => !getCachedApi("/api/profitability"));
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "BLEEDING" | "HEALTHY" | "OUTRIGHT" | "SOR">("ALL");
  const [selectedSku, setSelectedSku] = useState<PnlRow | null>(null);

  // What-If Simulator State
  const [simSku, setSimSku] = useState("");
  const [simPrice, setSimPrice] = useState("499");
  const [simCogs, setSimCogs] = useState("135");
  const [simGst, setSimGst] = useState("18");
  const [simComm, setSimComm] = useState("19");
  const [simHandling, setSimHandling] = useState("12");
  const [simDiscount, setSimDiscount] = useState("5");
  const [simAcos, setSimAcos] = useState("12");
  const [simLeakage, setSimLeakage] = useState("2");
  const [simUnits, setSimUnits] = useState("2500");
  const simulation = useRef<AbortController | null>(null);
  const [simError, setSimError] = useState("");
  const [simRunning, setSimRunning] = useState(false);
  const [simResult, setSimResult] = useState<WhatIfResponse | null>(null);

  async function handleSaveAdGuardrail(e: React.FormEvent) {
    e.preventDefault();
    setSavingAg(true);
    setAgBanner("");
    try {
      const res = await apiFetch<NonNullable<typeof adGuardData>>(
        "/api/profitability/ad-guardrails",
        {
          method: "POST",
          body: JSON.stringify({
            platform: agPlatform,
            campaignName: agCampaign,
            internalSku: agSku,
            minDohThreshold: Number(agMinDoh) || 1.5,
            maxAcosPct: Number(agMaxAcos) || 35,
            autoPauseOnOos: true,
            dailyBudgetInr: Number(agBudget) || 1500,
          }),
        },
      );
      setAdGuardData(res);
      setAgBanner(`Saved Ad-Pause Guardrail rule for ${agCampaign} (${agPlatform}).`);
    } catch (err) {
      setAgBanner(err instanceof Error ? err.message : "Could not save guardrail rule.");
    } finally {
      setSavingAg(false);
    }
  }

  async function handleEvaluateAdGuardrails() {
    setEvaluatingAg(true);
    setAgBanner("");
    try {
      const res = await apiFetch<
        NonNullable<typeof adGuardData> & {
          evaluatedCount: number;
          pauseRecommendations: number;
          clearedRecommendations: number;
        }
      >("/api/profitability/ad-guardrails/evaluate", {
        method: "POST",
        body: JSON.stringify({ liveExecute: false }),
      });
      setAdGuardData(res);
      setAgBanner(
        `Evaluated ${res.evaluatedCount} rule(s): recommended ${res.pauseRecommendations} pauses, cleared ${res.clearedRecommendations} recommendations.`,
      );
    } catch (err) {
      setAgBanner(err instanceof Error ? err.message : "Guardrail evaluation failed.");
    } finally {
      setEvaluatingAg(false);
    }
  }

  async function handleDownloadAdPauseCsv() {
    try {
      const token = getStoredToken();
      const res = await fetch("/api/profitability/ad-guardrails/pause-sheet.csv", {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_Ad_Pause_Action_Sheet.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  const finance = Boolean(me?.rbac?.canExportTally);
  const canDownloadBoardPdf =
    data?.effectiveRole === "founder" ||
    data?.effectiveRole === "ca" ||
    user?.role === "founder" ||
    user?.role === "ca" ||
    Boolean(data?.canViewCogs);

  const loadAll = useCallback(
    async (isManual = false) => {
      setLoadError("");
      if (isManual) setRefreshing(true);
      const cached = getCachedApi<ProfitabilityResponse>("/api/profitability");
      if (cached && !isManual) {
        setData(cached);
        setLoading(false);
      } else if (!cached) {
        setLoading(true);
      }
      try {
        const [pnlRes, driftRes, promoRes, adRes] = await Promise.all([
          cachedApiFetch<ProfitabilityResponse>("/api/profitability"),
          finance ? cachedApiFetch<DriftAuditResponse>("/api/rate-cards/drift-audit").catch((e) => {
            if (e instanceof ApiClientError && e.status === 403) {
              setDriftError("Rate-Card Drift Audit is restricted to Founder and CA roles.");
            } else {
              setDriftError("Could not load the rate-card audit. Use Refresh to try again.");
            }
            return null;
          }) : null,
          cachedApiFetch<PromosResponse>("/api/profitability/promos").catch(() => null),
          cachedApiFetch<NonNullable<typeof adGuardData>>("/api/profitability/ad-guardrails").catch(
            () => null,
          ),
        ]);
        setData(pnlRes);
        if (driftRes) {
          setDriftData(driftRes);
          setDriftError(null);
        }
        setPromosData(promoRes);
        setAdGuardData(adRes);
      } catch (err) {
        setLoadError(
          err instanceof ApiClientError && err.status > 0 && err.status < 500
            ? err.message
            : "Could not load profitability data. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [workspaceEpoch, finance],
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function runWhatIfSimulation(e?: React.FormEvent) {
    if (e) e.preventDefault();
    simulation.current?.abort();
    const request = new AbortController();
    simulation.current = request;
    setSimError("");
    setSimResult(null);
    setSimRunning(true);
    try {
      const res = await apiFetch<WhatIfResponse>("/api/profitability/what-if", {
        signal: request.signal,
        method: "POST",
        body: JSON.stringify({
          ...(simSku ? { internalSku: simSku } : {}),
          sellingPriceInr: Number(simPrice || 1),
          gstSlab: Number(simGst || 18),
          cogsInr: simCogs !== "" ? Number(simCogs) : undefined,
          commissionPct: Number(simComm || 0),
          handlingFeePerUnitInr: Number(simHandling || 0),
          promoDiscountPct: Number(simDiscount || 0),
          adAcosPct: Number(simAcos || 0),
          expectedLeakagePct: Number(simLeakage || 0),
          monthlyUnits: Number(simUnits || 1000),
        }),
      });
      if (!request.signal.aborted) setSimResult(res);
    } catch (err) {
      if (request.signal.aborted) return;
      setSimError(
        err instanceof ApiClientError && err.status > 0 && err.status < 500
          ? err.message
          : "The simulator is temporarily unavailable. Your inputs are saved on this page. Try again.",
      );
    } finally {
      if (simulation.current === request) {
        simulation.current = null;
        setSimRunning(false);
      }
    }
  }

  const simulatorReady = subTab === "whatif" && !!data;
  useEffect(() => {
    if (!simulatorReady) return;
    if (!simResult) void runWhatIfSimulation();
    return () => simulation.current?.abort();
    // Run once on entry. Editing inputs should only recalculate on submit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatorReady]);

  async function handleDownloadBoardPdf() {
    const token = getStoredToken();
    setExportingPdf(true);
    setPdfError(null);
    try {
      const res = await fetch("/api/profitability/board-pdf", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? "Board P&L PDF requires Founder or CA effective workspace access."
            : `Failed to generate Board P&L PDF (${res.status})`,
        );
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_CFO_Board_PnL_${activeOrganization?.slug ?? "org"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "PDF download failed");
    } finally {
      setExportingPdf(false);
    }
  }

  const computedStats = useMemo(() => {
    if (!data) {
      return {
        bleedingCount: 0,
        healthyCount: 0,
        totalCogsInr: 0,
        filteredRows: [] as PnlRow[],
      };
    }
    const bleedingCount = data.rows.filter(
      (r) => getRowEffectiveStatus(r) === "BURNING_MARGIN",
    ).length;
    const healthyCount = data.rows.filter((r) => getRowEffectiveStatus(r) === "PROFITABLE").length;
    const totalCogsInr =
      data.summary.totalCogsInr ?? data.rows.reduce((s, r) => s + (r.cogsInr ?? 0), 0);

    const q = search.trim().toLowerCase();
    const filteredRows = data.rows.filter((r) => {
      if (q && !r.internalSku.toLowerCase().includes(q) && !r.title.toLowerCase().includes(q)) {
        return false;
      }
      const st = getRowEffectiveStatus(r);
      if (filter === "BLEEDING") return st === "BURNING_MARGIN" || st === "THIN_BUFFER";
      if (filter === "HEALTHY") return st === "PROFITABLE";
      if (filter === "OUTRIGHT") return r.supplyModel === "OUTRIGHT";
      if (filter === "SOR") return r.supplyModel === "SOR";
      return true;
    });

    return { bleedingCount, healthyCount, totalCogsInr, filteredRows };
  }, [data, search, filter]);

  const pageMeta = {
    pnl: {
      title: "SKU profitability",
      subtitle:
        "Gross Sales → Commissions → Ad Spend → GRN/RTV Leakage → COGS → Breakeven ACOS Guardrail",
    },
    drift: {
      title: "Rate-Card Drift Auditor",
      subtitle: "Detect silent commission, handling & fulfillment fee creep above contracted slabs",
    },
    whatif: {
      title: "What-If Margin Simulator",
      subtitle: "Model MRP changes, ad spend shifts & commission hikes on SKU net contribution",
    },
    promos: {
      title: "Promo Co-Op ROI Tracker",
      subtitle: "Measure incremental lift vs. brand-funded discounts across Q-comm festival events",
    },
    adguard: {
      title: "Ad-Pause Guardrails",
      subtitle:
        "Recommend pauses when ACOS breaches breakeven or dark-store stock dips",
    },
  }[subTab];

  if (!data || (subTab === "promos" && !promosData) || (subTab === "adguard" && !adGuardData)) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        {loading ? (
          <WorkspaceSectionLoader label="Calculating True SKU P&L & Breakeven ACOS..." />
        ) : (
          <div role="alert" className="card-corp space-y-3 rounded-xl p-5 text-sm">
            <p>{loadError || "Profitability data is unavailable."}</p>
            <button className="btn-primary rounded-xl px-4 py-2" onClick={() => void loadAll(true)}>
              Retry loading profitability
            </button>
          </div>
        )}
      </WorkspacePageFrame>
    );
  }

  const gross = Math.max(1, data.summary.totalGrossSalesInr);
  const waterfallSegments = [
    {
      label: "True Net Margin",
      amount: Math.max(0, data.summary.totalNetMarginInr ?? 0),
      color: "bg-[#047857]",
      dot: "bg-[#047857]",
      hidden: !data.canViewCogs,
    },
    {
      label: "Platform Commissions",
      amount: data.summary.totalCommissionFeesInr,
      color: "bg-[#047857]",
      dot: "bg-[#047857]",
      hidden: false,
    },
    {
      label: "Q-Comm Ad Spend",
      amount: data.summary.totalAdSpendInr,
      color: "bg-[#059669]",
      dot: "bg-[#059669]",
      hidden: false,
    },
    {
      label: "Outstanding claims",
      amount: data.summary.totalLeakageInr,
      color: "bg-[#E11D48]",
      dot: "bg-[#E11D48]",
      hidden: false,
    },
    {
      label: "Written off",
      amount: data.summary.totalWrittenOffInr ?? 0,
      color: "bg-amber-500",
      dot: "bg-amber-500",
      hidden: false,
    },
    {
      label: "Landed COGS",
      amount: computedStats.totalCogsInr,
      color: "bg-slate-400",
      dot: "bg-slate-400",
      hidden: !data.canViewCogs,
    },
  ].filter((s) => !s.hidden && s.amount > 0);

  return (
    <WorkspacePageFrame
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B0F14] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#047857] ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          {canDownloadBoardPdf && (
            <button
              onClick={handleDownloadBoardPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exportingPdf ? "Generating CFO PDF..." : "Monthly Board P&L PDF"}
            </button>
          )}
        </div>
      }
    >
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {loadError && (
        <p role="alert" className="mb-4 text-sm text-rose-700">
          {loadError} Showing the last available figures.
        </p>
      )}
      {data.canViewCogs && !!data.summary.missingCosts?.length && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Margin is provisional. Costs are missing for {data.summary.missingCosts.length} SKUs.
          Review the SKU master.
        </p>
      )}
      {pdfError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#E11D48]">
          <AlertTriangle size={14} /> {pdfError}
        </div>
      )}

      {!data.canViewCogs && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          <Lock size={14} /> COGS, Net Margin &amp; Breakeven ACOS guardrails are masked for
          Agency/Ops seats by workspace RBAC rules. ROAS, Actual ACOS, Gross Sales &amp; Leakage
          remain active.
        </div>
      )}

      {subTab === "pnl" && (
        <>
          {/* Executive KPI Strip (equal-height cards, crisp single-line tabular numerals) */}
          <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Gross Q-Comm Sales
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#047857]">
                  <BarChart3 className="h-4 w-4" />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold tracking-tight text-[#0B0F14] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.totalGrossSalesInr)}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Commissions ({pctOf(data.summary.totalCommissionFeesInr, gross)})
                </span>
                <span className="font-mono font-semibold text-slate-700">
                  {formatInr(-data.summary.totalCommissionFeesInr)}
                </span>
              </div>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Outstanding claims
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-[#E11D48]">
                  <AlertTriangle className="h-4 w-4" />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold tracking-tight text-[#E11D48] tabular-nums sm:text-[26px]">
                {formatInr(-data.summary.totalLeakageInr)}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Unresolved short-pays</span>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-[#E11D48]">
                  {pctOf(data.summary.totalLeakageInr, gross)} of revenue
                </span>
              </div>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Blended ACOS &amp; Guard
                </p>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                    computedStats.bleedingCount > 0
                      ? "bg-rose-50 text-[#E11D48]"
                      : "bg-emerald-50 text-[#059669]"
                  }`}
                >
                  {computedStats.bleedingCount > 0 ? (
                    <Flame className="h-4 w-4" />
                  ) : (
                    <TrendingUp className="h-4 w-4" />
                  )}
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold tracking-tight text-[#0B0F14] tabular-nums sm:text-[26px]">
                  {data.summary.blendedAcosPct}%
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#059669]">
                  {data.summary.blendedRoas}x ROAS
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Spend: {formatInr(data.summary.totalAdSpendInr)}
                </span>
                <span
                  className={`font-semibold ${
                    computedStats.bleedingCount > 0 ? "text-[#E11D48]" : "text-[#047857]"
                  }`}
                >
                  {data.canViewCogs
                    ? computedStats.bleedingCount > 0
                      ? `${computedStats.bleedingCount} SKU margin-loss alert`
                      : "All SKUs inside guardrail"
                    : "ROAS tracked"}
                </span>
              </div>
            </div>

            <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/60 p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#10B981]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  True Net Contribution
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#047857]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-2xl font-bold tracking-tight text-[#047857] tabular-nums sm:text-[26px]">
                  {data.canViewCogs && data.summary.totalNetMarginInr !== null
                    ? formatInr(data.summary.totalNetMarginInr)
                    : "COGS Hidden"}
                </span>
                {data.canViewCogs && data.summary.avgNetMarginPct !== null && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                    {data.summary.avgNetMarginPct}% Net
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">After fees, ads, leakage &amp; COGS</span>
                {data.canViewCogs && (
                  <span className="font-mono font-semibold text-slate-700">
                    COGS {formatInr(-computedStats.totalCogsInr)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Executive Revenue-to-Contribution Waterfall Visualizer */}
          <div className="card-corp rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0B0F14]">
                  Revenue-to-Net-Contribution Rupee Bridge
                </h2>
                <p className="text-xs text-slate-500">
                  Exact share of every Q-Commerce rupee across net contribution, channel fees, ads,
                  dispute leakage &amp; COGS
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#0B0F14]">
                Click any SKU row below for unit-economics bridge
              </span>
            </div>

            <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
              {waterfallSegments.map((seg) => {
                const widthPct = Math.max(2, (seg.amount / gross) * 100);
                return (
                  <div
                    key={seg.label}
                    style={{ width: `${widthPct}%` }}
                    title={`${seg.label}: ${formatInr(seg.amount)} (${pctOf(seg.amount, gross)})`}
                    className={`${seg.color} h-full first:rounded-l-full last:rounded-r-full transition-all`}
                  />
                );
              })}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-3">
              {waterfallSegments.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-xs"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                  <span className="font-medium text-slate-600">{seg.label}</span>
                  <span className="font-mono font-bold text-[#0B0F14]">
                    {formatInr(seg.amount)}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    ({pctOf(seg.amount, gross)})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Toolbar + Detailed SKU Waterfall Table */}
          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: `All SKUs (${data.rows.length})` },
                    ...(data.canViewCogs
                      ? [
                          {
                            id: "BLEEDING" as const,
                            label: `Margin Alerts (${computedStats.bleedingCount})`,
                          },
                          {
                            id: "HEALTHY" as const,
                            label: `Healthy (${computedStats.healthyCount})`,
                          },
                        ]
                      : []),
                    { id: "OUTRIGHT", label: "Outright PO" },
                    { id: "SOR", label: "SOR Consignment" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      filter === tab.id
                        ? "bg-[#0B0F14] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter SKU code or product..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-8 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">SKU &amp; Supply Track</th>
                    <th className="px-3 py-3.5 text-right">Gross Sales</th>
                    <th className="px-3 py-3.5 text-right">Commissions</th>
                    <th className="px-3 py-3.5 text-right">Ad Spend</th>
                    <th className="px-4 py-3.5">Breakeven ACOS Guard</th>
                    <th className="px-3 py-3.5 text-right">Leakage</th>
                    <th className="px-3 py-3.5 text-right">COGS</th>
                    <th className="px-3 py-3.5 text-right">Net Margin</th>
                    <th className="px-5 py-3.5 text-right">Guardrail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computedStats.filteredRows.map((r) => {
                    const effStatus = getRowEffectiveStatus(r);
                    const badge = acosBadge(effStatus, r.netMarginInr);
                    const be = r.breakevenAcosPct ?? 0;
                    const fillRatio =
                      be > 0
                        ? Math.min(100, Math.round((r.actualAcosPct / be) * 100))
                        : r.actualAcosPct > 0
                          ? 100
                          : 0;

                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedSku(r)}
                        className="cursor-pointer transition hover:bg-emerald-50/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#0B0F14]">
                              {r.internalSku}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                r.supplyModel === "SOR"
                                  ? "bg-emerald-50 text-[#059669]"
                                  : "bg-emerald-50 text-[#047857]"
                              }`}
                            >
                              {r.supplyModel}
                            </span>
                          </div>
                          <p className="mt-0.5 font-medium text-slate-600">{r.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                            <span>{r.unitsSold.toLocaleString("en-IN")} units</span>
                            {r.platforms.slice(0, 3).map((p) => (
                              <span
                                key={p}
                                className="rounded border border-slate-200 bg-white px-1.5 py-0.2 font-medium text-slate-500"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-bold text-[#0B0F14] tabular-nums">
                          {formatInr(r.grossSalesInr)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono tabular-nums">
                          <div className="text-slate-700">{formatInr(-r.commissionFeesInr)}</div>
                          <div className="text-[10px] text-slate-400">
                            {pctOf(r.commissionFeesInr, Math.max(1, r.grossSalesInr))}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono tabular-nums">
                          <div className="font-medium text-slate-700">
                            {formatInr(-r.adSpendInr)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {r.actualAcosPct}% ACOS · {r.roas}x
                          </div>
                        </td>

                        <td className="min-w-[175px] px-4 py-4">
                          {r.breakevenAcosPct !== null ? (
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-mono">
                                <span className="font-bold text-[#047857]">
                                  Max {r.breakevenAcosPct}%
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {r.minTargetRoas !== null
                                    ? `Min ${r.minTargetRoas}x`
                                    : "No headroom"}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  style={{ width: `${fillRatio}%` }}
                                  className={`h-full rounded-full ${
                                    effStatus === "BURNING_MARGIN"
                                      ? "bg-[#E11D48]"
                                      : effStatus === "THIN_BUFFER"
                                        ? "bg-amber-500"
                                        : "bg-[#047857]"
                                  }`}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400">Hidden</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-semibold text-[#E11D48] tabular-nums">
                          {r.leakageInr > 0 ? formatInr(-r.leakageInr) : "₹0"}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono text-slate-600 tabular-nums">
                          {r.cogsInr !== null ? formatInr(-r.cogsInr) : "Hidden"}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right font-mono tabular-nums">
                          {r.netMarginInr !== null ? (
                            <div>
                              <div
                                className={`font-bold ${
                                  r.netMarginInr < 0
                                    ? "text-[#E11D48]"
                                    : (r.netMarginPct ?? 0) >= 15
                                      ? "text-[#047857]"
                                      : "text-amber-700"
                                }`}
                              >
                                {formatInr(r.netMarginInr)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {r.netMarginPct}% margin
                              </div>
                            </div>
                          ) : (
                            <span className="text-amber-700">ROAS {r.roas}x</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {computedStats.filteredRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-5 py-10 text-center text-sm text-slate-500">
                        No SKUs match the selected filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SKU Unit Economics Slide-Over Modal */}
          {selectedSku && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/45 p-4 backdrop-blur-xs">
              <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0B0F14]">
                        {selectedSku.internalSku}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                        {selectedSku.supplyModel}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-800">{selectedSku.title}</h3>
                  </div>
                  <button
                    onClick={() => setSelectedSku(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-2.5 text-xs">
                  {[
                    {
                      label: "Gross Q-Commerce Sales",
                      val: formatInr(selectedSku.grossSalesInr),
                      cls: "font-bold text-[#0B0F14]",
                    },
                    {
                      label: "Platform Commissions & Handling",
                      val: formatInr(-selectedSku.commissionFeesInr),
                      cls: "text-slate-700",
                    },
                    {
                      label: "GRN / RTV Unresolved Leakage",
                      val: formatInr(-selectedSku.leakageInr),
                      cls: "font-semibold text-[#E11D48]",
                    },
                    ...(selectedSku.cogsInr !== null
                      ? [
                          {
                            label: "Written off",
                            amount: data.summary.totalWrittenOffInr ?? 0,
                            color: "bg-amber-500",
                            dot: "bg-amber-500",
                            hidden: false,
                          },
                          {
                            label: "Landed COGS",
                            val: formatInr(-selectedSku.cogsInr),
                            cls: "text-slate-700",
                          },
                          {
                            label: "Pre-Ad Contribution Pool",
                            val: formatInr(selectedSku.preAdMarginInr ?? 0),
                            cls: "font-bold text-[#047857]",
                          },
                        ]
                      : []),
                    {
                      label: `Ad Spend (${selectedSku.actualAcosPct}% ACOS · ${selectedSku.roas}x ROAS)`,
                      val: formatInr(-selectedSku.adSpendInr),
                      cls: "text-[#059669] font-semibold",
                    },
                  ].map((line) => (
                    <div
                      key={line.label}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
                    >
                      <span className="text-slate-600">{line.label}</span>
                      <span className={`font-mono ${line.cls}`}>{line.val}</span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-3">
                    <span className="font-bold text-[#0B0F14]">True Net Contribution</span>
                    <span
                      className={`font-mono text-sm font-bold ${
                        (selectedSku.netMarginInr ?? 0) < 0 ? "text-[#E11D48]" : "text-[#047857]"
                      }`}
                    >
                      {selectedSku.netMarginInr !== null
                        ? `${formatInr(selectedSku.netMarginInr)} (${selectedSku.netMarginPct}%)`
                        : "Masked for Role"}
                    </span>
                  </div>
                </div>

                {selectedSku.breakevenAcosPct !== null && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-[#0B0F14]">
                    {(selectedSku.netMarginInr ?? 0) < 0 ||
                    selectedSku.actualAcosPct > selectedSku.breakevenAcosPct ? (
                      <>
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#E11D48]" />
                        <span>
                          Action: Pause high-ACOS ad campaigns or resolve ₹
                          {selectedSku.leakageInr.toLocaleString("en-IN")} open deduction before
                          increasing spends.
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" />
                        <span>
                          Guardrail healthy: Safe to scale performance ads up to{" "}
                          <strong>{selectedSku.breakevenAcosPct}% ACOS</strong> (min{" "}
                          <strong>{selectedSku.minTargetRoas ?? "—"}x ROAS</strong>).
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: RATE-CARD DRIFT AUDITOR */}
      {subTab === "drift" && (
        <div className="space-y-6">
          {!finance ? (
            <p role="status">Rate-card drift is available to founders and CAs.</p>
          ) : driftError ? (
            <div className="card-corp flex items-center gap-3 rounded-2xl p-6 text-xs text-amber-800">
              <Lock className="h-5 w-5 text-amber-600" />
              <span>{driftError}</span>
            </div>
          ) : driftData ? (
            <>
              <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
                  <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Overcharge Recoverable
                  </p>
                  <p className="font-display mt-2 text-2xl font-bold text-[#E11D48] sm:text-[26px]">
                    {formatInr(driftData.summary.totalOverchargeRecoverableInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Commission charged above signed SLA
                  </p>
                </div>

                <div className="card-corp relative overflow-hidden rounded-2xl p-5">
                  <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Creeping Payout Rows
                  </p>
                  <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
                    {driftData.summary.creepingRowsCount} / {driftData.summary.auditedPayoutsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Avg creep: +{driftData.summary.avgDriftPct}% pts
                  </p>
                </div>

                <div className="card-corp relative overflow-hidden rounded-2xl p-5">
                  <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Total Commission Paid
                  </p>
                  <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
                    {formatInr(driftData.summary.totalActualCommissionInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Across Blinkit, Zepto, Instamart &amp; Minutes
                  </p>
                </div>

                <div className="card-corp relative overflow-hidden rounded-2xl p-5">
                  <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Uncovered Rate Cards
                  </p>
                  <p className="font-display mt-2 text-2xl font-bold text-[#059669] sm:text-[26px]">
                    {driftData.summary.noRateCardCount} rows
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Add contract rate cards in Settings
                  </p>
                </div>
              </div>

              <div className="card-corp overflow-hidden rounded-2xl">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-sm font-bold text-[#0B0F14]">
                    Contracted Rate-Card vs. Actual Payout Commission Audit
                  </h2>
                  <p className="text-xs text-slate-500">
                    Detects unannounced category slab hikes (&gt;0.5% tolerance) on every settled PO
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">PO / SKU</th>
                        <th className="px-4 py-3">Platform</th>
                        <th className="px-4 py-3 text-right">Gross Sales</th>
                        <th className="px-4 py-3 text-right">Signed %</th>
                        <th className="px-4 py-3 text-right">Deducted %</th>
                        <th className="px-4 py-3 text-right">Overcharge</th>
                        <th className="px-5 py-3 text-right">Audit Verdict</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {driftData.driftRows.map((d) => (
                        <tr key={d.payoutId} className="hover:bg-emerald-50/35">
                          <td className="px-5 py-3.5">
                            <p className="font-mono font-bold text-[#0B0F14]">{d.poNumber}</p>
                            <p className="text-[11px] text-slate-500">
                              {d.internalSku} · {d.skuTitle}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-slate-700">{d.platform}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-[#0B0F14]">
                            {formatInr(d.grossSalesInr)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-[#047857]">
                            {d.contractedCommissionPct !== null
                              ? `${d.contractedCommissionPct}%`
                              : "No Card"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B0F14]">
                            {d.actualCommissionPct}%
                          </td>
                          <td
                            className={`px-4 py-3.5 text-right font-mono font-bold ${
                              d.overchargeInr > 50 ? "text-[#E11D48]" : "text-[#047857]"
                            }`}
                          >
                            {d.overchargeInr > 0 ? formatInr(d.overchargeInr) : "₹0"}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                                d.driftStatus === "COMMISSION_CREEP"
                                  ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                                  : d.driftStatus === "NO_RATE_CARD"
                                    ? "border-amber-200 bg-amber-50 text-amber-700"
                                    : "border-emerald-200 bg-emerald-50 text-[#047857]"
                              }`}
                            >
                              {d.driftStatus.replaceAll("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <WorkspaceSectionLoader label="Auditing Rate Cards against Settled Payouts..." />
          )}
        </div>
      )}

      {/* TAB 3: WHAT-IF MARGIN & PROMO SIMULATOR */}
      {subTab === "whatif" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={runWhatIfSimulation}
            className="card-corp space-y-4 rounded-2xl p-6 lg:col-span-5"
          >
            <div>
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Unit-Economics &amp; Promo Sandbox
              </h2>
              <p className="text-xs text-slate-500">
                Test Blinkit/Zepto super-saver discounts, fee hikes &amp; ACOS caps before launch
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Preset Existing SKU (optional)
                </label>
                <select
                  value={simSku}
                  onChange={(e) => {
                    const skuCode = e.target.value;
                    setSimSku(skuCode);
                    const row = data.rows.find((r) => r.internalSku === skuCode);
                    if (row && row.unitsSold > 0) {
                      setSimPrice(String(Math.round(row.grossSalesInr / row.unitsSold)));
                      if (row.cogsInr !== null) {
                        setSimCogs(String(Math.round(row.cogsInr / row.unitsSold)));
                      }
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14]"
                >
                  <option value="">Custom Product Inputs</option>
                  {data.rows.map((r) => (
                    <option key={r.id} value={r.internalSku}>
                      {r.internalSku} · {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={simPrice}
                    onChange={(e) => setSimPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Landed COGS (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={simCogs}
                    onChange={(e) => setSimCogs(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">GST Slab</label>
                  <select
                    value={simGst}
                    onChange={(e) => setSimGst(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-mono text-[#0B0F14]"
                  >
                    {[0, 5, 12, 18, 28].map((s) => (
                      <option key={s} value={s}>
                        {s}%
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Comm %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={simComm}
                    onChange={(e) => setSimComm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Handle ₹</label>
                  <input
                    type="number"
                    value={simHandling}
                    onChange={(e) => setSimHandling(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Promo Discount % ({simDiscount}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={simDiscount}
                    onChange={(e) => setSimDiscount(e.target.value)}
                    className="w-full accent-[#059669]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Ad ACOS % ({simAcos}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={simAcos}
                    onChange={(e) => setSimAcos(e.target.value)}
                    className="w-full accent-[#047857]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    RTV/Leakage Reserve %
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={simLeakage}
                    onChange={(e) => setSimLeakage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Monthly Units Forecast
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={simUnits}
                    onChange={(e) => setSimUnits(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={simRunning}
              className="btn-primary w-full rounded-xl py-2.5 text-xs disabled:opacity-50"
            >
              {simRunning ? "Simulating..." : "Run Sensitivity Matrix"}
            </button>
          </form>

          <div className="space-y-5 lg:col-span-7">
            {simError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p>{simError}</p>
                <button type="button" className="mt-3 font-semibold underline" onClick={() => void runWhatIfSimulation()}>
                  Retry simulation
                </button>
              </div>
            )}
            {simResult && (
              <>
                <div className="card-gradient-border grid gap-4 rounded-2xl p-5 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Net Profit / Unit
                    </p>
                    <p
                      className={`font-display mt-1 text-2xl font-bold ${
                        (simResult.unitEconomics.netProfitPerUnitInr ?? 0) < 0
                          ? "text-[#E11D48]"
                          : "text-[#047857]"
                      }`}
                    >
                      {simResult.unitEconomics.netProfitPerUnitInr !== null
                        ? `₹${simResult.unitEconomics.netProfitPerUnitInr}`
                        : "Masked"}{" "}
                      <span className="text-xs font-semibold">
                        ({simResult.unitEconomics.netMarginPct ?? "—"}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Breakeven ACOS Cap
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-[#047857]">
                      {simResult.unitEconomics.breakevenAcosPct ?? "—"}%{" "}
                      <span className="text-xs font-semibold text-slate-500">
                        ({simResult.unitEconomics.minTargetRoas ?? "—"}x ROAS)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Monthly Net Pool
                    </p>
                    <p className="font-display mt-1 text-2xl font-bold text-[#0B0F14]">
                      {simResult.unitEconomics.monthlyNetContributionInr !== null
                        ? formatInr(simResult.unitEconomics.monthlyNetContributionInr)
                        : "Masked"}
                    </p>
                  </div>
                </div>

                <div className="card-corp overflow-hidden rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-[#0B0F14]">
                    Promo Discount &times; Ad ACOS Sensitivity Matrix (Net Profit / Unit)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Green = profitable unit contribution · Rose = losing cash on every order
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-center font-mono text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                          <th className="py-2 text-left">Discount \ ACOS</th>
                          {[5, 10, 15, 20, 25].map((a) => (
                            <th key={a} className="px-2 py-2">
                              {a}% ACOS
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {simResult.sensitivityGrid.map((row) => (
                          <tr key={row.promoDiscountPct}>
                            <td className="py-2.5 text-left font-bold text-[#0B0F14]">
                              {row.promoDiscountPct}% Off
                            </td>
                            {row.cells.map((cell) => {
                              const p = cell.netProfitPerUnitInr;
                              const isNeg = p !== null && p < 0;
                              const isStrong = p !== null && (cell.netMarginPct ?? 0) >= 15;
                              return (
                                <td key={cell.adAcosPct} className="px-1.5 py-2">
                                  <div
                                    className={`rounded-lg px-2 py-1.5 font-bold ${
                                      isNeg
                                        ? "bg-rose-50 text-[#E11D48]"
                                        : isStrong
                                          ? "bg-emerald-50 text-[#047857]"
                                          : "bg-amber-50 text-amber-700"
                                    }`}
                                  >
                                    {p !== null ? `₹${p}` : "—"}
                                    <span className="block text-[9px] font-normal">
                                      {cell.netMarginPct !== null ? `${cell.netMarginPct}%` : ""}
                                    </span>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Q-COMM PROMO CO-OP ROI LEDGER */}
      {subTab === "promos" && (
        <div className="space-y-6">
          <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Brand Co-Op Burn
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
                {formatInr(promosData?.summary.totalBrandBurnInr ?? 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Brand share of discounts + event ads
              </p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Incremental Lift Volume
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
                +{(promosData?.summary.totalIncrementalUnits ?? 0).toLocaleString("en-IN")} u
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Units sold above baseline DRR</p>
            </div>
            <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Net Promo Contribution
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
                {promosData?.canViewCogs && promosData.summary.totalNetPromoProfitInr !== null
                  ? formatInr(promosData.summary.totalNetPromoProfitInr)
                  : "COGS Masked"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">After COGS, comm, subsidy &amp; ads</p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Subsidy Bleed Events
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#E11D48] sm:text-[26px]">
                {promosData?.summary.bleedingPromosCount ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Negative net ROI promos</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingPromo(true);
                try {
                  const today = new Date().toISOString().slice(0, 10);
                  const endDay = new Date(Date.now() + 6 * 86400_000).toISOString().slice(0, 10);
                  const res = await apiFetch<PromosResponse>("/api/profitability/promos", {
                    method: "POST",
                    body: JSON.stringify({
                      platform: promoPlatform,
                      eventName: promoName,
                      internalSku: promoSku,
                      startDate: today,
                      endDate: endDay,
                      baselineDailyUnits: Number(promoBaseUnits),
                      eventDailyUnits: Number(promoEventUnits),
                      regularSellingPriceInr: Number(promoRegPrice),
                      promoSellingPriceInr: Number(promoSalePrice),
                      platformFundingPct: Number(promoPlatFund),
                      additionalAdSpendInr: Number(promoAdSpend),
                    }),
                  });
                  setPromosData(res);
                } catch (err) {
                  setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                } finally {
                  setSavingPromo(false);
                }
              }}
              className="card-corp space-y-3.5 rounded-2xl p-6 lg:col-span-4"
            >
            <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
              <h3 className="font-display text-base font-bold text-[#0B0F14]">
                Log Promo Co-Op Campaign
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={promoPlatform}
                    onChange={(e) => setPromoPlatform(e.target.value as typeof promoPlatform)}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0B0F14]"
                  >
                    <option value="Blinkit">Blinkit</option>
                    <option value="Zepto">Zepto</option>
                    <option value="Instamart">Instamart</option>
                    <option value="Minutes">Minutes</option><option value="BigBasket">BigBasket</option>
                  </select>
                  <input
                    required
                    value={promoSku}
                    onChange={(e) => setPromoSku(e.target.value.toUpperCase())}
                    placeholder="SKU Code"
                    className="rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-[#0B0F14]"
                  />
                </div>
                <input
                  required
                  value={promoName}
                  onChange={(e) => setPromoName(e.target.value)}
                  placeholder="Campaign Name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0B0F14]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Base DRR (u/day)
                    </label>
                    <input
                      type="number"
                      value={promoBaseUnits}
                      onChange={(e) => setPromoBaseUnits(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Promo DRR (u/day)
                    </label>
                    <input
                      type="number"
                      value={promoEventUnits}
                      onChange={(e) => setPromoEventUnits(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Reg Price (₹)
                    </label>
                    <input
                      type="number"
                      value={promoRegPrice}
                      onChange={(e) => setPromoRegPrice(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Promo Price (₹)
                    </label>
                    <input
                      type="number"
                      value={promoSalePrice}
                      onChange={(e) => setPromoSalePrice(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Platform Co-Op %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={promoPlatFund}
                      onChange={(e) => setPromoPlatFund(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Event Ad Spend ₹
                    </label>
                    <input
                      type="number"
                      value={promoAdSpend}
                      onChange={(e) => setPromoAdSpend(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[#0B0F14]"
                    />
                  </div>
                </div>
              </div>
              <button
                disabled={savingPromo}
                className="btn-primary w-full rounded-xl py-2.5 text-xs disabled:opacity-50"
              >
                {savingPromo ? "Calculating ROI..." : "Save Promo Event"}
              </button>
            </fieldset>
          </form>

            <div className="card-corp overflow-hidden rounded-2xl lg:col-span-8">
              <div className="border-b border-slate-100 px-5 py-4">
                <h3 className="text-sm font-bold text-[#0B0F14]">
                  Promo Co-Op Campaigns &amp; True Incremental ROI
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Campaign &amp; SKU</th>
                      <th className="px-3 py-3 text-right">Lift</th>
                      <th className="px-3 py-3 text-right">Brand Burn</th>
                      <th className="px-3 py-3 text-right">Net Profit (ROI)</th>
                      <th className="px-4 py-3 text-right">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(promosData?.promos ?? []).map((p) => (
                      <tr key={p.id} className="hover:bg-emerald-50/35">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#0B0F14]">{p.eventName}</div>
                          <div className="text-[10px] text-slate-500">
                            {p.platform} · {p.internalSku} · {p.platformFundingPct}% Co-Op
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">
                          <span className="font-bold text-[#047857]">+{p.liftPct}%</span>
                          <div className="text-[10px] text-slate-400">+{p.incrementalUnits}u</div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-semibold text-slate-700">
                          {formatInr(p.totalBrandCoopBurnInr)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold">
                          {p.netPromoContributionInr !== null ? (
                            <span
                              className={
                                p.netPromoContributionInr >= 0 ? "text-[#047857]" : "text-[#E11D48]"
                              }
                            >
                              {formatInr(p.netPromoContributionInr)} ({p.promoRoiPct}%)
                            </span>
                          ) : (
                            <span className="text-slate-400">COGS Masked</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              p.verdict === "ROI_POSITIVE"
                                ? "border-emerald-200 bg-emerald-50 text-[#047857]"
                                : p.verdict === "SUBSIDY_BLEED"
                                  ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                                  : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {p.verdict.replaceAll("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(promosData?.promos ?? []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                          No promo Co-Op events logged yet. Add a Flash Sale / Super-Saver event on
                          the left to audit net ROI.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AD-PLATFORM AUTO-PAUSE GUARDRAILS & SAVINGS ROI */}
      {subTab === "adguard" && (
        <div className="space-y-5">
          {agBanner && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#047857]">
              {agBanner}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-gradient-border rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Savings confirmed today
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#047857]">
                {formatInr(adGuardData?.summary.dailySavingsInr ?? 0)}/d
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Signed provider records</p>
            </div>
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Savings confirmed this month
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#0B0F14]">
                {formatInr(adGuardData?.summary.monthlySavingsInr ?? 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Signed records this calendar month</p>
            </div>
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Paused Campaigns
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#E11D48]">
                {adGuardData?.summary.pausedCampaigns ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Confirmed by campaign provider
              </p>
            </div>
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Cumulative Saved
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#047857]">
                {formatInr(adGuardData?.summary.cumulativeSavedInr ?? 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Provider-confirmed savings</p>
            </div>
          </div>

          <form onSubmit={handleSaveAdGuardrail} className="card-corp rounded-2xl p-5 space-y-4">
            <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Campaign recommendation rules
                </h2>
                <p className="text-xs text-slate-500">
                  Recommend campaign pauses when dark-store DOH drops or
                  ACOS exceeds ceiling.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadAdPauseCsv}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#0B0F14]"
                >
                  <Download size={13} className="text-[#047857]" /> Ad-Pause Bulk CSV
                </button>
                <button
                  type="button"
                  disabled={me?.rbac?.effectiveRole === "agency" || evaluatingAg}
                  onClick={handleEvaluateAdGuardrails}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
                >
                  <RefreshCw size={13} className={evaluatingAg ? "animate-spin" : ""} />
                  {evaluatingAg ? "Evaluating..." : "Evaluate & Auto-Pause Now"}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <select
                value={agPlatform}
                onChange={(e) =>
                  setAgPlatform(e.target.value as "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket")
                }
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 text-xs font-medium text-[#0B0F14]"
              >
                <option value="Blinkit">Blinkit</option>
                <option value="Zepto">Zepto</option>
                <option value="Instamart">Swiggy Instamart</option>
                <option value="Minutes">Flipkart Minutes</option><option value="BigBasket">BigBasket</option>
              </select>
              <input
                required
                placeholder="Campaign Name"
                value={agCampaign}
                onChange={(e) => setAgCampaign(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input
                required
                placeholder="Internal SKU"
                value={agSku}
                onChange={(e) => setAgSku(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Min DOH (1.5)"
                value={agMinDoh}
                onChange={(e) => setAgMinDoh(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input
                type="number"
                placeholder="Daily Budget INR"
                value={agBudget}
                onChange={(e) => setAgBudget(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <button
                disabled={savingAg}
                className="btn-ghost rounded-xl px-3 py-2 text-xs font-semibold text-[#047857] disabled:opacity-50"
              >
                {savingAg ? "Saving..." : "+ Add Guardrail"}
              </button>
            </div>
          </fieldset>
          </form>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Campaign &amp; Platform</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Thresholds</th>
                    <th className="px-4 py-3 text-right">Daily Budget</th>
                    <th className="px-4 py-3">Status &amp; Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(adGuardData?.rules ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                        No ad-pause guardrails configured yet. Add a rule above and click
                        &ldquo;Evaluate &amp; Auto-Pause Now&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    (adGuardData?.rules ?? []).map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0B0F14]">{r.campaignName}</p>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {r.platform}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-[#0B0F14]">
                          {r.internalSku}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                          DOH &lt; {r.minDohThreshold}d · ACOS &gt; {r.maxAcosPct}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#0B0F14]">
                          {formatInr(r.dailyBudgetInr)}/d
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              r.status === "PAUSE_RECOMMENDED"
                                ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                                : "border-emerald-200 bg-emerald-50 text-[#047857]"
                            }`}
                          >
                            {r.status === "PAUSE_RECOMMENDED" ? "PAUSE RECOMMENDED" : "ACTIVE"}
                          </span>
                          {r.lastReason && (
                            <p className="mt-1 text-[11px] text-slate-500">{r.lastReason}</p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
