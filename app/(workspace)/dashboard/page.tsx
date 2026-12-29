"use client";
import { Plot, financePoints } from "./PerformancePlot";
import executiveStyles from "./executive.module.css";
import CommandHome from "./CommandHome";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Coins,
  Copy,
  Eye,
  FileUp,
  FolderCheck,
  GitCompareArrows,
  Landmark,
  Layers,
  MapPin,
  Megaphone,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Upload,
  Warehouse,
  Zap,
} from "lucide-react";
import { reportPath } from "@/components/ReportDates";
import {
  InlineReportDateFilter,
  WorkspacePageFrame,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import {
  DetailDrawer,
  Select,
  StatusPill,
  type SelectOption,
  type StatusTone,
} from "@/components/ui-v2";
import { apiFetch, cachedApiFetch } from "@/lib/api";
import {
  formatInr,
  formatInrDetailed,
  formatPaiseDetailed,
} from "@/lib/money";
import { findNavItemByPath } from "@/lib/nav-registry";
import {
  canRoleAccess,
  canShowCostUi,
  normalizeRole,
  type CanonicalRole,
} from "@/lib/rbac";
import {
  SAMPLE_DRIFT_POSTURE,
  SAMPLE_EXCEPTIONS,
  SAMPLE_FIN_CHANNELS,
  SAMPLE_GROWTH_OVERVIEW,
  SAMPLE_TAX_POSTURE,
  SAMPLE_WORKSPACE_KPIS,
  buildSampleTrendSeries,
  buildUnifiedChannels,
  toCanonicalPlatform,
  type CanonicalPlatform,
  type DriftPostureSummary,
  type GrowthOverviewData,
  type PortfolioOverviewData,
  type TaxPostureSummary,
  type TrendHorizon,
  type TrendPoint,
} from "./dashboard-sample";
import type { ReconciliationRow, WorkspaceOverview } from "./types";

const PLATFORM_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All marketplaces", badge: "5" },
  { value: "Blinkit", label: "Blinkit" },
  { value: "Zepto", label: "Zepto" },
  { value: "Swiggy Instamart", label: "Swiggy Instamart" },
  { value: "BigBasket", label: "BigBasket" },
  { value: "Flipkart Minutes", label: "Flipkart Minutes" },
];

const HORIZONS: readonly TrendHorizon[] = ["7D", "30D", "90D", "6M"];

const DONUT_COLORS: Record<CanonicalPlatform, string> = {
  Blinkit: "var(--ui-donut-blinkit)",
  Zepto: "var(--ui-donut-zepto)",
  "Swiggy Instamart": "var(--ui-donut-instamart)",
  BigBasket: "var(--ui-donut-bigbasket)",
  "Flipkart Minutes": "var(--ui-donut-minutes)",
};

const MONOGRAM_STYLES: Record<
  CanonicalPlatform,
  { bg: string; fg: string }
> = {
  Blinkit: { bg: "var(--ui-plat-blinkit-bg)", fg: "var(--ui-plat-blinkit-fg)" },
  Zepto: { bg: "var(--ui-plat-zepto-bg)", fg: "var(--ui-plat-zepto-fg)" },
  "Swiggy Instamart": {
    bg: "var(--ui-plat-instamart-bg)",
    fg: "var(--ui-plat-instamart-fg)",
  },
  BigBasket: {
    bg: "var(--ui-plat-bigbasket-bg)",
    fg: "var(--ui-plat-bigbasket-fg)",
  },
  "Flipkart Minutes": {
    bg: "var(--ui-plat-minutes-bg)",
    fg: "var(--ui-plat-minutes-fg)",
  },
};

const pct = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n}%`;
const roasFmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n}×`;

function getIstGreeting(): string {
  try {
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    const hour = Number(hourStr);
    if (hour >= 5 && hour < 12) return "Good Morning";
    if (hour >= 12 && hour < 17) return "Good Afternoon";
    return "Good Evening";
  } catch {
    return "Welcome back";
  }
}

function buildSmoothAreaPaths(
  coords: { x: number; y: number }[],
  baselineY: number,
): { line: string; area: string } {
  if (coords.length === 0) return { line: "", area: "" };
  if (coords.length === 1) {
    const p = coords[0];
    return {
      line: `M ${p.x} ${p.y}`,
      area: `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    };
  }
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = ((curr.x + next.x) / 2).toFixed(1);
    d += ` C ${midX} ${curr.y.toFixed(1)}, ${midX} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }
  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = `${d} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  return { line: d, area };
}

function statusToneForDispute(status: ReconciliationRow["status"]): StatusTone {
  switch (status) {
    case "DISPUTE_READY":
      return "coral";
    case "OPEN":
      return "amber";
    case "CLAIMS_SUSPENSE":
      return "brand";
    case "DISPUTE_SUBMITTED":
      return "sky";
    case "RECOVERED":
      return "mint";
  }
}

function statusLabelForDispute(status: ReconciliationRow["status"]): string {
  switch (status) {
    case "DISPUTE_READY":
      return "Dispute ready";
    case "OPEN":
      return "Open gap";
    case "CLAIMS_SUSPENSE":
      return "Suspense · UTR pending";
    case "DISPUTE_SUBMITTED":
      return "Submitted";
    case "RECOVERED":
      return "Recovered";
  }
}

interface LaunchpadTile {
  title: string;
  detail: string;
  href: string;
  metric: string;
  tone: StatusTone;
  roles: readonly CanonicalRole[];
  icon: typeof Coins;
}

function DualAreaTrendChart({
  points,
  hasValues,
  secondaryLabel,
  totalGmvInr,
  totalSecondaryInr,
  gmvDeltaPct,
  secondaryDeltaPct,
  horizon,
  onHorizonChange,
  onEnableSample,
  sampleMode,
}: {
  points: TrendPoint[];
  hasValues: boolean;
  secondaryLabel: string;
  totalGmvInr: number;
  totalSecondaryInr: number;
  gmvDeltaPct: string | null;
  secondaryDeltaPct: string | null;
  horizon: TrendHorizon;
  onHorizonChange: (h: TrendHorizon) => void;
  onEnableSample: () => void;
  sampleMode: boolean;
}) {
  const defaultIdx = Math.max(0, points.length - 2);
  const [activeIdx, setActiveIdx] = useState<number>(defaultIdx);

  useEffect(() => {
    setActiveIdx(Math.max(0, points.length - 2));
  }, [points.length, horizon]);

  const W = 560;
  const H = 208;
  const padL = 48;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;

  const rawMax = Math.max(
    100000,
    ...points.map((p) => Math.max(p.gmvInr, p.secondaryInr)),
  );
  const niceMax = Math.ceil(rawMax / 500000) * 500000;

  const gmvCoords = points.map((p, idx) => {
    const x =
      points.length <= 1
        ? padL + plotW / 2
        : padL + (idx / (points.length - 1)) * plotW;
    const y = baseY - (Math.max(0, p.gmvInr) / niceMax) * plotH;
    return { x, y };
  });

  const secCoords = points.map((p, idx) => {
    const x =
      points.length <= 1
        ? padL + plotW / 2
        : padL + (idx / (points.length - 1)) * plotW;
    const y = baseY - (Math.max(0, p.secondaryInr) / niceMax) * plotH;
    return { x, y };
  });

  const gmvSvg = buildSmoothAreaPaths(gmvCoords, baseY);
  const secSvg = buildSmoothAreaPaths(secCoords, baseY);
  const safeIdx = Math.min(points.length - 1, Math.max(0, activeIdx));
  const activePoint = points[safeIdx];
  const activeGmvCoord = gmvCoords[safeIdx];
  const activeSecCoord = secCoords[safeIdx];

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    y: baseY - f * plotH,
    val: Math.round(niceMax * f),
  }));

  return (
    <section className="ui-surface-1 flex min-w-0 flex-col justify-between p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            className="text-[15px] font-semibold tracking-tight"
            style={{ color: "var(--ui-text-primary)" }}
          >
            Gross GMV & {secondaryLabel} Trend
          </h2>
          <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
            Cumulative marketplace volume vs. {secondaryLabel.toLowerCase()} trajectory.
          </p>
        </div>

        <div
          role="group"
          aria-label="Trend time horizon"
          className="inline-flex items-center gap-0.5 rounded-full border p-0.5 text-[11.5px]"
          style={{
            borderColor: "var(--ui-rule)",
            backgroundColor: "var(--ui-surface-2)",
          }}
        >
          {HORIZONS.map((h) => {
            const selected = horizon === h;
            return (
              <button
                key={h}
                type="button"
                aria-pressed={selected}
                onClick={() => onHorizonChange(h)}
                className="rounded-full px-2.5 py-1 font-semibold transition-colors"
                style={{
                  backgroundColor: selected ? "var(--ui-brand-bg)" : "transparent",
                  color: selected ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                }}
              >
                {h}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid items-center gap-4 lg:grid-cols-[1fr_172px]">
        <div className="relative min-w-0">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full select-none overflow-visible"
            role="img"
            aria-label={`Gross GMV and ${secondaryLabel} area chart`}
          >
            <defs>
              <linearGradient id="psV2GmvGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ui-chart-gmv-fill-top)" />
                <stop offset="100%" stopColor="var(--ui-chart-gmv-fill-bot)" />
              </linearGradient>
              <linearGradient id="psV2SecGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ui-chart-net-fill-top)" />
                <stop offset="100%" stopColor="var(--ui-chart-net-fill-bot)" />
              </linearGradient>
            </defs>

            {/* Horizontal Rupee Gridlines */}
            {yTicks.map((t) => (
              <g key={t.val}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={t.y}
                  y2={t.y}
                  stroke="var(--ui-chart-grid)"
                  strokeDasharray={t.val === 0 ? undefined : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={padL - 7}
                  y={t.y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  style={{
                    fill: "var(--ui-text-subtle)",
                    fontFamily: "var(--ui-font-mono)",
                  }}
                >
                  {t.val === 0 ? "₹0" : formatInr(t.val, { compact: true })}
                </text>
              </g>
            ))}

            {/* Area Fills & Smooth Bezier Curves */}
            {hasValues && (
              <>
                <path d={gmvSvg.area} fill="url(#psV2GmvGrad)" />
                <path d={secSvg.area} fill="url(#psV2SecGrad)" />
                <path
                  d={gmvSvg.line}
                  fill="none"
                  stroke="var(--ui-chart-gmv)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d={secSvg.line}
                  fill="none"
                  stroke="var(--ui-chart-net)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Active Vertical Scrub Guide & Glowing Markers */}
            {hasValues && activeGmvCoord && activeSecCoord && (
              <g>
                <line
                  x1={activeGmvCoord.x}
                  x2={activeGmvCoord.x}
                  y1={padT}
                  y2={baseY}
                  stroke="var(--ui-brand-text)"
                  strokeDasharray="3 3"
                  strokeWidth="1.2"
                  opacity="0.55"
                />
                <circle
                  cx={activeGmvCoord.x}
                  cy={activeGmvCoord.y}
                  r="4.5"
                  fill="var(--ui-chart-gmv)"
                  stroke="var(--ui-surface-1)"
                  strokeWidth="2"
                />
                <circle
                  cx={activeSecCoord.x}
                  cy={activeSecCoord.y}
                  r="4.5"
                  fill="var(--ui-chart-net)"
                  stroke="var(--ui-surface-1)"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* X-Axis Labels */}
            {points.map((p, idx) => {
              const showTick =
                points.length <= 8 || idx % 2 === 0 || idx === points.length - 1;
              if (!showTick) return null;
              const cx = gmvCoords[idx]?.x ?? padL;
              return (
                <text
                  key={p.label}
                  x={cx}
                  y={H - 7}
                  textAnchor="middle"
                  fontSize="10"
                  style={{ fill: "var(--ui-text-subtle)" }}
                >
                  {p.label}
                </text>
              );
            })}

            {/* Invisible Scrub Hit Columns */}
            {hasValues &&
              points.map((p, idx) => {
                const colW = plotW / Math.max(1, points.length);
                const x = (gmvCoords[idx]?.x ?? padL) - colW / 2;
                return (
                  <rect
                    key={p.label + "-hit"}
                    x={Math.max(padL, x)}
                    y={padT}
                    width={colW}
                    height={plotH}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setActiveIdx(idx)}
                  />
                );
              })}
          </svg>

          {/* Floating Tooltip Callout */}
          {hasValues && activePoint ? (
            <div
              className="pointer-events-none absolute top-2 right-3 rounded-xl border px-3 py-2 text-[11.5px] backdrop-blur-md"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor:
                  "color-mix(in srgb, var(--ui-surface-1) 92%, transparent)",
                boxShadow: "var(--ui-shadow-sm)",
              }}
            >
              <p
                className="font-semibold"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {activePoint.label}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5" style={{ color: "var(--ui-text-muted)" }}>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--ui-chart-gmv)" }}
                />
                <span>Gross GMV:</span>
                <strong
                  className="ui-font-mono"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {formatInr(activePoint.gmvInr, { compact: true })}
                </strong>
              </p>
              <p className="flex items-center gap-1.5" style={{ color: "var(--ui-text-muted)" }}>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--ui-chart-net)" }}
                />
                <span>{secondaryLabel}:</span>
                <strong
                  className="ui-font-mono"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {formatInr(activePoint.secondaryInr, { compact: true })}
                </strong>
              </p>
            </div>
          ) : (
            !sampleMode && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[12px]"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: "var(--ui-surface-1)",
                    boxShadow: "var(--ui-shadow-sm)",
                  }}
                >
                  <span style={{ color: "var(--ui-text-muted)" }}>
                    Import a settlement report to plot live GMV trends
                  </span>
                  <button
                    type="button"
                    onClick={onEnableSample}
                    className="inline-flex items-center gap-1 font-semibold hover:underline"
                    style={{ color: "var(--ui-brand-text)" }}
                  >
                    <Sparkles size={12} />
                    <span>Preview 30D curve →</span>
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        {/* Right KPI Legend Column */}
        <div
          className="flex flex-row justify-between gap-3 border-t pt-3 lg:flex-col lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4"
          style={{ borderColor: "var(--ui-rule)" }}
        >
          <div>
            <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "var(--ui-chart-gmv)" }}
              />
              <span>Gross GMV</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span
                className="ui-font-mono text-[20px] font-semibold tracking-tight tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {formatInr(totalGmvInr, { compact: true })}
              </span>
              {gmvDeltaPct && (
                <StatusPill label={`↑ ${gmvDeltaPct}`} tone="mint" hideIcon />
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "var(--ui-chart-net)" }}
              />
              <span>{secondaryLabel}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span
                className="ui-font-mono text-[20px] font-semibold tracking-tight tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {formatInr(totalSecondaryInr, { compact: true })}
              </span>
              {secondaryDeltaPct && (
                <StatusPill label={`↑ ${secondaryDeltaPct}`} tone="mint" hideIcon />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { me, workspaceEpoch } = useWorkspace();
  const [finance,show]=useState("");
  const [preview,setPreview]=useState(false);
  if(!me)return <p role="status">Opening workspace…</p>;
  const scope=[me.activeOrganization.id,me.user.id,workspaceEpoch].join(":");
  if(finance===scope)return <><button type="button" className="ui-btn-secondary mb-3" onClick={()=>show("")}>Back to growth overview</button><FinanceOverview preview={preview}/></>;
  return <CommandHome key={scope} me={me} finance={(sample=false)=>{setPreview(sample);show(scope)}}/>;
}

function FinanceOverview({preview}:{preview:boolean}) {
  const { me, workspaceEpoch, switchOrganization } = useWorkspace();
  const role = normalizeRole(me?.rbac?.effectiveRole ?? me?.user.role);
  const showCosts = canShowCostUi(role);
  const canFinance = role === "founder" || role === "ca";

  const [growth, setGrowth] = useState<GrowthOverviewData | null>(null);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceOverview | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioOverviewData | null>(null);
  const [taxPosture, setTaxPosture] = useState<TaxPostureSummary | null>(null);
  const [driftPosture, setDriftPosture] = useState<DriftPostureSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cycle, setCycle] = useState(0);

  const [platformFilter, setPlatformFilter] = useState<string>("ALL");
  const [horizon, setHorizon] = useState<TrendHorizon>("30D");
  const [sampleMode, setSampleMode] = useState(preview);
  const [guideOpen, setGuideOpen] = useState(false);
  const [opsTab, setOpsTab] = useState<"waterfall" | "readiness" | "desks">("waterfall");
  const [copiedIngest, setCopiedIngest] = useState(false);
  const [selectedException, setSelectedException] = useState<ReconciliationRow | null>(null);

  const navMeta = findNavItemByPath("/dashboard");
  const firstName = (me?.user?.name || "Founder").trim().split(/\s+/)[0];
  const greeting = useMemo(() => getIstGreeting(), []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [growthRes, wsRes, portRes, taxRes, driftRes] = await Promise.all([
        apiFetch<GrowthOverviewData>("/api/growth/overview").catch(() => null),
        cachedApiFetch<WorkspaceOverview>(reportPath("/api/workspace/overview")).catch(
          () => null,
        ),
        cachedApiFetch<PortfolioOverviewData>(reportPath("/api/workspace/portfolio")).catch(
          () => null,
        ),
        canFinance
          ? cachedApiFetch<{ summary: TaxPostureSummary }>("/api/tax/reconcile").catch(
              () => null,
            )
          : Promise.resolve(null),
        canFinance
          ? cachedApiFetch<{ summary: DriftPostureSummary }>(
              "/api/rate-cards/drift-audit",
            ).catch(() => null)
          : Promise.resolve(null),
      ]);

      if (!growthRes && !wsRes) {
        setError("Unable to load workspace overview signals. Check your connection and retry.");
      } else {
        setGrowth(growthRes);
        setWorkspaceData(wsRes);
        setPortfolio(portRes);
        setTaxPosture(taxRes?.summary ?? null);
        setDriftPosture(driftRes?.summary ?? null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load overview data");
    } finally {
      setLoading(false);
    }
  }, [canFinance]);

  useEffect(() => {
    loadAll();
  }, [loadAll, cycle, workspaceEpoch]);

  useEffect(() => {
    function onDatesChange() {
      setCycle((n) => n + 1);
    }
    window.addEventListener("ps:dates-change", onDatesChange);
    return () => window.removeEventListener("ps:dates-change", onDatesChange);
  }, []);

  const activeGrowth = sampleMode ? SAMPLE_GROWTH_OVERVIEW : growth;
  const activeKpis = sampleMode ? SAMPLE_WORKSPACE_KPIS : workspaceData?.kpis;
  const activeFinChannels = sampleMode
    ? SAMPLE_FIN_CHANNELS
    : workspaceData?.channelBreakdown;
  const activeExceptions = sampleMode
    ? SAMPLE_EXCEPTIONS
    : workspaceData?.exceptions ?? [];
  const activeTax = sampleMode
    ? canFinance
      ? SAMPLE_TAX_POSTURE
      : null
    : taxPosture;
  const activeDrift = sampleMode
    ? canFinance
      ? SAMPLE_DRIFT_POSTURE
      : null
    : driftPosture;

  const unifiedChannels = useMemo(
    () => buildUnifiedChannels(activeFinChannels, activeGrowth?.channels),
    [activeFinChannels, activeGrowth?.channels],
  );

  const visibleChannels = useMemo(() => {
    if (platformFilter === "ALL") return unifiedChannels;
    return unifiedChannels.filter((c) => c.platform === platformFilter);
  }, [unifiedChannels, platformFilter]);

  const filteredExceptions = useMemo(() => {
    const list = activeExceptions.filter((row) => {
      if (row.status === "RECOVERED") return false;
      if (platformFilter === "ALL") return true;
      return toCanonicalPlatform(row.platform) === platformFilter;
    });
    return [...list].sort((a, b) => a.deadlineHours - b.deadlineHours);
  }, [activeExceptions, platformFilter]);

  const totalChannelLeakage = useMemo(
    () =>
      unifiedChannels.reduce(
        (acc, ch) => acc + Math.max(0, ch.leakageInr ?? 0),
        0,
      ),
    [unifiedChannels],
  );

  const trendBundle = useMemo(() => buildSampleTrendSeries(horizon), [horizon]);

  /* Donut segments */
  const donutSegments = useMemo(() => {
    const positive = unifiedChannels.filter((c) => (c.leakageInr ?? 0) > 0);
    if (positive.length === 0 || totalChannelLeakage <= 0) return [];
    let accOffset = 0;
    return positive.map((c) => {
      const val = c.leakageInr ?? 0;
      const pctShare = (val * 100) / totalChannelLeakage;
      const seg = {
        platform: c.platform,
        shortPlatform: c.shortPlatform,
        amountInr: val,
        pctShare,
        roundedPct: Math.round(pctShare),
        offset: accOffset,
        color: DONUT_COLORS[c.platform],
      };
      accOffset += pctShare;
      return seg;
    });
  }, [unifiedChannels, totalChannelLeakage]);

  /* Merged onboarding checklist */
  const checklistSteps = useMemo(() => {
    if (sampleMode) {
      return [
        { title: "Configure GSTIN & legal entity", href: "/settings", done: true },
        { title: "Add commercial rate cards", href: "/margins", done: true },
        { title: "Build SKU catalogue", href: "/skus", done: true },
        { title: "Import first payout or PO report", href: "/imports", done: true },
        { title: "Monitor PINs & dark stores", href: "/availability", done: true },
        { title: "Track hero search keywords", href: "/growth/search-rank", done: true },
        { title: "Import marketplace ad report", href: "/growth/ads", done: false },
      ];
    }
    const combined: { title: string; href: string; done: boolean }[] = [];
    const seenHrefs = new Set<string>();
    for (const s of workspaceData?.onboardingChecklist?.steps ?? []) {
      if (
        !canRoleAccess(
          role,
          s.href === "/margins" || s.href === "/settings"
            ? ["founder", "ca"]
            : ["founder", "ca", "ops", "agency"],
        )
      ) {
        continue;
      }
      seenHrefs.add(s.href);
      combined.push({ title: s.title, href: s.href, done: s.completed });
    }
    for (const g of growth?.steps ?? []) {
      if (seenHrefs.has(g.href)) continue;
      seenHrefs.add(g.href);
      combined.push({ title: g.title, href: g.href, done: g.done });
    }
    return combined;
  }, [sampleMode, workspaceData?.onboardingChecklist?.steps, growth?.steps, role]);

  const completedSteps = checklistSteps.filter((s) => s.done).length;
  const readinessPct = Math.round(
    (completedSteps * 100) / Math.max(1, checklistSteps.length),
  );

  const urgentExposureInr = useMemo(
    () =>
      activeExceptions
        .filter((r) => r.status !== "RECOVERED" && r.deadlineHours <= 24)
        .reduce((acc, r) => acc + (r.outstandingInr ?? r.amountInr), 0),
    [activeExceptions],
  );

  const waterfallRows = useMemo(() => {
    const grossGap = Math.max(
      activeKpis?.recoverableInr ?? 0,
      totalChannelLeakage,
    );
    const suspense = activeKpis?.claimsSuspenseInr ?? 0;
    const cnPending = activeKpis?.cnPendingInr ?? 0;
    const denom = Math.max(grossGap, suspense, cnPending, 1);

    return [
      {
        label: "Detected payout & GRN discrepancies",
        sub: `${activeKpis?.openDisputes ?? 0} open discrepancy lines`,
        amountInr: grossGap,
        pctWidth: grossGap > 0 ? Math.min(100, Math.round((grossGap / denom) * 100)) : 0,
        color: "var(--ui-amber-text)",
        href: "/reconciliation",
      },
      {
        label: "Portal approved · awaiting bank UTR",
        sub: "Claims suspense (accepted ≠ cash in bank)",
        amountInr: suspense,
        pctWidth: suspense > 0 ? Math.max(8, Math.min(100, Math.round((suspense / denom) * 100))) : 0,
        color: "var(--ui-brand-text)",
        href: role === "agency" ? "/reconciliation" : "/reconciliation?tab=bank-utr",
      },
      {
        label: "Pending credit notes & debit reversals",
        sub: "Unsettled marketplace CN lifecycle",
        amountInr: cnPending,
        pctWidth: cnPending > 0 ? Math.max(8, Math.min(100, Math.round((cnPending / denom) * 100))) : 0,
        color: "var(--ui-sky-text)",
        href: role === "agency" ? "/reconciliation" : "/reconciliation?tab=cn-lifecycle",
      },
      {
        label: "Urgent SLA exposure (<24 hours)",
        sub: `${activeKpis?.urgentDeadlines ?? 0} claims approaching cutoff`,
        amountInr: urgentExposureInr,
        pctWidth:
          urgentExposureInr > 0
            ? Math.max(8, Math.min(100, Math.round((urgentExposureInr / denom) * 100)))
            : 0,
        color: "var(--ui-coral-text)",
        href: role === "agency" ? "/reconciliation" : "/claims",
      },
    ];
  }, [activeKpis, totalChannelLeakage, urgentExposureInr, role]);

  const launchpadTiles = useMemo(() => {
    const tiles: LaunchpadTile[] = [
      {
        title: "Three-way reconciliation",
        detail: "PO × GRN × Payout × Bank UTR in paise",
        href: "/reconciliation",
        metric:
          (activeKpis?.openDisputes ?? 0) > 0
            ? `${activeKpis?.openDisputes} open`
            : "Ledger ready",
        tone: (activeKpis?.openDisputes ?? 0) > 0 ? "amber" : "mint",
        roles: ["founder", "ca", "ops", "agency"],
        icon: GitCompareArrows,
      },
      {
        title: "Claims & proof packs",
        detail: "SLA timers, maker-checker & SHA-256 ZIPs",
        href: "/claims",
        metric:
          (activeKpis?.urgentDeadlines ?? 0) > 0
            ? `${activeKpis?.urgentDeadlines} <24h`
            : "SLA desk",
        tone: (activeKpis?.urgentDeadlines ?? 0) > 0 ? "coral" : "brand",
        roles: ["founder", "ca", "ops"],
        icon: FolderCheck,
      },
      {
        title: "GST, GSTR-8 & Form 26AS",
        detail: "Section 52 TCS, 194-O TDS & Tally XML",
        href: "/tax",
        metric: activeTax ? `${activeTax.complianceScorePct}% tied` : "Statutory",
        tone: "mint",
        roles: ["founder", "ca"],
        icon: ShieldCheck,
      },
      {
        title: "True SKU profitability",
        detail: "Contribution after fees, ads, RTV & COGS",
        href: "/profitability",
        metric:
          activeDrift && activeDrift.totalOverchargeRecoverableInr > 0
            ? `${formatInr(activeDrift.totalOverchargeRecoverableInr, { compact: true })} drift`
            : "Margins",
        tone:
          activeDrift && activeDrift.totalOverchargeRecoverableInr > 0
            ? "amber"
            : "brand",
        roles: ["founder", "ca"],
        icon: Scale,
      },
      {
        title: "Orders & warehouse FEFO",
        detail: "PO inbox, ASN, shelf-life gate & dock QC",
        href: "/oms",
        metric: `${activeKpis?.skuCount ?? 0} SKUs`,
        tone: "sky",
        roles: ["founder", "ca", "ops"],
        icon: Warehouse,
      },
      {
        title: "Digital shelf & ad ROAS",
        detail: "Search rank, competitor pricing & OOS ad guard",
        href: "/growth/search-rank",
        metric:
          (activeGrowth?.search.keywords ?? 0) > 0
            ? `${activeGrowth?.search.keywords} terms`
            : "5 channels",
        tone: (activeGrowth?.search.drops ?? 0) > 0 ? "amber" : "brand",
        roles: ["founder", "ca", "ops", "agency"],
        icon: TrendingUp,
      },
    ];
    return tiles.filter((t) => canRoleAccess(role, t.roles));
  }, [activeKpis, activeTax, activeDrift, activeGrowth, role]);

  const ingestEmail = me?.activeOrganization?.ingestEmail;
  function copyIngestAddress() {
    if (!ingestEmail || typeof navigator === "undefined") return;
    navigator.clipboard?.writeText(ingestEmail).then(() => {
      setCopiedIngest(true);
      setTimeout(() => setCopiedIngest(false), 1800);
    });
  }

  /* Formatted values for Row 1 Hero Tinted KPI Cards */
  const recDet = formatInrDetailed(activeKpis?.recoverableInr ?? 0, { compact: true });
  const utrDet = formatInrDetailed(activeKpis?.bankUtrShortfallInr ?? 0, {
    compact: true,
  });
  const adSpendDet = formatPaiseDetailed(activeGrowth?.ads.spend ?? 0, {
    compact: true,
  });
  const netVal = activeKpis?.netContributionInr;
  const netPct = activeKpis?.netContributionPct;
  const netDet =
    netVal !== null && netVal !== undefined
      ? formatInrDetailed(netVal, { compact: true })
      : null;

  return (
    <WorkspacePageFrame title="Overview" hidePageHeader>
      <div className="min-w-0 max-w-full space-y-4">
        {/* EXECUTIVE GREETING & FILTER TOOLBAR */}
        <header className="flex flex-col gap-3 pb-1 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1
              className="ui-font-display text-[22px] font-semibold tracking-tight sm:text-[25px]"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {greeting}, {firstName}
            </h1>
            <p className="mt-0.5 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
              Here&apos;s your revenue assurance and digital-shelf summary across all marketplaces.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {role!=="agency"&&!sampleMode&&<Link href="/growth/weekly" className="ui-btn-secondary px-3 text-xs">Weekly report</Link>}
            <InlineReportDateFilter />

            <div className="w-36 sm:w-40">
              <Select
                value={platformFilter}
                onChange={setPlatformFilter}
                options={PLATFORM_OPTIONS}
                size="sm"
                ariaLabel="Filter overview by marketplace"
              />
            </div>

            <div
              role="group"
              aria-label="Dashboard data mode"
              className="inline-flex items-center rounded-lg border p-0.5 text-[12px]"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-1)",
              }}
            >
              <button
                type="button"
                aria-pressed={!sampleMode}
                onClick={() => setSampleMode(false)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition-colors"
                style={{
                  backgroundColor: !sampleMode ? "var(--ui-mint-wash)" : "transparent",
                  color: !sampleMode ? "var(--ui-mint-text)" : "var(--ui-text-muted)",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: !sampleMode
                      ? "var(--ui-mint-text)"
                      : "var(--ui-text-subtle)",
                  }}
                />
                <span>Live</span>
              </button>
              <button
                type="button"
                aria-pressed={sampleMode}
                onClick={() => setSampleMode(true)}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors"
                style={{
                  backgroundColor: sampleMode ? "var(--ui-brand-bg)" : "transparent",
                  color: sampleMode ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                }}
              >
                <Eye size={12} />
                <span>Sample preview</span>
              </button>
            </div>

            <button
              type="button"
              aria-expanded={guideOpen}
              aria-label="Toggle overview guide"
              title="Overview guide"
              onClick={() => setGuideOpen((v) => !v)}
              className="ui-btn-secondary px-2 text-[12px]"
              style={{ minHeight: "32px" }}
            >
              <BookOpen size={13.5} />
            </button>

            <button
              type="button"
              aria-label="Refresh overview"
              title="Refresh overview"
              onClick={() => setCycle((n) => n + 1)}
              className="ui-btn-secondary px-2 text-[12px]"
              style={{ minHeight: "32px" }}
            >
              <RefreshCw size={13.5} />
            </button>
          </div>
        </header>

        {guideOpen && navMeta?.guide && (
          <div
            className="ui-surface-2 border-l-4 px-4 py-3 text-[12.5px] leading-5"
            style={{ borderLeftColor: "var(--ui-brand-bg)" }}
          >
            <strong style={{ color: "var(--ui-text-primary)" }}>How to use Overview: </strong>
            <span style={{ color: "var(--ui-text-muted)" }}>{navMeta.guide}</span>
          </div>
        )}

        {/* Sample Preview Disclosure Bar */}
        {sampleMode && (
          <div
            className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 border-l-4 px-4 py-2.5 text-[12.5px]"
            style={{
              borderLeftColor: "var(--ui-brand-bg)",
              backgroundColor: "var(--ui-brand-wash)",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label="Sample data · fictitious" tone="brand" />
              <span className="font-medium" style={{ color: "var(--ui-text-primary)" }}>
                Populated executive preview across Blinkit, Zepto, Swiggy Instamart, BigBasket, and Flipkart Minutes.
              </span>
              <span style={{ color: "var(--ui-text-muted)" }}>
                Your live workspace records remain untouched.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {canRoleAccess(role, ["founder", "ca", "ops"]) && (
                <Link
                  href="/imports"
                  className="ui-btn-primary px-3 text-[12px]"
                  style={{ minHeight: "30px" }}
                >
                  <Upload size={12.5} />
                  <span>Import real report</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSampleMode(false)}
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "30px" }}
              >
                Back to live
              </button>
            </div>
          </div>
        )}

        {error && !sampleMode ? (
          <div
            className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]"
            role="alert"
          >
            <span style={{ color: "var(--ui-coral-text)" }}>{error}</span>
            <button
              type="button"
              className="ui-btn-secondary px-3 text-[12px]"
              onClick={() => setCycle((n) => n + 1)}
            >
              <RefreshCw size={13} />
              <span>Retry</span>
            </button>
          </div>
        ) : loading && !growth && !workspaceData && !sampleMode ? (
          <div
            className="ui-surface-1 p-6 text-[13px]"
            style={{ color: "var(--ui-text-muted)" }}
            role="status"
          >
            Loading executive command center signals…
          </div>
        ) : (
          <>
            {/* ROW 1: 4 TINTED GRADIENT HERO KPI CARDS */}
            <section
              aria-label="Primary revenue assurance metrics"
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
            >
              {/* Hero Card 1: Recoverable Leakage (Coral Blush Tint) */}
              <Link
                href="/reconciliation?tab=claims"
                className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-coral-icon-bg)",
                    color: "var(--ui-coral-text)",
                  }}
                >
                  <Coins size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Recoverable Leakage
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                      style={{ color: "var(--ui-text-primary)" }}
                      title={recDet.fullText}
                    >
                      {recDet.text}
                    </span>
                    {(activeKpis?.urgentDeadlines ?? 0) > 0 ? (
                      <StatusPill
                        label={`${activeKpis?.urgentDeadlines} urgent`}
                        tone="coral"
                      />
                    ) : (activeKpis?.openDisputes ?? 0) > 0 ? (
                      <StatusPill label="Active" tone="amber" />
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {activeKpis?.openDisputes ?? 0} active claims · {activeKpis?.urgentDeadlines ?? 0} due &lt;24h
                  </p>
                </div>
              </Link>

              {/* Hero Card 2: Bank UTR Shortfall (Cerulean Sky Tint) */}
              <Link
                href={
                  role === "agency"
                    ? "/reconciliation"
                    : "/reconciliation?tab=bank-utr"
                }
                className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-sky-icon-bg)",
                    color: "var(--ui-sky-text)",
                  }}
                >
                  <Landmark size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Bank UTR Shortfall
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                      style={{ color: "var(--ui-text-primary)" }}
                      title={utrDet.fullText}
                    >
                      {utrDet.text}
                    </span>
                    {(activeKpis?.bankUtrMatchedCount ?? 0) > 0 && (
                      <StatusPill label="UTR linked" tone="mint" />
                    )}
                  </div>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {activeKpis?.bankUtrMatchedCount ?? 0} NEFT/RTGS UTRs verified
                  </p>
                </div>
              </Link>

              {/* Hero Card 3: Strictly Role-Gated (Net Contribution for founder/ca; Stockouts for ops; Catalogue for agency) */}
              {showCosts ? (
                <Link
                  href={
                    netDet && (netVal !== 0 || sampleMode)
                      ? "/profitability"
                      : "/skus"
                  }
                  className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                      color: "var(--ui-mint-text)",
                    }}
                  >
                    <TrendingUp size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                      Net Contribution
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                        style={{ color: "var(--ui-mint-text)" }}
                        title={netDet?.fullText}
                      >
                        {netDet && (netVal !== 0 || sampleMode)
                          ? netDet.text
                          : (activeKpis?.skuCount ?? 0) > 0
                            ? "Add costs →"
                            : "—"}
                      </span>
                      {netPct !== null &&
                        netPct !== undefined &&
                        (netVal !== 0 || sampleMode) && (
                          <StatusPill
                            label={`↗ ${netPct.toFixed(1)}% margin`}
                            tone="mint"
                            hideIcon
                          />
                        )}
                    </div>
                    <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {netDet && (netVal !== 0 || sampleMode)
                        ? "After fees, ads, deductions & COGS"
                        : "Add SKU landed costs to unlock"}
                    </p>
                  </div>
                </Link>
              ) : role === "ops" ? (
                <Link
                  href="/dark-stores"
                  className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                      color: "var(--ui-mint-text)",
                    }}
                  >
                    <Store size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                      Store & PIN Stockouts
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {activeGrowth?.pins?.storeOutages ??
                          activeKpis?.pinCodeOosCount ??
                          0}
                      </span>
                      <StatusPill label="Dark-store radar" tone="mint" hideIcon />
                    </div>
                    <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      Across {activeGrowth?.pins?.stores ?? 0} verified dark stores
                    </p>
                  </div>
                </Link>
              ) : (
                <Link
                  href="/skus"
                  className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                      color: "var(--ui-mint-text)",
                    }}
                  >
                    <Boxes size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                      Active SKU Catalogue
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {activeKpis?.skuCount ?? 0}
                      </span>
                      <StatusPill label="Catalogue" tone="mint" hideIcon />
                    </div>
                    <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {activeKpis?.outrightCount ?? 0} outright · {activeKpis?.sorCount ?? 0} SOR
                    </p>
                  </div>
                </Link>
              )}

              {/* Hero Card 4: 7-day Ad ROAS (Royal Iris Lavender Tint) */}
              <Link
                href="/growth/ads"
                className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <Megaphone size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    7-day Ad ROAS
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="ui-font-mono text-[23px] font-bold leading-7 tracking-tight tabular-nums"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      {roasFmt(activeGrowth?.ads.roas)}
                    </span>
                    {(activeKpis?.adSavingsDailyInr ?? 0) > 0 && (
                      <StatusPill
                        label={`${formatInr(activeKpis?.adSavingsDailyInr ?? 0)}/d saved`}
                        tone="mint"
                        hideIcon
                      />
                    )}
                  </div>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {activeGrowth?.ads.end
                      ? `${adSpendDet.text} spend · ${activeGrowth.ads.open} AI actions`
                      : "Import Blinkit / Zepto / Instamart ads"}
                  </p>
                </div>
              </Link>
            </section>

            {/* ROW 2: DUAL-AREA SVG TREND CHART + MARKETPLACE LEAKAGE DONUT CHART */}
            <div className="grid gap-4 xl:grid-cols-[1.64fr_1fr]">
              {sampleMode ? <DualAreaTrendChart
                points={trendBundle.points}
                hasValues={trendBundle.hasValues}
                secondaryLabel="Net Contribution"
                totalGmvInr={trendBundle.totalGmvInr}
                totalSecondaryInr={trendBundle.totalSecondaryInr}
                gmvDeltaPct={trendBundle.gmvDeltaPct}
                secondaryDeltaPct={trendBundle.secondaryDeltaPct}
                horizon={horizon}
                onHorizonChange={setHorizon}
                onEnableSample={() => setSampleMode(true)}
                sampleMode={sampleMode}
              /> : (
                <section className={executiveStyles.panel}>
                  <h2>Gross sales &amp; net contribution</h2>
                  <Plot
                    points={financePoints((activeFinChannels ?? []).filter(c =>
                      platformFilter === "ALL" || toCanonicalPlatform(c.platform) === platformFilter
                    ), Boolean(workspaceData?.rbac.canViewCogs && !workspaceData.kpis.missingCosts?.length))}
                    mode="market"
                    labels={["Gross sales", "Net contribution"]}
                    empty="No settlements for this selection"
                    action={<button className={executiveStyles.textButton} onClick={() => setSampleMode(true)}>Sample preview</button>}
                  />
                  <small>All recorded settlements by marketplace · Net requires complete costs</small>
                </section>
              )}

              {/* Right: Leakage Distribution by Marketplace Donut Ring */}
              <section className="ui-surface-1 flex min-w-0 flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2
                      className="text-[15px] font-semibold tracking-tight"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Leakage Distribution by Marketplace
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Click any channel slice to filter matrix & SLA disputes.
                    </p>
                  </div>
                  {platformFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setPlatformFilter("ALL")}
                      className="text-[11.5px] font-semibold hover:underline"
                      style={{ color: "var(--ui-brand-text)" }}
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="my-4 flex flex-col items-center gap-5 sm:flex-row">
                  {/* SVG Donut */}
                  <div className="relative h-40 w-40 shrink-0">
                    <svg
                      viewBox="0 0 180 180"
                      className="h-full w-full -rotate-90"
                      role="img"
                      aria-label="Leakage distribution donut chart"
                    >
                      <circle
                        cx="90"
                        cy="90"
                        r="66"
                        fill="none"
                        stroke="var(--ui-surface-3)"
                        strokeWidth="22"
                      />
                      {donutSegments.map((seg) => {
                        const dash =
                          donutSegments.length === 1
                            ? 100
                            : Math.max(0.5, seg.pctShare - 0.8);
                        const dimmed =
                          platformFilter !== "ALL" &&
                          platformFilter !== seg.platform;
                        return (
                          <circle
                            key={seg.platform}
                            cx="90"
                            cy="90"
                            r="66"
                            fill="none"
                            pathLength="100"
                            stroke={seg.color}
                            strokeWidth="22"
                            strokeDasharray={`${dash} 100`}
                            strokeDashoffset={-seg.offset}
                            opacity={dimmed ? 0.24 : 1}
                            className="cursor-pointer transition-opacity"
                            onClick={() =>
                              setPlatformFilter(
                                platformFilter === seg.platform
                                  ? "ALL"
                                  : seg.platform,
                              )
                            }
                          />
                        );
                      })}
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <p
                        className="ui-font-mono text-[18px] font-bold leading-5 tracking-tight tabular-nums"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {formatInr(totalChannelLeakage, { compact: true })}
                      </p>
                      <p
                        className="mt-0.5 text-[10.5px] font-medium"
                        style={{ color: "var(--ui-text-muted)" }}
                      >
                        Total Leakage
                      </p>
                    </div>
                  </div>

                  {/* Donut Legend Breakdown */}
                  <div className="w-full min-w-0 flex-1 space-y-2">
                    {donutSegments.length > 0 ? (
                      donutSegments.map((seg) => {
                        const active = platformFilter === seg.platform;
                        return (
                          <button
                            key={seg.platform}
                            type="button"
                            onClick={() =>
                              setPlatformFilter(active ? "ALL" : seg.platform)
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors"
                            style={{
                              backgroundColor: active
                                ? "var(--ui-brand-wash)"
                                : "transparent",
                            }}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: seg.color }}
                              />
                              <span
                                className="truncate font-medium"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {seg.shortPlatform}
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-3">
                              <span
                                className="ui-font-mono text-[12px] font-semibold"
                                style={{ color: "var(--ui-text-muted)" }}
                              >
                                {seg.roundedPct}%
                              </span>
                              <span
                                className="ui-font-mono w-16 text-right text-[12.5px] font-semibold tabular-nums"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {formatInr(seg.amountInr, { compact: true })}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div
                        className="rounded-xl border p-3 text-[12px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                          color: "var(--ui-text-muted)",
                        }}
                      >
                        <p>No channel discrepancies recorded yet.</p>
                        {!sampleMode && (
                          <button
                            type="button"
                            onClick={() => setSampleMode(true)}
                            className="mt-1.5 font-semibold hover:underline"
                            style={{ color: "var(--ui-brand-text)" }}
                          >
                            Load sample breakdown →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center justify-between border-t pt-2.5 text-[11.5px]"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  <span style={{ color: "var(--ui-text-subtle)" }}>
                    {activeGrowth?.dataHealth?.expected
                      ? `${activeGrowth.dataHealth.expected - activeGrowth.dataHealth.gaps}/${activeGrowth.dataHealth.expected} feeds current`
                      : "All 5 quick-commerce channels supported"}
                  </span>
                  <Link
                    href="/reconciliation"
                    className="font-semibold hover:underline"
                    style={{ color: "var(--ui-brand-text)" }}
                  >
                    Open ledger →
                  </Link>
                </div>
              </section>
            </div>

            {/* ROW 3: ASYMMETRIC BENTO — Left (4 Compact Pulse Tiles + Omnichannel Matrix) | Right (Priority SLA Queue + Ops Tabs) */}
            <div className="grid items-start gap-4 xl:grid-cols-[1.64fr_1fr]">
              {/* LEFT STACK */}
              <div className="min-w-0 space-y-4">
                {/* 4 Compact Icon-Badge Pulse Tiles */}
                <section
                  aria-label="Digital shelf and statutory pulse"
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <Link
                    href="/availability"
                    className="ui-surface-1 flex min-w-0 items-start gap-2.5 p-3.5 transition-colors hover:opacity-95"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: "var(--ui-brand-wash)",
                        color: "var(--ui-brand-text)",
                      }}
                    >
                      <MapPin size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                        PIN Availability
                      </p>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <span
                          className="ui-font-mono text-[18px] font-bold tabular-nums"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {pct(activeGrowth?.pins?.availability)}
                        </span>
                        <span className="truncate text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                          {activeGrowth?.pins
                            ? `${activeGrowth.pins.known}/${activeGrowth.pins.total} listings`
                            : "0/0 listings"}
                        </span>
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/growth/search-rank"
                    className="ui-surface-1 flex min-w-0 items-start gap-2.5 p-3.5 transition-colors hover:opacity-95"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: "var(--ui-brand-wash)",
                        color: "var(--ui-brand-text)",
                      }}
                    >
                      <Layers size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                        Top-10 Shelf Share
                      </p>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <span
                          className="ui-font-mono text-[18px] font-bold tabular-nums"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {pct(activeGrowth?.search.share)}
                        </span>
                        <span className="truncate text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                          {(activeGrowth?.search.drops ?? 0) > 0
                            ? `${activeGrowth?.search.drops} drops`
                            : "Organic + Ad"}
                        </span>
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/growth/pricing"
                    className="ui-surface-1 flex min-w-0 items-start gap-2.5 p-3.5 transition-colors hover:opacity-95"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: "var(--ui-coral-wash)",
                        color: "var(--ui-coral-text)",
                      }}
                    >
                      <Tag size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                        Price & Undercuts
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span
                          className="ui-font-mono text-[18px] font-bold tabular-nums"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {activeGrowth?.pricing.latest
                            ? String(activeGrowth.pricing.alerts)
                            : "0"}
                        </span>
                        <StatusPill
                          label={
                            (activeGrowth?.pricing.undercuts ?? 0) > 0
                              ? `${activeGrowth?.pricing.undercuts} undercuts`
                              : "Parity watch"
                          }
                          tone={
                            (activeGrowth?.pricing.undercuts ?? 0) > 0
                              ? "coral"
                              : "brand"
                          }
                          hideIcon
                        />
                      </div>
                    </div>
                  </Link>

                  {canFinance ? (
                    <Link
                      href="/tax"
                      className="ui-surface-1 flex min-w-0 items-start gap-2.5 p-3.5 transition-colors hover:opacity-95"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: "var(--ui-sky-wash)",
                          color: "var(--ui-sky-text)",
                        }}
                      >
                        <ShieldCheck size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                          Statutory & Drift Audit
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span
                            className="ui-font-mono text-[18px] font-bold tabular-nums"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {formatInr(
                              (activeTax?.totalUnclaimedStatutoryCashInr ??
                                (activeKpis?.section52TcsInr ?? 0) +
                                  (activeKpis?.section194OTdsInr ?? 0)) +
                                (activeDrift?.totalOverchargeRecoverableInr ?? 0),
                              { compact: true },
                            )}
                          </span>
                          <StatusPill
                            label={
                              activeTax
                                ? `${activeTax.complianceScorePct}% tied`
                                : "GSTR · 26AS"
                            }
                            tone={
                              activeTax && activeTax.complianceScorePct < 80
                                ? "amber"
                                : "mint"
                            }
                            hideIcon
                          />
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      href="/reconciliation"
                      className="ui-surface-1 flex min-w-0 items-start gap-2.5 p-3.5 transition-colors hover:opacity-95"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: "var(--ui-sky-wash)",
                          color: "var(--ui-sky-text)",
                        }}
                      >
                        <GitCompareArrows size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                          Claims Suspense & CNs
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span
                            className="ui-font-mono text-[18px] font-bold tabular-nums"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {formatInr(
                              (activeKpis?.claimsSuspenseInr ?? 0) +
                                (activeKpis?.cnPendingInr ?? 0),
                              { compact: true },
                            )}
                          </span>
                          <StatusPill label="Pending" tone="sky" hideIcon />
                        </div>
                      </div>
                    </Link>
                  )}
                </section>

                {/* Omnichannel Command Matrix */}
                <section className="ui-surface-1 flex min-w-0 flex-col overflow-hidden">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
                    style={{ borderColor: "var(--ui-rule)" }}
                  >
                    <div>
                      <h2
                        className="text-[15px] font-semibold tracking-tight"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        Omnichannel Command Matrix
                      </h2>
                      <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Payout leakage, PIN stock availability, search rank drops, price alerts, and 7-day ad ROAS per channel.
                      </p>
                    </div>
                    {canRoleAccess(role, ["founder", "ca", "ops"]) && (
                      <Link
                        href="/imports"
                        className="ui-btn-secondary px-3 text-[12px]"
                        style={{ minHeight: "32px" }}
                      >
                        <FileUp size={13} />
                        <span>Import CSV / XLSX</span>
                      </Link>
                    )}
                  </div>

                  {/* Mobile Stacked Channel Cards (<640px) */}
                  <div className="divide-y sm:hidden" style={{ borderColor: "var(--ui-rule)" }}>
                    {visibleChannels.map((row) => {
                      const isSelected = platformFilter === row.platform;
                      const badge = MONOGRAM_STYLES[row.platform];
                      return (
                        <button
                          key={row.platform}
                          type="button"
                          onClick={() =>
                            setPlatformFilter(isSelected ? "ALL" : row.platform)
                          }
                          className="block w-full px-4 py-3 text-left"
                          style={{
                            backgroundColor: isSelected
                              ? "var(--ui-brand-wash)"
                              : undefined,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold"
                                style={{
                                  backgroundColor: badge.bg,
                                  color: badge.fg,
                                }}
                              >
                                {row.monogram}
                              </span>
                              <span
                                className="truncate text-[13px] font-semibold"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {row.platform}
                              </span>
                            </div>
                            <span
                              className="ui-font-mono text-[12px] font-semibold tabular-nums"
                              style={{ color: "var(--ui-mint-text)" }}
                            >
                              ROAS {roasFmt(row.roas)}
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2 text-[11.5px]">
                            <div>
                              <span style={{ color: "var(--ui-text-subtle)" }}>Gross</span>
                              <p
                                className="ui-font-mono font-medium tabular-nums"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {row.grossSalesInr
                                  ? formatInr(row.grossSalesInr, { compact: true })
                                  : "—"}
                              </p>
                            </div>
                            <div>
                              <span style={{ color: "var(--ui-text-subtle)" }}>Leakage</span>
                              <p
                                className="ui-font-mono font-medium tabular-nums"
                                style={{
                                  color:
                                    (row.leakageInr ?? 0) > 0
                                      ? "var(--ui-amber-text)"
                                      : "var(--ui-text-subtle)",
                                }}
                              >
                                {row.leakageInr
                                  ? formatInr(row.leakageInr, { compact: true })
                                  : "—"}
                              </p>
                            </div>
                            <div>
                              <span style={{ color: "var(--ui-text-subtle)" }}>In-Stock</span>
                              <p
                                className="ui-font-mono font-medium tabular-nums"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {pct(row.availability)}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Desktop/Tablet Table (>=640px) */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full whitespace-nowrap text-left text-[12.5px]">
                      <thead>
                        <tr
                          className="border-b text-[11.5px]"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                            color: "var(--ui-text-muted)",
                          }}
                        >
                          <th className="px-4 py-2.5 font-semibold">Marketplace</th>
                          <th className="px-2.5 py-2.5 text-right font-semibold">Gross</th>
                          <th className="px-2.5 py-2.5 text-right font-semibold">Leakage</th>
                          {showCosts && (
                            <th className="px-2.5 py-2.5 text-right font-semibold">
                              Net Margin
                            </th>
                          )}
                          <th className="px-2.5 py-2.5 font-semibold">In-Stock</th>
                          <th className="px-2.5 py-2.5 text-center font-semibold">Signals</th>
                          <th className="px-4 py-2.5 text-right font-semibold">7d ROAS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                        {visibleChannels.map((row) => {
                          const isSelected = platformFilter === row.platform;
                          const badge = MONOGRAM_STYLES[row.platform];
                          return (
                            <tr
                              key={row.platform}
                              onClick={() =>
                                setPlatformFilter(isSelected ? "ALL" : row.platform)
                              }
                              className="cursor-pointer transition-colors"
                              style={{
                                backgroundColor: isSelected
                                  ? "var(--ui-brand-wash)"
                                  : undefined,
                              }}
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold shadow-xs"
                                    style={{
                                      backgroundColor: badge.bg,
                                      color: badge.fg,
                                    }}
                                  >
                                    {row.monogram}
                                  </span>
                                  <span
                                    className="font-semibold"
                                    style={{ color: "var(--ui-text-primary)" }}
                                  >
                                    {row.platform}
                                  </span>
                                  {!row.hasData && (
                                    <StatusPill
                                      label="Awaiting"
                                      tone="brand"
                                      hideIcon
                                    />
                                  )}
                                </div>
                              </td>
                              <td
                                className="ui-font-mono px-2.5 py-3 text-right font-semibold tabular-nums"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {row.grossSalesInr !== null && row.grossSalesInr > 0
                                  ? formatInr(row.grossSalesInr, { compact: true })
                                  : "—"}
                              </td>
                              <td
                                className="ui-font-mono px-2.5 py-3 text-right font-semibold tabular-nums"
                                style={{
                                  color:
                                    (row.leakageInr ?? 0) > 0
                                      ? "var(--ui-amber-text)"
                                      : "var(--ui-text-subtle)",
                                }}
                              >
                                {row.leakageInr !== null && row.leakageInr > 0
                                  ? formatInr(row.leakageInr, { compact: true })
                                  : "—"}
                              </td>
                              {showCosts && (
                                <td
                                  className="ui-font-mono px-2.5 py-3 text-right font-semibold tabular-nums"
                                  style={{
                                    color:
                                      row.netMarginInr !== null &&
                                      row.netMarginInr > 0
                                        ? "var(--ui-mint-text)"
                                        : "var(--ui-text-subtle)",
                                  }}
                                >
                                  {row.netMarginInr !== null &&
                                  row.netMarginInr !== 0
                                    ? formatInr(row.netMarginInr, { compact: true })
                                    : "—"}
                                </td>
                              )}
                              <td className="px-2.5 py-3">
                                {row.availability !== null ? (
                                  <div className="flex items-center gap-1.5">
                                    <div
                                      className="h-1.5 w-11 overflow-hidden rounded-full"
                                      style={{ backgroundColor: "var(--ui-surface-3)" }}
                                    >
                                      <div
                                        className="h-full rounded-full"
                                        style={{
                                          width: `${row.availability}%`,
                                          backgroundColor:
                                            row.availability >= 90
                                              ? "var(--ui-mint-text)"
                                              : "var(--ui-amber-text)",
                                        }}
                                      />
                                    </div>
                                    <span
                                      className="ui-font-mono text-[11.5px] tabular-nums"
                                      style={{ color: "var(--ui-text-primary)" }}
                                    >
                                      {row.availability}%
                                    </span>
                                  </div>
                                ) : (
                                  <span style={{ color: "var(--ui-text-subtle)" }}>—</span>
                                )}
                              </td>
                              <td className="px-2.5 py-3 text-center">
                                {row.rankDrops > 0 || row.priceAlerts > 0 ? (
                                  <div className="inline-flex items-center gap-1">
                                    {row.rankDrops > 0 && (
                                      <StatusPill
                                        tone="amber"
                                        label={`${row.rankDrops}r`}
                                        hideIcon
                                      />
                                    )}
                                    {row.priceAlerts > 0 && (
                                      <StatusPill
                                        tone="coral"
                                        label={`${row.priceAlerts}p`}
                                        hideIcon
                                      />
                                    )}
                                  </div>
                                ) : row.hasData ? (
                                  <StatusPill tone="mint" label="Clean" />
                                ) : (
                                  <span style={{ color: "var(--ui-text-subtle)" }}>—</span>
                                )}
                              </td>
                              <td
                                className="ui-font-mono px-4 py-3 text-right font-semibold tabular-nums"
                                style={{
                                  color:
                                    row.roas !== null && row.roas >= 3.5
                                      ? "var(--ui-mint-text)"
                                      : "var(--ui-text-primary)",
                                }}
                              >
                                {roasFmt(row.roas)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-2.5 text-[11.5px]"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <Link
                      href="/dark-stores"
                      className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      <Store size={13} style={{ color: "var(--ui-brand-text)" }} />
                      <span>
                        {activeGrowth?.pins?.storeLines
                          ? `${activeGrowth.pins.storeOutages} out-of-stock dark-store lines · ${activeGrowth.pins.stores} verified stores`
                          : "Configure dark-store & PIN inventory coverage"}
                      </span>
                      <ArrowRight size={12} />
                    </Link>

                    {ingestEmail && (
                      <button
                        type="button"
                        onClick={copyIngestAddress}
                        className="inline-flex items-center gap-1.5 font-medium"
                        style={{ color: "var(--ui-text-muted)" }}
                      >
                        <span className="ui-font-mono max-w-48 truncate">
                          {ingestEmail}
                        </span>
                        {copiedIngest ? (
                          <Check size={12} style={{ color: "var(--ui-mint-text)" }} />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    )}
                  </div>
                </section>
              </div>

              {/* RIGHT STACK: Priority SLA & Action Queue + Executive Operations Tabs */}
              <div className="min-w-0 space-y-4">
                {/* Priority SLA & Action Queue */}
                <section className="ui-surface-1 flex min-w-0 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: "var(--ui-brand-wash)",
                          color: "var(--ui-brand-text)",
                        }}
                      >
                        <Zap size={14} />
                      </span>
                      <div>
                        <h2
                          className="text-[14.5px] font-semibold tracking-tight"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          Priority SLA & Action Queue
                        </h2>
                        <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                          Earliest marketplace dispute cutoffs and live shelf alerts.
                        </p>
                      </div>
                    </div>
                    {canRoleAccess(role, ["founder", "ca", "ops"]) && (
                      <Link
                        href="/claims"
                        className="shrink-0 text-[12px] font-semibold hover:underline"
                        style={{ color: "var(--ui-brand-text)" }}
                      >
                        Claims Desk →
                      </Link>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {filteredExceptions.slice(0, 3).map((exc) => (
                      <button
                        key={exc.id}
                        type="button"
                        onClick={() => setSelectedException(exc)}
                        className="flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="ui-font-mono text-[12px] font-bold"
                              style={{ color: "var(--ui-text-primary)" }}
                            >
                              {exc.poNumber}
                            </span>
                            <StatusPill
                              label={exc.platform}
                              tone="neutral"
                              hideIcon
                            />
                            <StatusPill
                              label={`${exc.deadlineHours}h SLA`}
                              tone={exc.deadlineHours <= 24 ? "coral" : "amber"}
                            />
                          </div>
                          <p
                            className="mt-1 truncate text-[12px] font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {exc.issueType}
                          </p>
                          <p
                            className="truncate text-[11px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {exc.sku} · {exc.model}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className="ui-font-mono text-[13.5px] font-bold tabular-nums"
                            style={{ color: "var(--ui-amber-text)" }}
                          >
                            {formatInr(exc.outstandingInr ?? exc.amountInr)}
                          </p>
                          <span
                            className="mt-1 inline-block text-[11px] font-semibold"
                            style={{ color: "var(--ui-brand-text)" }}
                          >
                            Inspect →
                          </span>
                        </div>
                      </button>
                    ))}

                    {(activeGrowth?.tasks ?? []).slice(0, 2).map((task) => (
                      <Link
                        key={task.href + task.title}
                        href={task.href}
                        className="flex min-w-0 items-start justify-between gap-2.5 rounded-xl border p-3 transition-colors"
                        style={{ borderColor: "var(--ui-rule)" }}
                      >
                        <div className="min-w-0">
                          <p
                            className="truncate text-[12px] font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {task.title}
                          </p>
                          <p
                            className="mt-0.5 line-clamp-1 text-[11px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {task.detail}
                          </p>
                        </div>
                        <ArrowUpRight
                          size={14}
                          className="mt-0.5 shrink-0"
                          style={{ color: "var(--ui-brand-text)" }}
                        />
                      </Link>
                    ))}

                    {filteredExceptions.length === 0 &&
                      (activeGrowth?.tasks.length ?? 0) === 0 && (
                        <div
                          className="rounded-xl border p-4"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                          }}
                        >
                          <div className="flex items-start gap-2.5">
                            <Clock3
                              size={16}
                              className="mt-0.5 shrink-0"
                              style={{ color: "var(--ui-mint-text)" }}
                            />
                            <div>
                              <p
                                className="text-[12.5px] font-semibold"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                Zero overdue SLA disputes
                              </p>
                              <p
                                className="mt-0.5 text-[11.5px] leading-4"
                                style={{ color: "var(--ui-text-muted)" }}
                              >
                                Upload a settlement or GRN file to auto-detect short receipts and expiring portal claim windows.
                              </p>
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {canRoleAccess(role, ["founder", "ca", "ops"]) && (
                              <Link
                                href="/imports"
                                className="ui-btn-primary px-3 text-[11.5px]"
                                style={{ minHeight: "30px" }}
                              >
                                <Upload size={12} />
                                <span>Upload report</span>
                              </Link>
                            )}
                            {!sampleMode && (
                              <button
                                type="button"
                                onClick={() => setSampleMode(true)}
                                className="ui-btn-secondary px-2.5 text-[11.5px]"
                                style={{ minHeight: "30px" }}
                              >
                                <Eye size={12} />
                                <span>Preview SLA queue</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                </section>

                {/* Compact Tabbed Executive Operations Dock (Waterfall | Readiness | Desks) */}
                <section className="ui-surface-1 flex min-w-0 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="Operations summary tabs"
                      className="inline-flex items-center rounded-lg border p-0.5 text-[11.5px]"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                      }}
                    >
                      {(
                        [
                          ["waterfall", "Settlement Waterfall"],
                          ["readiness", `Readiness ${readinessPct}%`],
                          ["desks", "Desks"],
                        ] as const
                      ).map(([id, label]) => {
                        const active = opsTab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setOpsTab(id)}
                            className="rounded-md px-2.5 py-1 font-semibold transition-colors"
                            style={{
                              backgroundColor: active
                                ? "var(--ui-surface-1)"
                                : "transparent",
                              color: active
                                ? "var(--ui-text-primary)"
                                : "var(--ui-text-muted)",
                              boxShadow: active ? "var(--ui-shadow-sm)" : "none",
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {opsTab === "waterfall" && (
                    <div className="mt-3 space-y-2">
                      {waterfallRows.map((w) => (
                        <Link
                          key={w.label}
                          href={w.href}
                          className="block rounded-lg border p-2.5 transition-colors"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                          }}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className="truncate text-[11.5px] font-medium"
                              style={{ color: "var(--ui-text-primary)" }}
                            >
                              {w.label}
                            </span>
                            <span
                              className="ui-font-mono shrink-0 text-[12.5px] font-semibold tabular-nums"
                              style={{ color: "var(--ui-text-primary)" }}
                            >
                              {formatInr(w.amountInr)}
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: "var(--ui-surface-3)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${w.pctWidth}%`,
                                backgroundColor: w.color,
                              }}
                            />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {opsTab === "readiness" && (
                    <div className="mt-3">
                      <div
                        className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--ui-surface-3)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${readinessPct}%`,
                            backgroundColor: "var(--ui-brand-bg)",
                          }}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        {checklistSteps.map((step) => (
                          <Link
                            key={step.title + step.href}
                            href={step.href}
                            className="flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px]"
                            style={{
                              borderColor: "var(--ui-rule)",
                              color: step.done
                                ? "var(--ui-text-muted)"
                                : "var(--ui-text-primary)",
                            }}
                          >
                            {step.done ? (
                              <CheckCircle2
                                size={13}
                                className="shrink-0"
                                style={{ color: "var(--ui-mint-text)" }}
                              />
                            ) : (
                              <Circle
                                size={13}
                                className="shrink-0"
                                style={{ color: "var(--ui-text-subtle)" }}
                              />
                            )}
                            <span className="truncate">{step.title}</span>
                            <ArrowUpRight
                              size={12}
                              className="ml-auto shrink-0"
                              style={{ color: "var(--ui-text-subtle)" }}
                            />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {opsTab === "desks" && (
                    <div className="mt-3 grid gap-1.5">
                      {launchpadTiles.map((tile) => {
                        const Icon = tile.icon;
                        return (
                          <Link
                            key={tile.href}
                            href={tile.href}
                            className="flex min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-2"
                            style={{ borderColor: "var(--ui-rule)" }}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <Icon
                                size={14}
                                className="shrink-0"
                                style={{ color: "var(--ui-brand-text)" }}
                              />
                              <div className="min-w-0">
                                <p
                                  className="truncate text-[12px] font-semibold"
                                  style={{ color: "var(--ui-text-primary)" }}
                                >
                                  {tile.title}
                                </p>
                                <p
                                  className="truncate text-[11px]"
                                  style={{ color: "var(--ui-text-muted)" }}
                                >
                                  {tile.detail}
                                </p>
                              </div>
                            </div>
                            <StatusPill
                              label={tile.metric}
                              tone={tile.tone}
                              hideIcon
                            />
                          </Link>
                        );
                      })}

                      {portfolio && portfolio.brands.length > 1 && (
                        <div
                          className="mt-2 border-t pt-2"
                          style={{ borderColor: "var(--ui-rule)" }}
                        >
                          <p
                            className="mb-1.5 text-[11px] font-semibold"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            Switch brand ({portfolio.totalBrands} workspaces)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {portfolio.brands.slice(0, 4).map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  if (!b.isActive) switchOrganization(b.id);
                                }}
                                className="rounded-md border px-2 py-1 text-[11px] font-medium"
                                style={{
                                  borderColor: b.isActive
                                    ? "var(--ui-brand-text)"
                                    : "var(--ui-rule)",
                                  backgroundColor: b.isActive
                                    ? "var(--ui-brand-wash)"
                                    : "transparent",
                                  color: "var(--ui-text-primary)",
                                }}
                              >
                                {b.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Interactive Discrepancy Inspection Drawer */}
      <DetailDrawer
        open={Boolean(selectedException)}
        onClose={() => setSelectedException(null)}
        title={
          selectedException
            ? `${selectedException.poNumber} · ${selectedException.platform}`
            : "Discrepancy detail"
        }
        subtitle={
          selectedException
            ? `${selectedException.sku} (${selectedException.internalSku})`
            : undefined
        }
        footer={
          selectedException ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedException(null)}
                className="ui-btn-secondary px-3 text-[12.5px]"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                {canRoleAccess(role, ["founder", "ca", "ops"]) && (
                  <Link
                    href="/claims"
                    className="ui-btn-secondary px-3 text-[12.5px]"
                  >
                    Open Claims Desk
                  </Link>
                )}
                <Link
                  href="/reconciliation"
                  className="ui-btn-primary px-3 text-[12.5px]"
                >
                  <span>Inspect in Revenue Assurance</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedException && (
          <div className="space-y-4 text-[13px]">
            {sampleMode && (
              <div className="flex items-center gap-2">
                <StatusPill label="Sample data · fictitious" tone="brand" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label={statusLabelForDispute(selectedException.status)}
                tone={statusToneForDispute(selectedException.status)}
              />
              <StatusPill
                label={`${selectedException.deadlineHours}h remaining before SLA cutoff`}
                tone={selectedException.deadlineHours <= 24 ? "coral" : "amber"}
              />
              <StatusPill
                label={selectedException.model}
                tone="neutral"
                hideIcon
              />
            </div>

            <div
              className="rounded-xl border p-4"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
              }}
            >
              <p className="text-[11.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                Flagged discrepancy reason
              </p>
              <p
                className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold"
                style={{ color: "var(--ui-text-primary)" }}
              >
                <AlertTriangle size={15} style={{ color: "var(--ui-amber-text)" }} />
                <span>{selectedException.issueType}</span>
              </p>
              {selectedException.debitNoteNumber && (
                <p
                  className="ui-font-mono mt-1 text-[12px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  Debit Note: {selectedException.debitNoteNumber}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div
                className="rounded-lg border p-3"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <span className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                  PO Qty
                </span>
                <p
                  className="ui-font-mono mt-1 text-[16px] font-semibold tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {selectedException.poQty}
                </p>
              </div>
              <div
                className="rounded-lg border p-3"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <span className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                  Invoiced Qty
                </span>
                <p
                  className="ui-font-mono mt-1 text-[16px] font-semibold tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {selectedException.invoicedQty}
                </p>
              </div>
              <div
                className="rounded-lg border p-3"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <span className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                  GRN Accepted
                </span>
                <p
                  className="ui-font-mono mt-1 text-[16px] font-semibold tabular-nums"
                  style={{
                    color:
                      selectedException.grnAcceptedQty <
                      selectedException.invoicedQty
                        ? "var(--ui-coral-text)"
                        : "var(--ui-mint-text)",
                  }}
                >
                  {selectedException.grnAcceptedQty}
                </p>
              </div>
            </div>

            <div
              className="divide-y rounded-xl border"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              <div className="flex items-center justify-between px-4 py-2.5">
                <span style={{ color: "var(--ui-text-muted)" }}>Expected payout</span>
                <span
                  className="ui-font-mono font-medium tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {formatInr(selectedException.expectedPayoutInr, { decimals: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span style={{ color: "var(--ui-text-muted)" }}>Actual marketplace payout</span>
                <span
                  className="ui-font-mono font-medium tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {formatInr(selectedException.actualPayoutInr, { decimals: 2 })}
                </span>
              </div>
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ backgroundColor: "var(--ui-amber-wash)" }}
              >
                <span
                  className="font-semibold"
                  style={{ color: "var(--ui-amber-text)" }}
                >
                  Recoverable shortfall
                </span>
                <span
                  className="ui-font-mono text-[15px] font-semibold tabular-nums"
                  style={{ color: "var(--ui-amber-text)" }}
                >
                  {formatInr(
                    selectedException.outstandingInr ?? selectedException.amountInr,
                    { decimals: 2 },
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </WorkspacePageFrame>
  );
}
