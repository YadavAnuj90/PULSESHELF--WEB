"use client";

import { useCallback, useEffect, useState } from "react";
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
  forecastMean: number;
  forecastLow: number;
  forecastHigh: number;
  confidencePct: number;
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
  eoqQty: number;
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
  eoqQty: number;
  estimatedSpendInr: number | null;
  rationale: string;
  modelUsed: string;
  status: string;
  requestedBy: string;
  decidedBy?: string;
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
  config: OptConfig;
  summary: {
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
  pinDemand: { pinCode: string; city: string; platform: string; sku: string; dailyRunRate: number; onHand: number }[];
  platformDemand: { name: string; forecast: number; need: number; assigned: number }[];
  cityDemand: { name: string; forecast: number; need: number; assigned: number }[];
  transferRecommendations: { sku: string; platform: string; city: string; darkStoreCode: string; fromWarehouse: string; batchNumber: string; recommendedDispatchQty: number }[];
  proposals: Proposal[];
  modelVersions: ModelVersion[];
};

type Tab = "forecasts" | "optimization" | "proposals" | "evaluation" | "config";

const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const btnCls = "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primaryCls = "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50";

function fmtInr(n: number | null) {
  if (n === null) return "Restricted";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

export default function DemandReplenishmentPage() {
  const { me } = useWorkspace();
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("forecasts");
  const [horizon, setHorizon] = useState("14");
  const [delay, setDelay] = useState("0");

  // Override form
  const [ovSku, setOvSku] = useState("");
  const [ovRate, setOvRate] = useState("15");
  const [ovReason, setOvReason] = useState("");
  const [ovExpiry, setOvExpiry] = useState("2027-01-31");

  // Proposal form
  const [prSku, setPrSku] = useState("");
  const [prSupplier, setPrSupplier] = useState("Primary Mill");
  const [prQty, setPrQty] = useState("100");
  const [supEmail, setSupEmail] = useState("");
  const [trackRef, setTrackRef] = useState("AWB-9001");
  const [grnRef, setGrnRef] = useState("GRN-9001");

  // Config draft
  const [cfgDraft, setCfgDraft] = useState<OptConfig | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await apiFetch<Snapshot>(`/api/operations/replenishment?horizon=${horizon}&delay=${delay}`);
      setData(snap);
      setCfgDraft(snap.config);
      if (!prSku && snap.rows[0]) setPrSku(snap.rows[0].sku);
      if (!ovSku && snap.rows[0]) setOvSku(snap.rows[0].sku);
    } catch (e) {
      setError((e as Error).message || "Failed to load forecasting & replenishment data.");
    } finally {
      setLoading(false);
    }
  }, [horizon, delay, prSku, ovSku]);

  useEffect(() => {
    void load();
  }, [load, me?.activeOrganization?.id]);

  const act = async (path: string, body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch(path, { method: "POST", body: JSON.stringify(body) });
      setNotice(okMsg);
      await load();
    } catch (e) {
      setError((e as Error).message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = async (type: "forecasts" | "proposals" | "backtest") => {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/operations/replenishment/export?type=${type}`, {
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
      <div className="space-y-5">
        <section className="rounded-2xl border border-emerald-950/60 bg-gradient-to-br from-[#061812] via-[#072219] to-[#0B1915] p-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <Brain className="h-3 w-3" /> PLAN 43 · Explainable Forecasting &amp; Auto-POs
              </div>
              <h2 className="mt-2 text-xl font-semibold">Forecast with confidence intervals, replenish within capital</h2>
              <p className="mt-1 text-xs text-slate-300">
                Evaluates Moving Average, Weekday-Seasonal, and Exponential Smoothing models against actual demand with WAPE, bias, drift detection &amp; human overrides.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => void downloadCsv("forecasts")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><Download className="h-3.5 w-3.5" /> Forecasts CSV</button>
              <button onClick={() => void downloadCsv("backtest")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><Download className="h-3.5 w-3.5" /> Backtest CSV</button>
              {data?.canConfigure && (
                <button disabled={busy} onClick={() => void act("/api/operations/replenishment/evaluate-models", {}, "Model backtest snapshot saved.")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04140e] hover:bg-emerald-400">
                  <Play className="h-3.5 w-3.5" /> Run Backtest
                </button>
              )}
              <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
            </div>
          </div>

          {data && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "SKUs modeled", value: data.summary.totalSkus, sub: `${data.summary.coldStartSkus} cold-start` },
                { label: "Drift alerts", value: data.summary.driftAlerts, sub: `${data.summary.activeOverrides} human overrides` },
                { label: "Recommended units", value: data.summary.totalRecommendedUnits.toLocaleString("en-IN"), sub: `${data.summary.totalCapitalConstrainedUnits.toLocaleString("en-IN")} within budget` },
                { label: "Capital deferred", value: data.summary.totalDeferredUnits.toLocaleString("en-IN"), sub: fmtInr(data.summary.workingCapitalBudgetInr) },
                { label: "Est. PO spend", value: fmtInr(data.summary.totalEstimatedSpendInr), sub: `Horizon ${horizon}d` },
                { label: "Pending PO approvals", value: data.summary.pendingProposals, sub: `${data.transferRecommendations.length} dispatch picks` },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <div className="text-[11px] text-slate-400">{k.label}</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">{k.value}</div>
                  <div className="text-[11px] text-emerald-300/90">{k.sub}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</div>}
        {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</div>}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex flex-wrap gap-1.5">
            {([
              ["forecasts", "Forecasts & CI"],
              ["optimization", "EOQ & capital plan"],
              ["proposals", `PO approvals (${data?.proposals.length ?? 0})`],
              ["evaluation", `AI/ML backtest (${data?.modelVersions.length ?? 0})`],
              ["config", "Settings & overrides"],
            ] as [Tab, string][]).map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{label}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label className="text-slate-500">Horizon</label>
            <select value={horizon} onChange={(e) => setHorizon(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
              <option value="7">7d</option><option value="14">14d</option><option value="30">30d</option><option value="60">60d</option>
            </select>
            <label className="text-slate-500">Lead delay</label>
            <input type="number" min="0" max="60" value={delay} onChange={(e) => setDelay(e.target.value)} className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs" />
          </div>
        </div>

        {/* === TAB 1: FORECASTS === */}
        {tab === "forecasts" && data && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">SKU / Model</th>
                    <th className="px-3 py-2 text-right">Forecast (CI Low–High)</th>
                    <th className="px-3 py-2 text-right">Confidence</th>
                    <th className="px-3 py-2 text-right">Wkday / Wkend</th>
                    <th className="px-3 py-2">Drift</th>
                    <th className="px-3 py-2">Explainability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.map((r) => (
                    <tr key={r.sku} className="hover:bg-slate-50 align-top">
                      <td className="px-3 py-2">
                        <div className="font-mono font-bold text-slate-900">{r.sku}</div>
                        <div className="text-[10px] text-slate-500">{r.modelUsed} {r.isColdStart ? "· COLD START" : ""}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        <div className="font-bold text-slate-900">{r.forecastMean}u</div>
                        <div className="text-[10px] text-slate-500">[{r.forecastLow} – {r.forecastHigh}]</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">{r.confidencePct}%</td>
                      <td className="px-3 py-2 text-right font-mono text-[11px]">{r.weekdayAvg ?? "—"} / {r.weekendAvg ?? "—"}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.driftStatus === "DRIFT_UP" || r.driftStatus === "DRIFT_DOWN" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{r.driftStatus}</span>
                      </td>
                      <td className="px-3 py-2 text-[11px] text-slate-600 max-w-xs">{r.explainability.join(" · ")}</td>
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
                    <div key={p.name} className="flex justify-between"><span>{p.name}</span><span>{p.forecast}u (need {p.need})</span></div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">City Demand</h3>
                <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                  {data.cityDemand.map((c) => (
                    <div key={c.name} className="flex justify-between"><span>{c.name}</span><span>{c.forecast}u (need {c.need})</span></div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">PIN-Code Demand ({data.pinDemand.length})</h3>
                <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto font-mono text-[11px]">
                  {data.pinDemand.slice(0, 20).map((p) => (
                    <div key={`${p.pinCode}|${p.platform}|${p.sku}`} className="flex justify-between"><span>{p.pinCode} · {p.platform}</span><span>{p.dailyRunRate}/d</span></div>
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
                    <th className="px-3 py-2 text-right">Est. Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                  {data.rows.map((r) => (
                    <tr key={r.sku}>
                      <td className="px-3 py-2 font-bold text-slate-900">{r.sku}</td>
                      <td className="px-3 py-2 text-right">{r.safetyStock ?? "—"}</td>
                      <td className="px-3 py-2 text-right">{r.reorderPoint ?? "—"}</td>
                      <td className="px-3 py-2 text-right font-semibold text-emerald-700">{r.eoqQty}</td>
                      <td className="px-3 py-2 text-right">{r.moq} / {r.pack}</td>
                      <td className="px-3 py-2 text-right font-bold">{r.recommendedQty}</td>
                      <td className="px-3 py-2 text-right">{r.capitalConstrainedQty}{r.capitalDeferredQty > 0 && <span className="ml-1 text-rose-600">(-{r.capitalDeferredQty})</span>}</td>
                      <td className="px-3 py-2 text-right">{fmtInr(r.estimatedSpendInr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="mb-2 text-xs font-bold text-slate-900">Warehouse → Dark-Store Transfer Recommendations ({data.transferRecommendations.length})</h3>
              <div className="space-y-1.5 font-mono text-[11px]">
                {data.transferRecommendations.slice(0, 20).map((t, idx) => (
                  <div key={idx} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                    <span>{t.fromWarehouse} ({t.batchNumber}) → {t.platform} {t.city} {t.darkStoreCode}</span>
                    <span className="font-bold text-emerald-700">{t.sku} · {t.recommendedDispatchQty}u</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 3: APPROVAL-BASED PROPOSALS === */}
        {tab === "proposals" && data && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4">
              <div className="flex items-center gap-1.5 text-xs font-bold"><Plus className="h-4 w-4 text-emerald-600" /> Create Replenishment PO Proposal</div>
              <input value={prSku} onChange={(e) => setPrSku(e.target.value)} placeholder="SKU" className={inputCls} />
              <input value={prSupplier} onChange={(e) => setPrSupplier(e.target.value)} placeholder="Supplier name" className={inputCls} />
              <input type="number" value={prQty} onChange={(e) => setPrQty(e.target.value)} placeholder="Recommended qty" className={inputCls} />
              <input value={supEmail} onChange={(e) => setSupEmail(e.target.value)} placeholder="Supplier email (optional)" className={inputCls} />
              <button disabled={busy || !prSku.trim()} onClick={() => void act("/api/operations/replenishment/proposals", { sku: prSku.trim(), supplier: prSupplier.trim(), recommendedQty: Number(prQty), ...(supEmail.trim() ? { supplierEmail: supEmail.trim() } : {}) }, "Proposal submitted for Maker-Checker approval.")} className={primaryCls + " w-full"}>Submit PO Proposal</button>
              <button onClick={() => void downloadCsv("proposals")} className={btnCls + " w-full"}><Download className="h-3.5 w-3.5" /> Export Proposals CSV</button>
            </div>
            <div className="space-y-3 lg:col-span-8">
              {data.proposals.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900">{p.id} · {p.sku} × {p.recommendedQty}u ({p.supplier})</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{p.status}</span>
                  </div>
                  <div className="text-[11px] text-slate-600">{p.rationale} · Est. {fmtInr(p.estimatedSpendInr)}</div>
                  <div className="flex flex-wrap gap-2">
                    {p.status === "PENDING_APPROVAL" && data.canConfigure && (
                      <>
                        <button onClick={() => void act(`/api/operations/replenishment/proposals/${p.id}/decision`, { decision: "APPROVED", note: "Approved replenishment PO" }, "Proposal approved.")} className={primaryCls}>Approve</button>
                        <button onClick={() => void act(`/api/operations/replenishment/proposals/${p.id}/decision`, { decision: "REJECTED", note: "Rejected replenishment PO" }, "Proposal rejected.")} className={btnCls}>Reject</button>
                      </>
                    )}
                    {p.status === "APPROVED" && data.canConfigure && (
                      <button onClick={() => void act(`/api/operations/replenishment/proposals/${p.id}/notify-supplier`, { supplierEmail: supEmail || "supplier@vendor.in" }, "Supplier notified.")} className={btnCls}><Mail className="h-3.5 w-3.5" /> Notify supplier</button>
                    )}
                    {(p.status === "APPROVED" || p.status === "SUPPLIER_NOTIFIED") && (
                      <button onClick={() => void act(`/api/operations/replenishment/proposals/${p.id}/dispatch`, { carrier: "Delhivery", trackingRef: trackRef, dispatchedQty: p.recommendedQty, etaDate: "2027-01-10" }, "Dispatch recorded.")} className={btnCls}><Truck className="h-3.5 w-3.5" /> Record dispatch</button>
                    )}
                    {p.status === "DISPATCHED" && (
                      <button onClick={() => void act(`/api/operations/replenishment/proposals/${p.id}/verify-restock`, { receivedQty: p.recommendedQty, grnRef, batchNumber: "B-VERIFY" }, "Restock verified.")} className={primaryCls}><CheckCircle2 className="h-3.5 w-3.5" /> Verify restock</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 4: AI/ML BACKTEST & VERSION HISTORY === */}
        {tab === "evaluation" && data && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Activity className="h-4 w-4 text-emerald-600" /> Model Accuracy Comparison (WAPE, Bias, MAE, RMSE)</div>
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr><th className="px-2 py-1.5">SKU</th><th className="px-2 py-1.5">Model</th><th className="px-2 py-1.5 text-right">Days</th><th className="px-2 py-1.5 text-right">WAPE %</th><th className="px-2 py-1.5 text-right">Bias %</th><th className="px-2 py-1.5 text-right">MAE</th><th className="px-2 py-1.5 text-right">RMSE</th></tr>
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
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="h-4 w-4 text-emerald-600" /> Model Version History</div>
              <div className="space-y-1.5 font-mono text-[11px]">
                {data.modelVersions.length === 0 ? <p className="text-slate-500">Click <strong>Run Backtest</strong> to persist your first version snapshot.</p> : data.modelVersions.map((v) => (
                  <div key={v.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                    <span><strong>{v.version}</strong> · {v.sku} · {v.selectedModel}</span>
                    <span>WAPE: {v.wapePct ?? "—"}% · Bias: {v.biasPct ?? "—"}% · {v.driftStatus}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 5: CONFIG & HUMAN OVERRIDES === */}
        {tab === "config" && data && cfgDraft && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-1.5 text-sm font-semibold"><SlidersHorizontal className="h-4 w-4 text-emerald-600" /> Optimization &amp; Working Capital Settings</div>
              <label className="block text-xs">Ordering cost per PO (₹)<input type="number" value={cfgDraft.orderingCostInr} onChange={(e) => setCfgDraft({ ...cfgDraft, orderingCostInr: Number(e.target.value) })} className={inputCls + " mt-1"} /></label>
              <label className="block text-xs">Annual carrying rate (%)<input type="number" value={cfgDraft.carryingRatePct} onChange={(e) => setCfgDraft({ ...cfgDraft, carryingRatePct: Number(e.target.value) })} className={inputCls + " mt-1"} /></label>
              <label className="block text-xs">Working capital budget (₹)<input type="number" value={cfgDraft.workingCapitalBudgetInr} onChange={(e) => setCfgDraft({ ...cfgDraft, workingCapitalBudgetInr: Number(e.target.value) })} className={inputCls + " mt-1"} /></label>
              <label className="block text-xs">Service-level Z factor (1.65 = 95%)<input type="number" step="0.05" value={cfgDraft.serviceLevelZ} onChange={(e) => setCfgDraft({ ...cfgDraft, serviceLevelZ: Number(e.target.value) })} className={inputCls + " mt-1"} /></label>
              {data.canConfigure && (
                <button disabled={busy} onClick={() => void act("/api/operations/replenishment/config", cfgDraft, "Optimization settings saved.")} className={primaryCls + " w-full"}>Save settings</button>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold">Human Forecast Override</div>
              <input value={ovSku} onChange={(e) => setOvSku(e.target.value)} placeholder="SKU" className={inputCls} />
              <input type="number" value={ovRate} onChange={(e) => setOvRate(e.target.value)} placeholder="Override daily units" className={inputCls} />
              <input type="date" value={ovExpiry} onChange={(e) => setOvExpiry(e.target.value)} className={inputCls} />
              <input value={ovReason} onChange={(e) => setOvReason(e.target.value)} placeholder="Reason (e.g. TV campaign launch)" className={inputCls} />
              {data.canConfigure && (
                <button disabled={busy || !ovSku.trim() || ovReason.trim().length < 3} onClick={() => void act("/api/operations/replenishment/overrides", { sku: ovSku.trim(), overrideDailyRate: Number(ovRate), horizonDays: Number(horizon), reason: ovReason.trim(), expiresOn: ovExpiry }, "Human override applied.").then(() => setOvReason(""))} className={primaryCls + " w-full"}>Apply override</button>
              )}
            </div>
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
