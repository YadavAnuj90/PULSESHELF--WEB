"use client";

import ShelfLab, { type Shelf, type Detail, type Action } from "./ShelfLab";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Download,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";

interface WatchlistKeyword {
  id: string;
  keyword: string;
  niche?: string;
  targetPlatforms: string[];
  targetCities: string[];
  targetPinCodes: string[];
  heroSkus: string[];
  competitorBrands: string[];
  fold1Cutoff: number;
  rankDropThreshold: number;
  heroUnitPricePaisa: number;
  estimatedDailyOrdersAtRank1: number;
}

interface ShareOfShelfRow {
  brandName: string;
  isOwnBrand: boolean;
  top10Slots: number;
  top20Slots: number;
  top10SharePct: number;
  top20SharePct: number;
  organicSlotsTop10: number;
  sponsoredSlotsTop10: number;
}

interface RankTrendPoint {
  date: string;
  avgOrganicRank: number | null;
  avgSponsoredRank: number | null;
  ownTop10SharePct: number;
}

interface KeywordRankCell extends Detail {
  keyword: string;
  platform: string;
  city: string;
  pinCode: string;
  skuCode: string;
  productTitle: string;
  organicRank: number | null;
  organicDisplay: string;
  sponsoredRank: number | null;
  sponsoredDisplay: string;
  inFold1: boolean;
  fold1Cutoff: number;
  delta7d: number | null;
  delta14d: number | null;
  delta30d: number | null;
  sponsoredDelta7d: number | null;
  rankDropTriggered: boolean;
  dropReason: string | null;
  estimatedDailyImpactPaisa: number;
  observedAt: string;
}

export interface SearchRankResponse {
  shelf: Shelf;
  actions: Action[];
  ok: true;
  ownBrandName: string;
  watchlist: WatchlistKeyword[];
  summary: {
    trackedKeywordsCount: number;
    evaluatedCellsCount: number;
    ownTop10SharePct: number;
    ownTop20SharePct: number;
    fold1PresencePct: number;
    avgOrganicRank: number | null;
    rankDropAlertsCount: number;
    estimatedDailyRevenueAtRiskPaisa: number;
  };
  shareOfShelf: ShareOfShelfRow[];
  trendline: RankTrendPoint[];
  losingRank: KeywordRankCell[];
  rankCells: KeywordRankCell[];
  availableFilters: {
    platforms: string[];
    cities: string[];
    keywords: string[];
    categories: string[];
    pins: string[];
  };
}

function formatInrFromPaisa(paisaVal: number): string {
  return "₹" + (paisaVal / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function DeltaPill({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="font-mono text-xs text-slate-400">—</span>;
  if (delta === 0) return <span className="font-mono text-xs text-slate-500">0</span>;
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
        <ArrowUpRight size={12} />+{delta}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
      <ArrowDownRight size={12} />
      {delta}
    </span>
  );
}

function RankTrendChart({ points }: { points: RankTrendPoint[] }) {
  if (points.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500">
        Upload a portal export to plot Organic vs. Sponsored rank trendlines.
      </div>
    );
  }
  const w = 560;
  const h = 190;
  const padL = 38;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const xAt = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  // Rank #1 at top, Rank #20 at bottom
  const yAt = (rank: number) => padT + ((Math.min(20, Math.max(1, rank)) - 1) / 19) * innerH;

  const orgCoords = points.flatMap((p, i) =>
    p.avgOrganicRank !== null
      ? [{ x: xAt(i), y: yAt(p.avgOrganicRank), v: p.avgOrganicRank, d: p.date }]
      : [],
  );
  const sponCoords = points.flatMap((p, i) =>
    p.avgSponsoredRank !== null
      ? [{ x: xAt(i), y: yAt(p.avgSponsoredRank), v: p.avgSponsoredRank, d: p.date }]
      : [],
  );

  const toPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Organic Rank
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Sponsored / Ad Rank
          </span>
        </div>
        <span className="text-[11px] text-slate-500">Higher line = closer to #1 Fold-1 slot</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full overflow-visible">
        {[1, 5, 10, 15, 20].map((rk) => {
          const y = yAt(rk);
          return (
            <g key={rk}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke={rk === 6 ? "#bbf7d0" : "#e2e8f0"}
                strokeDasharray={rk === 1 ? undefined : "3 3"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                #{rk}
              </text>
            </g>
          );
        })}
        {orgCoords.length > 1 && (
          <path d={toPath(orgCoords)} fill="none" stroke="#059669" strokeWidth={2.5} />
        )}
        {sponCoords.length > 1 && (
          <path
            d={toPath(sponCoords)}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        )}
        {orgCoords.map((p) => (
          <g key={`o-${p.d}`}>
            <circle cx={p.x} cy={p.y} r={4} fill="#059669" stroke="#fff" strokeWidth={1.5} />
          </g>
        ))}
        {sponCoords.map((p) => (
          <g key={`s-${p.d}`}>
            <circle cx={p.x} cy={p.y} r={3.5} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} />
          </g>
        ))}
        {points.map((p, idx) => (
          <text
            key={p.date}
            x={xAt(idx)}
            y={h - 8}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[10px]"
          >
            {p.date.slice(5)}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function SearchRankPage() {
  const { me } = useWorkspace();
  const [data, setData] = useState<SearchRankResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [platform, setPlatform] = useState("");
  const [city, setCity] = useState("");
  const [keyword, setKeyword] = useState("");
  const [pin, setPin] = useState("");
  const [category, setCategory] = useState("");
  const [kwCategory, setKwCategory] = useState("general");
  const [cutoff, setCutoff] = useState(6);
  const [threshold, setThreshold] = useState(3);
  const [editing, setEditing] = useState<WatchlistKeyword>();
  const form = useRef<HTMLElement>(null);
  const sequence = useRef(0);
  const [niche, setNiche] = useState<"all" | "snacks" | "beauty" | "supplements">("all");

  const [showAddKw, setShowAddKw] = useState(false);
  const [kwInput, setKwInput] = useState("");
  const [kwCities, setKwCities] = useState("");
  const [kwPins, setKwPins] = useState("");
  const [kwSkus, setKwSkus] = useState("");
  const [kwComps, setKwComps] = useState("");
  const [kwPrice, setKwPrice] = useState("");
  const [kwOrders, setKwOrders] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const role = me?.rbac?.effectiveRole ?? me?.user.role;
  const canMutate =
    !!role && ["founder", "ca", "ops"].includes(role) && me?.billing?.writable !== false;
  const sandbox = me?.activeOrganization.workspaceMode === "SANDBOX";
  const canDelete = canMutate && (role === "founder" || role === "ca");

  const load = useCallback(async () => {
    const id = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (platform) qs.set("platform", platform);
      if (city) qs.set("city", city);
      if (pin) qs.set("pin", pin);
      if (category) qs.set("category", category);
      if (keyword) qs.set("keyword", keyword);
      const res = await apiFetch<SearchRankResponse>(
        `/api/growth/search-rank${qs.toString() ? `?${qs.toString()}` : ""}`,
      );
      if (id === sequence.current) setData(res);
    } catch (e) {
      if (id !== sequence.current) return;
      setData(null);
      setError(e instanceof Error ? e.message : "Failed to load Share of Shelf intelligence.");
    } finally {
      if (id === sequence.current) setLoading(false);
    }
  }, [platform, city, keyword, pin, category, me?.activeOrganization.id, sandbox]);

  useEffect(() => {
    void load();
  }, [load]);

  async function seedDemo() {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const res = await apiFetch<{
        insertedRankCount: number;
        insertedPriceCount: number;
        skippedDuplicateRankCount: number;
      }>("/api/growth/ingest/demo-seed", {
        method: "POST",
        body: JSON.stringify({ niche }),
      });
      setNotice(
        `Synced ${niche.toUpperCase()} compliant feed: +${res.insertedRankCount} shelf observations, +${res.insertedPriceCount} price points (${res.skippedDuplicateRankCount} duplicates skipped).`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo sync failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(file: File) {
    setBusy(true);
    setNotice("");
    setError("");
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
      setNotice(
        `Imported ${file.name}: +${json.insertedRankCount} rank rows, +${json.insertedPriceCount} price rows (${json.skippedDuplicateRankCount} duplicates skipped).`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function editTerm(term = "", market = "", postcode = "", brand?: string) {
    const item = data?.watchlist.find((w) => w.keyword.toLowerCase() === term.toLowerCase());
    setEditing(item);
    setKwInput(item?.keyword ?? term);
    setKwCities(item?.targetCities.join(", ") ?? market);
    setKwPins(item?.targetPinCodes.join(", ") ?? postcode);
    setKwSkus(item?.heroSkus.join(", ") ?? "");
    const brands = item?.competitorBrands ?? [];
    const hasBrand = (b: string) => b.toLowerCase() === brand?.toLowerCase();
    setKwComps(
      (!brand
        ? brands
        : brands.some(hasBrand)
          ? brands.filter((b) => !hasBrand(b))
          : [...brands, brand]
      ).join(", "),
    );
    setKwPrice(item ? String(item.heroUnitPricePaisa / 100) : "");
    setKwOrders(item ? String(item.estimatedDailyOrdersAtRank1) : "");
    setKwCategory(item?.niche ?? (niche === "all" ? "general" : niche));
    setCutoff(item?.fold1Cutoff ?? 6);
    setThreshold(item?.rankDropThreshold ?? 3);
    setNotice("");
    setShowAddKw(true);
    requestAnimationFrame(() => form.current?.scrollIntoView({ block: "center" }));
  }

  async function saveKeyword() {
    if (!kwInput.trim()) return;
    const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
    if (!editing && data?.watchlist.some((w) => key(w.keyword) === key(kwInput))) {
      setError(
        "Already tracked. Choose Edit in the keyword watchlist to change the existing settings.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/growth/keywords", {
        method: "POST",
        body: JSON.stringify({
          keyword: kwInput.trim(),
          niche: kwCategory,
          targetPlatforms: editing?.targetPlatforms,
          fold1Cutoff: cutoff,
          rankDropThreshold: threshold,
          targetCities: kwCities
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          targetPinCodes: kwPins
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          heroSkus: kwSkus
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          competitorBrands: kwComps
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          heroUnitPriceInr: Number(kwPrice),
          estimatedDailyOrdersAtRank1: Number(kwOrders),
        }),
      });
      setKwInput("");
      setShowAddKw(false);
      setNotice("Hero keyword saved to watchlist.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save keyword.");
    } finally {
      setBusy(false);
    }
  }

  async function removeKeyword(id: string) {
    setBusy(true);
    try {
      await apiFetch(`/api/growth/keywords/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadExport() {
    try {
      const qs = new URLSearchParams({ type: "search-rank" });
      if (platform) qs.set("platform", platform);
      if (city) qs.set("city", city);
      if (pin) qs.set("pin", pin);
      if (category) qs.set("category", category);
      if (keyword) qs.set("keyword", keyword);
      const token = getStoredToken();
      const resp = await fetch(`/api/growth/export?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
        signal: AbortSignal.timeout(45000),
      });
      if (!resp.ok) throw new Error("Export failed");
      const csv = await resp.text();
      triggerCsvDownload("PulseShelf_Share_Of_Shelf_Ranks.csv", csv);
    } catch (e) {
      setError(e instanceof Error ? e.message : "CSV export failed");
    }
  }

  return (
    <WorkspacePageFrame
      title="Share of Shelf & Search Rank"
      subtitle="Track organic vs. sponsored shelf positions, Top-10/Top-20 share vs. competitors, and Fold-1 rank-drop alerts."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/growth/pricing"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-800"
          >
            <Tag size={13} /> Price &amp; Discount Monitor <ArrowRight size={12} />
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
                <Sparkles size={11} /> Search visibility
              </span>
              <h2 className="mt-1.5 text-lg font-bold tracking-tight">
                Blinkit · Zepto · Swiggy Instamart · BigBasket · Flipkart Minutes
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canMutate && (
                <>
                  {sandbox && (
                    <>
                      <select
                        aria-label="Demo niche"
                        value={niche}
                        onChange={(e) => setNiche(e.target.value as typeof niche)}
                        className="h-8 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-medium text-white"
                      >
                        <option value="all" className="text-slate-900">
                          All Niches (Snacks + Beauty + Supp)
                        </option>
                        <option value="snacks" className="text-slate-900">
                          Snacks (Protein Bar / Makhana)
                        </option>
                        <option value="beauty" className="text-slate-900">
                          Beauty (Vitamin C Serum)
                        </option>
                        <option value="supplements" className="text-slate-900">
                          Supplements (Whey Isolate)
                        </option>
                      </select>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={seedDemo}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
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
                  <button
                    type="button"
                    onClick={() => (showAddKw ? setShowAddKw(false) : editTerm())}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <Plus size={13} /> Track Keyword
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
                "Tracked Keywords",
                String(data?.summary.trackedKeywordsCount ?? 0),
                `${data?.summary.evaluatedCellsCount ?? 0} PIN result${data?.summary.evaluatedCellsCount === 1 ? "" : "s"}`,
              ],
              [
                "Top-10 Share of Shelf",
                data?.shelf.totals.top10Slots
                  ? data.summary.ownTop10SharePct.toFixed(1) + "%"
                  : "—",
                "Observed top 10 slots",
              ],
              [
                "Top-20 Share of Shelf",
                data?.shelf.totals.top20Slots
                  ? data.summary.ownTop20SharePct.toFixed(1) + "%"
                  : "—",
                "Observed top 20 slots",
              ],
              [
                "Fold-1 Presence",
                data?.rankCells.some((c) => c.organicRank !== null || c.outside)
                  ? data.summary.fold1PresencePct.toFixed(1) + "%"
                  : "—",
                "Within organic cutoff",
              ],
              [
                "Avg Organic Rank",
                data?.summary.avgOrganicRank ? `#${data.summary.avgOrganicRank}` : "—",
                "Across active keywords",
              ],
              [
                "Rank drops",
                String(data?.summary.rankDropAlertsCount ?? 0),
                !data?.summary.estimatedDailyRevenueAtRiskPaisa
                  ? "No current risk estimate"
                  : `${formatInrFromPaisa(data.summary.estimatedDailyRevenueAtRiskPaisa)}/day estimated risk`,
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

        {/* Add Keyword Watchlist Form */}
        {showAddKw && canMutate && (
          <section
            ref={form}
            className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit tracked keyword" : "Track a search term"}
              </h3>
              <a className="text-xs workspace-action" href="/shelf-report-template.csv" download>
                CSV template
              </a>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                readOnly={!!editing}
                value={kwInput}
                onChange={(e) => setKwInput(e.target.value)}
                placeholder="Keyword (e.g. protein bar)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={kwCities}
                onChange={(e) => setKwCities(e.target.value)}
                placeholder="Cities (required)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={kwPins}
                onChange={(e) => setKwPins(e.target.value)}
                placeholder="PIN codes (e.g. 400001, 110001)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={kwComps}
                onChange={(e) => setKwComps(e.target.value)}
                placeholder="Competitor brands"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                aria-label="Keyword category"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                value={kwCategory}
                onChange={(e) => setKwCategory(e.target.value)}
              >
                {["snacks", "beauty", "supplements", "general"].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <label className="text-xs">
                First-screen slots{" "}
                <input
                  className="w-16 rounded border p-1"
                  type="number"
                  min={1}
                  max={12}
                  value={cutoff}
                  onChange={(e) => setCutoff(Number(e.target.value))}
                />
              </label>
              <label className="text-xs">
                Drop threshold{" "}
                <input
                  className="w-16 rounded border p-1"
                  type="number"
                  min={1}
                  max={19}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
              </label>
              <p className="workspace-note text-xs sm:col-span-2 lg:col-span-5">
                Optional risk estimate uses your daily orders at rank 1 and product price. Each lost
                position assumes a 9% drop in orders, capped at 65%.
              </p>
              <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5">
                <input
                  type="number"
                  value={kwOrders}
                  aria-label="Estimated daily orders at rank one"
                  min="0"
                  max="10000"
                  onChange={(e) => setKwOrders(e.target.value)}
                  placeholder="Orders/day at rank 1"
                  className="w-44 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  value={kwSkus}
                  onChange={(e) => setKwSkus(e.target.value)}
                  placeholder="Hero SKU"
                  className="w-28 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  aria-label="Unit price in rupees"
                  value={kwPrice}
                  onChange={(e) => setKwPrice(e.target.value)}
                  placeholder="₹ Price"
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={busy || !kwInput.trim() || !kwCities.trim()}
                  onClick={saveKeyword}
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Save
                </button>
                <button type="button" className="px-3 text-xs" onClick={() => setShowAddKw(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter size={13} /> Filters:
          </span>
          <select
            aria-label="Filter platform"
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
            aria-label="Filter city"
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
            aria-label="Filter keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="">All Keywords</option>
            {(data?.availableFilters.keywords ?? []).map((k) => (
              <option key={k} value={k.toLowerCase()}>
                {k}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter PIN"
            value={pin}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
            onChange={(e) => setPin(e.target.value)}
          >
            <option value="">All PINs</option>
            {data?.availableFilters.pins.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Filter category"
            value={category}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {data?.availableFilters.categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {(platform || city || keyword || pin || category) && (
            <button
              type="button"
              onClick={() => {
                setPlatform("");
                setCity("");
                setKeyword("");
                setPin("");
                setCategory("");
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

        {data && (
          <ShelfLab
            data={data}
            canWrite={canMutate && !busy && !loading}
            edit={editTerm}
            reload={load}
            loading={loading}
          />
        )}
        {/* Share of Shelf Comparison + Organic vs Sponsored Trendline */}
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <BarChart3 size={15} className="text-emerald-700" /> Share of Shelf vs. Top 5
                  Competitors
                </h3>
                <p className="text-xs text-slate-500">
                  Top-10 and Top-20 slot ownership across selected search grids
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {(data?.shareOfShelf ?? []).map((row) => (
                <div key={String(row.isOwnBrand) + row.brandName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {row.brandName}{" "}
                      {row.isOwnBrand && (
                        <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                          YOU
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-600">
                      Top-10:{" "}
                      <strong className="text-slate-900">
                        {data?.shelf.totals.top10Slots ? row.top10SharePct.toFixed(1) + "%" : "—"}
                      </strong>{" "}
                      · Top-20:{" "}
                      {data?.shelf.totals.top20Slots ? row.top20SharePct.toFixed(1) + "%" : "—"}{" "}
                      (Top 10 · {row.organicSlotsTop10} org / {row.sponsoredSlotsTop10} ad)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        row.isOwnBrand ? "bg-emerald-600" : "bg-slate-400"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, row.top10SharePct))}%` }}
                    />
                  </div>
                </div>
              ))}
              {(!data || data.shareOfShelf.every((s) => s.top20Slots === 0)) && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No shelf observations yet. Import a report above to preview instant competitive
                  Share-of-Shelf analytics.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <TrendingUp size={15} className="text-emerald-700" /> Organic vs. Sponsored Rank
                Trendline
              </h3>
              <p className="text-xs text-slate-500">
                Daily averages by PIN in IST · Reference line at #6
              </p>
            </div>
            <RankTrendChart points={data?.trendline ?? []} />
          </section>
        </div>

        {/* Keywords Losing Rank Priority Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <AlertTriangle size={15} className="text-rose-600" /> Keywords Losing Rank (Priority
                Action Queue)
              </h3>
              <p className="text-xs text-slate-500">
                Triggered when a hero SKU drops &ge; 3 positions in 7 days or falls below Fold 1
              </p>
            </div>
            <span className="rounded-full bg-rose-50 px-2.5 py-1 font-mono text-xs font-bold text-rose-700">
              {data?.losingRank.length ?? 0} observed drops
            </span>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Keyword &amp; Hero SKU</th>
                  <th className="px-3 py-2.5">Platform · City</th>
                  <th className="px-3 py-2.5">Organic Rank</th>
                  <th className="px-3 py-2.5">Sponsored</th>
                  <th className="px-3 py-2.5">7d / 14d / 30d</th>
                  <th className="px-3 py-2.5">Trigger Reason</th>
                  <th className="py-2.5 pl-3 text-right">Est. Daily Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.losingRank ?? []).map((row) => (
                  <tr key={row.scope} className="hover:bg-rose-50/30">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-900">&ldquo;{row.keyword}&rdquo;</p>
                      <p className="font-mono text-[11px] text-slate-500">{row.skuCode}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-slate-800">{row.platform}</span> ·{" "}
                      {row.city}{" "}
                      <span className="font-mono text-[11px] text-slate-400">({row.pinCode})</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-rose-700">
                      {row.organicDisplay}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{row.sponsoredDisplay}</td>
                    <td className="space-x-1 px-3 py-2.5">
                      <DeltaPill delta={row.delta7d} />
                      <DeltaPill delta={row.delta14d} />
                      <DeltaPill delta={row.delta30d} />
                    </td>
                    <td className="px-3 py-2.5 text-rose-700">{row.dropReason}</td>
                    <td className="py-2.5 pl-3 text-right font-mono font-bold tabular-nums text-slate-900">
                      {formatInrFromPaisa(row.estimatedDailyImpactPaisa)}/day
                    </td>
                  </tr>
                ))}
                {(data?.losingRank.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      Zero rank-drop alerts in current filter selection.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Full Organic & Sponsored Rank Matrix */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Search size={15} className="text-emerald-700" /> Full Keyword × Platform × City
                Shelf Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Organic and Sponsored ranks separated with Fold-1 indicator and 7d/14d/30d rank
                velocity
              </p>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Keyword</th>
                  <th className="px-3 py-2.5">Platform</th>
                  <th className="px-3 py-2.5">City · PIN</th>
                  <th className="px-3 py-2.5">Organic Rank</th>
                  <th className="px-3 py-2.5">Sponsored Rank</th>
                  <th className="px-3 py-2.5">Fold 1</th>
                  <th className="px-3 py-2.5">7d Delta</th>
                  <th className="px-3 py-2.5">14d Delta</th>
                  <th className="py-2.5 pl-3">30d Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.rankCells ?? []).slice(0, 80).map((c) => (
                  <tr key={c.scope} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{c.keyword}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{c.platform}</td>
                    <td className="px-3 py-2.5">
                      {c.city}{" "}
                      <span className="font-mono text-[11px] text-slate-400">{c.pinCode}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                      {c.organicDisplay}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-amber-700">{c.sponsoredDisplay}</td>
                    <td className="px-3 py-2.5">
                      {c.organicRank === null && !c.outside ? (
                        "Unknown"
                      ) : c.inFold1 ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                          FOLD 1
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                          BELOW FOLD
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <DeltaPill delta={c.delta7d} />
                    </td>
                    <td className="px-3 py-2.5">
                      <DeltaPill delta={c.delta14d} />
                    </td>
                    <td className="py-2.5 pl-3">
                      <DeltaPill delta={c.delta30d} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Keyword Watchlist Chips */}
        {(data?.watchlist.length ?? 0) > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Configured Keyword Watchlist ({data?.watchlist.length})
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {data?.watchlist.map((w) => (
                <div
                  key={w.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-slate-900">{w.keyword}</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {w.targetCities.length} cities · Fold &le;#{w.fold1Cutoff}
                  </span>
                  {canMutate && (
                    <button
                      className="font-semibold text-emerald-800"
                      onClick={() => editTerm(w.keyword)}
                    >
                      Edit
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      aria-label={`Remove ${w.keyword}`}
                      onClick={() => void removeKeyword(w.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
