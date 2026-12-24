"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Download,
  Mail,
  Play,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Truck,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";

type ModelScore = {
  model: string;
  testedDays: number;
  wapePct: number | null;
  biasPct: number | null;
  mae: number | null;
  rmse: number | null;
  accuracyPct: number | null;
};

type ForecastRow = {
  sku: string;
  skuTitle: string;
  source: string;
  modelUsed: string;
  isColdStart: boolean;
  observedDays: number;
  rate: number | null;
  effectiveDailyRate: number;
  hasDemand: boolean;
  forecastMean: number;
  forecastLow: number | null;
  forecastHigh: number | null;
  confidencePct: number | null;
  weekdayAvg: number | null;
  weekendAvg: number | null;
  weekendLiftPct: number | null;
  festivalLift: number | null;
  promotionLift: number | null;
  seasonLift: number | null;
  driftStatus: string;
  driftPct: number | null;
  backtestModels: ModelScore[];
  safetyStock: number | null;
  reorderPoint: number | null;
  eoqQty: number | null;
  leadDays: number | null;
  moq: number;
  pack: number;
  freeStock: number;
  usableStock: number | null;
  expiryAtRiskUnits: number | null;
  recommendedQty: number;
  capitalConstrainedQty: number;
  capitalDeferredQty: number;
  estimatedSpendInr: number | null;
  override: { overrideDailyRate: number; reason: string; expiresOn: string } | null;
  status: string;
  supplier: string;
  explainability: string[];
};

type Proposal = {
  id: string;
  sku: string;
  supplier: string;
  recommendedQty: number;
  capitalConstrainedQty: number;
  eoqQty: number | null;
  estimatedSpendInr: number | null;
  rationale: string;
  modelUsed: string;
  status: string;
  requestedBy: string;
  decidedBy?: string;
  supplierEmail?: string;
  decisionNote?: string;
  receipts?: {
    receivedQty: number;
    batchNumber: string;
    warehouse: string;
    grnRef: string;
    shortReason?: string;
  }[];
  supplierNotificationStatus?: string;
  dispatch?: { carrier: string; trackingRef: string; dispatchedQty: number; etaDate: string };
  restock?: { receivedQty: number; grnRef: string; batchNumber: string; varianceQty: number };
};

type ModelVersion = {
  id: string;
  version: string;
  sku: string;
  selectedModel: string;
  wapePct: number | null;
  biasPct: number | null;
  driftStatus: string;
  evaluatedAt: string;
  horizon?: number;
  forecastUnits?: number;
  forecastModel?: string;
  testedDays?: number;
};

type OptConfig = {
  orderingCostInr: number;
  carryingRatePct: number;
  workingCapitalBudgetInr: number;
  serviceLevelZ: number;
  driftThresholdPct: number;
};

type Snapshot = {
  ok: true;
  asOf: string;
  canConfigure: boolean;
  config: OptConfig | null;
  scenario: { horizon: number; delay: number; demand: number };
  summary: {
    committedInr: number | null;
    remainingInr: number | null;
    totalSkus: number;
    coldStartSkus: number;
    driftAlerts: number;
    activeOverrides: number;
    pendingProposals: number;
    totalRecommendedUnits: number;
    totalCapitalConstrainedUnits: number;
    totalDeferredUnits: number;
    workingCapitalBudgetInr: number | null;
    totalEstimatedSpendInr: number | null;
  };
  rows: ForecastRow[];
  pinDemand: {
    pinCode: string;
    city: string;
    platform: string;
    sku: string;
    dailyRunRate: number;
    onHand: number | null;
    need: number | null;
    store: string;
  }[];
  platformDemand: { name: string; forecast: number; need: number; assigned: number }[];
  cityDemand: { name: string; forecast: number; need: number; assigned: number }[];
  transferRecommendations: {
    sku: string;
    platform: string;
    city: string;
    darkStoreCode: string;
    fromWarehouse: string;
    batchNumber: string;
    recommendedDispatchQty: number;
  }[];
  proposals: Proposal[];
  modelVersions: ModelVersion[];
};

type Tab = "forecasts" | "optimization" | "proposals" | "evaluation" | "config";

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const btnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primaryCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50";

function fmtInr(n: number | null) {
  if (n === null) return "Restricted";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export default function DemandReplenishmentPage() {
  const { me } = useWorkspace();
  return me ? <Desk key={me.activeOrganization.id + me.user.id} email={me.user.email} /> : null;
}
const api = "/api/operations/replenishment";
function Desk({ email }: { email: string }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("forecasts");
  const [scenario, setScenario] = useState({ horizon: 14, delay: 0, demand: 100 });
  const query = new URLSearchParams(
    Object.entries(scenario).map(([key, value]) => [key, String(value)]),
  ).toString();
  const [ovSku, setOvSku] = useState("");
  const [ovRate, setOvRate] = useState("");
  const [ovReason, setOvReason] = useState("");
  const [ovExpiry, setOvExpiry] = useState("");
  const [filter, setFilter] = useState("");
  const [prSku, setPrSku] = useState("");
  const [cfgDraft, setCfgDraft] = useState<OptConfig | null>(null);
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const id = ++sequence.current;
    setLoading(true);
    try {
      const snap = await apiFetch<Snapshot>(api + "?" + query);
      if (id !== sequence.current) return;
      setData(snap);
      setCfgDraft((prev) => prev ?? snap.config);
      setOvSku((prev) => prev || snap.rows[0]?.sku || "");
    } catch (e) {
      if (id === sequence.current) {
        setError((e as Error).message);
        setData(null);
      }
    } finally {
      if (id === sequence.current) setLoading(false);
    }
  }, [query]);
  useEffect(() => {
    setData(null);
    setError("");
    setNotice("");
    void load();
    return () => {
      sequence.current++;
    };
  }, [load]);
  const act = async (path: string, body: Record<string, unknown>, message: string, method = "POST") => {
    if (busy || loading) return false;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const res = await apiFetch<{ ok: boolean; proposal?: Proposal }>(path, {
        method,
        ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
      });
      if (!res.ok) {
        setError(
          res.proposal?.supplierNotificationStatus === "SIMULATED"
            ? "Email is in simulation mode. No supplier email was sent."
            : "Supplier email failed. The order remains approved for retry.",
        );
      } else setNotice(message);
      await load();
      return res.ok;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const funded = data?.rows.filter((r) => r.capitalConstrainedQty > 0 && r.supplier) ?? [];
  const selected = funded.find((r) => r.sku === prSku) ?? funded[0];
  const matches = (...values: string[]) =>
    values.join(" ").toLowerCase().includes(filter.trim().toLowerCase());
  const downloadCsv = async (type: "forecasts" | "proposals" | "backtest") => {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/operations/replenishment/export?type=${type}&${query}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pulseshelf-${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message || "CSV export failed.");
    }
  };

  return (
    <WorkspacePageFrame
      title="Predictive Demand & Automated Replenishment"
      subtitle="Multi-level demand forecasting, EOQ, working-capital constraints, WAPE/bias backtesting, drift alerts & Maker-Checker replenishment POs"
    >
      <div className="space-y-5 min-w-0 [overflow-wrap:anywhere] [&_.grid>*]:min-w-0 [&_input]:min-w-0">
        {loading && <p role="status">Calculating replenishment…</p>}
        <section className="rounded-2xl border border-emerald-950/60 bg-gradient-to-br from-[#061812] via-[#072219] to-[#0B1915] p-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <Brain className="h-3 w-3" /> Demand planning
              </div>
              <h2 className="mt-2 text-xl font-semibold">Plan stock and supplier orders</h2>
              <p className="mt-1 text-xs text-slate-300">
                Evaluates Moving Average, Weekday-Seasonal, and Exponential Smoothing models against actual
                demand with WAPE, bias, drift detection &amp; human overrides.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => void downloadCsv("forecasts")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" /> Forecasts CSV
              </button>
              <button
                onClick={() => void downloadCsv("backtest")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" /> Backtest CSV
              </button>
              {data?.canConfigure && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void act(api + "/evaluate-models?" + query, {}, "Model backtest snapshot saved.")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04140e] hover:bg-emerald-400"
                >
                  <Play className="h-3.5 w-3.5" /> Run Backtest
                </button>
              )}
              <button
                onClick={() => void load()}
                disabled={loading || busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
          </div>

          {data && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "SKUs modeled",
                  value: data.summary.totalSkus,
                  sub: `${data.summary.coldStartSkus} cold-start`,
                },
                {
                  label: "Drift alerts",
                  value: data.summary.driftAlerts,
                  sub: `${data.summary.activeOverrides} human overrides`,
                },
                {
                  label: "Recommended units",
                  value: data.summary.totalRecommendedUnits.toLocaleString("en-IN"),
                  sub: `${data.summary.totalCapitalConstrainedUnits.toLocaleString("en-IN")} within budget`,
                },
                {
                  label: "Capital deferred",
                  value: data.summary.totalDeferredUnits.toLocaleString("en-IN"),
                  sub: fmtInr(data.summary.workingCapitalBudgetInr),
                },
                {
                  label: "Est. PO spend",
                  value: fmtInr(data.summary.totalEstimatedSpendInr),
                  sub: `Horizon ${scenario.horizon}d`,
                },
                {
                  label: "Pending PO approvals",
                  value: data.summary.pendingProposals,
                  sub: `${data.transferRecommendations.length} dispatch picks`,
                },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <div className="text-[11px] text-slate-400">{k.label}</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                    {k.value}
                  </div>
                  <div className="text-[11px] text-emerald-300/90">{k.sub}</div>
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["forecasts", "Demand forecast"],
                ["optimization", "EOQ & capital plan"],
                ["proposals", `PO approvals (${data?.proposals.length ?? 0})`],
                ["evaluation", `Backtest (${data?.modelVersions.length ?? 0})`],
                ...(data?.canConfigure ? [["config", "Settings & overrides"]] : []),
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  setTab(id);
                  setFilter("");
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <form
            className="flex items-center flex-wrap gap-2 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              setScenario({
                horizon: Number(d.get("horizon")),
                delay: Number(d.get("delay")),
                demand: Number(d.get("demand")),
              });
            }}
          >
            <label>
              Horizon (days)
              <input
                required
                className={inputCls + " max-w-20 ml-1"}
                type="number"
                name="horizon"
                min={1}
                max={90}
                defaultValue={scenario.horizon}
              />
            </label>
            <label>
              Lead delay
              <input
                required
                className={inputCls + " max-w-20 ml-1"}
                type="number"
                name="delay"
                min={0}
                max={90}
                defaultValue={scenario.delay}
              />
            </label>
            <label>
              Demand %
              <input
                required
                className={inputCls + " max-w-20 ml-1"}
                type="number"
                name="demand"
                min={0}
                max={300}
                defaultValue={scenario.demand}
              />
            </label>
            <button disabled={busy || loading} className={primaryCls}>
              Apply scenario
            </button>
          </form>
        </div>
        {data && (
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-600">
            <span>
              Applied · {scenario.horizon} days · +{scenario.delay} days lead time · {scenario.demand}% demand
              · {data.asOf} IST
            </span>
            {data.canConfigure && (
              <span>
                Open commitments {fmtInr(data.summary.committedInr)} · Unallocated after plan{" "}
                {fmtInr(data.summary.remainingInr)}
              </span>
            )}
          </div>
        )}
        {data && !data.rows.length && (
          <div className="rounded-xl border p-5 text-sm">
            No SKUs yet.{" "}
            <Link className="underline" href="/skus">
              Add products
            </Link>{" "}
            and{" "}
            <Link className="underline" href="/supply">
              set supplier lead times
            </Link>{" "}
            to generate orders.
          </div>
        )}
        {/* === TAB 1: FORECASTS === */}
        {tab === "forecasts" && data && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Recorded demand older than seven days needs a fresh store or reference rate. The range uses
              historical forecast errors. Accuracy is 100% minus weighted absolute percentage error, floored
              at zero. Cold starts and manual overrides have no measured accuracy.
            </p>
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={inputCls + " max-w-md"}
              placeholder="Filter SKU, PIN, store, city or platform"
            />
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">SKU / Model</th>
                    <th className="px-3 py-2 text-right">Forecast &amp; range</th>
                    <th className="px-3 py-2 text-right">Backtest accuracy</th>
                    <th className="px-3 py-2 text-right">Wkday / Wkend</th>
                    <th className="px-3 py-2">Drift</th>
                    <th className="px-3 py-2">Explainability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows
                    .filter(
                      (r) =>
                        matches(r.sku, r.skuTitle) ||
                        data.pinDemand.some(
                          (p) => p.sku === r.sku && matches(p.pinCode, p.city, p.platform, p.store),
                        ),
                    )
                    .map((r) => (
                      <tr key={r.sku} className="hover:bg-slate-50 align-top">
                        <td className="px-3 py-2">
                          <div className="font-mono font-bold text-slate-900">{r.sku}</div>
                          <div className="text-[10px] text-slate-500">
                            {r.modelUsed} {r.isColdStart ? "· COLD START" : ""}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">
                            {r.hasDemand ? r.forecastMean + "u" : "No recent data"}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {r.forecastLow === null
                              ? "Range unavailable"
                              : `[${r.forecastLow} – ${r.forecastHigh}]`}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                          {r.confidencePct === null ? "—" : r.confidencePct + "%"}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[11px]">
                          {r.weekdayAvg ?? "—"} / {r.weekendAvg ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.driftStatus === "DRIFT_UP" || r.driftStatus === "DRIFT_DOWN" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}
                          >
                            {r.driftStatus}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[11px] text-slate-600 max-w-xs">
                          {r.explainability.join(" · ")}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">Platform Demand</h3>
                <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                  {data.platformDemand.map((p) => (
                    <div key={p.name} className="flex justify-between">
                      <span>{p.name}</span>
                      <span>
                        {p.forecast}u (need {p.need})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">City Demand</h3>
                <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                  {data.cityDemand.map((c) => (
                    <div key={c.name} className="flex justify-between">
                      <span>{c.name}</span>
                      <span>
                        {c.forecast}u (need {c.need})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">
                  PIN-Code Demand ({data.pinDemand.length})
                </h3>
                <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto font-mono text-[11px]">
                  {data.pinDemand
                    .filter((p) => matches(p.sku, p.pinCode, p.store, p.city, p.platform))
                    .map((p) => (
                      <div
                        key={JSON.stringify([p.pinCode, p.platform, p.sku, p.store])}
                        className="border-b py-2"
                      >
                        <strong>
                          {p.pinCode} · {p.city} · {p.platform} · {p.store}
                        </strong>
                        <p>
                          {p.sku} · {p.dailyRunRate}/day ·{" "}
                          {p.onHand === null ? "Stock unverified" : p.onHand + " on hand"}
                        </p>
                        <p className="text-amber-800">
                          {p.need === null ? "Refresh stock before ordering" : p.need + " units needed"}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === TAB 2: OPTIMIZATION & EOQ === */}
        {tab === "optimization" && data && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2 text-right">Safety</th>
                    <th className="px-3 py-2 text-right">ROP</th>
                    <th className="px-3 py-2 text-right">EOQ</th>
                    <th className="px-3 py-2 text-right">MOQ / Pack</th>
                    <th className="px-3 py-2 text-right">Recommended</th>
                    <th className="px-3 py-2 text-right">Capital Capped</th>
                    <th className="px-3 py-2 text-right">Funded spend</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                  {data.rows.map((r) => (
                    <tr key={r.sku}>
                      <td className="px-3 py-2 font-bold text-slate-900">{r.sku}</td>
                      <td className="px-3 py-2 text-right">{r.safetyStock ?? "—"}</td>
                      <td className="px-3 py-2 text-right">{r.reorderPoint ?? "—"}</td>
                      <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                        {r.eoqQty ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {r.moq} / {r.pack}
                      </td>
                      <td className="px-3 py-2 text-right font-bold">{r.recommendedQty}</td>
                      <td className="px-3 py-2 text-right">
                        {r.capitalConstrainedQty}
                        {r.capitalDeferredQty > 0 && (
                          <span className="ml-1 text-rose-600">(-{r.capitalDeferredQty})</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">{fmtInr(r.estimatedSpendInr)}</td>
                      <td className="p-2">
                        {r.capitalConstrainedQty > 0 && r.supplier ? (
                          <button
                            className={btnCls}
                            onClick={() => {
                              setPrSku(r.sku);
                              setTab("proposals");
                            }}
                          >
                            Review PO
                          </button>
                        ) : !r.supplier ? (
                          <Link href="/supply" className="underline">
                            Set supplier
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2 text-xs font-bold text-slate-900">
                Warehouse → Dark-Store Transfer Recommendations ({data.transferRecommendations.length})
              </h3>
              <div className="space-y-1.5 font-mono text-[11px]">
                {data.transferRecommendations.map((t, idx) => (
                  <div key={idx} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                    <span>
                      {t.fromWarehouse} ({t.batchNumber}) → {t.platform} {t.city} {t.darkStoreCode}
                    </span>
                    <span className="font-bold text-emerald-700">
                      {t.sku} · {t.recommendedDispatchQty}u
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "proposals" && data && (
          <div className="grid gap-5 lg:grid-cols-3">
            <aside className="space-y-4">
              <section className="space-y-3 rounded-2xl border bg-white p-4 text-xs">
                <h3 className="text-base font-semibold">
                  <Plus className="inline h-4 w-4" /> Create a supplier PO
                </h3>
                <p>Every proposal reserves budget. A different founder or CA must approve it.</p>
                {!selected ? (
                  <p>
                    No funded recommendations. Check open orders, costs, budget and{" "}
                    <Link href="/supply" className="underline">
                      supplier plans
                    </Link>
                    .
                  </p>
                ) : (
                  <form
                    key={selected.sku + ":" + selected.capitalConstrainedQty}
                    className="space-y-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      const supplierEmail = String(form.get("email")).trim();
                      if (
                        await act(
                          api + "/proposals",
                          {
                            scenario,
                            sku: selected.sku,
                            supplier: selected.supplier,
                            recommendedQty: Number(form.get("qty")),
                            ...(supplierEmail ? { supplierEmail } : {}),
                          },
                          "Proposal submitted for independent approval.",
                        )
                      )
                        setPrSku("");
                    }}
                  >
                    <label className="block">
                      Funded SKU
                      <select
                        value={selected.sku}
                        onChange={(e) => setPrSku(e.target.value)}
                        className={inputCls}
                      >
                        {funded.map((r) => (
                          <option key={r.sku}>{r.sku}</option>
                        ))}
                      </select>
                    </label>
                    <p className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
                      {selected.supplier} · {selected.capitalConstrainedQty} funded units · minimum{" "}
                      {selected.moq} · packs of {selected.pack}
                    </p>
                    <label className="block">
                      Order units
                      <input
                        name="qty"
                        type="number"
                        required
                        min={Math.ceil(selected.moq / selected.pack) * selected.pack}
                        step={selected.pack}
                        max={selected.capitalConstrainedQty}
                        defaultValue={selected.capitalConstrainedQty}
                        className={inputCls}
                      />
                    </label>
                    <label className="block">
                      Supplier email (optional)
                      <input name="email" type="email" className={inputCls} />
                    </label>
                    <button disabled={busy || loading} className={primaryCls}>
                      Submit PO proposal
                    </button>
                  </form>
                )}
                {funded.length > 1 && (
                  <details>
                    <summary className="cursor-pointer font-semibold">
                      Review batch of {Math.min(funded.length, 100)} funded proposals
                    </summary>
                    {funded.slice(0, 100).map((r) => (
                      <p className="my-2" key={r.sku}>
                        {r.sku} · {r.supplier} · {r.capitalConstrainedQty} units
                      </p>
                    ))}
                    <button
                      disabled={busy || loading}
                      className={primaryCls}
                      onClick={() =>
                        void act(
                          api + "/proposals/batch",
                          {
                            scenario,
                            items: funded
                              .slice(0, 100)
                              .map((r) => ({
                                sku: r.sku,
                                supplier: r.supplier,
                                recommendedQty: r.capitalConstrainedQty,
                              })),
                          },
                          "Proposals queued for independent approval.",
                        )
                      }
                    >
                      Submit batch for review
                    </button>
                  </details>
                )}
                <button onClick={() => void downloadCsv("proposals")} className={btnCls}>
                  Export proposals CSV
                </button>
              </section>
            </aside>
            <div className="lg:col-span-2 space-y-4">
              {!data.proposals.length && (
                <p className="rounded-xl border border-dashed p-6 text-sm">No orders awaiting review.</p>
              )}
              {data.proposals.map((p) => (
                <Order
                  key={p.id + p.status + (p.receipts?.length ?? 0)}
                  p={p}
                  finance={data.canConfigure}
                  email={email}
                  busy={busy || loading}
                  act={act}
                  today={data.asOf}
                />
              ))}
            </div>
          </div>
        )}

        {/* === TAB 4: AI/ML BACKTEST & VERSION HISTORY === */}
        {tab === "evaluation" && data && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <Activity className="h-4 w-4 text-emerald-600" /> Model Accuracy Comparison (WAPE, Bias, MAE,
                RMSE)
              </div>
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5">SKU</th>
                    <th className="px-2 py-1.5">Model</th>
                    <th className="px-2 py-1.5 text-right">Days</th>
                    <th className="px-2 py-1.5 text-right">WAPE %</th>
                    <th className="px-2 py-1.5 text-right">Bias %</th>
                    <th className="px-2 py-1.5 text-right">MAE</th>
                    <th className="px-2 py-1.5 text-right">RMSE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.flatMap((r) =>
                    r.backtestModels.map((m) => (
                      <tr key={`${r.sku}|${m.model}`}>
                        <td className="px-2 py-1.5 font-bold">{r.sku}</td>
                        <td className="px-2 py-1.5">{m.model}</td>
                        <td className="px-2 py-1.5 text-right">{m.testedDays}</td>
                        <td className="px-2 py-1.5 text-right">{m.wapePct ?? "—"}</td>
                        <td className="px-2 py-1.5 text-right">{m.biasPct ?? "—"}</td>
                        <td className="px-2 py-1.5 text-right">{m.mae ?? "—"}</td>
                        <td className="px-2 py-1.5 text-right">{m.rmse ?? "—"}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-emerald-600" /> Model Version History
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                {data.modelVersions.length === 0 ? (
                  <p className="text-slate-500">
                    Click <strong>Run Backtest</strong> to persist your first version snapshot.
                  </p>
                ) : (
                  data.modelVersions.map((v) => (
                    <div key={v.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                      <span>
                        <strong>{v.version}</strong> · {v.sku} · {v.forecastModel ?? v.selectedModel} ·{" "}
                        {v.forecastUnits ?? "—"} units / {v.horizon ?? "—"}d
                      </span>
                      <span>
                        WAPE: {v.wapePct ?? "—"}% · Bias: {v.biasPct ?? "—"}% · {v.driftStatus}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 5: CONFIG & HUMAN OVERRIDES === */}
        {tab === "config" && data && cfgDraft && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <SlidersHorizontal className="h-4 w-4 text-emerald-600" /> Optimization &amp; Working Capital
                Settings
              </div>
              <label className="block text-xs">
                Ordering cost per PO (₹)
                <input
                  type="number"
                  value={cfgDraft.orderingCostInr}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, orderingCostInr: Number(e.target.value) })}
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="block text-xs">
                Annual carrying rate (%)
                <input
                  type="number"
                  value={cfgDraft.carryingRatePct}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, carryingRatePct: Number(e.target.value) })}
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="block text-xs">
                Working capital budget (₹)
                <input
                  type="number"
                  value={cfgDraft.workingCapitalBudgetInr}
                  onChange={(e) =>
                    setCfgDraft({ ...cfgDraft, workingCapitalBudgetInr: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="block text-xs">
                Service-level Z factor (1.65 = 95%)
                <input
                  type="number"
                  step="0.05"
                  value={cfgDraft.serviceLevelZ}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, serviceLevelZ: Number(e.target.value) })}
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="block text-xs">
                Drift threshold (%)
                <input
                  type="number"
                  min="5"
                  max="200"
                  value={cfgDraft.driftThresholdPct}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, driftThresholdPct: Number(e.target.value) })}
                  className={inputCls}
                />
              </label>
              {data.canConfigure && (
                <button
                  disabled={busy}
                  onClick={() =>
                    void act("/api/operations/replenishment/config", cfgDraft, "Optimization settings saved.")
                  }
                  className={primaryCls + " w-full"}
                >
                  Save settings
                </button>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold">Human Forecast Override</div>
              <select
                aria-label="Override SKU"
                value={ovSku}
                onChange={(e) => setOvSku(e.target.value)}
                className={inputCls}
              >
                {data.rows.map((r) => (
                  <option key={r.sku}>{r.sku}</option>
                ))}
              </select>
              <p className="text-xs">
                Applies for up to {scenario.horizon} days or until expiry, whichever comes first.
              </p>
              <input
                type="number"
                value={ovRate}
                onChange={(e) => setOvRate(e.target.value)}
                placeholder="Override daily units"
                className={inputCls}
              />
              <input
                type="date"
                aria-label="Override expiry"
                min={data.asOf}
                value={ovExpiry}
                onChange={(e) => setOvExpiry(e.target.value)}
                className={inputCls}
              />
              <input
                value={ovReason}
                onChange={(e) => setOvReason(e.target.value)}
                placeholder="Reason (e.g. TV campaign launch)"
                className={inputCls}
              />
              {data.canConfigure && (
                <button
                  disabled={busy || !ovSku.trim() || !ovExpiry || !ovRate || ovReason.trim().length < 3}
                  onClick={() =>
                    void act(
                      "/api/operations/replenishment/overrides",
                      {
                        sku: ovSku.trim(),
                        overrideDailyRate: Number(ovRate),
                        horizonDays: scenario.horizon,
                        reason: ovReason.trim(),
                        expiresOn: ovExpiry,
                      },
                      "Human override applied.",
                    ).then((ok) => {
                      if (ok) setOvReason("");
                    })
                  }
                  className={primaryCls + " w-full"}
                >
                  Apply override
                </button>
              )}
              {data.rows
                .filter((r) => r.override)
                .map((r) => (
                  <div key={r.sku} className="space-y-2 rounded-xl border p-3 text-xs">
                    <p>
                      {r.sku} · {r.override?.overrideDailyRate}/day · {r.override?.reason}
                    </p>
                    <button
                      disabled={busy}
                      className={btnCls}
                      onClick={() =>
                        void act(
                          api + "/overrides/" + encodeURIComponent(r.sku),
                          {},
                          "Override removed.",
                          "DELETE",
                        )
                      }
                    >
                      Remove override
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}

function Order({
  p,
  email,
  finance,
  act,
  busy,
  today,
}: {
  p: Proposal;
  email: string;
  finance: boolean;
  busy: boolean;
  today: string;
  act: (path: string, body: Record<string, unknown>, message: string) => Promise<boolean>;
}) {
  const send = (path: string, body: Record<string, unknown>, msg: string) =>
    act(api + "/proposals/" + p.id + "/" + path, body, msg);
  const [note, setNote] = useState("");
  const ready = ["APPROVED", "SUPPLIER_NOTIFIED"].includes(p.status);
  const left = (p.dispatch?.dispatchedQty ?? 0) - (p.restock?.receivedQty ?? 0);
  return (
    <article className="space-y-3 rounded-2xl border bg-white p-5 text-xs text-slate-700">
      <header className="flex flex-wrap justify-between gap-2">
        <div>
          <h3 className="font-semibold text-base text-slate-950">
            {p.sku} · {p.recommendedQty} units
          </h3>
          <p>
            {p.supplier} · {p.id} {finance && " · " + fmtInr(p.estimatedSpendInr)}
          </p>
        </div>
        <span className="text-emerald-800 font-semibold">{p.status.replaceAll("_", " ")}</span>
      </header>
      <p>
        Requested by {p.requestedBy} {p.decidedBy && " · Reviewed by " + p.decidedBy + " · " + p.decisionNote}
      </p>
      {p.rationale && <p>{p.rationale}</p>}
      {p.supplierEmail && (
        <p>
          {p.supplierEmail} · {p.supplierNotificationStatus ?? "Email pending"}
        </p>
      )}
      {p.status === "PENDING_APPROVAL" && finance && p.requestedBy.toLowerCase() !== email.toLowerCase() && (
        <div className="flex flex-wrap gap-2">
          <input
            placeholder="Decision note"
            className={inputCls}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {["APPROVED", "REJECTED"].map((decision) => (
            <button
              key={decision}
              disabled={busy || note.trim().length < 2}
              className={decision === "APPROVED" ? primaryCls : btnCls}
              onClick={() => void send("decision", { decision, note }, "Decision recorded.")}
            >
              {decision === "APPROVED" ? "Approve" : "Reject"}
            </button>
          ))}
        </div>
      )}
      {p.status === "APPROVED" && finance && (
        <>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const supplierEmail = String(new FormData(e.currentTarget).get("supplierEmail"));
              if (window.confirm("Email this approved order to " + supplierEmail + "?"))
                void send("notify-supplier", { supplierEmail }, "Supplier email accepted by provider.");
            }}
          >
            <input
              type="email"
              name="supplierEmail"
              required
              readOnly={!!p.supplierEmail}
              defaultValue={p.supplierEmail}
              placeholder="Supplier email"
              className={inputCls}
            />
            <button disabled={busy} className={btnCls}>
              <Mail className="h-4 w-4" />
              Notify supplier
            </button>
          </form>
          <details>
            <summary className="cursor-pointer">Cancel unsent order</summary>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Cancellation reason"
              className={inputCls}
            />
            <button
              disabled={busy || note.trim().length < 3}
              className={btnCls}
              onClick={() => void send("cancel", { note }, "Order cancelled and budget released.")}
            >
              Confirm cancellation
            </button>
          </details>
        </>
      )}
      {ready && (
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void send("dispatch", { ...d, dispatchedQty: Number(d.dispatchedQty) }, "Dispatch recorded.");
          }}
        >
          <label>
            Carrier
            <input className={inputCls} required name="carrier" />
          </label>
          <label>
            Tracking reference
            <input className={inputCls} required name="trackingRef" />
          </label>
          <label>
            Dispatched units
            <input
              className={inputCls}
              required
              type="number"
              name="dispatchedQty"
              min={1}
              max={p.recommendedQty}
            />
          </label>
          <label>
            Expected arrival
            <input className={inputCls} required type="date" name="etaDate" min={today} />
          </label>
          <button disabled={busy} className={primaryCls}>
            <Truck className="h-4 w-4" />
            Record dispatch
          </button>
        </form>
      )}
      {p.dispatch && (
        <p>
          {p.dispatch.carrier} · {p.dispatch.trackingRef} · {p.dispatch.dispatchedQty} dispatched · due{" "}
          {p.dispatch.etaDate}
        </p>
      )}
      {p.receipts?.map((r) => (
        <p key={r.grnRef}>
          {r.grnRef} · {r.warehouse} · {r.batchNumber} · {r.receivedQty} accepted {r.shortReason}
        </p>
      ))}
      {p.restock && (
        <p className="font-semibold">
          {p.restock.receivedQty} received · {Math.abs(p.restock.varianceQty)} short of order
        </p>
      )}
      {p.status === "DISPATCHED" && (
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void send(
              "verify-restock",
              {
                ...d,
                receivedQty: Number(d.receivedQty),
                closeShort: d.closeShort === "on",
                shortReason: d.shortReason || undefined,
              },
              "Receipt posted to supply inventory.",
            );
          }}
        >
          <p className="sm:col-span-2">
            Enter accepted stock for a new batch. This posts directly to supply inventory. Do not enter it
            again in WMS.
          </p>
          <label>
            Accepted units
            <input className={inputCls} required name="receivedQty" type="number" min={1} max={left} />
          </label>
          <label>
            GRN reference
            <input className={inputCls} required name="grnRef" />
          </label>
          <label>
            Warehouse
            <input className={inputCls} required name="warehouse" />
          </label>
          <label>
            Batch number
            <input className={inputCls} required name="batchNumber" />
          </label>
          <label>
            Manufactured on
            <input className={inputCls} required type="date" name="manufacturedDate" max={today} />
          </label>
          <label>
            Batch expiry
            <input className={inputCls} required type="date" name="expiryDate" min={today} />
          </label>
          <label>
            <input type="checkbox" name="closeShort" /> Final receipt with shortage
          </label>
          <input className={inputCls} placeholder="Final shortage reason" name="shortReason" />
          <button disabled={busy} className={primaryCls}>
            Post verified receipt
          </button>
        </form>
      )}
    </article>
  );
}
