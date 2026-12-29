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
  PauseCircle,
  Percent,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
  WorkspaceActionError,
} from "@/components/WorkspaceProvider";
import {
  DetailDrawer,
  EmptyState,
  PlatformBadge,
  Select,
  StatusPill,
  type StatusTone,
} from "@/components/ui-v2";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";
import { formatInr, formatInrDetailed } from "@/lib/money";
import { useTabSync } from "@/lib/use-tab-sync";

const PROFIT_TABS = ["pnl", "drift", "whatif", "promos", "adguard"] as const;
type ProfitTab = (typeof PROFIT_TABS)[number];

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

interface AdGuardResponse {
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
}

const fmt = (n: number) => formatInr(Math.round(n), { decimals: 0 });

function pctOf(part: number, total: number) {
  if (total <= 0) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}

function getRowEffectiveStatus(row: PnlRow): PnlRow["acosStatus"] {
  if (!row.netMarginInr && row.netMarginInr !== 0) return row.acosStatus;
  if (row.netMarginInr < 0) return "BURNING_MARGIN";
  return row.acosStatus;
}

function acosBadge(
  status: PnlRow["acosStatus"],
  netMarginInr: number | null,
): { label: string; tone: StatusTone } {
  if (status === "BURNING_MARGIN" || (netMarginInr !== null && netMarginInr < 0)) {
    return {
      label: netMarginInr !== null && netMarginInr < 0 ? "Margin loss" : "Burning ads",
      tone: "coral",
    };
  }
  switch (status) {
    case "THIN_BUFFER":
      return { label: "Thin buffer", tone: "amber" };
    case "PROFITABLE":
      return { label: "Healthy guardrail", tone: "mint" };
    default:
      return { label: "COGS masked", tone: "neutral" };
  }
}

const TAB_ITEMS: { id: ProfitTab; label: string; icon: typeof BarChart3 }[] = [
  { id: "pnl", label: "SKU P&L waterfall", icon: BarChart3 },
  { id: "drift", label: "Rate-card drift", icon: Percent },
  { id: "whatif", label: "What-if simulator", icon: Calculator },
  { id: "promos", label: "Promo ROI", icon: TrendingUp },
  { id: "adguard", label: "OOS ad guard", icon: PauseCircle },
];

export default function ProfitabilityPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const user = me?.user ?? null;
  const activeOrganization = me?.activeOrganization ?? null;

  const [subTab, setSubTab] = useState<ProfitTab>("pnl");
  useTabSync("/profitability", PROFIT_TABS, setSubTab);

  const [adGuardData, setAdGuardData] = useState<AdGuardResponse | null>(null);
  const [agPlatform, setAgPlatform] = useState<
    "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket"
  >("Blinkit");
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
  const [promoPlatform, setPromoPlatform] = useState<
    "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket"
  >("Blinkit");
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
      const res = await apiFetch<AdGuardResponse>("/api/profitability/ad-guardrails", {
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
      });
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
        AdGuardResponse & {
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
      if (!res.ok) {
        throw new Error(`Download failed (${res.status}). Check access and available records.`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "PulseShelf_Ad_Pause_Action_Sheet.csv";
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
          finance
            ? cachedApiFetch<DriftAuditResponse>("/api/rate-cards/drift-audit").catch((e) => {
                if (e instanceof ApiClientError && e.status === 403) {
                  setDriftError("Rate-Card Drift Audit is restricted to Founder and CA roles.");
                } else {
                  setDriftError("Could not load the rate-card audit. Use Refresh to try again.");
                }
                return null;
              })
            : null,
          cachedApiFetch<PromosResponse>("/api/profitability/promos").catch(() => null),
          cachedApiFetch<AdGuardResponse>("/api/profitability/ad-guardrails").catch(() => null),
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
      title: "Margin & ads",
      subtitle: "SKU P&L waterfall, rate-card drift, what-if simulator, promos, and ad guardrails.",
    },
    drift: {
      title: "Rate-card drift auditor",
      subtitle: "Detect silent commission, handling & fulfillment fee creep above contracted slabs.",
    },
    whatif: {
      title: "What-if margin simulator",
      subtitle: "Model MRP changes, ad spend shifts & commission hikes on SKU net contribution.",
    },
    promos: {
      title: "Promo co-op ROI tracker",
      subtitle: "Measure incremental lift vs. brand-funded discounts across Q-comm festival events.",
    },
    adguard: {
      title: "Ad-pause guardrails",
      subtitle: "Recommend pauses when ACOS breaches breakeven or dark-store stock dips.",
    },
  }[subTab];

  if (!data || (subTab === "promos" && !promosData) || (subTab === "adguard" && !adGuardData)) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        {loading ? (
          <WorkspaceSectionLoader label="Calculating True SKU P&L & Breakeven ACOS…" />
        ) : (
          <div
            role="alert"
            className="ui-surface-1 space-y-3 rounded-xl p-5 text-[13px]"
            style={{ color: "var(--ui-coral-text)" }}
          >
            <p>{loadError || "Profitability data is unavailable."}</p>
            <button
              type="button"
              className="ui-btn-primary text-[12.5px]"
              onClick={() => void loadAll(true)}
            >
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
      label: "True net margin",
      amount: Math.max(0, data.summary.totalNetMarginInr ?? 0),
      cssVar: "var(--ui-mint-solid)",
      hidden: !data.canViewCogs,
    },
    {
      label: "Platform commissions",
      amount: data.summary.totalCommissionFeesInr,
      cssVar: "var(--ui-brand-bg)",
      hidden: false,
    },
    {
      label: "Q-comm ad spend",
      amount: data.summary.totalAdSpendInr,
      cssVar: "var(--ui-sky-solid)",
      hidden: false,
    },
    {
      label: "Outstanding claims",
      amount: data.summary.totalLeakageInr,
      cssVar: "var(--ui-coral-solid)",
      hidden: false,
    },
    {
      label: "Written off",
      amount: data.summary.totalWrittenOffInr ?? 0,
      cssVar: "var(--ui-amber-solid)",
      hidden: false,
    },
    {
      label: "Landed COGS",
      amount: computedStats.totalCogsInr,
      cssVar: "var(--ui-text-subtle)",
      hidden: !data.canViewCogs,
    },
  ].filter((s) => !s.hidden && s.amount > 0);

  const grossDet = formatInrDetailed(Math.round(data.summary.totalGrossSalesInr), { decimals: 0 });
  const leakageDet = formatInrDetailed(Math.round(-data.summary.totalLeakageInr), { decimals: 0 });
  const netDet =
    data.canViewCogs && data.summary.totalNetMarginInr !== null
      ? formatInrDetailed(Math.round(data.summary.totalNetMarginInr), { decimals: 0 })
      : null;

  return (
    <WorkspacePageFrame
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="ui-btn-secondary text-[12.5px]"
          >
            <RefreshCw size={13.5} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          {canDownloadBoardPdf && (
            <button
              type="button"
              onClick={handleDownloadBoardPdf}
              disabled={exportingPdf}
              className="ui-btn-primary text-[12.5px]"
            >
              <Download size={14} />
              {exportingPdf ? "Generating CFO PDF…" : "Monthly Board P&L PDF"}
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {actionError && (
          <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />
        )}
        {loadError && (
          <p role="alert" className="text-[12.5px] font-medium" style={{ color: "var(--ui-coral-text)" }}>
            {loadError} Showing the last available figures.
          </p>
        )}
        {data.canViewCogs && !!data.summary.missingCosts?.length && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--ui-amber-wash)",
              borderColor: "var(--ui-amber-border)",
              color: "var(--ui-amber-text)",
            }}
          >
            Margin is provisional. Costs are missing for {data.summary.missingCosts.length} SKUs. Review the SKU master.
          </div>
        )}
        {pdfError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border px-4 py-3 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--ui-coral-wash)",
              borderColor: "var(--ui-coral-border)",
              color: "var(--ui-coral-text)",
            }}
          >
            <AlertTriangle size={14} />
            {pdfError}
          </div>
        )}

        {!data.canViewCogs && (
          <div
            className="flex items-center gap-2 rounded-xl border px-4 py-3 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--ui-amber-wash)",
              borderColor: "var(--ui-amber-border)",
              color: "var(--ui-amber-text)",
            }}
          >
            <Lock size={14} />
            <span>
              COGS, Net Margin &amp; Breakeven ACOS guardrails are masked for Agency/Ops seats by workspace RBAC rules. ROAS, Actual ACOS, Gross Sales &amp; Leakage remain active.
            </span>
          </div>
        )}

        {/* Inline 5-tab studio rail */}
        <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 rounded-xl p-2">
          <nav
            aria-label="Margin and ads views"
            className="flex flex-wrap items-center gap-1 rounded-lg p-1"
            style={{ backgroundColor: "var(--ui-surface-2)" }}
          >
            {TAB_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = subTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSubTab(id)}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-all"
                  style={{
                    backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                    color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                    boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                  }}
                >
                  <Icon size={13.5} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* TAB 1: SKU P&L WATERFALL */}
        {subTab === "pnl" && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="ui-kpi-tint-brand flex flex-col justify-between rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    Gross Q-comm sales
                  </p>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: "var(--ui-kpi-brand-icon-bg)", color: "var(--ui-brand-text)" }}
                  >
                    <BarChart3 size={15} />
                  </span>
                </div>
                <p
                  title={grossDet.fullText}
                  className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {grossDet.text}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11.5px]">
                  <span style={{ color: "var(--ui-text-muted)" }}>
                    Commissions ({pctOf(data.summary.totalCommissionFeesInr, gross)})
                  </span>
                  <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    {fmt(-data.summary.totalCommissionFeesInr)}
                  </span>
                </div>
              </div>

              <div className="ui-kpi-tint-coral flex flex-col justify-between rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    Outstanding claims
                  </p>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: "var(--ui-kpi-coral-icon-bg)", color: "var(--ui-coral-text)" }}
                  >
                    <AlertTriangle size={15} />
                  </span>
                </div>
                <p
                  title={leakageDet.fullText}
                  className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                  style={{ color: "var(--ui-coral-text)" }}
                >
                  {leakageDet.text}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11.5px]">
                  <span style={{ color: "var(--ui-text-muted)" }}>Unresolved short-pays</span>
                  <StatusPill
                    tone="coral"
                    label={`${pctOf(data.summary.totalLeakageInr, gross)} of revenue`}
                    size="sm"
                  />
                </div>
              </div>

              <div className="ui-kpi-tint-sky flex flex-col justify-between rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    Blended ACOS &amp; guard
                  </p>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor:
                        computedStats.bleedingCount > 0
                          ? "var(--ui-kpi-coral-icon-bg)"
                          : "var(--ui-kpi-sky-icon-bg)",
                      color:
                        computedStats.bleedingCount > 0
                          ? "var(--ui-coral-text)"
                          : "var(--ui-sky-text)",
                    }}
                  >
                    {computedStats.bleedingCount > 0 ? <Flame size={15} /> : <TrendingUp size={15} />}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className="ui-font-mono text-[24px] font-bold leading-none tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {data.summary.blendedAcosPct}%
                  </span>
                  <StatusPill tone="sky" label={`${data.summary.blendedRoas}x ROAS`} size="sm" />
                </div>
                <div className="mt-3 flex items-center justify-between text-[11.5px]">
                  <span style={{ color: "var(--ui-text-muted)" }}>
                    Spend: {fmt(data.summary.totalAdSpendInr)}
                  </span>
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        computedStats.bleedingCount > 0
                          ? "var(--ui-coral-text)"
                          : "var(--ui-mint-text)",
                    }}
                  >
                    {data.canViewCogs
                      ? computedStats.bleedingCount > 0
                        ? `${computedStats.bleedingCount} SKU alert${computedStats.bleedingCount === 1 ? "" : "s"}`
                        : "Inside guardrail"
                      : "ROAS tracked"}
                  </span>
                </div>
              </div>

              {data.canViewCogs && (
                <div className="ui-kpi-tint-mint flex flex-col justify-between rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      True net contribution
                    </p>
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "var(--ui-kpi-mint-icon-bg)", color: "var(--ui-mint-text)" }}
                    >
                      <ShieldCheck size={15} />
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      title={netDet?.fullText}
                      className="ui-font-mono text-[24px] font-bold leading-none tabular-nums"
                      style={{
                        color:
                          (data.summary.totalNetMarginInr ?? 0) < 0
                            ? "var(--ui-coral-text)"
                            : "var(--ui-mint-text)",
                      }}
                    >
                      {netDet?.text ?? "—"}
                    </span>
                    {data.summary.avgNetMarginPct !== null && (
                      <StatusPill tone="mint" label={`${data.summary.avgNetMarginPct}% net`} size="sm" />
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11.5px]">
                    <span style={{ color: "var(--ui-text-muted)" }}>After fees, ads, claims &amp; COGS</span>
                    <span className="ui-font-mono whitespace-nowrap font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                      COGS {fmt(-computedStats.totalCogsInr)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Rupee Bridge Visualizer */}
            <section className="ui-surface-1 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    className="ui-font-display text-[15px] font-semibold"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    Revenue-to-net-contribution rupee bridge
                  </h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Exact share of every Q-commerce rupee across net contribution, channel fees, ads, dispute leakage &amp; COGS
                  </p>
                </div>
                <StatusPill tone="neutral" label="Click any SKU row for bridge" size="sm" />
              </div>

              <div
                className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full p-0.5"
                style={{ backgroundColor: "var(--ui-surface-2)" }}
              >
                {waterfallSegments.map((seg) => {
                  const widthPct = Math.max(2, (seg.amount / gross) * 100);
                  return (
                    <div
                      key={seg.label}
                      style={{ width: `${widthPct}%`, backgroundColor: seg.cssVar }}
                      title={`${seg.label}: ${fmt(seg.amount)} (${pctOf(seg.amount, gross)})`}
                      className="h-full transition-all first:rounded-l-full last:rounded-r-full"
                    />
                  );
                })}
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2.5">
                {waterfallSegments.map((seg) => (
                  <div
                    key={seg.label}
                    className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px]"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.cssVar }}
                    />
                    <span style={{ color: "var(--ui-text-secondary)" }}>{seg.label}</span>
                    <span className="ui-font-mono font-bold" style={{ color: "var(--ui-text-primary)" }}>
                      {fmt(seg.amount)}
                    </span>
                    <span className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                      ({pctOf(seg.amount, gross)})
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Filter Toolbar + SKU Waterfall Table */}
            <section className="ui-surface-1 overflow-hidden rounded-xl">
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <div
                  className="flex flex-wrap items-center gap-1 rounded-lg p-1"
                  style={{ backgroundColor: "var(--ui-surface-2)" }}
                >
                  {(
                    [
                      { id: "ALL", label: `All SKUs (${data.rows.length})` },
                      ...(data.canViewCogs
                        ? [
                            {
                              id: "BLEEDING" as const,
                              label: `Margin alerts (${computedStats.bleedingCount})`,
                            },
                            {
                              id: "HEALTHY" as const,
                              label: `Healthy (${computedStats.healthyCount})`,
                            },
                          ]
                        : []),
                      { id: "OUTRIGHT", label: "Outright PO" },
                      { id: "SOR", label: "SOR consignment" },
                    ] as const
                  ).map((tab) => {
                    const active = filter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilter(tab.id)}
                        className="rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all"
                        style={{
                          backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                          color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                          boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    size={13.5}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                    style={{ color: "var(--ui-text-subtle)" }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter SKU code or product…"
                    className="ui-control w-full py-1.5 pr-3 pl-8 text-[12.5px]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] border-collapse text-left text-[12.5px]">
                  <thead
                    className="border-b text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                      color: "var(--ui-text-muted)",
                    }}
                  >
                    <tr>
                      <th className="px-5 py-3">SKU &amp; supply track</th>
                      <th className="px-3 py-3 text-right">Gross sales</th>
                      <th className="px-3 py-3 text-right">Commissions</th>
                      <th className="px-3 py-3 text-right">Ad spend</th>
                      {data.canViewCogs && <th className="px-4 py-3">Breakeven ACOS guard</th>}
                      <th className="px-3 py-3 text-right">Leakage</th>
                      {data.canViewCogs && <th className="px-3 py-3 text-right">COGS</th>}
                      {data.canViewCogs && <th className="px-3 py-3 text-right">Net margin</th>}
                      <th className="px-5 py-3 text-right">Guardrail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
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
                          className="cursor-pointer transition-opacity hover:opacity-90"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="ui-font-mono whitespace-nowrap font-bold"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {r.internalSku}
                              </span>
                              <StatusPill
                                tone={r.supplyModel === "SOR" ? "brand" : "sky"}
                                label={r.supplyModel}
                                size="sm"
                              />
                            </div>
                            <p className="mt-0.5 font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                              {r.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                              <span>{r.unitsSold.toLocaleString("en-IN")} units</span>
                              {r.platforms.slice(0, 3).map((p) => (
                                <PlatformBadge key={p} platform={p} size="sm" />
                              ))}
                            </div>
                          </td>

                          <td
                            className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right font-bold tabular-nums"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {fmt(r.grossSalesInr)}
                          </td>

                          <td className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                            <div style={{ color: "var(--ui-text-secondary)" }}>
                              {fmt(-r.commissionFeesInr)}
                            </div>
                            <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                              {pctOf(r.commissionFeesInr, Math.max(1, r.grossSalesInr))}
                            </div>
                          </td>

                          <td className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                            <div className="font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                              {fmt(-r.adSpendInr)}
                            </div>
                            <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                              {r.actualAcosPct}% ACOS · {r.roas}x
                            </div>
                          </td>

                          {data.canViewCogs && (
                            <td className="min-w-[175px] px-4 py-3.5">
                              {r.breakevenAcosPct !== null ? (
                                <div>
                                  <div className="ui-font-mono flex items-center justify-between text-[11px]">
                                    <span className="font-bold" style={{ color: "var(--ui-mint-text)" }}>
                                      Max {r.breakevenAcosPct}%
                                    </span>
                                    <span style={{ color: "var(--ui-text-muted)" }}>
                                      {r.minTargetRoas !== null
                                        ? `Min ${r.minTargetRoas}x`
                                        : "No headroom"}
                                    </span>
                                  </div>
                                  <div
                                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                                    style={{ backgroundColor: "var(--ui-surface-2)" }}
                                  >
                                    <div
                                      style={{
                                        width: `${fillRatio}%`,
                                        backgroundColor:
                                          effStatus === "BURNING_MARGIN"
                                            ? "var(--ui-coral-solid)"
                                            : effStatus === "THIN_BUFFER"
                                              ? "var(--ui-amber-solid)"
                                              : "var(--ui-mint-solid)",
                                      }}
                                      className="h-full rounded-full"
                                    />
                                  </div>
                                </div>
                              ) : null}
                            </td>
                          )}

                          <td
                            className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums"
                            style={{
                              color:
                                r.leakageInr > 0
                                  ? "var(--ui-coral-text)"
                                  : "var(--ui-text-muted)",
                            }}
                          >
                            {r.leakageInr > 0 ? fmt(-r.leakageInr) : "₹0"}
                          </td>

                          {data.canViewCogs && (
                            <td
                              className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right tabular-nums"
                              style={{ color: "var(--ui-text-secondary)" }}
                            >
                              {r.cogsInr !== null ? fmt(-r.cogsInr) : "—"}
                            </td>
                          )}

                          {data.canViewCogs && (
                            <td className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                              {r.netMarginInr !== null ? (
                                <div>
                                  <div
                                    className="font-bold"
                                    style={{
                                      color:
                                        r.netMarginInr < 0
                                          ? "var(--ui-coral-text)"
                                          : (r.netMarginPct ?? 0) >= 15
                                            ? "var(--ui-mint-text)"
                                            : "var(--ui-amber-text)",
                                    }}
                                  >
                                    {fmt(r.netMarginInr)}
                                  </div>
                                  <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                                    {r.netMarginPct}% margin
                                  </div>
                                </div>
                              ) : (
                                <span style={{ color: "var(--ui-text-muted)" }}>—</span>
                              )}
                            </td>
                          )}

                          <td className="whitespace-nowrap px-5 py-3.5 text-right">
                            <StatusPill tone={badge.tone} label={badge.label} size="sm" />
                          </td>
                        </tr>
                      );
                    })}

                    {computedStats.filteredRows.length === 0 && (
                      <tr>
                        <td colSpan={data.canViewCogs ? 9 : 6} className="p-6">
                          <EmptyState
                            icon={BarChart3}
                            title="No SKUs match the selected filter"
                            description="Adjust your search query or supply model filter."
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* SKU Unit Economics DetailDrawer */}
            <DetailDrawer
              open={Boolean(selectedSku)}
              title={selectedSku ? selectedSku.internalSku : ""}
              subtitle={selectedSku ? `${selectedSku.title} · ${selectedSku.supplyModel}` : undefined}
              onClose={() => setSelectedSku(null)}
            >
              {selectedSku && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={selectedSku.supplyModel === "SOR" ? "brand" : "sky"} label={selectedSku.supplyModel} size="sm" />
                    <StatusPill
                      tone={acosBadge(getRowEffectiveStatus(selectedSku), selectedSku.netMarginInr).tone}
                      label={acosBadge(getRowEffectiveStatus(selectedSku), selectedSku.netMarginInr).label}
                      size="sm"
                    />
                  </div>

                  <div className="space-y-2 text-[12.5px]">
                    {[
                      {
                        label: "Gross Q-commerce sales",
                        val: fmt(selectedSku.grossSalesInr),
                        color: "var(--ui-text-primary)",
                      },
                      {
                        label: "Platform commissions & handling",
                        val: fmt(-selectedSku.commissionFeesInr),
                        color: "var(--ui-text-secondary)",
                      },
                      {
                        label: "GRN / RTV unresolved leakage",
                        val: fmt(-selectedSku.leakageInr),
                        color: "var(--ui-coral-text)",
                      },
                      ...(data.canViewCogs && selectedSku.cogsInr !== null
                        ? [
                            {
                              label: "Landed COGS",
                              val: fmt(-selectedSku.cogsInr),
                              color: "var(--ui-text-secondary)",
                            },
                            {
                              label: "Pre-ad contribution pool",
                              val: fmt(selectedSku.preAdMarginInr ?? 0),
                              color: "var(--ui-mint-text)",
                            },
                          ]
                        : []),
                      {
                        label: `Ad spend (${selectedSku.actualAcosPct}% ACOS · ${selectedSku.roas}x ROAS)`,
                        val: fmt(-selectedSku.adSpendInr),
                        color: "var(--ui-sky-text)",
                      },
                    ].map((line) => (
                      <div
                        key={line.label}
                        className="flex items-center justify-between rounded-lg border px-3.5 py-2.5"
                        style={{
                          backgroundColor: "var(--ui-surface-2)",
                          borderColor: "var(--ui-rule)",
                        }}
                      >
                        <span style={{ color: "var(--ui-text-secondary)" }}>{line.label}</span>
                        <span className="ui-font-mono font-semibold" style={{ color: line.color }}>
                          {line.val}
                        </span>
                      </div>
                    ))}

                    {data.canViewCogs && selectedSku.netMarginInr !== null && (
                      <div
                        className="flex items-center justify-between rounded-xl border px-3.5 py-3"
                        style={{
                          backgroundColor:
                            selectedSku.netMarginInr < 0
                              ? "var(--ui-coral-wash)"
                              : "var(--ui-mint-wash)",
                          borderColor:
                            selectedSku.netMarginInr < 0
                              ? "var(--ui-coral-border)"
                              : "var(--ui-mint-border)",
                        }}
                      >
                        <span className="font-bold" style={{ color: "var(--ui-text-primary)" }}>
                          True net contribution
                        </span>
                        <span
                          className="ui-font-mono text-[14px] font-bold"
                          style={{
                            color:
                              selectedSku.netMarginInr < 0
                                ? "var(--ui-coral-text)"
                                : "var(--ui-mint-text)",
                          }}
                        >
                          {fmt(selectedSku.netMarginInr)} ({selectedSku.netMarginPct}%)
                        </span>
                      </div>
                    )}
                  </div>

                  {data.canViewCogs && selectedSku.breakevenAcosPct !== null && (
                    <div
                      className="flex items-start gap-2.5 rounded-xl border p-3.5 text-[12.5px]"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                        color: "var(--ui-text-primary)",
                      }}
                    >
                      {(selectedSku.netMarginInr ?? 0) < 0 ||
                      selectedSku.actualAcosPct > selectedSku.breakevenAcosPct ? (
                        <>
                          <AlertTriangle size={15} className="mt-0.5 shrink-0" style={{ color: "var(--ui-coral-text)" }} />
                          <span>
                            Action: Pause high-ACOS ad campaigns or resolve{" "}
                            <span className="ui-font-mono">{fmt(selectedSku.leakageInr)}</span> open deduction before increasing spends.
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} className="mt-0.5 shrink-0" style={{ color: "var(--ui-mint-text)" }} />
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
              )}
            </DetailDrawer>
          </>
        )}

        {/* TAB 2: RATE-CARD DRIFT AUDITOR */}
        {subTab === "drift" && (
          <div className="space-y-5">
            {!finance ? (
              <div className="ui-surface-1 rounded-xl p-6 text-[13px]" style={{ color: "var(--ui-text-secondary)" }}>
                Rate-card drift is available to founders and CAs.
              </div>
            ) : driftError ? (
              <div
                className="ui-surface-1 flex items-center gap-3 rounded-xl p-6 text-[13px]"
                style={{ color: "var(--ui-amber-text)" }}
              >
                <Lock size={18} />
                <span>{driftError}</span>
              </div>
            ) : driftData ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="ui-kpi-tint-coral rounded-xl p-4">
                    <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Overcharge recoverable
                    </p>
                    <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-coral-text)" }}>
                      {fmt(driftData.summary.totalOverchargeRecoverableInr)}
                    </p>
                    <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                      Commission charged above signed SLA
                    </p>
                  </div>
                  <div className="ui-kpi-tint-sky rounded-xl p-4">
                    <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Creeping payout rows
                    </p>
                    <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                      {driftData.summary.creepingRowsCount} / {driftData.summary.auditedPayoutsCount}
                    </p>
                    <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                      Avg creep: +{driftData.summary.avgDriftPct}% pts
                    </p>
                  </div>
                  <div className="ui-kpi-tint-brand rounded-xl p-4">
                    <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Total commission paid
                    </p>
                    <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                      {fmt(driftData.summary.totalActualCommissionInr)}
                    </p>
                    <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                      Across Blinkit, Zepto, Instamart &amp; Minutes
                    </p>
                  </div>
                  <div className="ui-kpi-tint-mint rounded-xl p-4">
                    <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                      Uncovered rate cards
                    </p>
                    <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                      {driftData.summary.noRateCardCount} rows
                    </p>
                    <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                      Add contract rate cards in Settings
                    </p>
                  </div>
                </div>

                <section className="ui-surface-1 overflow-hidden rounded-xl">
                  <div className="border-b px-5 py-4" style={{ borderColor: "var(--ui-rule)" }}>
                    <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      Contracted rate-card vs. actual payout commission audit
                    </h2>
                    <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Detects unannounced category slab hikes (&gt;0.5% tolerance) on every settled PO
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[840px] text-left text-[12.5px]">
                      <thead
                        className="border-b text-[11px] font-semibold"
                        style={{
                          backgroundColor: "var(--ui-surface-2)",
                          borderColor: "var(--ui-rule)",
                          color: "var(--ui-text-muted)",
                        }}
                      >
                        <tr>
                          <th className="px-5 py-3">PO / SKU</th>
                          <th className="px-4 py-3">Platform</th>
                          <th className="px-4 py-3 text-right">Gross sales</th>
                          <th className="px-4 py-3 text-right">Signed %</th>
                          <th className="px-4 py-3 text-right">Deducted %</th>
                          <th className="px-4 py-3 text-right">Overcharge</th>
                          <th className="px-5 py-3 text-right">Audit verdict</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                        {driftData.driftRows.map((d) => (
                          <tr key={d.payoutId}>
                            <td className="px-5 py-3.5">
                              <p className="ui-font-mono font-bold" style={{ color: "var(--ui-text-primary)" }}>
                                {d.poNumber}
                              </p>
                              <p className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                                {d.internalSku} · {d.skuTitle}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <PlatformBadge platform={d.platform} size="sm" />
                            </td>
                            <td className="ui-font-mono px-4 py-3.5 text-right" style={{ color: "var(--ui-text-primary)" }}>
                              {fmt(d.grossSalesInr)}
                            </td>
                            <td className="ui-font-mono px-4 py-3.5 text-right" style={{ color: "var(--ui-mint-text)" }}>
                              {d.contractedCommissionPct !== null
                                ? `${d.contractedCommissionPct}%`
                                : "No card"}
                            </td>
                            <td className="ui-font-mono px-4 py-3.5 text-right font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                              {d.actualCommissionPct}%
                            </td>
                            <td
                              className="ui-font-mono px-4 py-3.5 text-right font-bold"
                              style={{
                                color:
                                  d.overchargeInr > 50
                                    ? "var(--ui-coral-text)"
                                    : "var(--ui-mint-text)",
                              }}
                            >
                              {d.overchargeInr > 0 ? fmt(d.overchargeInr) : "₹0"}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <StatusPill
                                tone={
                                  d.driftStatus === "COMMISSION_CREEP"
                                    ? "coral"
                                    : d.driftStatus === "NO_RATE_CARD"
                                      ? "amber"
                                      : "mint"
                                }
                                label={d.driftStatus.replaceAll("_", " ")}
                                size="sm"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            ) : (
              <WorkspaceSectionLoader label="Auditing rate cards against settled payouts…" />
            )}
          </div>
        )}

        {/* TAB 3: WHAT-IF MARGIN SIMULATOR */}
        {subTab === "whatif" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <form
              onSubmit={runWhatIfSimulation}
              className="ui-surface-1 space-y-4 rounded-xl p-5 lg:col-span-5"
            >
              <div>
                <h2 className="ui-font-display text-[16px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Unit-economics &amp; promo sandbox
                </h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Test super-saver discounts, fee hikes &amp; ACOS caps before launch
                </p>
              </div>

              <div className="space-y-3 text-[12.5px]">
                <Select
                  label="Preset existing SKU (optional)"
                  ariaLabel="Preset existing SKU"
                  value={simSku}
                  onChange={(skuCode) => {
                    setSimSku(skuCode);
                    const row = data.rows.find((r) => r.internalSku === skuCode);
                    if (row && row.unitsSold > 0) {
                      setSimPrice(String(Math.round(row.grossSalesInr / row.unitsSold)));
                      if (data.canViewCogs && row.cogsInr !== null) {
                        setSimCogs(String(Math.round(row.cogsInr / row.unitsSold)));
                      }
                    }
                  }}
                  options={[
                    { value: "", label: "Custom product inputs" },
                    ...data.rows.map((r) => ({
                      value: r.internalSku,
                      label: `${r.internalSku} · ${r.title}`,
                    })),
                  ]}
                />

                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Selling price (₹)
                    <input
                      type="number"
                      min="1"
                      required
                      value={simPrice}
                      onChange={(e) => setSimPrice(e.target.value)}
                      className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                    />
                  </label>
                  {data.canViewCogs && (
                    <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                      Landed COGS (₹)
                      <input
                        type="number"
                        min="0"
                        value={simCogs}
                        onChange={(e) => setSimCogs(e.target.value)}
                        className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Select
                    label="GST slab"
                    ariaLabel="GST slab"
                    value={simGst}
                    onChange={setSimGst}
                    options={[0, 5, 12, 18, 28].map((s) => ({
                      value: String(s),
                      label: `${s}%`,
                    }))}
                  />
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Comm %
                    <input
                      type="number"
                      step="0.5"
                      value={simComm}
                      onChange={(e) => setSimComm(e.target.value)}
                      className="ui-control ui-font-mono px-2.5 py-2 text-[12.5px]"
                    />
                  </label>
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Handle ₹
                    <input
                      type="number"
                      value={simHandling}
                      onChange={(e) => setSimHandling(e.target.value)}
                      className="ui-control ui-font-mono px-2.5 py-2 text-[12.5px]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Promo discount ({simDiscount}%)
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={simDiscount}
                      onChange={(e) => setSimDiscount(e.target.value)}
                      className="w-full"
                    />
                  </label>
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Ad ACOS ({simAcos}%)
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={simAcos}
                      onChange={(e) => setSimAcos(e.target.value)}
                      className="w-full"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    RTV / leakage reserve %
                    <input
                      type="number"
                      step="0.5"
                      value={simLeakage}
                      onChange={(e) => setSimLeakage(e.target.value)}
                      className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                    />
                  </label>
                  <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Monthly units forecast
                    <input
                      type="number"
                      min="1"
                      value={simUnits}
                      onChange={(e) => setSimUnits(e.target.value)}
                      className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                    />
                  </label>
                </div>
              </div>

              <button type="submit" disabled={simRunning} className="ui-btn-primary w-full text-[12.5px]">
                {simRunning ? "Simulating…" : "Run sensitivity matrix"}
              </button>
            </form>

            <div className="space-y-5 lg:col-span-7">
              {simError && (
                <div
                  role="alert"
                  className="rounded-xl border p-4 text-[13px]"
                  style={{
                    backgroundColor: "var(--ui-coral-wash)",
                    borderColor: "var(--ui-coral-border)",
                    color: "var(--ui-coral-text)",
                  }}
                >
                  <p>{simError}</p>
                  <button
                    type="button"
                    className="mt-2 font-semibold underline"
                    onClick={() => void runWhatIfSimulation()}
                  >
                    Retry simulation
                  </button>
                </div>
              )}

              {simResult && (
                <>
                  {data.canViewCogs && (
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="ui-kpi-tint-mint rounded-xl p-4">
                        <p className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                          Net profit / unit
                        </p>
                        <p
                          className="ui-font-mono mt-1.5 text-[22px] font-bold"
                          style={{
                            color:
                              (simResult.unitEconomics.netProfitPerUnitInr ?? 0) < 0
                                ? "var(--ui-coral-text)"
                                : "var(--ui-mint-text)",
                          }}
                        >
                          {simResult.unitEconomics.netProfitPerUnitInr !== null
                            ? `₹${simResult.unitEconomics.netProfitPerUnitInr}`
                            : "—"}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                          {simResult.unitEconomics.netMarginPct ?? "—"}% net margin
                        </p>
                      </div>
                      <div className="ui-kpi-tint-sky rounded-xl p-4">
                        <p className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                          Breakeven ACOS cap
                        </p>
                        <p className="ui-font-mono mt-1.5 text-[22px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                          {simResult.unitEconomics.breakevenAcosPct ?? "—"}%
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                          Min {simResult.unitEconomics.minTargetRoas ?? "—"}x ROAS
                        </p>
                      </div>
                      <div className="ui-kpi-tint-brand rounded-xl p-4">
                        <p className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                          Monthly net pool
                        </p>
                        <p className="ui-font-mono mt-1.5 text-[22px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                          {simResult.unitEconomics.monthlyNetContributionInr !== null
                            ? fmt(simResult.unitEconomics.monthlyNetContributionInr)
                            : "—"}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                          At {simUnits} units/mo
                        </p>
                      </div>
                    </div>
                  )}

                  <section className="ui-surface-1 overflow-hidden rounded-xl p-5">
                    <h3 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      Promo discount × Ad ACOS sensitivity matrix
                    </h3>
                    <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Mint = strong unit contribution · Coral = losing cash on every order
                    </p>
                    <div className="mt-4 overflow-x-auto">
                      <table className="ui-font-mono w-full text-center text-[12px]">
                        <thead>
                          <tr className="border-b text-[11px]" style={{ borderColor: "var(--ui-rule)", color: "var(--ui-text-muted)" }}>
                            <th className="py-2 text-left">Discount \ ACOS</th>
                            {[5, 10, 15, 20, 25].map((a) => (
                              <th key={a} className="px-2 py-2">
                                {a}% ACOS
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                          {simResult.sensitivityGrid.map((row) => (
                            <tr key={row.promoDiscountPct}>
                              <td className="py-2.5 text-left font-bold" style={{ color: "var(--ui-text-primary)" }}>
                                {row.promoDiscountPct}% Off
                              </td>
                              {row.cells.map((cell) => {
                                const p = cell.netProfitPerUnitInr;
                                const isNeg = p !== null && p < 0;
                                const isStrong = p !== null && (cell.netMarginPct ?? 0) >= 15;
                                return (
                                  <td key={cell.adAcosPct} className="px-1.5 py-2">
                                    <div
                                      className="rounded-lg px-2 py-1.5 font-bold"
                                      style={{
                                        backgroundColor: isNeg
                                          ? "var(--ui-coral-wash)"
                                          : isStrong
                                            ? "var(--ui-mint-wash)"
                                            : "var(--ui-amber-wash)",
                                        color: isNeg
                                          ? "var(--ui-coral-text)"
                                          : isStrong
                                            ? "var(--ui-mint-text)"
                                            : "var(--ui-amber-text)",
                                      }}
                                    >
                                      {p !== null ? `₹${p}` : "—"}
                                      <span className="block text-[10px] font-normal">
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
                  </section>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PROMO CO-OP ROI */}
        {subTab === "promos" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="ui-kpi-tint-brand rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Brand co-op burn
                </p>
                <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                  {fmt(promosData?.summary.totalBrandBurnInr ?? 0)}
                </p>
                <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Brand share of discounts + event ads
                </p>
              </div>
              <div className="ui-kpi-tint-sky rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Incremental lift volume
                </p>
                <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-sky-text)" }}>
                  +{(promosData?.summary.totalIncrementalUnits ?? 0).toLocaleString("en-IN")} u
                </p>
                <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Units sold above baseline DRR
                </p>
              </div>
              {data.canViewCogs && (
                <div className="ui-kpi-tint-mint rounded-xl p-4">
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    Net promo contribution
                  </p>
                  <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-mint-text)" }}>
                    {promosData?.summary.totalNetPromoProfitInr !== null &&
                    promosData?.summary.totalNetPromoProfitInr !== undefined
                      ? fmt(promosData.summary.totalNetPromoProfitInr)
                      : "—"}
                  </p>
                  <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    After COGS, comm, subsidy &amp; ads
                  </p>
                </div>
              )}
              <div className="ui-kpi-tint-coral rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Subsidy bleed events
                </p>
                <p className="ui-font-mono mt-2.5 text-[24px] font-bold" style={{ color: "var(--ui-coral-text)" }}>
                  {promosData?.summary.bleedingPromosCount ?? 0}
                </p>
                <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Negative net ROI promos
                </p>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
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
                className="ui-surface-1 space-y-3.5 rounded-xl p-5 lg:col-span-4"
              >
                <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
                  <h3 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Log promo co-op campaign
                  </h3>
                  <div className="space-y-3 text-[12.5px]">
                    <div className="grid grid-cols-2 gap-2.5">
                      <Select
                        ariaLabel="Platform"
                        size="sm"
                        value={promoPlatform}
                        onChange={(v) => setPromoPlatform(v as typeof promoPlatform)}
                        options={[
                          { value: "Blinkit", label: "Blinkit" },
                          { value: "Zepto", label: "Zepto" },
                          { value: "Instamart", label: "Instamart" },
                          { value: "Minutes", label: "Minutes" },
                          { value: "BigBasket", label: "BigBasket" },
                        ]}
                      />
                      <input
                        required
                        value={promoSku}
                        onChange={(e) => setPromoSku(e.target.value.toUpperCase())}
                        placeholder="SKU code"
                        className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                      />
                    </div>
                    <input
                      required
                      value={promoName}
                      onChange={(e) => setPromoName(e.target.value)}
                      placeholder="Campaign name"
                      className="ui-control w-full px-3 py-2 text-[12.5px]"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Base DRR (u/day)
                        <input
                          type="number"
                          value={promoBaseUnits}
                          onChange={(e) => setPromoBaseUnits(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Promo DRR (u/day)
                        <input
                          type="number"
                          value={promoEventUnits}
                          onChange={(e) => setPromoEventUnits(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Reg price (₹)
                        <input
                          type="number"
                          value={promoRegPrice}
                          onChange={(e) => setPromoRegPrice(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Promo price (₹)
                        <input
                          type="number"
                          value={promoSalePrice}
                          onChange={(e) => setPromoSalePrice(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Platform co-op %
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={promoPlatFund}
                          onChange={(e) => setPromoPlatFund(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                      <label className="grid gap-1 text-[11.5px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                        Event ad spend ₹
                        <input
                          type="number"
                          value={promoAdSpend}
                          onChange={(e) => setPromoAdSpend(e.target.value)}
                          className="ui-control ui-font-mono px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                    </div>
                  </div>
                  <button type="submit" disabled={savingPromo} className="ui-btn-primary w-full text-[12.5px]">
                    {savingPromo ? "Calculating ROI…" : "Save promo event"}
                  </button>
                </fieldset>
              </form>

              <section className="ui-surface-1 overflow-hidden rounded-xl lg:col-span-8">
                <div className="border-b px-5 py-4" style={{ borderColor: "var(--ui-rule)" }}>
                  <h3 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Promo co-op campaigns &amp; true incremental ROI
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px]">
                    <thead
                      className="border-b text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                        color: "var(--ui-text-muted)",
                      }}
                    >
                      <tr>
                        <th className="px-4 py-3">Campaign &amp; SKU</th>
                        <th className="px-3 py-3 text-right">Lift</th>
                        <th className="px-3 py-3 text-right">Brand burn</th>
                        {data.canViewCogs && <th className="px-3 py-3 text-right">Net profit (ROI)</th>}
                        <th className="px-4 py-3 text-right">Verdict</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                      {(promosData?.promos ?? []).map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                              {p.eventName}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                              <PlatformBadge platform={p.platform} size="sm" />
                              <span className="ui-font-mono">{p.internalSku}</span>
                              <span>{p.platformFundingPct}% co-op</span>
                            </div>
                          </td>
                          <td className="ui-font-mono px-3 py-3.5 text-right">
                            <span className="font-bold" style={{ color: "var(--ui-mint-text)" }}>
                              +{p.liftPct}%
                            </span>
                            <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                              +{p.incrementalUnits}u
                            </div>
                          </td>
                          <td className="ui-font-mono px-3 py-3.5 text-right font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {fmt(p.totalBrandCoopBurnInr)}
                          </td>
                          {data.canViewCogs && (
                            <td className="ui-font-mono px-3 py-3.5 text-right font-bold">
                              {p.netPromoContributionInr !== null ? (
                                <span
                                  style={{
                                    color:
                                      p.netPromoContributionInr >= 0
                                        ? "var(--ui-mint-text)"
                                        : "var(--ui-coral-text)",
                                  }}
                                >
                                  {fmt(p.netPromoContributionInr)} ({p.promoRoiPct}%)
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                          )}
                          <td className="px-4 py-3.5 text-right">
                            <StatusPill
                              tone={
                                p.verdict === "ROI_POSITIVE"
                                  ? "mint"
                                  : p.verdict === "SUBSIDY_BLEED"
                                    ? "coral"
                                    : "neutral"
                              }
                              label={p.verdict.replaceAll("_", " ")}
                              size="sm"
                            />
                          </td>
                        </tr>
                      ))}
                      {(promosData?.promos ?? []).length === 0 && (
                        <tr>
                          <td colSpan={data.canViewCogs ? 5 : 4} className="p-6">
                            <EmptyState
                              icon={TrendingUp}
                              title="No promo co-op events logged yet"
                              description="Add a Flash Sale or Super-Saver event to audit net ROI."
                            />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 5: AD-PAUSE GUARDRAILS */}
        {subTab === "adguard" && (
          <div className="space-y-5">
            {agBanner && (
              <div
                className="rounded-xl border px-4 py-3 text-[12.5px] font-medium"
                style={{
                  backgroundColor: "var(--ui-mint-wash)",
                  borderColor: "var(--ui-mint-border)",
                  color: "var(--ui-mint-text)",
                }}
              >
                {agBanner}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="ui-kpi-tint-mint rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Savings confirmed today
                </p>
                <p className="ui-font-mono mt-2 text-[24px] font-bold" style={{ color: "var(--ui-mint-text)" }}>
                  {fmt(adGuardData?.summary.dailySavingsInr ?? 0)}/d
                </p>
                <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Signed provider records
                </p>
              </div>
              <div className="ui-kpi-tint-brand rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Savings confirmed this month
                </p>
                <p className="ui-font-mono mt-2 text-[24px] font-bold" style={{ color: "var(--ui-text-primary)" }}>
                  {fmt(adGuardData?.summary.monthlySavingsInr ?? 0)}
                </p>
                <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Signed records this calendar month
                </p>
              </div>
              <div className="ui-kpi-tint-coral rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Paused campaigns
                </p>
                <p className="ui-font-mono mt-2 text-[24px] font-bold" style={{ color: "var(--ui-coral-text)" }}>
                  {adGuardData?.summary.pausedCampaigns ?? 0}
                </p>
                <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Confirmed by campaign provider
                </p>
              </div>
              <div className="ui-kpi-tint-sky rounded-xl p-4">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Cumulative saved
                </p>
                <p className="ui-font-mono mt-2 text-[24px] font-bold" style={{ color: "var(--ui-mint-text)" }}>
                  {fmt(adGuardData?.summary.cumulativeSavedInr ?? 0)}
                </p>
                <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Provider-confirmed savings
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveAdGuardrail} className="ui-surface-1 space-y-4 rounded-xl p-5">
              <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: "var(--ui-rule)" }}>
                  <div>
                    <h2 className="ui-font-display text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      Campaign recommendation rules
                    </h2>
                    <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Recommend campaign pauses when dark-store DOH drops or ACOS exceeds ceiling.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadAdPauseCsv}
                      className="ui-btn-secondary text-[12px]"
                      style={{ minHeight: "34px" }}
                    >
                      <Download size={13} />
                      Ad-pause bulk CSV
                    </button>
                    <button
                      type="button"
                      disabled={me?.rbac?.effectiveRole === "agency" || evaluatingAg}
                      onClick={handleEvaluateAdGuardrails}
                      className="ui-btn-primary text-[12px]"
                      style={{ minHeight: "34px" }}
                    >
                      <RefreshCw size={13} className={evaluatingAg ? "animate-spin" : ""} />
                      {evaluatingAg ? "Evaluating…" : "Evaluate & auto-pause now"}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Select
                    ariaLabel="Platform"
                    size="sm"
                    value={agPlatform}
                    onChange={(v) => setAgPlatform(v as typeof agPlatform)}
                    options={[
                      { value: "Blinkit", label: "Blinkit" },
                      { value: "Zepto", label: "Zepto" },
                      { value: "Instamart", label: "Swiggy Instamart" },
                      { value: "Minutes", label: "Flipkart Minutes" },
                      { value: "BigBasket", label: "BigBasket" },
                    ]}
                  />
                  <input
                    required
                    placeholder="Campaign name"
                    value={agCampaign}
                    onChange={(e) => setAgCampaign(e.target.value)}
                    className="ui-control px-3 py-1.5 text-[12.5px]"
                  />
                  <input
                    required
                    placeholder="Internal SKU"
                    value={agSku}
                    onChange={(e) => setAgSku(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-1.5 text-[12.5px]"
                  />
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Min DOH (1.5)"
                    value={agMinDoh}
                    onChange={(e) => setAgMinDoh(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-1.5 text-[12.5px]"
                  />
                  <input
                    type="number"
                    placeholder="Daily budget INR"
                    value={agBudget}
                    onChange={(e) => setAgBudget(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-1.5 text-[12.5px]"
                  />
                  <button
                    type="submit"
                    disabled={savingAg}
                    className="ui-btn-secondary text-[12.5px]"
                    style={{ minHeight: "34px" }}
                  >
                    {savingAg ? "Saving…" : "+ Add guardrail"}
                  </button>
                </div>
              </fieldset>
            </form>

            <section className="ui-surface-1 overflow-hidden rounded-xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[12.5px]">
                  <thead
                    className="border-b text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                      color: "var(--ui-text-muted)",
                    }}
                  >
                    <tr>
                      <th className="px-4 py-3">Campaign &amp; platform</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Thresholds</th>
                      <th className="px-4 py-3 text-right">Daily budget</th>
                      <th className="px-4 py-3">Status &amp; reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                    {(adGuardData?.rules ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6">
                          <EmptyState
                            icon={PauseCircle}
                            title="No ad-pause guardrails configured yet"
                            description="Add a rule above and click “Evaluate & auto-pause now”."
                          />
                        </td>
                      </tr>
                    ) : (
                      (adGuardData?.rules ?? []).map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                              {r.campaignName}
                            </p>
                            <div className="mt-1">
                              <PlatformBadge platform={r.platform} size="sm" />
                            </div>
                          </td>
                          <td className="ui-font-mono px-4 py-3.5 font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {r.internalSku}
                          </td>
                          <td className="ui-font-mono px-4 py-3.5 text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                            DOH &lt; {r.minDohThreshold}d · ACOS &gt; {r.maxAcosPct}%
                          </td>
                          <td className="ui-font-mono px-4 py-3.5 text-right font-bold" style={{ color: "var(--ui-text-primary)" }}>
                            {fmt(r.dailyBudgetInr)}/d
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill
                              tone={r.status === "PAUSE_RECOMMENDED" ? "coral" : "mint"}
                              label={r.status === "PAUSE_RECOMMENDED" ? "Pause recommended" : "Active"}
                              size="sm"
                            />
                            {r.lastReason && (
                              <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                                {r.lastReason}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
