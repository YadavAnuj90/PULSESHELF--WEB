"use client";
import LookupFilter from "@/components/LookupFilter";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Barcode,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  Filter,
  Package,
  Plus,
  RefreshCw,
  Repeat2,
  ShieldCheck,
  Truck,
  Upload,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { Execution, RuleForm, BackorderForm } from "./OrderControls";
import { apiFetch, getStoredToken } from "@/lib/api";

type OrderPriority = "P1_CRITICAL" | "P2_HIGH" | "P3_STANDARD" | "P4_LOW";

type LifecycleStep = {
  stage: string;
  label: string;
  done: boolean;
  detail: string;
};

export type OmsOrder = {
  remaining: number;
  source: string;
  financeStatus: string | null;
  grns: { id: string; qty: number }[];
  id: string;
  key: string;
  platform: string;
  po: string;
  sku: string;
  skuTitle: string;
  ean13: string;
  supplyModel: string;
  state: string;
  priority: OrderPriority;
  due: string;
  qty: number;
  reserved: number;
  grn: number;
  shortUnits: number;
  splitShipmentCount: number;
  warehouses: string[];
  shipments: {
    picks: { lot: string; qty: number; batch: string; warehouse: string }[];
    asn: string;
    state: string;
    qty: number;
    dispatch: string;
    appointment: string;
    delivery: string | null;
    warehouses: string[];
  }[];
  lifecycle: {
    currentStage: string;
    completedCount: number;
    pct: number;
    steps: LifecycleStep[];
  };
  appointment: {
    hubName: string;
    dockBay: string;
    slotStart: string;
    slotEnd: string;
    confirmationRef: string;
    carrier?: string;
  } | null;
  cancelled: { reason: string; cancelledBy: string; cancelledAt: string } | null;
  pods: {
    id: string;
    asn: string;
    label: string;
    refOrUrl: string;
    signedBy?: string;
    sha256: string;
    uploadedAt: string;
  }[];
  shortSupply: { id: string; shortUnits: number; reason: string; note?: string; recordedAt: string }[];
  barcodeScans: {
    asn?: string;
    at: string;
    by: string;
    ean: string;
    batchNumber: string;
    qty: number;
    matched: boolean;
  }[];
  revisions: { at: string; by: string; field: string; from: string; to: string; reason: string }[];
  orderValueInr: number | null;
  penaltyExposureInr: number | null;
  lostOrderValueInr: number | null;
  otif: boolean | null;
  processingHours: number | null;
  warnings: string[];
};

export type MarketplaceRule = {
  id: string;
  platform: string;
  customerTier: string;
  minShelfLifePct: number;
  fillRatePenaltyPct: number;
  maxSplitShipments: number;
  requireBarcodeQc: boolean;
  allowSubstitutions: boolean;
  autoPriorityMinValueInr: number;
};

export type Backorder = {
  id: string;
  orderKey: string;
  platform: string;
  poNumber: string;
  sku: string;
  shortUnits: number;
  status: string;
  expectedRestockDate?: string;
  note: string;
  createdAt: string;
};

type Substitution = {
  id: string;
  orderKey: string;
  platform: string;
  poNumber: string;
  originalSku: string;
  substituteSku: string;
  qty: number;
  reason: string;
  status: "REQUESTED" | "APPROVED" | "REJECTED";
  requestedBy: string;
  decidedBy?: string;
  decisionNote?: string;
};

type Snapshot = {
  revision: string;
  asOf: string;
  ok: true;
  canConfigure: boolean;
  bulkTemplateHeader: string;
  intelligence: {
    totalOrders: number;
    totalQty: number;
    totalGrn: number;
    fillRatePct: number;
    otifPct: number | null;
    rejectionRatePct: number;
    avgProcessingHours: number | null;
    penaltyExposureInr: number | null;
    lostOrderValueInr: number | null;
    marketplacePerformance: {
      platform: string;
      orderCount: number;
      totalQty: number;
      grnAcceptedQty: number;
      shortUnits: number;
      fillRatePct: number;
      otifPct: number | null;
      rejectionRatePct: number;
      penaltyExposureInr: number | null;
      lostOrderValueInr: number | null;
    }[];
  };
  orders: OmsOrder[];
  rules: MarketplaceRule[];
  backorders: Backorder[];
  substitutions: Substitution[];
  returns: {
    id: string;
    direction: string;
    party: string;
    lot: string;
    qty: number;
    stage: string;
    reason: string;
    reference: string;
  }[];
  sorSummary: {
    snapshots: number;
    totalOpeningUnits: number;
    totalSoldUnits: number;
    totalClosingUnits: number;
  };
};

type Tab = "inbox" | "lifecycle" | "fulfilment" | "returns" | "rules" | "intelligence";

const PRIORITY_STYLE: Record<OrderPriority, string> = {
  P1_CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  P2_HIGH: "bg-amber-50 text-amber-800 border-amber-200",
  P3_STANDARD: "bg-sky-50 text-sky-700 border-sky-200",
  P4_LOW: "bg-slate-50 text-slate-600 border-slate-200",
};

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const btnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primaryCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50";

function fmtInr(n: number | null) {
  if (n === null) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function EnterpriseOmsPage() {
  const { me } = useWorkspace();
  return me ? <Desk key={me.activeOrganization.id} /> : null;
}
function Desk() {
  const { me } = useWorkspace();
  const [query, search] = useState("");
  const [startSlot, setStart] = useState(""),
    [endSlot, setEnd] = useState("");
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("inbox");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [selectedKey, setSelectedKey] = useState("");

  // Manual PO form
  const [newPlatform, setNewPlatform] = useState("Blinkit");
  const pendingCreate = useRef<{ payload: string; key: string } | null>(null);
  const [newPo, setNewPo] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newQty, setNewQty] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newModel, setNewModel] = useState("OUTRIGHT");
  const [bulkCsv, setBulkCsv] = useState("");

  // Order detail forms
  const [apptHub, setApptHub] = useState("");
  const [apptBay, setApptBay] = useState("");
  const [apptRef, setApptRef] = useState("");
  const [shortQty, setShortQty] = useState("");
  const [shortReason, setShortReason] = useState("STOCK_OUT");
  const scanShipment = useRef<HTMLSelectElement>(null);
  const [scanEan, setScanEan] = useState("");
  const [scanBatch, setScanBatch] = useState("");
  const [scanQty, setScanQty] = useState("");
  const [podAsn, setPodAsn] = useState("");
  const [podLabel, setPodLabel] = useState("");
  const [podRef, setPodRef] = useState("");
  const [subSku, setSubSku] = useState("");
  const [subQty, setSubQty] = useState("");
  const [subReason, setSubReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await apiFetch<Snapshot>("/api/operations/oms");
      setData(snap);
      setSelectedKey((prev) => prev || snap.orders[0]?.key || "");
    } catch (e) {
      setError((e as Error).message || "Failed to load Enterprise OMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, me?.activeOrganization?.id]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    return data.orders.filter((o) => {
      if (
        query.trim() &&
        ![o.po, o.sku, o.skuTitle, o.state, o.source, ...o.shipments.map((s) => s.asn)].some((x) =>
          x.toLowerCase().includes(query.trim().toLowerCase()),
        )
      )
        return false;
      if (platformFilter !== "ALL" && o.platform !== platformFilter) return false;
      if (priorityFilter !== "ALL" && o.priority !== priorityFilter) return false;
      return true;
    });
  }, [data, platformFilter, priorityFilter, query]);

  const selectedOrder = useMemo(
    () => filteredOrders.find((o) => o.key === selectedKey) ?? filteredOrders[0] ?? null,
    [data, selectedKey, filteredOrders],
  );

  useEffect(() => {
    setApptHub("");
    setApptBay("");
    setApptRef("");
    setStart("");
    setEnd("");
    setShortQty("");
    setScanBatch("");
    setScanQty("");
    setScanEan("");
    setPodAsn("");
    setPodLabel("");
    setPodRef("");
    setSubQty("");
    setSubReason("");
    setSubSku("");
    setCancelReason("");
  }, [selectedOrder?.key]);
  const act = async (path: string, body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch<{ orderKey?: string; duplicate?: boolean }>(path, {
        method: "POST",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      });
      if (response.orderKey) {
        setSelectedKey(response.orderKey);
        search("");
        setPlatformFilter("ALL");
        setPriorityFilter("ALL");
      }
      setNotice(response.duplicate ? "Already recorded. No duplicate was created." : okMsg);
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message || "Action failed.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = async (type: "orders" | "backorders" | "intelligence") => {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/operations/oms/export?type=${type}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pulseshelf-oms-${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message || "CSV export failed.");
    }
  };

  return (
    <WorkspacePageFrame
      title="Enterprise Order Management (OMS)"
      subtitle="Unified PO inbox, 14-stage order lifecycle, split shipments, backorders, substitutions, PODs & marketplace intelligence"
    >
      <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
        <LookupFilter apply={search} />
        {/* Pantone Executive KPI Strip */}
        <section className="ui-surface-1 overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
            style={{ borderColor: "var(--ui-rule)" }}
          >
            <div className="min-w-0">
              <p className="text-[13px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Order operations
              </p>
              <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                Track POs from acceptance through delivery, GRN, and payout. Penalties reflect reported shortages.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void downloadCsv("orders")}
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "32px" }}
              >
                <Download className="h-3.5 w-3.5" /> Orders CSV
              </button>
              <button
                type="button"
                onClick={() => void downloadCsv("intelligence")}
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "32px" }}
              >
                <Download className="h-3.5 w-3.5" /> Intelligence CSV
              </button>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className="ui-btn-primary px-3 text-[12px]"
                style={{ minHeight: "32px" }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
          </div>

          {data && (
            <div
              className="grid grid-cols-2 divide-y sm:grid-cols-3 sm:divide-y-0 sm:divide-x lg:grid-cols-6"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              {[
                {
                  label: "Total PO lines",
                  value: data.intelligence.totalOrders,
                  sub: `${data.intelligence.totalQty.toLocaleString("en-IN")} units`,
                },
                {
                  label: "Fill rate",
                  value: `${data.intelligence.fillRatePct}%`,
                  sub: `${data.intelligence.totalGrn.toLocaleString("en-IN")} GRN accepted`,
                },
                {
                  label: "OTIF",
                  value: data.intelligence.otifPct !== null ? `${data.intelligence.otifPct}%` : "—",
                  sub: `Rejection ${data.intelligence.rejectionRatePct}%`,
                },
                {
                  label: "Avg cycle time",
                  value:
                    data.intelligence.avgProcessingHours !== null
                      ? `${data.intelligence.avgProcessingHours}h`
                      : "—",
                  sub: "PO → Delivery/GRN",
                },
                {
                  label: "Penalty exposure",
                  value: fmtInr(data.intelligence.penaltyExposureInr),
                  sub: `Lost ${fmtInr(data.intelligence.lostOrderValueInr)}`,
                },
                {
                  label: "Backorders / Subs",
                  value: `${data.backorders.filter((b) => b.status === "OPEN").length} / ${data.substitutions.filter((s) => s.status === "REQUESTED").length}`,
                  sub: "Open / pending approval",
                },
              ].map((k) => (
                <div key={k.label} className="px-4 py-3.5" style={{ borderColor: "var(--ui-rule)" }}>
                  <div className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>{k.label}</div>
                  <div className="ui-font-mono mt-1 text-[20px] font-semibold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                    {k.value}
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>{k.sub}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
          {(
            [
              ["inbox", `Order inbox (${data?.orders.length ?? 0})`],
              ["lifecycle", "14-stage lifecycle"],
              [
                "fulfilment",
                `Backorders & substitutions (${(data?.backorders.length ?? 0) + (data?.substitutions.length ?? 0)})`,
              ],
              ["returns", `Returns & SOR (${data?.returns.length ?? 0})`],
              ["rules", "Marketplace rules"],
              ["intelligence", "Order intelligence"],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* === TAB 1: UNIFIED ORDER INBOX === */}
        {tab === "inbox" && data && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 space-y-3 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
                <Filter className="h-4 w-4 text-slate-400" />
                <input
                  aria-label="Search orders"
                  className={inputCls + " max-w-xs"}
                  placeholder="PO, SKU, ASN or status"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  <option value="ALL">All marketplaces</option>
                  {["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  <option value="ALL">All priorities</option>
                  {(["P1_CRITICAL", "P2_HIGH", "P3_STANDARD", "P4_LOW"] as const).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2">PO / Platform</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Stage</th>
                      <th className="px-3 py-2 text-right">Qty / GRN</th>
                      <th className="px-3 py-2 text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr
                        key={o.key}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setSelectedKey(o.key);
                            setTab("lifecycle");
                          }
                        }}
                        onClick={() => {
                          setSelectedKey(o.key);
                          setTab("lifecycle");
                        }}
                        className={`cursor-pointer transition hover:bg-slate-50 ${selectedOrder?.key === o.key ? "bg-emerald-50/50" : ""}`}
                      >
                        <td className="px-3 py-2">
                          <div className="font-mono font-semibold text-slate-900">{o.po}</div>
                          <div className="text-[10px] text-slate-500">
                            {o.platform} · {o.supplyModel} · {o.splitShipmentCount} ASN
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-800">{o.skuTitle}</div>
                          <div className="font-mono text-[10px] text-slate-500">{o.sku}</div>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${PRIORITY_STYLE[o.priority]}`}
                          >
                            {o.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="text-[11px] font-semibold text-slate-800">{o.state}</div>
                          <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${o.lifecycle.pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {o.qty} / <span className="text-emerald-700">{o.grn}</span>
                          {o.shortUnits > 0 && (
                            <div className="text-[10px] text-rose-600">-{o.shortUnits} short</div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {fmtInr(o.orderValueInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Create PO + Bulk CSV */}
            <div className="min-w-0 space-y-4 lg:col-span-4">
              {data.canConfigure && (
                <>
                  <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Plus className="h-4 w-4 text-emerald-600" /> Create purchase order
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newPlatform}
                        onChange={(e) => setNewPlatform(e.target.value)}
                        className={inputCls}
                      >
                        {["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newModel}
                        onChange={(e) => setNewModel(e.target.value)}
                        className={inputCls}
                      >
                        <option value="OUTRIGHT">OUTRIGHT</option>
                        <option value="SOR">SOR</option>
                      </select>
                    </div>
                    <input
                      value={newPo}
                      onChange={(e) => setNewPo(e.target.value)}
                      placeholder="PO Number (e.g. BL-PO-9012)"
                      className={inputCls}
                    />
                    <input
                      value={newSku}
                      onChange={(e) => setNewSku(e.target.value)}
                      placeholder="Internal SKU"
                      className={inputCls}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={newQty}
                        onChange={(e) => setNewQty(e.target.value)}
                        placeholder="Qty"
                        className={inputCls}
                      />
                      <input
                        type="number"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="Unit price ₹"
                        className={inputCls}
                      />
                    </div>
                    <button
                      disabled={busy || !newPo.trim() || !newSku.trim()}
                      onClick={async () => {
                        const draft = {
                          platform: newPlatform,
                          poNumber: newPo.trim(),
                          internalSku: newSku.trim(),
                          poQty: Number(newQty),
                          unitLandingPriceInr: Number(newPrice),
                          supplyModel: newModel,
                        };
                        const payload = JSON.stringify(draft);
                        if (pendingCreate.current?.payload !== payload) {
                          pendingCreate.current = { payload, key: crypto.randomUUID() };
                        }
                        const saved = await act(
                          "/api/operations/oms/orders",
                          { ...draft, idempotencyKey: pendingCreate.current.key },
                          "Purchase order created.",
                        );
                        if (!saved) return;
                        pendingCreate.current = null;
                        setNewPo("");
                        setNewSku("");
                      }}
                      className={primaryCls + " w-full"}
                    >
                      Create PO (duplicate-safe)
                    </button>
                  </div>

                  <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Upload className="h-4 w-4 text-emerald-600" /> Bulk CSV ingestion
                    </div>
                    <p className="font-mono text-[10px] text-slate-500">{data.bulkTemplateHeader}</p>
                    <a
                      className="block text-xs font-semibold text-emerald-700"
                      download="PulseShelf_PO_template.csv"
                      href={
                        "data:text/csv;charset=utf-8," +
                        encodeURIComponent(data.bulkTemplateHeader + "\r\n")
                      }
                    >
                      Download CSV template
                    </a>
                    <input
                      type="file"
                      accept=".csv"
                      aria-label="Choose orders CSV"
                      className="w-full text-xs"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setBulkCsv("");
                        if (f.size > 500000) return setError("Choose a CSV under 500 KB");
                        try {
                          setBulkCsv(await f.text());
                        } catch {
                          setError("Could not read CSV");
                        }
                      }}
                    />
                    <textarea
                      rows={4}
                      value={bulkCsv}
                      onChange={(e) => setBulkCsv(e.target.value)}
                      placeholder={`${data.bulkTemplateHeader}\nBlinkit,PO-101,SKU-1,50,120,OUTRIGHT,30`}
                      className={inputCls + " font-mono text-[11px]"}
                    />
                    <button
                      disabled={busy || !bulkCsv.trim()}
                      onClick={() =>
                        void act(
                          "/api/operations/oms/orders/bulk",
                          { csv: bulkCsv },
                          "Bulk PO CSV imported.",
                        ).then((saved) => saved && setBulkCsv(""))
                      }
                      className={btnCls + " w-full"}
                    >
                      Import bulk CSV
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* === TAB 2: 14-STAGE LIFECYCLE === */}
        {data && (tab === "lifecycle" || tab === "fulfilment") && (
          <div className="rounded-xl border bg-white p-3 text-xs">
            {filteredOrders.length ? (
              <label>
                Working order
                <select
                  aria-label="Working order"
                  value={selectedOrder?.key || ""}
                  className={inputCls}
                  onChange={(e) => setSelectedKey(e.target.value)}
                >
                  {filteredOrders.map((o) => (
                    <option value={o.key} key={o.key}>
                      {o.platform} · {o.po} · {o.sku} · {o.state}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <button onClick={() => setTab("inbox")}>
                No matching orders. Open inbox to create one or change filters.
              </button>
            )}
          </div>
        )}
        {tab === "lifecycle" && data && selectedOrder && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {selectedOrder.platform} · {selectedOrder.po} · {selectedOrder.sku}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedOrder.lifecycle.completedCount}/14 stages complete (
                    {selectedOrder.lifecycle.pct}%) ·{" "}
                    {selectedOrder.warehouses.join(", ") || "No warehouse allocated yet"}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${PRIORITY_STYLE[selectedOrder.priority]}`}
                >
                  {selectedOrder.priority}
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
                {selectedOrder.lifecycle.steps.map((st, idx) => (
                  <div
                    key={st.stage}
                    className={`rounded-xl border p-2.5 ${st.done ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-slate-50"}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className={st.done ? "text-emerald-700" : "text-slate-400"}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {st.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <ArrowRight className="h-3 w-3 text-slate-300" />
                      )}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-slate-900">{st.label}</div>
                    <div className="text-[10px] text-slate-500">{st.detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <Execution
              key={selectedOrder.key + data.revision}
              o={selectedOrder}
              revision={data.revision}
              today={data.asOf}
              act={act}
              busy={busy}
            />
            {!["Cancelled", "Rejected"].includes(selectedOrder.state) && (
              <>
                {/* Operational Controls */}
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <CalendarClock className="h-3.5 w-3.5 text-emerald-600" /> Dock Appointment
                    </div>
                    <input
                      value={apptHub}
                      onChange={(e) => setApptHub(e.target.value)}
                      placeholder="Hub name (e.g. GGN-FC2)"
                      className={inputCls}
                    />
                    <input
                      value={apptBay}
                      onChange={(e) => setApptBay(e.target.value)}
                      placeholder="Dock bay"
                      className={inputCls}
                    />
                    <label className="block text-xs">
                      Start (IST)
                      <input
                        type="datetime-local"
                        className={inputCls}
                        value={startSlot}
                        onChange={(e) => setStart(e.target.value)}
                      />
                    </label>
                    <label className="block text-xs">
                      End (IST)
                      <input
                        type="datetime-local"
                        className={inputCls}
                        value={endSlot}
                        onChange={(e) => setEnd(e.target.value)}
                      />
                    </label>
                    <input
                      value={apptRef}
                      onChange={(e) => setApptRef(e.target.value)}
                      placeholder="Confirmation ref"
                      className={inputCls}
                    />
                    <button
                      disabled={
                        busy ||
                        !apptHub.trim() ||
                        !apptRef.trim() ||
                        !apptBay.trim() ||
                        !startSlot ||
                        !endSlot ||
                        endSlot <= startSlot
                      }
                      onClick={() => {
                        const start = new Date(startSlot + "+05:30").toISOString();
                        const end = new Date(endSlot + "+05:30").toISOString();
                        void act(
                          `/api/operations/oms/orders/${encodeURIComponent(selectedOrder.key)}/appointment`,
                          {
                            hubName: apptHub.trim(),
                            dockBay: apptBay.trim(),
                            slotStart: start,
                            slotEnd: end,
                            confirmationRef: apptRef.trim(),
                          },
                          "Appointment scheduled.",
                        );
                      }}
                      className={btnCls + " w-full"}
                    >
                      Schedule slot
                    </button>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Barcode className="h-3.5 w-3.5 text-emerald-600" /> Barcode Execution QC
                    </div>
                    {selectedOrder.shipments.length > 0 ? (
                      <select aria-label="Shipment to verify" ref={scanShipment} className={inputCls}>
                        {selectedOrder.shipments
                          .filter((s) => ["Reserved", "Picked"].includes(s.state))
                          .map((s) => <option key={s.asn} value={s.asn}>{s.asn} · {s.qty} units</option>)}
                      </select>
                    ) : (
                      <p className="text-xs text-slate-600">SKU check only. Scan again after reservation to verify packing.</p>
                    )}
                    <input
                      value={scanEan}
                      onChange={(e) => setScanEan(e.target.value)}
                      placeholder={selectedOrder.ean13 || "EAN-13 barcode"}
                      className={inputCls}
                    />
                    <input
                      value={scanBatch}
                      onChange={(e) => setScanBatch(e.target.value)}
                      placeholder="Batch number"
                      className={inputCls}
                    />
                    <input
                      type="number"
                      value={scanQty}
                      onChange={(e) => setScanQty(e.target.value)}
                      placeholder="Qty"
                      className={inputCls}
                    />
                    <button
                      disabled={busy || !scanEan.trim() || !scanBatch.trim() || !Number(scanQty) ||
                        (selectedOrder.shipments.length > 0 && !selectedOrder.shipments.some((s) => ["Reserved", "Picked"].includes(s.state)))}
                      onClick={() =>
                        void act(
                          `/api/operations/oms/orders/${encodeURIComponent(selectedOrder.key)}/barcode-verify`,
                          {
                            asn: scanShipment.current?.value || undefined,
                            ean: scanEan.trim(), batchNumber: scanBatch.trim(), qty: Number(scanQty),
                          },
                          "Barcode verified.",
                        )
                      }
                      className={primaryCls + " w-full"}
                    >
                      Verify scan
                    </button>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Truck className="h-3.5 w-3.5 text-emerald-600" /> Short Supply / Backorder
                    </div>
                    <input
                      type="number"
                      value={shortQty}
                      onChange={(e) => setShortQty(e.target.value)}
                      placeholder="Short units"
                      className={inputCls}
                    />
                    <select
                      value={shortReason}
                      onChange={(e) => setShortReason(e.target.value)}
                      className={inputCls}
                    >
                      {[
                        "STOCK_OUT",
                        "SHELF_LIFE_FAIL",
                        "QC_REJECT",
                        "CAPACITY_CAP",
                        "CARRIER_SHORT",
                        "OTHER",
                      ].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={busy || Number(shortQty) <= 0}
                      onClick={() =>
                        void act(
                          `/api/operations/oms/orders/${encodeURIComponent(selectedOrder.key)}/short-supply`,
                          { shortUnits: Number(shortQty), reason: shortReason, createBackorder: true },
                          "Short supply & backorder logged.",
                        ).then((saved) => saved && setShortQty(""))
                      }
                      className={btnCls + " w-full"}
                    >
                      Log short supply
                    </button>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" /> Proof of Delivery (POD)
                    </div>
                    <input
                      value={podAsn}
                      onChange={(e) => setPodAsn(e.target.value)}
                      placeholder="ASN number"
                      className={inputCls}
                    />
                    <input
                      value={podLabel}
                      onChange={(e) => setPodLabel(e.target.value)}
                      placeholder="POD label"
                      className={inputCls}
                    />
                    <input
                      value={podRef}
                      onChange={(e) => setPodRef(e.target.value)}
                      placeholder="URL or file ref"
                      className={inputCls}
                    />
                    <button
                      disabled={busy || !podAsn.trim() || !podLabel.trim() || !podRef.trim()}
                      onClick={() =>
                        void act(
                          `/api/operations/oms/orders/${encodeURIComponent(selectedOrder.key)}/pod`,
                          { asn: podAsn.trim(), label: podLabel.trim(), refOrUrl: podRef.trim() },
                          "POD reference recorded. Delivery requires confirmation on the shipment.",
                        ).then((saved) => {
                          if (!saved) return;
                          setPodLabel("");
                          setPodRef("");
                        })
                      }
                      className={btnCls + " w-full"}
                    >
                      Attach POD
                    </button>
                  </div>
                </div>
              </>
            )}
            {data?.canConfigure &&
              !["Fulfilled", "Rejected", "Cancelled"].includes(selectedOrder.state) && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                  <input
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Cancellation reason..."
                    className="flex-1 min-w-[200px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    disabled={busy || cancelReason.trim().length < 3}
                    onClick={() =>
                      void act(
                        `/api/operations/oms/orders/${encodeURIComponent(selectedOrder.key)}/cancel`,
                        { reason: cancelReason.trim() },
                        "Order cancelled.",
                      ).then((saved) => saved && setCancelReason(""))
                    }
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    Cancel PO
                  </button>
                </div>
              )}
          </div>
        )}

        {/* === TAB 3: BACKORDERS & SUBSTITUTIONS === */}
        {tab === "fulfilment" && data && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Backorders ({data.backorders.length})
                </h3>
                <button onClick={() => void downloadCsv("backorders")} className={btnCls}>
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              </div>
              {data.backorders.length === 0 ? (
                <p className="text-xs text-slate-500">No backorders logged yet.</p>
              ) : (
                data.backorders.map((b) => (
                  <div key={b.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">
                        {b.platform} · {b.poNumber} · {b.sku}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {b.status}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-600">
                      {b.shortUnits} short units · {b.note}{" "}
                      {b.expectedRestockDate && " · ETA " + b.expectedRestockDate}
                    </div>
                    <BackorderForm key={b.status + b.note} b={b} act={act} busy={busy} />
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <Repeat2 className="h-4 w-4 text-emerald-600" /> SKU Substitutions (Maker-Checker)
              </div>
              {selectedOrder && (
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <input
                    value={subSku}
                    onChange={(e) => setSubSku(e.target.value)}
                    placeholder="Substitute SKU"
                    className={inputCls}
                  />
                  <input
                    type="number"
                    value={subQty}
                    onChange={(e) => setSubQty(e.target.value)}
                    placeholder="Qty"
                    className={inputCls}
                  />
                  <input
                    value={subReason}
                    onChange={(e) => setSubReason(e.target.value)}
                    placeholder="Reason for substitution"
                    className={inputCls + " col-span-2"}
                  />
                  <button
                    disabled={busy || !subSku.trim() || subReason.trim().length < 3}
                    onClick={() =>
                      void act(
                        "/api/operations/oms/substitutions",
                        {
                          orderKey: selectedOrder.key,
                          substituteSku: subSku.trim(),
                          qty: Number(subQty),
                          reason: subReason.trim(),
                        },
                        "Substitution requested.",
                      ).then((saved) => {
                        if (!saved) return;
                        setSubSku("");
                        setSubReason("");
                      })
                    }
                    className={primaryCls + " col-span-2"}
                  >
                    Request substitution on {selectedOrder.po}
                  </button>
                </div>
              )}
              {data.substitutions.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold">
                      {s.originalSku} → {s.substituteSku} ({s.qty})
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">
                      {s.status}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-600">
                    {s.platform} {s.poNumber} · {s.reason} · {s.requestedBy}
                  </div>
                  <p>
                    {s.decidedBy
                      ? s.decisionNote + " · " + s.decidedBy
                      : "A different founder or CA must review this request."}
                  </p>
                  {s.status === "REQUESTED" && data.canConfigure && s.requestedBy !== me?.user.email && (
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() =>
                          void act(
                            `/api/operations/oms/substitutions/${s.id}/decision`,
                            { decision: "APPROVED", note: "Approved substitution" },
                            "Substitution approved.",
                          )
                        }
                        className={primaryCls}
                      >
                        Approve
                      </button>
                      <button
                        onClick={() =>
                          void act(
                            `/api/operations/oms/substitutions/${s.id}/decision`,
                            { decision: "REJECTED", note: "Rejected substitution" },
                            "Substitution rejected.",
                          )
                        }
                        className={btnCls}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 4: RETURNS & SOR === */}
        {tab === "returns" && data && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">Sale-or-Return (SOR) Summary</h3>
              <div className="mt-3 grid grid-cols-3 gap-3 font-mono text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-slate-500">Opening</div>
                  <div className="mt-1 text-lg font-bold">{data.sorSummary.totalOpeningUnits}</div>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <div className="text-emerald-700">Sold</div>
                  <div className="mt-1 text-lg font-bold text-emerald-800">
                    {data.sorSummary.totalSoldUnits}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-slate-500">Closing</div>
                  <div className="mt-1 text-lg font-bold">{data.sorSummary.totalClosingUnits}</div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Reverse Logistics / RMAs ({data.returns.length})
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {data.returns.length === 0 ? (
                  <p className="text-slate-500">No returns recorded yet.</p>
                ) : (
                  data.returns.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 flex justify-between"
                    >
                      <span>
                        <strong>{r.direction}</strong> · {r.party} · {r.qty} units ({r.reason})
                      </span>
                      <span className="font-mono font-semibold text-emerald-700">{r.stage}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 5: MARKETPLACE RULES === */}
        {tab === "rules" && data && (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.rules.map((r) => (
              <div key={r.platform} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{r.platform}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" /> {r.customerTier}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-700">
                  <div>
                    Min shelf life: <strong>{r.minShelfLifePct}%</strong>
                  </div>
                  <div>
                    Penalty: <strong>{r.fillRatePenaltyPct}%</strong>
                  </div>
                  <div>
                    Max splits: <strong>{r.maxSplitShipments}</strong>
                  </div>
                  <div>
                    Substitutions: <strong>{r.allowSubstitutions ? "Yes" : "No"}</strong>
                  </div>
                  <div className="col-span-2">
                    Barcode QC required: <strong>{r.requireBarcodeQc ? "Mandatory" : "Optional"}</strong>
                  </div>
                </div>
                {data.canConfigure && <RuleForm r={r} act={act} busy={busy} />}
              </div>
            ))}
          </div>
        )}

        {/* === TAB 6: ORDER INTELLIGENCE === */}
        {tab === "intelligence" && data && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Marketplace Performance Matrix</h3>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Marketplace</th>
                  <th className="px-3 py-2 text-right">Orders</th>
                  <th className="px-3 py-2 text-right">Fill Rate</th>
                  <th className="px-3 py-2 text-right">OTIF</th>
                  <th className="px-3 py-2 text-right">Rejection</th>
                  <th className="px-3 py-2 text-right">Short Units</th>
                  <th className="px-3 py-2 text-right">Penalty Exposure</th>
                  <th className="px-3 py-2 text-right">Lost Order Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {data.intelligence.marketplacePerformance.map((m) => (
                  <tr key={m.platform} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-sans font-semibold text-slate-900">{m.platform}</td>
                    <td className="px-3 py-2 text-right">{m.orderCount}</td>
                    <td className="px-3 py-2 text-right text-emerald-700 font-semibold">
                      {m.fillRatePct}%
                    </td>
                    <td className="px-3 py-2 text-right">
                      {m.otifPct !== null ? `${m.otifPct}%` : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">{m.rejectionRatePct}%</td>
                    <td className="px-3 py-2 text-right text-rose-700">{m.shortUnits}</td>
                    <td className="px-3 py-2 text-right">{fmtInr(m.penaltyExposureInr)}</td>
                    <td className="px-3 py-2 text-right">{fmtInr(m.lostOrderValueInr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
