"use client";

import PriceLab, { type PriceAnalysis, type Market } from "./PriceLab";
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
import { Select, StatusPill } from "@/components/ui-v2";
import { apiFetch, getStoredToken } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";

interface PricingSignalAlert {
  id: string;
  signalType:
    | "COMPETITOR_UNDERCUT"
    | "DEEP_PLATFORM_DISCOUNT"
    | "CITY_PRICE_DISPERSION"
    | "PLATFORM_SPREAD"
    | "PIN_SPREAD"
    | "COMPETITOR_PRICE_CUT";
  unit: string;
  equivalentGap?: number;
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

interface PriceParityRow extends Market {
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
  ownAvgDiscountPct: number | null;
  competitorAvgDiscountPct: number | null;
}

interface PricingDashboardResponse extends PriceAnalysis {
  ok: true;
  ownBrandName: string;
  summary: {
    monitoredCellsCount: number;
    competitorObservationsCount: number;
    undercutAlertsCount: number;
    deepDiscountAlertsCount: number;
    cityDispersionAlertsCount: number;
    avgOwnDiscountPct: number | null;
    avgCompetitorDiscountPct: number | null;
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
    pins: string[];
    brands: string[];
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
    ...points.map((p) => Math.max(p.ownAvgDiscountPct ?? 0, p.competitorAvgDiscountPct ?? 0) + 5),
  );

  const xAt = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const yAt = (pct: number) =>
    padT + innerH - (Math.min(maxPct, Math.max(0, pct)) / maxPct) * innerH;
  const pathFor = (key: "ownAvgDiscountPct" | "competitorAvgDiscountPct") =>
    points
      .map((p, i) =>
        p[key] === null
          ? ""
          : (i === 0 || points[i - 1][key] === null ? "M" : "L") + xAt(i) + "," + yAt(p[key]),
      )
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
            {p.ownAvgDiscountPct !== null && (
              <circle
                cx={xAt(idx)}
                cy={yAt(p.ownAvgDiscountPct)}
                r={3.5}
                fill="#059669"
                stroke="#fff"
                strokeWidth={1.5}
              />
            )}
            {p.competitorAvgDiscountPct !== null && (
              <circle
                cx={xAt(idx)}
                cy={yAt(p.competitorAvgDiscountPct)}
                r={3.5}
                fill="#e11d48"
                stroke="#fff"
                strokeWidth={1.5}
              />
            )}
            {idx % Math.ceil(points.length / 9) === 0 && (
              <text
                x={xAt(idx)}
                y={h - 8}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {p.date.slice(5)}
              </text>
            )}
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
  const [pin, setPin] = useState("");
  const [brand, setBrand] = useState("");
  const [dispersionPct, setDispersionPct] = useState("5");
  const [alertLimit, expand] = useState(9);
  const sequence = useRef(0);
  const [sku, setSku] = useState("");
  const [undercutPct, setUndercutPct] = useState("8");
  const [maxDiscountPct, setMaxDiscountPct] = useState("20");

  const fileRef = useRef<HTMLInputElement>(null);
  const role = me?.rbac?.effectiveRole ?? me?.user.role;
  const canMutate =
    !!role && ["founder", "ca", "ops"].includes(role) && me?.billing?.writable !== false;
  const sandbox = me?.activeOrganization.workspaceMode === "SANDBOX";

  const query = useCallback(() => {
    const qs = new URLSearchParams({ undercutPct, maxDiscountPct, dispersionPct });
    if (platform) qs.set("platform", platform);
    if (city) qs.set("city", city);
    if (sku) qs.set("sku", sku);
    if (pin) qs.set("pin", pin);
    if (brand) qs.set("brand", brand);
    return qs;
  }, [platform, city, sku, pin, brand, undercutPct, maxDiscountPct, dispersionPct]);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const qs = query();
      const res = await apiFetch<PricingDashboardResponse>(`/api/growth/pricing?${qs.toString()}`);
      if (sequence.current === request) setData(res);
    } catch (e) {
      if (sequence.current !== request) return;
      setData(null);
      setError(e instanceof Error ? e.message : "Failed to load Competitor Pricing Monitor.");
    } finally {
      if (sequence.current === request) setLoading(false);
    }
  }, [query, me?.activeOrganization.id, sandbox]);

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
      const qs = query();
      qs.set("type", "pricing");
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
        {/* Pantone Executive KPI Strip */}
        <section className="ui-surface-1 overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
            style={{ borderColor: "var(--ui-rule)" }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label="Competitor pricing" tone="brand" />
              <span className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                Compare prices, unit parity, and discounts by city
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canMutate && (
                <>
                  {sandbox && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={seedDemo}
                      className="ui-btn-primary px-3 text-[12px]"
                      style={{ minHeight: "32px" }}
                    >
                      <Sparkles size={13} /> Load sandbox feed
                    </button>
                  )}
                  <a
                    className="ui-btn-secondary px-2.5 text-[12px]"
                    style={{ minHeight: "32px" }}
                    download
                    href="/shelf-report-template.csv"
                  >
                    Template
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
                    className="ui-btn-primary px-3 text-[12px]"
                    style={{ minHeight: "32px" }}
                  >
                    <Upload size={13} /> Upload CSV/XLSX
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={downloadExport}
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "32px" }}
              >
                <Download size={13} /> CSV
              </button>
            </div>
          </div>

          <div
            className="grid grid-cols-2 divide-y sm:grid-cols-3 sm:divide-y-0 sm:divide-x xl:grid-cols-6"
            style={{ borderColor: "var(--ui-rule)" }}
          >
            {[
              [
                "Monitored Cells",
                String(data?.summary.monitoredCellsCount ?? 0),
                `${data?.summary.competitorObservationsCount ?? 0} competitor quote${data?.summary.competitorObservationsCount === 1 ? "" : "s"}`,
              ],
              [
                "Competitor Undercuts",
                String(data?.summary.undercutAlertsCount ?? 0),
                `Threshold ≥ ${undercutPct}% cheaper`,
              ],
              [
                "Price floor breaches",
                String(data?.summary.deepDiscountAlertsCount ?? 0),
                `Default cap ${maxDiscountPct}%`,
              ],
              [
                "City Price Dispersion",
                String(data?.summary.cityDispersionAlertsCount ?? 0),
                "Cross-metro price spread",
              ],
              [
                "Own Avg Discount",
                data?.summary.avgOwnDiscountPct == null
                  ? "—"
                  : data.summary.avgOwnDiscountPct.toFixed(1) + "%",
                "Current PIN quotes",
              ],
              [
                "Competitor Avg Discount",
                data?.summary.avgCompetitorDiscountPct == null
                  ? "—"
                  : data.summary.avgCompetitorDiscountPct.toFixed(1) + "%",
                "Tracked rival markdowns",
              ],
            ].map(([label, val, sub]) => (
              <div key={label} className="px-4 py-3.5" style={{ borderColor: "var(--ui-rule)" }}>
                <p className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  {label}
                </p>
                <p
                  className="ui-font-mono mt-1 text-[20px] font-semibold tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {val}
                </p>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                  {sub}
                </p>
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

        {/* Premium Filter & Threshold Controls */}
        <section className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-[12px] font-medium"
            style={{ color: "var(--ui-text-muted)" }}
          >
            <Filter size={13} /> Filters
          </span>
          <Select
            ariaLabel="Platform"
            size="sm"
            allowClear
            value={platform}
            onChange={setPlatform}
            placeholder="All Platforms"
            className="w-40"
            options={[
              { value: "", label: "All Platforms" },
              { value: "Blinkit", label: "Blinkit" },
              { value: "Zepto", label: "Zepto" },
              { value: "Instamart", label: "Swiggy Instamart" },
              { value: "BigBasket", label: "BigBasket" },
              { value: "Minutes", label: "Flipkart Minutes" },
            ]}
          />
          <Select
            ariaLabel="City"
            size="sm"
            allowClear
            value={city}
            onChange={setCity}
            placeholder="All Cities"
            className="w-36"
            options={[
              { value: "", label: "All Cities" },
              ...(data?.availableFilters.cities ?? []).map((c) => ({ value: c, label: c })),
            ]}
          />
          <Select
            ariaLabel="Own SKU"
            size="sm"
            allowClear
            value={sku}
            onChange={setSku}
            placeholder="All Hero SKUs"
            className="w-44"
            options={[
              { value: "", label: "All Hero SKUs" },
              ...(data?.availableFilters.skus ?? []).map((s) => ({ value: s, label: s })),
            ]}
          />

          <Select
            ariaLabel="Undercut threshold"
            size="sm"
            value={undercutPct}
            onChange={setUndercutPct}
            className="w-36"
            options={["5", "8", "10", "15", "20"].map((v) => ({
              value: v,
              label: `Undercut ≥ ${v}%`,
            }))}
          />

          <Select
            ariaLabel="Max authorized discount"
            size="sm"
            value={maxDiscountPct}
            onChange={setMaxDiscountPct}
            className="w-44"
            options={["15", "20", "25", "30"].map((v) => ({
              value: v,
              label: `Discount cap ${v}%`,
            }))}
          />

          <Select
            ariaLabel="Filter PIN"
            size="sm"
            className="w-32"
            value={pin}
            onChange={setPin}
            options={[
              { value: "", label: "All PINs" },
              ...(data?.availableFilters.pins ?? []).map((v) => ({ value: v, label: v })),
            ]}
          />
          <Select
            ariaLabel="Filter rival"
            size="sm"
            className="w-40"
            value={brand}
            onChange={setBrand}
            options={[
              { value: "", label: "All rivals" },
              ...(data?.availableFilters.brands ?? []).map((v) => ({ value: v, label: v })),
            ]}
          />
          <Select
            ariaLabel="Spread threshold"
            size="sm"
            className="w-36"
            value={dispersionPct}
            onChange={setDispersionPct}
            options={["3", "5", "8", "10", "15", "20"].map((v) => ({
              value: v,
              label: "Spread ≥ " + v + "%",
            }))}
          />
          {(platform ||
            city ||
            sku ||
            brand ||
            pin ||
            undercutPct !== "8" ||
            dispersionPct !== "5" ||
            maxDiscountPct !== "20") && (
            <button
              type="button"
              onClick={() => {
                setPlatform("");
                setCity("");
                setSku("");
                setBrand("");
                setPin("");
                setUndercutPct("8");
                setDispersionPct("5");
                setMaxDiscountPct("20");
              }}
              className="rounded-lg px-2.5 py-1.5 text-[12px] font-semibold"
              style={{ color: "var(--ui-brand-text)" }}
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="ui-btn-secondary ml-auto px-3 text-[12px]"
            style={{ minHeight: "32px" }}
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </section>

        {data && (
          <PriceLab data={data} canWrite={canMutate} reload={load} loading={loading || busy} />
        )}
        {/* Actionable Undercut, Deep Discount & Dispersion Alert Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <ShieldAlert size={15} className="text-rose-600" /> Actionable Undercut &amp; Pricing
              Anomaly Alerts
            </h3>
            <span className="font-mono text-xs text-slate-500">
              {data?.signals.length ?? 0} {data?.signals.length === 1 ? "signal" : "signals"}{" "}
              detected
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(data?.signals ?? []).slice(0, alertLimit).map((sig) => (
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
                      {sig.signalType === "DEEP_PLATFORM_DISCOUNT"
                        ? "BELOW FLOOR"
                        : sig.signalType.replace(/_/g, " ")}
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
                        {inr(sig.ownSellingPricePaisa)} ({inr(sig.ownEffectivePer100Paisa)}/
                        {sig.unit})
                      </strong>
                    </div>
                    {sig.competitorBrand && (
                      <div className="mt-1 flex justify-between text-rose-700">
                        <span>{sig.competitorBrand}:</span>
                        <strong>
                          {inr(sig.competitorSellingPricePaisa)} (
                          {inr(sig.competitorEffectivePer100Paisa)}/{sig.unit})
                        </strong>
                      </div>
                    )}
                    <div className="mt-1 flex justify-between border-t border-slate-200/80 pt-1 text-slate-600">
                      <span>
                        {sig.equivalentGap !== undefined
                          ? "Equivalent pack gap"
                          : "Price difference"}
                      </span>
                      <strong>
                        {inr(sig.equivalentGap ?? sig.deltaPaisa)} ({sig.deltaPct.toFixed(1)}%)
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
                      setPin(sig.pinCode);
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
          {(data?.signals.length ?? 0) > alertLimit && (
            <button className="ui-btn-secondary" onClick={() => expand(alertLimit + 12)}>
              Show more alerts
            </button>
          )}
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
              Daily average markdown using each listing’s final comparable quote in IST. Missing
              values are left blank.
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
                Unit Price Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Prices per 100 g, 100 ml or single item. Only linked products with comparable units
                qualify.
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
                  <th className="px-3 py-2.5 text-right">Own unit price</th>
                  <th className="px-3 py-2.5">Lowest Rival</th>
                  <th className="px-3 py-2.5 text-right">Rival price (unit)</th>
                  <th className="px-3 py-2.5">Promo Tag</th>
                  <th className="py-2.5 pl-3 text-right">Parity Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.parityMatrix ?? []).map((r) =>
                  r.status === "Conflict" ? (
                    <tr key={r.scope}>
                      <td className="py-3" colSpan={10}>
                        {r.platform} · {r.city} · {r.pinCode} · {r.ownSkuCode} — Conflicting quotes.
                        Check the source before comparing prices.
                      </td>
                    </tr>
                  ) : (
                    <tr key={r.scope} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold text-slate-900">{r.platform}</span> ·{" "}
                        {r.city}{" "}
                        <span className="font-mono text-[10px] text-slate-400">{r.pinCode}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono font-semibold text-slate-900">
                          {r.ownSkuCode}
                        </span>{" "}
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
                        {inr(r.ownEffectivePer100Paisa)}/{r.unit}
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
                        {r.status !== "Current" ? (
                          r.status
                        ) : r.unitParityGapPct === null ? (
                          "No match"
                        ) : r.undercutFlagged ? (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                            UNDERCUT{" "}
                            {r.unitParityGapPct !== null ? `${r.unitParityGapPct.toFixed(1)}%` : ""}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                            WITHIN THRESHOLD
                          </span>
                        )}
                      </td>
                    </tr>
                  ),
                )}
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
