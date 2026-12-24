"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Filter,
  Percent,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  TrendingDown,
  Upload,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";

interface PricingSignalAlert {
  id: string;
  signalType: "COMPETITOR_UNDERCUT" | "DEEP_PLATFORM_DISCOUNT" | "CITY_PRICE_DISPERSION";
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  platform: string;
  city: string;
  secondaryCity?: string;
  pinCode: string;
  ownSkuCode: string;
  ownProductTitle: string;
  ownSellingPricePaisa: number;
  ownMrpPaisa: number;
  ownDiscountPct: number;
  ownEffectivePer100Paisa: number;
  competitorBrand?: string;
  competitorSkuCode?: string;
  competitorProductTitle?: string;
  competitorSellingPricePaisa?: number;
  competitorEffectivePer100Paisa?: number;
  competitorPromoTag?: string;
  deltaPaisa: number;
  deltaPct: number;
  headline: string;
  observedAt: string;
}

interface PriceParityRow {
  platform: string;
  city: string;
  pinCode: string;
  ownSkuCode: string;
  ownProductTitle: string;
  packLabel: string;
  ownMrpPaisa: number;
  ownSellingPricePaisa: number;
  ownDiscountPaisa: number;
  ownDiscountPct: number;
  ownEffectivePer100Paisa: number;
  ownPromoTag: string;
  lowestCompetitorBrand: string | null;
  lowestCompetitorPricePaisa: number | null;
  lowestCompetitorPer100Paisa: number | null;
  lowestCompetitorPromoTag: string;
  priceGapPaisa: number | null;
  unitParityGapPct: number | null;
  undercutFlagged: boolean;
  observedAt: string;
}

interface DiscountPoint {
  date: string;
  ownAvgDiscountPct: number;
  competitorAvgDiscountPct: number;
}

interface PricingDashboardResponse {
  ok: true;
  ownBrandName: string;
  summary: {
    monitoredCellsCount: number;
    competitorObservationsCount: number;
    undercutAlertsCount: number;
    deepDiscountAlertsCount: number;
    cityDispersionAlertsCount: number;
    avgOwnDiscountPct: number;
    avgCompetitorDiscountPct: number;
  };
  thresholds: {
    undercutThresholdPct: number;
    maxAuthorizedDiscountPct: number;
    dispersionThresholdPct: number;
  };
  signals: PricingSignalAlert[];
  parityMatrix: PriceParityRow[];
  discountTimeline: DiscountPoint[];
  availableFilters: {
    platforms: string[];
    cities: string[];
    skus: string[];
  };
}

function inr(paisaVal: number | null | undefined): string {
  if (paisaVal == null) return "—";
  return (
    "₹" +
    (paisaVal / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

function DiscountTimelineChart({ points }: { points: DiscountPoint[] }) {
  if (points.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500">
        Upload pricing observations to plot the Discount % timeline.
      </div>
    );
  }
  const w = 640;
  const h = 180;
  const padL = 38;
  const padR = 18;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxPct = Math.max(
    30,
    ...points.map((p) => Math.max(p.ownAvgDiscountPct, p.competitorAvgDiscountPct) + 5),
  );

  const xAt = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const yAt = (pct: number) =>
    padT + innerH - (Math.min(maxPct, Math.max(0, pct)) / maxPct) * innerH;
  const pathFor = (key: "ownAvgDiscountPct" | "competitorAvgDiscountPct") =>
    points
      .map((p, idx) => `${idx === 0 ? "M" : "L"}${xAt(idx).toFixed(1)},${yAt(p[key]).toFixed(1)}`)
      .join(" ");

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Own Brand Avg Discount %
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Competitor Avg Discount %
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">Discount off MRP (%)</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-48 w-full overflow-visible">
        {[0, 10, 20, 30].map((pct) => {
          if (pct > maxPct) return null;
          const y = yAt(pct);
          return (
            <g key={pct}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {pct}%
              </text>
            </g>
          );
        })}
        {points.length > 1 && (
          <>
            <path d={pathFor("ownAvgDiscountPct")} fill="none" stroke="#059669" strokeWidth={2.5} />
            <path
              d={pathFor("competitorAvgDiscountPct")}
              fill="none"
              stroke="#e11d48"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
          </>
        )}
        {points.map((p, idx) => (
          <g key={p.date}>
            <circle
              cx={xAt(idx)}
              cy={yAt(p.ownAvgDiscountPct)}
              r={3.5}
              fill="#059669"
              stroke="#fff"
              strokeWidth={1.5}
            />
            <circle
              cx={xAt(idx)}
              cy={yAt(p.competitorAvgDiscountPct)}
              r={3.5}
              fill="#e11d48"
              stroke="#fff"
              strokeWidth={1.5}
            />
            <text
              x={xAt(idx)}
              y={h - 8}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px]"
            >
              {p.date.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function CompetitorPricingPage() {
  const { me } = useWorkspace();
  const [data, setData] = useState<PricingDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [platform, setPlatform] = useState("");
  const [city, setCity] = useState("");
  const [sku, setSku] = useState("");
  const [undercutPct, setUndercutPct] = useState("8");
  const [maxDiscountPct, setMaxDiscountPct] = useState("20");

  const fileRef = useRef<HTMLInputElement>(null);
  const role = me?.rbac?.effectiveRole ?? me?.user.role;
  const canMutate =
    !!role && ["founder", "ca", "ops"].includes(role) && me?.billing?.writable !== false;
  const sandbox = me?.activeOrganization.workspaceMode === "SANDBOX";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (platform) qs.set("platform", platform);
      if (city) qs.set("city", city);
      if (sku) qs.set("sku", sku);
      if (undercutPct) qs.set("undercutPct", undercutPct);
      if (maxDiscountPct) qs.set("maxDiscountPct", maxDiscountPct);
      const res = await apiFetch<PricingDashboardResponse>(`/api/growth/pricing?${qs.toString()}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Competitor Pricing Monitor.");
    } finally {
      setLoading(false);
    }
  }, [platform, city, sku, undercutPct, maxDiscountPct]);

  useEffect(() => {
    void load();
  }, [load]);

  async function seedDemo() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch<{
        insertedPriceCount: number;
        skippedDuplicatePriceCount: number;
      }>("/api/growth/ingest/demo-seed", {
        method: "POST",
        body: JSON.stringify({ niche: "all" }),
      });
      setNotice(
        `Loaded multi-city pricing feed: +${res.insertedPriceCount} integer-paise price observations (${res.skippedDuplicatePriceCount} duplicates skipped).`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo sync failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(file: File) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.append("file", file);
      const token = getStoredToken();
      const resp = await fetch("/api/growth/ingest/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
        signal: AbortSignal.timeout(45000),
        body: form,
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || json.message || "Upload failed");
      setNotice(`Imported ${file.name}: +${json.insertedPriceCount} price observations.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function downloadExport() {
    try {
      const qs = new URLSearchParams({ type: "pricing" });
      if (platform) qs.set("platform", platform);
      if (city) qs.set("city", city);
      if (sku) qs.set("sku", sku);
      const token = getStoredToken();
      const resp = await fetch(`/api/growth/export?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
        signal: AbortSignal.timeout(45000),
      });
      if (!resp.ok) throw new Error("Export failed");
      const csv = await resp.text();
      triggerCsvDownload("PulseShelf_Competitor_Price_Parity.csv", csv);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    }
  }

  return (
    <WorkspacePageFrame
      title="Competitor Price & Discount Monitor"
      subtitle="Monitor MRP, selling price, unit-parity per 100g/ml, promo tags, competitor undercuts, and city-level price dispersion."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/growth/search-rank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-800"
          >
            <Search size={13} /> Share of Shelf &amp; Rank <ArrowRight size={12} />
          </Link>
          {role !== "agency" && !sandbox && (
            <Link
              href="/availability"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-800"
            >
              PIN Availability
            </Link>
          )}
        </div>
      }
    >
      <div className="min-w-0 space-y-5 pb-10">
        {/* Obsidian Executive KPI Banner */}
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#071310] via-[#0B1F19] to-[#0E2921] p-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Tag size={11} /> Competitor pricing
              </span>
              <h2 className="mt-1.5 text-lg font-bold tracking-tight">
                Compare prices and discounts by city
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canMutate && (
                <>
                  {sandbox && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={seedDemo}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                      >
                        <Sparkles size={13} /> Load Sandbox Feed
                      </button>
                    </>
                  )}
                  <a
                    className="text-xs font-medium text-emerald-200 underline"
                    download
                    href="/shelf-report-template.csv"
                  >
                    CSV template
                  </a>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <Upload size={13} /> Upload CSV/XLSX
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={downloadExport}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download size={13} /> CSV
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              [
                "Monitored Cells",
                String(data?.summary.monitoredCellsCount ?? 0),
                `${data?.summary.competitorObservationsCount ?? 0} competitor quotes`,
              ],
              [
                "Competitor Undercuts",
                String(data?.summary.undercutAlertsCount ?? 0),
                `Threshold ≥ ${undercutPct}% cheaper`,
              ],
              [
                "Deep Platform Discounts",
                String(data?.summary.deepDiscountAlertsCount ?? 0),
                `Above ${maxDiscountPct}% authorized cap`,
              ],
              [
                "City Price Dispersion",
                String(data?.summary.cityDispersionAlertsCount ?? 0),
                "Cross-metro price spread",
              ],
              [
                "Own Avg Discount",
                `${(data?.summary.avgOwnDiscountPct ?? 0).toFixed(1)}%`,
                "Off MRP across hubs",
              ],
              [
                "Competitor Avg Discount",
                `${(data?.summary.avgCompetitorDiscountPct ?? 0).toFixed(1)}%`,
                "Tracked rival markdowns",
              ],
            ].map(([label, val, sub]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[11px] font-medium text-emerald-200/80">{label}</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">{val}</p>
                <p className="mt-0.5 text-[10px] text-slate-300">{sub}</p>
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
          >
            {notice}
          </div>
        )}

        {/* Filter & Threshold Controls */}
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter size={13} /> Filters:
          </span>
          <select
            aria-label="Platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="">All Platforms</option>
            {["Blinkit", "Zepto", "Instamart", "BigBasket", "Minutes"].map((p) => (
              <option key={p} value={p}>
                {p === "Minutes" ? "Flipkart Minutes" : p === "Instamart" ? "Swiggy Instamart" : p}
              </option>
            ))}
          </select>
          <select
            aria-label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="">All Cities</option>
            {(data?.availableFilters.cities ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Own SKU"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="">All Hero SKUs</option>
            {(data?.availableFilters.skus ?? []).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
            <span className="text-slate-500">Undercut &ge;</span>
            <select
              aria-label="Undercut threshold"
              value={undercutPct}
              onChange={(e) => setUndercutPct(e.target.value)}
              className="bg-transparent font-mono font-bold text-slate-800"
            >
              {["5", "8", "10", "15", "20"].map((v) => (
                <option key={v} value={v}>
                  {v}%
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
            <span className="text-slate-500">Discount cap</span>
            <select
              aria-label="Max authorized discount"
              value={maxDiscountPct}
              onChange={(e) => setMaxDiscountPct(e.target.value)}
              className="bg-transparent font-mono font-bold text-slate-800"
            >
              {["15", "20", "25", "30"].map((v) => (
                <option key={v} value={v}>
                  {v}%
                </option>
              ))}
            </select>
          </div>

          {(platform || city || sku) && (
            <button
              type="button"
              onClick={() => {
                setPlatform("");
                setCity("");
                setSku("");
              }}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </section>

        {/* Actionable Undercut, Deep Discount & Dispersion Alert Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <ShieldAlert size={15} className="text-rose-600" /> Actionable Undercut &amp; Pricing
              Anomaly Alerts
            </h3>
            <span className="font-mono text-xs text-slate-500">
              {data?.signals.length ?? 0} signals detected
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(data?.signals ?? []).slice(0, 9).map((sig) => (
              <div
                key={sig.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-emerald-300"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        sig.signalType === "COMPETITOR_UNDERCUT"
                          ? "bg-rose-50 text-rose-700"
                          : sig.signalType === "DEEP_PLATFORM_DISCOUNT"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {sig.signalType.replace(/_/g, " ")}
                    </span>
                    {sig.competitorPromoTag && (
                      <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        {sig.competitorPromoTag}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold leading-snug text-slate-900">{sig.headline}</p>
                  <div className="rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700">
                    <div className="flex justify-between">
                      <span>Your {sig.ownSkuCode}:</span>
                      <strong>
                        {inr(sig.ownSellingPricePaisa)} ({inr(sig.ownEffectivePer100Paisa)}/100u)
                      </strong>
                    </div>
                    {sig.competitorBrand && (
                      <div className="mt-1 flex justify-between text-rose-700">
                        <span>{sig.competitorBrand}:</span>
                        <strong>
                          {inr(sig.competitorSellingPricePaisa)} (
                          {inr(sig.competitorEffectivePer100Paisa)}/100u)
                        </strong>
                      </div>
                    )}
                    <div className="mt-1 flex justify-between border-t border-slate-200/80 pt-1 text-slate-600">
                      <span>Spread / Gap:</span>
                      <strong>
                        {inr(sig.deltaPaisa)} ({sig.deltaPct.toFixed(1)}%)
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPlatform(sig.platform);
                      setCity(sig.city);
                      setSku(sig.ownSkuCode);
                    }}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Inspect {sig.platform} · {sig.city} →
                  </button>
                  <Link
                    href="/growth/search-rank"
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  >
                    Check Shelf Rank
                  </Link>
                </div>
              </div>
            ))}
          </div>
          {(data?.signals.length ?? 0) === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              No competitor undercut or unauthorized markdown alerts in this selection. Click{" "}
              <strong>Upload CSV/XLSX</strong> to compare matched products.
            </div>
          )}
        </section>

        {/* Discount % Timeline */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Percent size={15} className="text-emerald-700" /> Discount % Timeline (Own Brand vs.
              Tracked Competitors)
            </h3>
            <p className="text-xs text-slate-500">
              Tracks promotional markdown intensity over time across monitored quick-commerce dark
              stores
            </p>
          </div>
          <DiscountTimelineChart points={data?.discountTimeline ?? []} />
        </section>

        {/* City-by-City Price Parity Matrix */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <TrendingDown size={15} className="text-emerald-700" /> City-by-City Price &amp;
                Per-100g/ml Unit Parity Matrix
              </h3>
              <p className="text-xs text-slate-500">
                All amounts computed in integer paise with normalized per-100g/ml unit-parity
                comparison
              </p>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Platform · City</th>
                  <th className="px-3 py-2.5">Own SKU (Pack)</th>
                  <th className="px-3 py-2.5 text-right">MRP</th>
                  <th className="px-3 py-2.5 text-right">Selling Price</th>
                  <th className="px-3 py-2.5 text-right">Disc %</th>
                  <th className="px-3 py-2.5 text-right">Own / 100u</th>
                  <th className="px-3 py-2.5">Lowest Rival</th>
                  <th className="px-3 py-2.5 text-right">Rival Price (/100u)</th>
                  <th className="px-3 py-2.5">Promo Tag</th>
                  <th className="py-2.5 pl-3 text-right">Parity Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.parityMatrix ?? []).map((r) => (
                  <tr key={`${r.platform}-${r.city}-${r.ownSkuCode}`} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold text-slate-900">{r.platform}</span> · {r.city}{" "}
                      <span className="font-mono text-[10px] text-slate-400">{r.pinCode}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono font-semibold text-slate-900">{r.ownSkuCode}</span>{" "}
                      <span className="text-[11px] text-slate-500">({r.packLabel})</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {inr(r.ownMrpPaisa)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900">
                      {inr(r.ownSellingPricePaisa)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {r.ownDiscountPct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-800">
                      {inr(r.ownEffectivePer100Paisa)}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {r.lowestCompetitorBrand ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {r.lowestCompetitorPricePaisa !== null
                        ? `${inr(r.lowestCompetitorPricePaisa)} (${inr(r.lowestCompetitorPer100Paisa)})`
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.lowestCompetitorPromoTag || r.ownPromoTag ? (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {r.lowestCompetitorPromoTag || r.ownPromoTag}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {r.undercutFlagged ? (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                          UNDERCUT{" "}
                          {r.unitParityGapPct !== null ? `${r.unitParityGapPct.toFixed(1)}%` : ""}
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                          COMPETITIVE
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {(data?.parityMatrix.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-slate-500">
                      No pricing observations loaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </WorkspacePageFrame>
  );
}
