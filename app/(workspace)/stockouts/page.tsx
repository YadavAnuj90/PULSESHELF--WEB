"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  PackageCheck,
  Plus,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { triggerCsvDownload } from "@/lib/sample-csv";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  WorkspaceLoadError,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";
import { useTabSync } from "@/lib/use-tab-sync";

const STOCKOUT_TABS = ["allocator", "batches", "radar", "replenish", "dockqc", "pincodes"] as const;

interface SkuDemand {
  internalSku: string;
  skuTitle: string;
  totalPoQty: number;
  defaultAvailableQty: number;
  batchPassingQty?: number;
  batchRiskQty?: number;
}

interface MatchedBatchLine {
  batchNumber: string;
  expiryDate: string;
  qtyFromBatch: number;
  remainingShelfLifePct: number;
  gateStatus: "PASS" | "BLOCKED_GATE_RISK";
}

interface AllocationRow {
  poId: string;
  poNumber: string;
  platform: string;
  internalSku: string;
  skuTitle: string;
  poQty: number;
  allocatedQty: number;
  shortUnits: number;
  fillRatePct: number;
  expiryDaysLeft: number;
  priorityScore: number;
  projectedMarginInr: number | null;
  penaltyIncurredInr: number;
  minShelfLifeRequiredPct: number;
  gateStatus: "PASS" | "PARTIAL_RISK" | "BLOCKED_EXPIRY_GATE" | "NO_BATCH_LOGGED";
  gateBlockedUnits: number;
  gateWarning?: string;
  matchedBatches?: MatchedBatchLine[];
}

interface BatchRecord {
  id: string;
  internalSku: string;
  skuTitle: string;
  batchNumber: string;
  warehouseLocation: string;
  managedLocations?:string[];
  manufacturedDate: string;
  expiryDate: string;
  qtyAvailable: number;
  cartonCount: number;
  daysRemaining: number;
  totalShelfLifeDays: number;
  remainingShelfLifePct: number;
  platformVerdicts: Record<
    "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket",
    { minRequiredPct: number; verdict: "PASS" | "BLOCKED_GATE_RISK" }
  >;
}

interface DarkStoreRow {
  observationSource?:string;lastSyncedAt:string;
  id: string;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  city: string;
  darkStoreCode: string;
  internalSku: string;
  skuTitle?: string;
  onHandUnits: number;
  dailyRunRate: number;
  safetyStockDays: number;
  dailyAdSpendInr: number;
  dohDays: number;
  stockStatus: "OOS" | "CRITICAL_LOW" | "HEALTHY";
  replenishmentStatus?: "STOCKOUT_RISK_48H" | "REORDER_NOW" | "OVERSTOCK_EXPIRY_RISK" | "HEALTHY";
  circuitBreakerState: "TRIPPED_OOS" | "WARNING_LOW_DOH" | "ARMED_OK";
  adWasteBleedDailyInr: number;
  recommendedDispatchUnits?: number;
  passingWarehouseQty?: number;
  recommendedBatchNumber?: string | null;
  recommendedBatchExpiry?: string | null;
  warehouseShortfallUnits?: number;
  estimatedReplenishmentCostInr?: number | null;
  actionRecommendation: string;
}

interface CityPlatformRollup {
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  city: string;
  clustersCount: number;
  totalOnHand: number;
  totalDrr: number;
  avgDohDays: number;
  stockoutRiskCount: number;
  totalRecommendedDispatchUnits: number;
}

interface DarkStoreSummary {
  totalClusters: number;
  oosCount: number;
  lowDohCount: number;
  healthyCount: number;
  stockoutRisk48hCount?: number;
  reorderNowCount?: number;
  overstockRiskCount?: number;
  circuitBreakerTrippedCount: number;
  totalDailyAdWasteInr: number;
  monthlyAdWasteRunRateInr: number;
  totalRecommendedDispatchUnits?: number;
  totalWarehouseShortfallUnits?: number;
}

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

const SAMPLE_DARK_STORE_CSV = `platform,city,darkStoreCode,internalSku,onHandUnits,dailyRunRate,safetyStockDays,dailyAdSpendInr
Blinkit,Mumbai,BL-MUM-BANDRA-09,NP-BAR-PRO60,0,28,4,3600
Zepto,Delhi NCR,ZP-DEL-SAKET-03,NP-CB-250ML,14,10,4,1900
Instamart,Bengaluru,IM-BLR-HSR-05,NP-EL-FIZZ20,110,12,4,1500`;

interface DockQcPoRow {
  poId: string;
  poNumber: string;
  platform: string;
  internalSku: string;
  skuTitle: string;
  skuId: string | null;
  batchId: string | null;
  batchNumber: string | null;
  ean13Barcode: string | null;
  fssaiLicense: string | null;
  skuMrpInr: number | null;
  batchMrpInr: number | null;
  ean13Pass: boolean;
  fssaiPass: boolean;
  mrpPass: boolean;
  mrpMismatch: boolean;
  shelfLifePass: boolean;
  readinessScore: number;
  verdict: "DOCK_READY" | "QC_HOLD_RISK";
  blockers: string[];
}

interface DockQcResponse {
  ok: true;
  summary: {
    totalPosAudited: number;
    dockReadyCount: number;
    qcHoldRiskCount: number;
    mrpMismatchCount: number;
    missingBarcodeCount: number;
    missingFssaiCount: number;
  };
  poAudits: DockQcPoRow[];
}

interface PinCodeMonitorRow {
  id: string;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  city: string;
  pinCode: string;
  darkStoreCode: string;
  internalSku: string;
  skuTitle?: string;
  dailyRunRate: number;
  safetyStockDays: number;
  dailyAdSpendInr: number;
  enabled: boolean;
  lastStatus?: "IN_STOCK" | "LOW_STOCK" | "OOS";
  lastOnHandEstimate?: number;
  lastEtaMinutes?: number;
  lastCheckedAt?: string;
  observationSource?:string;
}

interface PinCodeMonitorSummary {
  totalMonitors: number;
  oosCount: number;
  lowStockCount: number;
  inStockCount: number;
  totalBleedDailyInr: number;
}

export default function StockoutsSimulatorPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const [subTab, setSubTab] = useState<
    "allocator" | "batches" | "radar" | "replenish" | "dockqc" | "pincodes"
  >("allocator");
  useTabSync("/stockouts", STOCKOUT_TABS, setSubTab);
  const [pinMonitors, setPinMonitors] = useState<PinCodeMonitorRow[]>([]);
  const [pinSummary, setPinSummary] = useState<PinCodeMonitorSummary>({
    totalMonitors: 0,
    oosCount: 0,
    lowStockCount: 0,
    inStockCount: 0,
    totalBleedDailyInr: 0,
  });
  const [pinPlatform, setPinPlatform] = useState<"Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket">(
    "Blinkit",
  );
  const [pinCity, setPinCity] = useState("");
  const [pinCodeInput, setPinCodeInput] = useState("");
  const [pinSkuInput, setPinSkuInput] = useState("");
  const [pinDrrInput, setPinDrrInput] = useState("");
  const [pinAdSpendInput, setPinAdSpendInput] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [pollingPins, setPollingPins] = useState(false);
  const [dockQc, setDockQc] = useState<DockQcResponse | null>(null);
  const [verifyingPoId, setVerifyingPoId] = useState<string | null>(null);
  const [targetCoverDays, setTargetCoverDays] = useState(14);
  const [cityRollups, setCityRollups] = useState<CityPlatformRollup[]>([]);
  const [enforceGate, setEnforceGate] = useState(true);

  const [skuDemand, setSkuDemand] = useState<SkuDemand[]>(() => {
    const cached = getCachedApi<{ ok: true; skuDemand: SkuDemand[] }>("/api/simulator/open-pos");
    return cached?.skuDemand ?? [];
  });
  const [stockBySku, setStockBySku] = useState<Record<string, number>>(() => {
    const cached = getCachedApi<{ ok: true; skuDemand: SkuDemand[] }>("/api/simulator/open-pos");
    const init: Record<string, number> = {};
    if (cached?.skuDemand) {
      for (const s of cached.skuDemand) init[s.internalSku] = s.defaultAvailableQty;
    }
    return init;
  });
  const [allocations, setAllocations] = useState<AllocationRow[]>([]);
  const [summary, setSummary] = useState<{
    projectedNetMarginInr: number | null;
    penaltyAvoidedInr: number;
    totalOpenPos: number;
    fullyFulfilledPos: number;
    gateBlockedPos: number;
    gateBlockedUnits: number;
    estimatedRtvSavedInr: number;
  }>({
    projectedNetMarginInr: 0,
    penaltyAvoidedInr: 0,
    totalOpenPos: 0,
    fullyFulfilledPos: 0,
    gateBlockedPos: 0,
    gateBlockedUnits: 0,
    estimatedRtvSavedInr: 0,
  });

  const [batches, setBatches] = useState<BatchRecord[]>(() => {
    const cached = getCachedApi<{ ok: true; batches: BatchRecord[] }>("/api/simulator/batches");
    return cached?.batches ?? [];
  });
  const [darkStores, setDarkStores] = useState<DarkStoreRow[]>(() => {
    const cached = getCachedApi<{ ok: true; darkStores: DarkStoreRow[] }>(
      "/api/simulator/dark-stores",
    );
    return cached?.darkStores ?? [];
  });
  const [darkSummary, setDarkSummary] = useState<DarkStoreSummary>(() => {
    const cached = getCachedApi<{ ok: true; summary: DarkStoreSummary }>(
      "/api/simulator/dark-stores",
    );
    return (
      cached?.summary ?? {
        totalClusters: 0,
        oosCount: 0,
        lowDohCount: 0,
        healthyCount: 0,
        circuitBreakerTrippedCount: 0,
        totalDailyAdWasteInr: 0,
        monthlyAdWasteRunRateInr: 0,
      }
    );
  });

  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi("/api/simulator/open-pos"));
  const [running, setRunning] = useState(false);
  const [banner, setBanner] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  // Batch creation state
  const [lotSku, setLotSku] = useState("NP-BAR-PRO60");
  const [lotNumber, setLotNumber] = useState("");
  const [lotWarehouse, setLotWarehouse] = useState("Bhiwandi FC-West");
  const [lotMfgDate, setLotMfgDate] = useState(() =>
    new Date(Date.now() - 25 * 86400_000).toISOString().slice(0, 10),
  );
  const [lotExpDate, setLotExpDate] = useState(() =>
    new Date(Date.now() + 245 * 86400_000).toISOString().slice(0, 10),
  );
  const [lotQty, setLotQty] = useState("500");
  const [lotCartons, setLotCartons] = useState("20");
  const [savingBatch, setSavingBatch] = useState(false);

  // Dark-store CSV sync modal state
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncCsv, setSyncCsv] = useState(SAMPLE_DARK_STORE_CSV.split("\n")[0]+"\n");
  const [syncingStores, setSyncingStores] = useState(false);

  const runSimulation = useCallback(
    async (stockMap: Record<string, number>, gateOn = enforceGate) => {
      setRunning(true);
      try {
        const res = await apiFetch<{
          ok: true;
          summary: typeof summary;
          allocations: AllocationRow[];
        }>("/api/simulator/allocate", {
          method: "POST",
          body: JSON.stringify({
            stockBySku: stockMap,
            enforceShelfLifeGate: gateOn,
          }),
        });
        setSummary(res.summary);
        setAllocations(res.allocations);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Allocation failed.");
      } finally {
        setRunning(false);
      }
    },
    [enforceGate],
  );

  const loadAll = useCallback(async () => {
    setLoadFailed(false);
    setLoading(true);
    try {
      const [openRes, batchRes, dsRes, qcRes, pinRes] = await Promise.all([
        cachedApiFetch<{ ok: true; skuDemand: SkuDemand[] }>("/api/simulator/open-pos"),
        cachedApiFetch<{ ok: true; batches: BatchRecord[] }>("/api/simulator/batches"),
        cachedApiFetch<{
          ok: true;
          summary: DarkStoreSummary;
          byCityPlatform?: CityPlatformRollup[];
          darkStores: DarkStoreRow[];
        }>(`/api/simulator/replenishment?targetDays=${targetCoverDays}`),
        cachedApiFetch<DockQcResponse>("/api/simulator/dock-qc"),
        cachedApiFetch<{
          ok: true;
          summary: PinCodeMonitorSummary;
          monitors: PinCodeMonitorRow[];
        }>("/api/simulator/pincode-monitors"),
      ]);

      setSkuDemand(openRes.skuDemand);
      setBatches(batchRes.batches);
      setDarkStores(dsRes.darkStores);
      setDarkSummary(dsRes.summary);
      setCityRollups(dsRes.byCityPlatform ?? []);
      if (qcRes) setDockQc(qcRes);
      if (pinRes) {
        setPinMonitors(pinRes.monitors);
        setPinSummary(pinRes.summary);
      }
      if (openRes.skuDemand[0]?.internalSku) {
        setLotSku((prev) => prev || openRes.skuDemand[0].internalSku);
      }

      const initialStock: Record<string, number> = {};
      for (const s of openRes.skuDemand) {
        initialStock[s.internalSku] = s.defaultAvailableQty;
      }
      setStockBySku(initialStock);
      await runSimulation(initialStock, enforceGate);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [enforceGate, runSimulation, targetCoverDays, workspaceEpoch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleAddPinMonitor(e: React.FormEvent) {
    e.preventDefault();
    setSavingPin(true);
    setErrorBanner("");
    setBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        monitors: PinCodeMonitorRow[];
        summary: PinCodeMonitorSummary;
      }>("/api/simulator/pincode-monitors", {
        method: "POST",
        body: JSON.stringify({
          platform: pinPlatform,
          city: pinCity,
          pinCode: pinCodeInput,
          internalSku: pinSkuInput,
          dailyRunRate: Number(pinDrrInput),
          safetyStockDays: 4,
          dailyAdSpendInr: Number(pinAdSpendInput) || 0,
        }),
      });
      setPinMonitors(res.monitors);
      setPinSummary(res.summary);
      setBanner(
        `Added PIN ${pinCodeInput} (${pinCity} · ${pinPlatform}) monitor for ${pinSkuInput}.`,
      );
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Could not add PIN code monitor.",
      );
    } finally {
      setSavingPin(false);
    }
  }

  async function handleDeletePinMonitor(id: string) {
    try {
      await apiFetch(`/api/simulator/pincode-monitors/${id}`, { method: "DELETE" });
      await loadAll();
    } catch {
      // ignore
    }
  }

  async function handlePollPinCodes() {
    setPollingPins(true);
    setErrorBanner("");
    setBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        polledCount: number;
        oosDetected: number;
        lowStockDetected: number;
        monitors: PinCodeMonitorRow[];
        summary: PinCodeMonitorSummary;
      }>("/api/simulator/pincode-monitors/poll", {
        method: "POST",
        body: JSON.stringify({ liveProbe: true }),
      });
      setPinMonitors(res.monitors);
      setPinSummary(res.summary);
      setBanner(
        `Polled ${res.polledCount} PIN cluster(s): ${res.oosDetected} OOS & ${res.lowStockDetected} low-stock hubs auto-synced to Ad-Waste Radar.`,
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof ApiClientError ? err.message : "PIN telemetry poll failed.");
    } finally {
      setPollingPins(false);
    }
  }

  async function downloadPicklistCsv() {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/simulator/picklist-csv?targetDays=${targetCoverDays}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_Replenishment_PickList_${targetCoverDays}d.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function downloadAsnPdf(poId: string, poNumber: string) {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/simulator/po/${poId}/asn-pdf`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_ASN_${poNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function handleSaveBatch(e: React.FormEvent) {
    e.preventDefault();
    setSavingBatch(true);
    setErrorBanner("");
    setBanner("");
    try {
      const res = await apiFetch<{ ok: true; batch: BatchRecord }>("/api/simulator/batches", {
        method: "POST",
        body: JSON.stringify({
          internalSku: lotSku,
          batchNumber: lotNumber,
          warehouseLocation: lotWarehouse,
          manufacturedDate: lotMfgDate,
          expiryDate: lotExpDate,
          qtyAvailable: Number(lotQty),
          cartonCount: Number(lotCartons),
        }),
      });
      setBanner(
        `Saved lot ${res.batch.batchNumber} (${res.batch.remainingShelfLifePct}% life left — Blinkit ${res.batch.platformVerdicts.Blinkit.verdict}).`,
      );
      setLotNumber("");
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof ApiClientError ? err.message : "Could not save warehouse lot.");
    } finally {
      setSavingBatch(false);
    }
  }

  async function handleSyncDarkStoresCsv(e: React.FormEvent) {
    e.preventDefault();
    setSyncingStores(true);
    setErrorBanner("");
    setBanner("");
    try {
      const lines = syncCsv
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const dataLines = lines[0]?.toLowerCase().includes("darkstore") ? lines.slice(1) : lines;
      const rows = dataLines.map((line,index) => {
        const fields=line.split(",").map(v=>v.trim())
        if(fields.length!==8||fields.some(v=>!v)||fields.slice(4).some(v=>!/^\d+(\.\d+)?$/.test(v)))throw new Error("Use eight complete fields in row "+(index+1))
        const [platform,city,darkStoreCode,internalSku,onHandUnits,dailyRunRate,safetyStockDays,dailyAdSpendInr]=fields
        return {platform,city,darkStoreCode,internalSku,onHandUnits:Number(onHandUnits),dailyRunRate:Number(dailyRunRate),safetyStockDays:Number(safetyStockDays),dailyAdSpendInr:Number(dailyAdSpendInr)}
      });
      const res = await apiFetch<{
        ok: true;
        syncedCount: number;
        summary: DarkStoreSummary;
      }>("/api/simulator/dark-stores/sync", {
        method: "POST",
        body: JSON.stringify({ rows }),
      });

      setShowSyncModal(false);
      setBanner(
        `Synced ${res.syncedCount} dark-store clusters · Daily Ad-Waste Bleed: ${formatInr(res.summary.totalDailyAdWasteInr)}/day.`,
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof ApiClientError ? err.message : "Dark-store sync failed.");
    } finally {
      setSyncingStores(false);
    }
  }

  const pageMeta = {
    allocator: {
      title: "Orders & shelf life",
      subtitle:
        "Prioritize PO fill-rate by net margin, enforce 60–75% shelf-life gates & export ASN PDFs",
    },
    batches: {
      title: "Warehouse Batch Registry",
      subtitle:
        "Track FEFO lot expiry dates, manufacturing windows & available warehouse carton stock",
    },
    radar: {
      title: "Dark-Store Ad-Waste Radar",
      subtitle: "Detect OOS dark-store hubs burning daily ad spend & trip circuit-breaker alerts",
    },
    replenish: {
      title: "DRR & Dispatch Pick-Lists",
      subtitle:
        "City-cluster Daily Run Rate forecast, Days-of-Cover risk & warehouse pick-list CSVs",
    },
    dockqc: {
      title: "Dock QC Gatekeeper",
      subtitle: "Pre-dispatch EAN-13 barcode, FSSAI license & MRP compliance verification",
    },
    pincodes: {
      title: "Live Pin-Code Telemetry",
      subtitle: "Hyperlocal dark-store availability & ETA monitoring across Q-comm delivery zones",
    },
  }[subTab];

  if (!loading && loadFailed) return <WorkspaceLoadError retry={loadAll} />;
  if (loading && skuDemand.length === 0) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        <WorkspaceSectionLoader label="Loading Supply, Shelf-Life & Telemetry..." />
      </WorkspacePageFrame>
    );
  }

  return (
    <WorkspacePageFrame
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={me?.rbac?.effectiveRole === "agency"}
            type="button"
            onClick={() => setShowSyncModal(true)}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#0B0F14]"
          >
            <Radar size={14} className="text-[#047857]" /> Sync Dark-Store Stock
          </button>
          <button
            type="button"
            onClick={downloadPicklistCsv}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#047857]"
          >
            <Download size={14} className="text-[#047857]" /> Pick-List CSV
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => runSimulation(stockBySku, enforceGate)}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-60"
          >
            <Sparkles size={14} /> {running ? "Optimizing..." : "Re-Run PO Allocation"}
          </button>
        </div>
      }
    >
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-[#047857]">
          <CheckCircle2 size={15} /> <span>{banner}</span>
        </div>
      )}
      {errorBanner && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {errorBanner}
        </div>
      )}

      {subTab === "allocator" && (
        <div className="flex flex-wrap items-center justify-end">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#0B0F14] shadow-xs">
            <input
              type="checkbox"
              checked={enforceGate}
              onChange={(e) => {
                const next = e.target.checked;
                setEnforceGate(next);
                void runSimulation(stockBySku, next);
              }}
              className="h-3.5 w-3.5 accent-[#059669]"
            />
            <span>Enforce 60–75% Pre-Dispatch Shelf-Life Gate</span>
          </label>
        </div>
      )}

      {/* TAB 1: PO ALLOCATOR + SHELF-LIFE GATE + ASN PDF */}
      {subTab === "allocator" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-gradient-border rounded-2xl bg-gradient-to-br from-white to-teal-50/45 p-5">
              <p className="text-xs font-medium text-slate-500">Projected Net Margin</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#047857]">
                {summary.projectedNetMarginInr !== null
                  ? formatInr(summary.projectedNetMarginInr)
                  : "Protected"}
              </p>
            </div>
            <div className="card-corp rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500">Fill-Rate Penalty Avoided</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#047857]">
                {formatInr(summary.penaltyAvoidedInr)}
              </p>
            </div>
            <div className="card-corp rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500">POs Fully Fulfilled</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#0B0F14]">
                {summary.fullyFulfilledPos} / {summary.totalOpenPos}
              </p>
            </div>
            <div className="card-corp rounded-2xl border-amber-200 bg-amber-50/50 p-5">
              <p className="text-xs font-medium text-slate-500">Expiry RTV Prevented (Gate)</p>
              <p className="font-display mt-1 text-3xl font-bold text-amber-700">
                {formatInr(summary.estimatedRtvSavedInr)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {summary.gateBlockedUnits} expiring units held across {summary.gateBlockedPos} POs
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Available Stock Sliders */}
            <div className="card-corp space-y-4 rounded-2xl p-5 lg:col-span-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <Radar size={16} className="text-[#059669]" />
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Warehouse Available Units
                </h2>
              </div>
              {skuDemand.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No open POs loaded yet. Upload a PO CSV via Vault or load Sample Sandbox from
                  Command Center.
                </p>
              ) : (
                skuDemand.map((s) => (
                  <div key={s.internalSku} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-semibold text-[#0B0F14]">{s.skuTitle}</span>
                      <span className="font-mono font-semibold text-[#047857]">
                        {stockBySku[s.internalSku] ?? 0} / {s.totalPoQty}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(100, s.totalPoQty)}
                      value={stockBySku[s.internalSku] ?? 0}
                      onChange={(e) => {
                        const next = {
                          ...stockBySku,
                          [s.internalSku]: Number(e.target.value),
                        };
                        setStockBySku(next);
                        void runSimulation(next, enforceGate);
                      }}
                      className="w-full accent-[#059669]"
                    />
                  </div>
                ))
              )}
            </div>

            {/* Priority Ranked Allocation Matrix + ASN PDF */}
            <div className="card-corp overflow-hidden rounded-2xl lg:col-span-8">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  <PackageCheck size={16} className="text-[#047857]" />
                  <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                    FEFO Gatekeeper Allocation &amp; ASN Manifests
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-slate-500">
                  Sorted by penalty + margin urgency
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-4 py-3 font-semibold">Priority / PO</th>
                      <th className="px-3 py-3 font-semibold">SKU</th>
                      <th className="px-3 py-3 text-right font-semibold">Allocate / PO</th>
                      <th className="px-3 py-3 font-semibold">Shelf-Life Gate</th>
                      <th className="px-3 py-3 text-center font-semibold">PO Expiry</th>
                      <th className="px-3 py-3 text-right font-semibold">Net Margin</th>
                      <th className="px-4 py-3 text-right font-semibold">Dispatch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allocations.map((a, idx) => (
                      <tr key={a.poId} className="hover:bg-emerald-50/35">
                        <td className="px-4 py-3.5">
                          <span className="mr-2 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#047857]">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-[#0B0F14]">{a.platform}</span>
                          <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                            {a.poNumber}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-semibold text-[#0B0F14]">{a.skuTitle}</div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {a.internalSku} · Score {a.priorityScore}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono">
                          <span
                            className={`font-semibold ${a.fillRatePct >= 90 ? "text-[#047857]" : "text-amber-700"}`}
                          >
                            {a.allocatedQty}
                          </span>{" "}
                          <span className="text-slate-400">/ {a.poQty}</span>
                          <div className="text-[10px] text-slate-500">{a.fillRatePct}% fill</div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              a.gateStatus === "PASS"
                                ? "border-teal-200 bg-teal-50 text-[#047857]"
                                : a.gateStatus === "NO_BATCH_LOGGED"
                                  ? "border-slate-200 bg-slate-100 text-slate-600"
                                  : "border-rose-200 bg-rose-50 text-rose-700"
                            }`}
                          >
                            {a.gateStatus === "PASS" ? (
                              <ShieldCheck size={10} />
                            ) : a.gateStatus !== "NO_BATCH_LOGGED" ? (
                              <ShieldAlert size={10} />
                            ) : null}
                            {a.gateStatus} (≥{a.minShelfLifeRequiredPct}%)
                          </span>
                          {a.gateWarning && (
                            <p className="mt-1 max-w-[240px] text-[10px] leading-snug text-rose-700">
                              {a.gateWarning}
                            </p>
                          )}
                          {a.matchedBatches && a.matchedBatches.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {a.matchedBatches.map((mb) => (
                                <span
                                  key={mb.batchNumber}
                                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[9px] font-medium text-slate-700"
                                >
                                  {mb.batchNumber} ({mb.qtyFromBatch}u · {mb.remainingShelfLifePct}
                                  %)
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-center">
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            <Clock size={10} /> {a.expiryDaysLeft}d
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-bold text-[#0B0F14]">
                          {a.projectedMarginInr !== null
                            ? formatInr(a.projectedMarginInr)
                            : "COGS Masked"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => downloadAsnPdf(a.poId, a.poNumber)}
                            className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] text-[#047857]"
                          >
                            <Download size={12} /> ASN PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: WAREHOUSE BATCH & SHELF-LIFE REGISTRY */}
      {subTab === "batches" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="card-corp space-y-4 rounded-2xl p-6 lg:col-span-8">
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Registered Warehouse Batches / Lots ({batches.length})
            </h2>
            {batches.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-6 text-center text-xs text-slate-500">
                No warehouse lots registered yet. Add manufacturing &amp; expiry dates on the right
                to activate automated pre-dispatch shelf-life gating.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="py-2.5 pr-3 pl-2 font-semibold">Lot / SKU</th>
                      <th className="px-3 py-2.5 font-semibold">Warehouse</th>
                      <th className="px-3 py-2.5 font-semibold">Expiry</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                      <th className="px-3 py-2.5 font-semibold">Life Remaining</th>
                      <th className="px-3 py-2.5 font-semibold">Platform Gate</th>
                      <th className="py-2.5 pl-3 pr-2 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map((b) => (
                      <tr key={b.id} className="hover:bg-emerald-50/35">
                        <td className="py-3 pl-2 pr-3">
                          <div className="font-mono font-semibold text-[#047857]">
                            {b.batchNumber}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {b.internalSku} · {b.skuTitle}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{b.managedLocations?.length?<a className="text-emerald-800 underline" href="/supply">{b.managedLocations.join(", ")} · Supply desk</a>:b.warehouseLocation}</td>
                        <td className="px-3 py-3 font-mono text-[#0B0F14]">
                          <div>{b.expiryDate}</div>
                          <div className="text-[10px] text-slate-500">{b.daysRemaining}d left</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-[#0B0F14]">
                          {b.qtyAvailable}
                          <div className="text-[10px] font-normal text-slate-500">
                            {b.cartonCount} ctns
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#0B0F14]">
                              {b.remainingShelfLifePct}%
                            </span>
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                              <div
                                style={{ width: `${Math.min(100, b.remainingShelfLifePct)}%` }}
                                className={`h-full rounded-full ${
                                  b.remainingShelfLifePct >= 70
                                    ? "bg-[#10B981]"
                                    : b.remainingShelfLifePct >= 60
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                                }`}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(["Blinkit", "Zepto", "Instamart", "Minutes","BigBasket"] as const).map((plat) => {
                              const v = b.platformVerdicts[plat];
                              return (
                                <span
                                  key={plat}
                                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                                    v.verdict === "PASS"
                                      ? "border-teal-200 bg-teal-50 text-[#047857]"
                                      : "border-rose-200 bg-rose-50 text-rose-700"
                                  }`}
                                >
                                  {plat.slice(0, 2)}:{v.verdict === "PASS" ? "OK" : "HOLD"}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 pl-3 pr-2 text-right">
                          <button disabled={me?.rbac?.effectiveRole === "agency"}
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/api/simulator/batches/${b.id}`, {
                                  method: "DELETE",
                                });
                                await loadAll();
                              } catch (err) {
                                setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                              }
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSaveBatch}
            className="card-corp space-y-3.5 rounded-2xl p-6 lg:col-span-4"
          >
            <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Add / Update Warehouse Lot
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-600">Internal SKU Code</label>
                <input
                  required
                  value={lotSku}
                  onChange={(e) => setLotSku(e.target.value.toUpperCase())}
                  placeholder="NP-BAR-PRO60"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Batch / Lot Number</label>
                <input
                  required
                  value={lotNumber}
                  onChange={(e) => setLotNumber(e.target.value.toUpperCase())}
                  placeholder="LOT-2026-DEC-A"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Warehouse / FC Location
                </label>
                <input
                  required
                  value={lotWarehouse}
                  onChange={(e) => setLotWarehouse(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Mfg Date</label>
                  <input
                    type="date"
                    required
                    value={lotMfgDate}
                    onChange={(e) => setLotMfgDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={lotExpDate}
                    onChange={(e) => setLotExpDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Available Units</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={lotQty}
                    onChange={(e) => setLotQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Carton Count</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={lotCartons}
                    onChange={(e) => setLotCartons(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
              </div>
            </div>
            <button
              disabled={savingBatch}
              className="btn-primary flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs disabled:opacity-60"
            >
              <Plus size={14} /> {savingBatch ? "Saving Lot..." : "Save Warehouse Batch"}
            </button>
          </fieldset>
          </form>
        </div>
      )}

      {/* TAB 3: DARK-STORE STOCKOUT RADAR & AD-WASTE CIRCUIT BREAKER */}
      {subTab === "radar" && (
        <>
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Daily Ad-Waste Bleed
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#E11D48] sm:text-[26px]">
                {formatInr(darkSummary.totalDailyAdWasteInr)}/day
              </p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                30-Day Wasted Ad Run-Rate
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-amber-700 sm:text-[26px]">
                {formatInr(darkSummary.monthlyAdWasteRunRateInr)}
              </p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Circuit Breakers Tripped
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
                {darkSummary.circuitBreakerTrippedCount} / {darkSummary.totalClusters}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {darkSummary.oosCount} OOS · {darkSummary.lowDohCount} Critical DOH
              </p>
            </div>
            <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Healthy Dark Stores
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
                {darkSummary.healthyCount}
              </p>
            </div>
          </div>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Dark-Store Availability &amp; Ad-Spend Circuit Breaker Telemetry
                </h2>
                <p className="text-[11px] text-slate-500">
                  Automatically flags clusters burning Blinkit/Zepto/Instamart ad budgets while OOS
                  or below safety DOH
                </p>
              </div>
              <button disabled={me?.rbac?.effectiveRole === "agency"}
                type="button"
                onClick={() => setShowSyncModal(true)}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
              >
                <Plus size={13} /> Sync Dark-Store Telemetry
              </button>
            </div>
            {darkStores.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No dark-store telemetry synced yet. Click &ldquo;Sync Dark-Store Stock&rdquo; above
                or load Sample Sandbox from Command Center.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-4 py-3 font-semibold">Platform &amp; Hub</th>
                      <th className="px-3 py-3 font-semibold">SKU</th>
                      <th className="px-3 py-3 text-right font-semibold">On-Hand</th>
                      <th className="px-3 py-3 text-right font-semibold">DRR / DOH</th>
                      <th className="px-3 py-3 text-right font-semibold">Daily Ad Spend</th>
                      <th className="px-3 py-3 font-semibold">Circuit Breaker</th>
                      <th className="px-4 py-3 text-right font-semibold">Ad Bleed / Day</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {darkStores.map((ds) => (
                      <tr key={ds.id} className="hover:bg-emerald-50/35">
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0B0F14]">
                            {ds.platform} · {ds.city}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {ds.darkStoreCode}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-medium text-[#0B0F14]">
                            {ds.skuTitle ?? ds.internalSku}<p className="text-xs text-slate-500">{ds.observationSource??"Legacy source unknown"} · {ds.lastSyncedAt}</p>
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {ds.internalSku}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold text-[#0B0F14]">
                          {ds.onHandUnits}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">
                          <span
                            className={`font-semibold ${
                              ds.stockStatus === "OOS"
                                ? "text-rose-700"
                                : ds.stockStatus === "CRITICAL_LOW"
                                  ? "text-amber-700"
                                  : "text-[#047857]"
                            }`}
                          >
                            {ds.dohDays}d DOH
                          </span>
                          <div className="text-[10px] text-slate-500">
                            {ds.dailyRunRate}/d · Safety {ds.safetyStockDays}d
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-slate-700">
                          {formatInr(ds.dailyAdSpendInr)}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                              ds.circuitBreakerState === "TRIPPED_OOS"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : ds.circuitBreakerState === "WARNING_LOW_DOH"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-teal-200 bg-teal-50 text-[#047857]"
                            }`}
                          >
                            {ds.circuitBreakerState !== "ARMED_OK" && <AlertTriangle size={10} />}
                            {ds.circuitBreakerState}
                          </span>
                          <p className="mt-1 max-w-[260px] text-[10px] text-slate-600">
                            {ds.actionRecommendation}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-rose-700">
                          {ds.adWasteBleedDailyInr > 0 ? formatInr(ds.adWasteBleedDailyInr) : "₹0"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 4: DARK-STORE REPLENISHMENT, DRR FORECAST & DISPATCH PLANNER */}
      {subTab === "replenish" && (
        <div className="space-y-6">
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Stockout Risk (&le;48h)
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#E11D48] sm:text-[26px]">
                {darkSummary.stockoutRisk48hCount ?? 0} hubs
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Immediate PO / Milk-run needed</p>
            </div>

            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Reorder Now (&lt; Safety)
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-amber-700 sm:text-[26px]">
                {darkSummary.reorderNowCount ?? 0} hubs
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Below configured safety stock DOH</p>
            </div>

            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Overstock / Expiry Risk
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#059669] sm:text-[26px]">
                {darkSummary.overstockRiskCount ?? 0} hubs
              </p>
              <p className="mt-1 text-[11px] text-slate-500">&ge;35 days DOH cover on hand</p>
            </div>

            <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Recommended Dispatch ({targetCoverDays}d)
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
                {(darkSummary.totalRecommendedDispatchUnits ?? 0).toLocaleString("en-IN")} u
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                FEFO Shortfall: {darkSummary.totalWarehouseShortfallUnits ?? 0} u
              </p>
            </div>
          </div>

          {cityRollups.length > 0 && (
            <div className="card-corp rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#0B0F14]">
                    City &times; Platform Replenishment Rollup
                  </h2>
                  <p className="text-xs text-slate-500">
                    Target inventory cover window across mother-hub &amp; dark-store clusters
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-500">Target Cover:</span>
                  {[7, 14, 21, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTargetCoverDays(d)}
                      className={`rounded-lg px-2.5 py-1 font-mono font-bold transition ${
                        targetCoverDays === d
                          ? "bg-[#0B0F14] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={downloadPicklistCsv}
                    className="btn-primary ml-2 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs"
                  >
                    <Download size={12} /> Download Pick-List CSV
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cityRollups.map((c) => (
                  <div
                    key={`${c.platform}-${c.city}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0B0F14]">
                        {c.platform} · {c.city}
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                        {c.clustersCount} hubs
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600">
                      <span>
                        DRR: {c.totalDrr}/day · Avg {c.avgDohDays}d DOH
                      </span>
                      <span className="font-mono font-bold text-[#047857]">
                        +{c.totalRecommendedDispatchUnits} u
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Shelf-Life Aware Dispatch Queue ({targetCoverDays}-Day Cover)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Matches hub depletion forecast against warehouse FEFO batches meeting platform
                  shelf-life gates
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Platform &amp; Hub</th>
                    <th className="px-3 py-3">SKU</th>
                    <th className="px-3 py-3 text-right">On Hand / DRR</th>
                    <th className="px-3 py-3">Replenish Status</th>
                    <th className="px-3 py-3 text-right">Dispatch Qty</th>
                    <th className="px-4 py-3">FEFO Passing Lot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {darkStores.map((ds) => {
                    const rst = ds.replenishmentStatus ?? "HEALTHY";
                    const badgeCls =
                      rst === "STOCKOUT_RISK_48H"
                        ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                        : rst === "REORDER_NOW"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : rst === "OVERSTOCK_EXPIRY_RISK"
                            ? "border-emerald-200 bg-emerald-50 text-[#059669]"
                            : "border-emerald-200 bg-emerald-50 text-[#047857]";
                    return (
                      <tr key={ds.id} className="hover:bg-emerald-50/35">
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0B0F14]">
                            {ds.platform} · {ds.city}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {ds.darkStoreCode}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-mono font-bold text-[#0B0F14]">{ds.internalSku}</div>
                          <div className="text-[10px] text-slate-500">{ds.skuTitle}</div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono">
                          <div className="font-bold text-[#0B0F14]">{ds.onHandUnits} u</div>
                          <div className="text-[10px] text-slate-500">
                            {ds.dailyRunRate}/day · {ds.dohDays}d DOH
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                          >
                            {rst.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold text-[#047857]">
                          {ds.recommendedDispatchUnits ?? 0} u
                          {(ds.warehouseShortfallUnits ?? 0) > 0 && (
                            <div className="text-[10px] font-semibold text-[#E11D48]">
                              Short {ds.warehouseShortfallUnits}u
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {ds.recommendedBatchNumber ? (
                            <div>
                              <span className="font-mono font-semibold text-[#047857]">
                                {ds.recommendedBatchNumber}
                              </span>
                              <div className="text-[10px] text-slate-500">
                                Exp {ds.recommendedBatchExpiry} ({ds.passingWarehouseQty}u avail)
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-amber-700">
                              No passing FEFO lot logged
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {darkStores.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                        Sync dark-store telemetry first to compute replenishment schedules &amp;
                        Pick-List CSVs.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: WAREHOUSE DOCK QC GATEKEEPER (EAN-13 / FSSAI / MRP) */}
      {subTab === "dockqc" && (
        <div className="space-y-6">
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Dock-Ready POs
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
                {dockQc?.summary.dockReadyCount ?? 0} / {dockQc?.summary.totalPosAudited ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Pass EAN-13, FSSAI, MRP &amp; Life Gate
              </p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#E11D48]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                QC Hold Risk
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#E11D48] sm:text-[26px]">
                {dockQc?.summary.qcHoldRiskCount ?? 0} POs
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Blocked from vehicle gate-in</p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                MRP Sticker Mismatch
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-amber-700 sm:text-[26px]">
                {dockQc?.summary.mrpMismatchCount ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Batch MRP vs SKU Master conflict</p>
            </div>
            <div className="card-corp relative overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Missing EAN / FSSAI
              </p>
              <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
                {dockQc?.summary.missingBarcodeCount ?? 0} EAN ·{" "}
                {dockQc?.summary.missingFssaiCount ?? 0} FSSAI
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Verify stickers before ASN dispatch</p>
            </div>
          </div>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                Pre-Dispatch Physical Compliance Check (EAN-13 · FSSAI · MRP · Shelf-Life)
              </h2>
              <p className="text-xs text-slate-500">
                Zero dock rejections at Blinkit, Zepto, Instamart &amp; Minutes Mother Hubs
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">PO / Platform</th>
                    <th className="px-3 py-3">SKU / Lot</th>
                    <th className="px-3 py-3">EAN-13</th>
                    <th className="px-3 py-3">FSSAI</th>
                    <th className="px-3 py-3">MRP Sync</th>
                    <th className="px-3 py-3">Readiness</th>
                    <th className="px-4 py-3 text-right">Verify &amp; ASN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dockQc?.poAudits ?? []).map((row) => (
                    <tr key={row.poId} className="hover:bg-emerald-50/35">
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-bold text-[#0B0F14]">{row.poNumber}</div>
                        <div className="text-[10px] font-semibold text-[#047857]">
                          {row.platform}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-mono font-semibold text-[#0B0F14]">
                          {row.internalSku}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {row.batchNumber ?? "No batch"} · {row.blockers[0] ?? "All checks green"}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono">
                        <span
                          className={
                            row.ean13Pass ? "font-bold text-[#047857]" : "font-bold text-[#E11D48]"
                          }
                        >
                          {row.ean13Pass ? (row.ean13Barcode ?? "VERIFIED") : "MISSING"}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-mono">
                        <span
                          className={
                            row.fssaiPass ? "font-bold text-[#047857]" : "font-bold text-[#E11D48]"
                          }
                        >
                          {row.fssaiPass ? (row.fssaiLicense ?? "PRINTED") : "PENDING"}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-mono">
                        <span
                          className={
                            row.mrpPass ? "font-bold text-[#047857]" : "font-bold text-[#E11D48]"
                          }
                        >
                          {row.skuMrpInr ? `₹${row.skuMrpInr}` : "—"}
                          {row.mrpMismatch ? ` (!= ₹${row.batchMrpInr})` : ""}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            row.verdict === "DOCK_READY"
                              ? "border-emerald-200 bg-emerald-50 text-[#047857]"
                              : "border-rose-200 bg-rose-50 text-[#E11D48]"
                          }`}
                        >
                          {row.readinessScore}% {row.verdict.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {row.verdict !== "DOCK_READY" && row.batchId && (
                            <button
                              type="button"
                              disabled={me?.rbac?.effectiveRole === "agency" || verifyingPoId === row.poId}
                              onClick={async () => {
                                setVerifyingPoId(row.poId);
                                try {
                                  const res = await apiFetch<DockQcResponse>(
                                    "/api/simulator/dock-qc/verify",
                                    {
                                      method: "POST",
                                      body: JSON.stringify({
                                        skuId: row.skuId ?? undefined,
                                        batchId: row.batchId,
                                        mrpInr: row.skuMrpInr ?? undefined,
                                        ean13Verified: true,
                                        fssaiPrinted: true,
                                        mrpStickerVerified: true,
                                      }),
                                    },
                                  );
                                  setDockQc(res);
                                  setBanner(`Dock QC verified & stamped for ${row.poNumber}.`);
                                } catch (err) {
                                  setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                                } finally {
                                  setVerifyingPoId(null);
                                }
                              }}
                              className="btn-primary rounded-lg px-2.5 py-1.5 text-[11px] disabled:opacity-50"
                            >
                              {verifyingPoId === row.poId ? "Stamping..." : "Stamp QC OK"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => downloadAsnPdf(row.poId, row.poNumber)}
                            className="btn-ghost rounded-lg px-2.5 py-1.5 text-[11px] text-[#0B0F14]"
                          >
                            ASN PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: LIVE PIN-CODE DARK-STORE AVAILABILITY TELEMETRY CONNECTOR */}
      {subTab === "pincodes" && (
        <div className="space-y-5">
          {me?.rbac?.effectiveRole!=="agency"&&me?.activeOrganization.workspaceMode!=="SANDBOX"&&<Link href="/operations?tab=pins" className="text-sm font-semibold text-emerald-700">View PIN history and schedule alerts →</Link>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Monitored PIN Hubs
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#0B0F14]">
                {pinSummary.totalMonitors}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Auto-feeds Stockout Radar</p>
            </div>
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Last OOS reports
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#E11D48]">
                {pinSummary.oosCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Zero-stock dark stores</p>
            </div>
            <div className="card-corp rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Low Stock (&lt; 48h)
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-amber-600">
                {pinSummary.lowStockCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Priority dispatch hubs</p>
            </div>
            <div className="card-gradient-border rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Live Daily Ad Bleed
              </p>
              <p className="font-mono mt-1.5 text-2xl font-extrabold text-[#047857]">
                ₹{new Intl.NumberFormat("en-IN").format(pinSummary.totalBleedDailyInr)}/d
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Tripped on OOS/Low PINs</p>
            </div>
          </div>

          <form onSubmit={handleAddPinMonitor} className="card-corp rounded-2xl p-5">
            <fieldset className="contents" disabled={me?.rbac?.effectiveRole === "agency"}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Add Real-Time Pin-Code Dark-Store Availability Monitor
                </h2>
                <p className="text-xs text-slate-500">
                  Polling requires a configured provider and measured stock for each PIN.
                </p>
              </div>
              <button
                type="button"
                disabled={me?.rbac?.effectiveRole === "agency" || pollingPins || pinMonitors.length === 0}
                onClick={handlePollPinCodes}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                <RefreshCw size={13} className={pollingPins ? "animate-spin" : ""} />
                {pollingPins ? "Polling PIN Hubs..." : "Poll Pin-Codes Now"}
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <select
                value={pinPlatform}
                onChange={(e) =>
                  setPinPlatform(e.target.value as "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket")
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
                placeholder="City (e.g. Mumbai)"
                value={pinCity}
                onChange={(e) => setPinCity(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input
                required
                pattern="\d{6}"
                maxLength={6}
                placeholder="6-Digit PIN (400053)"
                value={pinCodeInput}
                onChange={(e) => setPinCodeInput(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input
                required
                placeholder="Internal SKU"
                value={pinSkuInput}
                onChange={(e) => setPinSkuInput(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <input required type="number" min={0} step="any" placeholder="Daily units" className="rounded-xl border p-2 text-xs" value={pinDrrInput} onChange={e=>setPinDrrInput(e.target.value)}/>
              <input
                required type="number"
                min={0}
                placeholder="Daily Ad Spend INR"
                value={pinAdSpendInput}
                onChange={(e) => setPinAdSpendInput(e.target.value)}
                className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <button
                disabled={savingPin}
                className="btn-ghost inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#047857] disabled:opacity-50"
              >
                <Plus size={13} /> {savingPin ? "Adding..." : "Add PIN Monitor"}
              </button>
            </div>
          </fieldset>
          </form>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">PIN &amp; City</th>
                    <th className="px-4 py-3">Platform / Hub</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Availability</th>
                    <th className="px-4 py-3 text-right">Est. On-Hand</th>
                    <th className="px-4 py-3 text-right">ETA</th>
                    <th className="px-4 py-3 text-right">Daily Ad Spend</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {pinMonitors.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                        No PIN-code monitors configured yet. Add a 6-digit PIN above and click
                        &ldquo;Poll Pin-Codes Now&rdquo; to auto-populate the Stockout Radar &amp;
                        Ad-Waste Circuit Breaker.
                      </td>
                    </tr>
                  ) : (
                    pinMonitors.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-[#0B0F14]">{m.pinCode}</span>
                          <span className="ml-1.5 text-slate-500">{m.city}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {m.platform}
                          </span>
                          <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                            {m.darkStoreCode}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-[#0B0F14]">
                          {m.internalSku}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs">{m.observationSource??"Legacy source unknown"} · {m.lastCheckedAt}</p>
                          {m.lastStatus ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                m.lastStatus === "OOS"
                                  ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                                  : m.lastStatus === "LOW_STOCK"
                                    ? "border-amber-200 bg-amber-50 text-amber-700"
                                    : "border-emerald-200 bg-emerald-50 text-[#047857]"
                              }`}
                            >
                              {m.lastStatus}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Unknown or stale</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B0F14]">
                          {m.lastOnHandEstimate ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-600">
                          {m.lastEtaMinutes ? `${m.lastEtaMinutes} min` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B0F14]">
                          ₹{new Intl.NumberFormat("en-IN").format(m.dailyAdSpendInr)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button disabled={me?.rbac?.effectiveRole === "agency"}
                            type="button"
                            onClick={() => handleDeletePinMonitor(m.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete PIN monitor"
                          >
                            <Trash2 size={13} />
                          </button>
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

      {/* SYNC DARK-STORE TELEMETRY MODAL */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSyncDarkStoresCsv}
            className="card-gradient-border w-full max-w-2xl space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B0F14]">
                  Sync Dark-Store Stock &amp; Ad Telemetry (CSV)
                </h2>
                <p className="text-xs text-slate-500">
                  Format:
                  platform,city,darkStoreCode,internalSku,onHandUnits,dailyRunRate,safetyStockDays,dailyAdSpendInr
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      "pulseshelf_darkstore_telemetry_sample.csv",
                      SAMPLE_DARK_STORE_CSV,
                    )
                  }
                  className="btn-ghost inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#047857]"
                >
                  <Download size={12} /> Sample CSV
                </button>
                <button type="button" onClick={() => setShowSyncModal(false)}>
                  <X size={18} className="text-slate-400 hover:text-slate-700" />
                </button>
              </div>
            </div>
            <textarea
              rows={7}
              value={syncCsv}
              onChange={(e) => setSyncCsv(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={syncingStores}
                className="btn-primary rounded-xl px-5 py-2 text-xs disabled:opacity-60"
              >
                {syncingStores ? "Syncing..." : "Sync Dark-Store Radar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
