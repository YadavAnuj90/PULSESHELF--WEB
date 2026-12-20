"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  MapPin,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  Warehouse,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
import {
  ProfileForm,
  ReportForm,
  type Profile,
  field,
  btn,
  green,
  card,
  channels,
} from "./StoreForms";

type Stock = {
  physical: number;
  reserved: number;
  blocked: number;
  inbound: number;
  sold: number;
  days: number;
  requested: number;
  filled: number;
  expiry: string;
  observed: string;
};

type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW" | "NONE";
type PerformanceTier = "TOP" | "HEALTHY" | "WATCH" | "CRITICAL" | "INSUFFICIENT_DATA";
type PriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

type Line = {
  sku: string;
  status: string;
  available: number | null;
  physical: number | null;
  reserved: number | null;
  blocked: number | null;
  inbound: number | null;
  requested: number | null;
  filled: number | null;
  salesWindowDays: number | null;
  velocity: number | null;
  cover: number | null;
  coverWithInbound: number | null;
  daysToExpiry: number | null;
  expiryStatus: string;
  shelfRisk: boolean;
  dead: boolean;
  targetDays: number;
  target: number | null;
  need: number | null;
  excess: number | null;
  forecast: number | null;
  forecast7dLow: number | null;
  forecast7dHigh: number | null;
  forecast14d: number | null;
  forecast30d: number | null;
  forecastConfidence: ConfidenceLevel;
  confidence: ConfidenceLevel;
  uncertaintyReasons: string[];
  fill: number | null;
  lastReport?: Stock;
  reportCurrent: boolean;
  observed?: number;
  episodes: number;
  oos: number;
  observations: number;
  availability: number | null;
  history: { at: number; status: string; qty?: number; source: string; stock?: Stock }[];
};

type Store = {
  id: string;
  platform: string;
  store: string;
  city: string;
  profile?: Profile;
  history: {
    at: string;
    active: boolean;
    verified: boolean;
    actor: string;
    capacity: number;
    pins: string[];
    city: string;
    evidence: string;
  }[];
  inferred: string[];
  lines: Line[];
  availability: number | null;
  fill: number | null;
  requestedTotal: number;
  filledTotal: number;
  physical: number;
  reserved: number;
  blocked: number;
  availableTotal: number;
  inbound: number;
  excessUnits: number;
  deadSkuCount: number;
  shelfRiskSkuCount: number;
  expiredSkuCount: number;
  utilizationPct: number | null;
  overCapacityBy: number;
  reported: number;
  room: number | null;
  forecast: number | null;
  forecast14d: number | null;
  forecast30d: number | null;
  recurring: number;
  stockoutEpisodesTotal: number;
  openedAt: string | null;
  closedAt: string | null;
  lastLifecycleAction: string;
  confidence: ConfidenceLevel;
  uncertaintyReasons: string[];
  performanceScore: number | null;
  performanceTier: PerformanceTier;
};

type DonorDetail = {
  from: string;
  qty: number;
  donorExpiryDays: number;
  donorExcessBefore: number;
  donorExcessAfter: number;
  safeToMove: boolean;
};

type Priority = {
  id: string;
  platform: string;
  city: string;
  sku: string;
  cover: number | null;
  target: number | null;
  needed: number;
  allowed: number;
  held: number;
  incomplete: boolean;
  transfers: { from: string; qty: number }[];
  donorDetails: DonorDetail[];
  buy: number;
  priorityLevel: PriorityLevel;
  urgencyScore: number;
  priorityReason: string;
  confidence: ConfidenceLevel;
};

type Imbalance = {
  key: string;
  platform: string;
  city: string;
  sku: string;
  totalExcess: number;
  totalShortfall: number;
  transferableUnits: number;
  deficitStores: { id: string; store: string; available: number | null; need: number; cover: number | null }[];
  surplusStores: { id: string; store: string; available: number | null; excess: number; daysToExpiry: number | null }[];
};

type PinCoverageRow = {
  pin: string;
  state: string;
  district: string;
  area: string;
  totalStores: number;
  verifiedCount: number;
  declaredCount: number;
  inferredCount: number;
  isManyToMany: boolean;
  hasUncertainty: boolean;
  stores: {
    id: string;
    platform: string;
    store: string;
    city: string;
    mappingStatus: "VERIFIED" | "DECLARED" | "INFERRED";
    active: boolean;
    availability: number | null;
  }[];
};

type PerfRow = {
  id: string;
  platform: string;
  store: string;
  city: string;
  score: number | null;
  tier: PerformanceTier;
  availability: number | null;
  fill: number | null;
  recurring: number;
  stockoutEpisodesTotal: number;
  confidence: ConfidenceLevel;
};

type Summary = {
  totalStores: number;
  openVerifiedStores: number;
  unverifiedStores: number;
  inferredStores: number;
  closedStores: number;
  verifiedPinCount: number;
  inferredPinCount: number;
  overlapPinCount: number;
  totalSkusTracked: number;
  totalPhysicalUnits: number;
  totalAvailableUnits: number;
  totalReservedUnits: number;
  totalBlockedUnits: number;
  totalInboundUnits: number;
  oosCount: number;
  lowStockCount: number;
  shelfRiskCount: number;
  expiredCount: number;
  deadStockCount: number;
  excessUnits: number;
  transferableUnits: number;
  buyUnits: number;
  heldUnits: number;
  imbalanceCount: number;
  avgAvailability: number | null;
  avgFillRate: number | null;
};

type Result = {
  stores: Store[];
  priorities: Priority[];
  imbalances: Imbalance[];
  pinCoverage: PinCoverageRow[];
  performance: {
    bestStores: PerfRow[];
    worstStores: PerfRow[];
    repeatedStockouts: PerfRow[];
    insufficientDataStores: number;
  };
  summary: Summary;
  now: number;
  canWrite: boolean;
  template: string;
  revision: number;
};

const endpoint = "/api/operations/stores";
const num = (v: number | null | undefined, s = "") =>
  v == null ? "—" : v.toLocaleString("en-IN", { maximumFractionDigits: 1 }) + s;
const ist = (v?: number | string | null) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }) + " IST"
    : "Awaiting evidence";
const allPins = (s: Store) => [...(s.profile?.pins || []), ...s.inferred];
const storeState = (s: Store) =>
  s.profile?.active === false
    ? "Closed"
    : s.profile?.verified
      ? "Verified"
      : s.profile
        ? "Unverified"
        : "Inferred";

function Badge({ label }: { label: string }) {
  const color = ["Out of stock", "Expiry hold", "Closed", "CRITICAL", "EXPIRED"].includes(label)
    ? "border-rose-200 bg-rose-50 text-rose-800"
    : ["Verified", "Available", "HIGH", "TOP", "VERIFIED", "OPENED", "REOPENED"].includes(label)
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : ["Inferred", "Unknown", "Stale", "NONE", "INFERRED", "INSUFFICIENT_DATA", "LOW"].includes(label)
        ? "border-slate-200 bg-slate-100 text-slate-600"
        : "border-amber-200 bg-amber-50 text-amber-800";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${color}`}>
      {label.replaceAll("_", " ")}
    </span>
  );
}

function ConfidencePill({ level }: { level: ConfidenceLevel }) {
  const cls =
    level === "HIGH"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : level === "MEDIUM"
        ? "border-sky-200 bg-sky-50 text-sky-800"
        : level === "LOW"
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-slate-200 bg-slate-100 text-slate-500";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          level === "HIGH"
            ? "bg-emerald-500"
            : level === "MEDIUM"
              ? "bg-sky-500"
              : level === "LOW"
                ? "bg-amber-500"
                : "bg-slate-400"
        }`}
      />
      {level} CONF
    </span>
  );
}

export default function Stores() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Dark-Store Intelligence"
      subtitle="Fulfilment node master, SKU balances, uncertainty tracking, performance & transfers"
      actions={
        <Link href="/availability" className={green}>
          PIN availability
        </Link>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}

function Desk() {
  const [data, setData] = useState<Result>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [tab, show] = useState("Network");
  const [market, select] = useState("");
  const [query, search] = useState("");
  const [selected, pick] = useState("");
  const [editing, edit] = useState(false);
  const [filter, restrict] = useState("");
  const [confFilter, setConfFilter] = useState("");
  const [order, rank] = useState("Priority");
  const [pinQuery, setPinQuery] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setData(await apiFetch<Result>(endpoint, { signal: AbortSignal.timeout(45000) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load dark-store intelligence");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (busy || editing || tab === "Import") return;
    const t = setInterval(() => {
      if (!document.hidden) void load();
    }, 180000);
    return () => clearInterval(t);
  }, [load, busy, editing, tab]);

  async function save(payload: object) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await apiFetch<{ message: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ ...payload, revision: data?.revision }),
        signal: AbortSignal.timeout(45000),
      });
      if ("kind" in payload && payload.kind === "profile" && "value" in payload) {
        const {platform, store} = payload.value as {platform: string; store: string};
        pick(platform + "/" + store.trim().toUpperCase());
        show("Store detail");
      }
      setMessage(r.message);
      edit(false);
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function exportCsv(type: "network" | "inventory" | "transfers") {
    setError("");
    try {
      const token = getStoredToken();
      const res = await fetch(`${endpoint}/export?type=${type}`, {
        credentials: "include",
        signal: AbortSignal.timeout(45000),
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        setError(`Export failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_DarkStore_${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(`Exported dark-store ${type} CSV.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "CSV export failed");
    }
  }

  const notice = (
    <>
      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800" role="alert">
          {error}{" "}
          <button className="font-semibold underline" onClick={load}>
            Refresh
          </button>
        </p>
      )}
      {message && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {message}
        </p>
      )}
    </>
  );

  if (!data) {
    return (
      <div className="space-y-3">
        {notice}
        {!error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Reading dark-store master, balances &amp; availability history…
          </div>
        )}
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const list = data.stores.filter(
    (s) =>
      (!market || market === s.platform) &&
      (!filter || filter === storeState(s)) &&
      (!confFilter || confFilter === s.confidence) &&
      (!q ||
        [
          s.city,
          s.store,
          s.profile?.storeName || "",
          s.profile?.zone || "",
          s.platform,
          ...allPins(s),
          ...s.lines.map((l) => l.sku),
        ].some((v) => v.toLowerCase().includes(q))),
  );

  const priorities = data.priorities;
  const current = data.stores.find((s) => s.id === selected);
  const sum = data.summary;

  const riskUnits = (s: Store) => s.lines.reduce((n, l) => n + (l.need || 0), 0);
  list.sort((a, b) =>
    order === "Performance score"
      ? (b.performanceScore ?? -1) - (a.performanceScore ?? -1)
      : order === "Best availability"
        ? (b.availability ?? -1) - (a.availability ?? -1)
        : order === "Lowest availability"
          ? (a.availability ?? 101) - (b.availability ?? 101)
          : order === "Fill rate"
            ? (b.fill ?? -1) - (a.fill ?? -1)
            : order === "Recurring OOS"
              ? b.recurring - a.recurring || b.stockoutEpisodesTotal - a.stockoutEpisodesTotal
              : riskUnits(b) - riskUnits(a) || b.recurring - a.recurring || a.id.localeCompare(b.id),
  );

  function openStore(id: string) {
    show("Store detail");
    pick(id);
    edit(false);
    setMessage("");
  }

  const tabs = [
    "Network",
    "Performance",
    "PIN Coverage",
    "Imbalances & Transfers",
    "Store detail",
    ...(data.canWrite ? ["Import"] : []),
  ];

  const pq = pinQuery.trim().toLowerCase();
  const visiblePins = data.pinCoverage.filter(
    (p) =>
      !pq ||
      [p.pin, p.area, p.district, p.state, ...p.stores.map((s) => `${s.platform} ${s.store} ${s.city}`)].some((v) =>
        v.toLowerCase().includes(pq),
      ),
  );

  return (
    <div className="min-w-0 space-y-5 pb-10 text-sm text-slate-900">
      {/* Executive Hero Summary Banner */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative overflow-hidden bg-[#0B1220] px-5 py-4 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                Plan 39 · Dark-Store Intelligence
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Every verified node tracks physical, reserved, blocked &amp; in-transit stock,
                many-to-many PIN coverage, demand range forecasts, and explicit uncertainty flags.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] text-slate-400">{ist(data.now)}</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
                onClick={() => void exportCsv("network")}
              >
                <Download size={12} /> Network CSV
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
                onClick={() => void exportCsv("inventory")}
              >
                <Download size={12} /> Inventory CSV
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
                onClick={() => void exportCsv("transfers")}
              >
                <Download size={12} /> Transfers CSV
              </button>
              <button
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 transition hover:bg-white/10"
                aria-label="Refresh stores"
                disabled={busy}
                onClick={load}
              >
                <RefreshCw className={busy ? "animate-spin" : ""} size={14} />
              </button>
              {data.canWrite && (
                <button
                  className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"
                  disabled={busy}
                  onClick={() => {
                    pick("");
                    edit(true);
                    setMessage("");
                  }}
                >
                  + Add store
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
          {[
            [
              "Stores",
              num(sum.totalStores),
              `${sum.openVerifiedStores} verified · ${sum.inferredStores} inferred`,
              "text-[#0B1220]",
            ],
            [
              "PIN Coverage",
              num(sum.verifiedPinCount),
              `${sum.overlapPinCount} overlapping · ${sum.inferredPinCount} inferred`,
              "text-[#047857]",
            ],
            [
              "Available Stock",
              num(sum.totalAvailableUnits),
              `${num(sum.totalReservedUnits)} rsv · ${num(sum.totalBlockedUnits)} blk · ${num(sum.totalInboundUnits)} in-tr`,
              "text-[#0B1220]",
            ],
            [
              "Avg Availability",
              sum.avgAvailability === null ? "—" : `${sum.avgAvailability.toFixed(1)}%`,
              `Fill rate: ${sum.avgFillRate === null ? "—" : `${sum.avgFillRate.toFixed(1)}%`}`,
              "text-sky-700",
            ],
            [
              "Stockouts & Risk",
              num(sum.oosCount),
              `${sum.shelfRiskCount} shelf risk · ${sum.deadStockCount} dead`,
              sum.oosCount > 0 ? "text-rose-700" : "text-[#0B1220]",
            ],
            [
              "Rebalancing",
              num(sum.transferableUnits),
              `${sum.imbalanceCount} imbalances · ${num(sum.buyUnits)} buy`,
              "text-amber-700",
            ],
          ].map(([label, value, hint, tone]) => (
            <div key={label} className="px-4 py-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {label}
              </p>
              <strong className={`mt-1 block font-mono text-lg font-bold tabular-nums ${tone}`}>
                {value}
              </strong>
              <p className="mt-0.5 text-[10.5px] text-slate-500">{hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tab Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {tabs.map((t) => (
            <button
              key={t}
              disabled={busy}
              aria-pressed={!editing && tab === t}
              className={
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition " +
                (!editing && tab === t
                  ? "bg-[#0B1220] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-[#0B1220]")
              }
              onClick={() => {
                edit(false);
                show(t);
                setMessage("");
                if (t === "Store detail" && !selected) pick(list[0]?.id || data.stores[0]?.id || "");
              }}
            >
              {t}
              {t === "Imbalances & Transfers" && data.imbalances.length > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-700">
                  {data.imbalances.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {notice}

      {editing ? (
        <ProfileForm
          key={selected}
          current={
            current?.profile ||
            (current
              ? {
                  city: current.city,
                  platform: current.platform,
                  store: current.store,
                  pins: current.inferred,
                }
              : undefined)
          }
          busy={busy}
          save={save}
          cancel={() => edit(false)}
        />
      ) : tab === "Import" ? (
        <ReportForm template={data.template} busy={busy} save={save} />
      ) : tab === "Store detail" ? (
        <>
          <select
            aria-label="Choose store"
            className={field}
            value={selected}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Choose a store</option>
            {data.stores.map((s) => (
              <option value={s.id} key={s.id}>
                {s.platform} · {s.store} · {s.city || "City unknown"} ({storeState(s)})
              </option>
            ))}
          </select>
          {current ? (
            <Details s={current} change={data.canWrite ? () => edit(true) : undefined} />
          ) : (
            <p className={card}>Choose a store or register the first one.</p>
          )}
        </>
      ) : tab === "Performance" ? (
        <PerformanceView data={data.performance} view={openStore} />
      ) : tab === "PIN Coverage" ? (
        <PinCoverageView
          rows={visiblePins}
          query={pinQuery}
          setQuery={setPinQuery}
          view={openStore}
        />
      ) : tab === "Imbalances & Transfers" ? (
        <div className="space-y-5">
          <ImbalanceView rows={data.imbalances} view={openStore} />
          <Recommendations rows={priorities} view={openStore} onExport={() => void exportCsv("transfers")} />
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <input
              aria-label="Find dark store"
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              className={field}
              placeholder="City, PIN, store code, zone or SKU"
            />
            <select
              aria-label="Filter platform"
              className={field}
              value={market}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">All platforms</option>
              {channels.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label="Verification"
              className={field}
              value={filter}
              onChange={(e) => restrict(e.target.value)}
            >
              <option value="">All verification states</option>
              {["Verified", "Unverified", "Inferred", "Closed"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <select
              aria-label="Confidence filter"
              className={field}
              value={confFilter}
              onChange={(e) => setConfFilter(e.target.value)}
            >
              <option value="">All confidence levels</option>
              {["HIGH", "MEDIUM", "LOW", "NONE"].map((k) => (
                <option key={k} value={k}>
                  {k} confidence
                </option>
              ))}
            </select>
            <select
              aria-label="Rank stores"
              className={field}
              value={order}
              onChange={(e) => rank(e.target.value)}
            >
              {[
                "Priority",
                "Performance score",
                "Best availability",
                "Lowest availability",
                "Fill rate",
                "Recurring OOS",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>

          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0B1220]">
                  Dark-Store Network ({list.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Availability covers known 30d readings. Fill rate uses fresh 24h reports. Uncertainty
                  flags appear whenever data is stale, inferred, or sample-limited.
                </p>
              </div>
            </div>

            {!list.length && (
              <p className="py-10 text-center text-sm text-slate-500">
                No matching stores. Add a store or{" "}
                <Link href="/settings?tab=connectors" className="font-semibold text-emerald-700 underline">
                  sync a marketplace feed
                </Link>
                .
              </p>
            )}

            <div className="mt-4 divide-y divide-slate-100">
              {list.map((s) => (
                <button
                  key={s.id}
                  onClick={() => openStore(s.id)}
                  className="grid w-full grid-cols-1 items-center gap-3 rounded-xl px-2 py-4 text-left text-xs transition hover:bg-slate-50 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.2fr_1fr_1fr_1.1fr_24px]"
                >
                  <div>
                    <strong className="mb-1.5 flex flex-wrap items-center gap-2 text-sm text-[#0B1220]">
                      <Warehouse size={14} className="text-[#059669]" />
                      <span>
                        {s.platform} · {s.store}
                      </span>
                    </strong>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge label={storeState(s)} />
                      <ConfidencePill level={s.confidence} />
                      {s.performanceTier !== "INSUFFICIENT_DATA" && (
                        <Badge label={s.performanceTier} />
                      )}
                    </div>
                  </div>
                  <div className="break-words">
                    <strong className="text-[#0B1220]">
                      {s.city || "City unknown"}
                      {s.profile?.zone ? ` · ${s.profile.zone}` : ""}
                    </strong>
                    <p className="mt-1 text-slate-500">
                      {s.profile?.pins.length ?? 0} verified / {s.inferred.length} inferred PINs ·{" "}
                      {s.lines.length} SKUs
                    </p>
                    {s.uncertaintyReasons.length > 0 && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-amber-700">
                        <AlertTriangle size={11} />
                        {s.uncertaintyReasons[0]}
                        {s.uncertaintyReasons.length > 1
                          ? ` (+${s.uncertaintyReasons.length - 1})`
                          : ""}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="font-mono font-semibold text-[#0B1220] tabular-nums">
                      {num(s.availability, "%")}
                    </span>{" "}
                    avail
                    <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                      Fill {num(s.fill, "%")}
                      {s.requestedTotal ? ` (${s.filledTotal}/${s.requestedTotal})` : ""}
                    </p>
                    {s.performanceScore !== null && (
                      <p className="mt-0.5 font-mono text-[10px] text-emerald-700">
                        Score {s.performanceScore}/100
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="font-mono font-semibold text-[#0B1220] tabular-nums">
                      {num(s.availableTotal)}
                    </span>{" "}
                    avail u
                    <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                      7d fcst: {num(s.forecast)} · {s.reported}/{s.lines.length} fresh
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">Cap util</span>
                      <span className="font-mono font-semibold tabular-nums text-[#0B1220]">
                        {s.utilizationPct === null ? "—" : `${s.utilizationPct}%`}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          (s.utilizationPct ?? 0) > 100
                            ? "bg-rose-500"
                            : (s.utilizationPct ?? 0) >= 85
                              ? "bg-amber-500"
                              : "bg-[#059669]"
                        }`}
                        style={{ width: `${Math.min(100, s.utilizationPct ?? 0)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-500">
                      {num(s.room)} free · {s.recurring} recurring OOS
                    </p>
                  </div>
                  <ArrowRight className="hidden text-emerald-700 lg:block" size={16} />
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function PerformanceView({
  data,
  view,
}: {
  data: Result["performance"];
  view: (id: string) => void;
}) {
  const renderTable = (
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    rows: PerfRow[],
    emptyText: string,
  ) => (
    <section className={card + " space-y-3"}>
      <div className="flex items-center gap-2">
        {icon}
        <div>
          <h3 className="text-sm font-bold text-[#0B1220]">{title}</h3>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">{emptyText}</p>
      ) : (
        <div className="divide-y divide-slate-100 text-xs">
          {rows.map((r) => (
            <button
              key={r.id}
              onClick={() => view(r.id)}
              className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-left transition hover:bg-slate-50"
            >
              <div>
                <p className="font-semibold text-[#0B1220]">
                  {r.platform} · {r.store}{" "}
                  <span className="font-normal text-slate-500">({r.city || "—"})</span>
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge label={r.tier} />
                  <ConfidencePill level={r.confidence} />
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="font-bold text-[#0B1220]">
                  Score {r.score === null ? "—" : `${r.score}/100`}
                </p>
                <p className="text-[11px] text-slate-500">
                  {num(r.availability, "%")} avail · {num(r.fill, "%")} fill ·{" "}
                  {r.stockoutEpisodesTotal} OOS ep
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-4">
      {data.insufficientDataStores > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert size={15} className="shrink-0" />
          <span>
            <strong>{data.insufficientDataStores}</strong> open store(s) are excluded from rankings
            due to insufficient availability/fill-rate data (explicit uncertainty protection).
          </span>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {renderTable(
          "Best Performing Stores",
          "Weighted composite: 45% availability, 30% fill rate, 15% OOS stability, 10% shelf health",
          <Award size={18} className="text-[#059669]" />,
          data.bestStores,
          "No scored stores yet. Upload verified stock reports or sync availability feeds.",
        )}
        {renderTable(
          "Worst Performing Stores",
          "Lowest composite score requiring immediate ops intervention",
          <TrendingDown size={18} className="text-rose-600" />,
          data.worstStores,
          "No scored stores yet.",
        )}
      </div>
      {renderTable(
        "Repeated Stockout Locations",
        "Stores experiencing ≥2 stockout episodes across tracked SKUs",
        <AlertTriangle size={18} className="text-amber-600" />,
        data.repeatedStockouts,
        "No repeated stockout locations detected across active observations.",
      )}
    </div>
  );
}

function PinCoverageView({
  rows,
  query,
  setQuery,
  view,
}: {
  rows: PinCoverageRow[];
  query: string;
  setQuery: (v: string) => void;
  view: (id: string) => void;
}) {
  return (
    <section className={card + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0B1220]">
            Many-to-Many PIN-to-Store Coverage ({rows.length} PINs)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Verify which fulfilment nodes serve each postal PIN and spot inferred or single-point
            coverage gaps.
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search PIN, area, district or store"
          className={field + " max-w-xs"}
        />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
          No PIN mappings match your search.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 text-xs">
          {rows.map((p) => (
            <div key={p.pin} className="space-y-2 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <MapPin size={14} className="text-[#059669]" />
                  <strong className="font-mono text-sm text-[#0B1220]">{p.pin}</strong>
                  <span className="text-slate-500">
                    {[p.area, p.district, p.state].filter(Boolean).join(", ") || "Postal metadata pending"}
                  </span>
                  {p.isManyToMany && (
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[9.5px] font-bold text-sky-800">
                      MANY-TO-MANY ({p.totalStores})
                    </span>
                  )}
                  {p.hasUncertainty && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[9.5px] font-bold text-amber-800">
                      UNCERTAIN
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {p.verifiedCount} verified · {p.declaredCount} declared · {p.inferredCount} inferred
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-5">
                {p.stores.map((s) => (
                  <button
                    key={s.id + s.mappingStatus}
                    onClick={() => view(s.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition hover:border-emerald-400 ${
                      !s.active
                        ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                        : s.mappingStatus === "VERIFIED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : s.mappingStatus === "DECLARED"
                            ? "border-sky-200 bg-sky-50 text-sky-900"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <span>
                      {s.platform} · {s.store}
                    </span>
                    <span className="font-mono text-[9px] uppercase opacity-75">
                      {s.mappingStatus}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ImbalanceView({ rows, view }: { rows: Imbalance[]; view: (id: string) => void }) {
  return (
    <section className={card + " space-y-3"}>
      <div className="flex items-center gap-2">
        <ArrowLeftRight size={17} className="text-amber-600" />
        <div>
          <h2 className="text-base font-bold text-[#0B1220]">
            Inventory Imbalance Detection ({rows.length})
          </h2>
          <p className="text-xs text-slate-500">
            Same-city &amp; same-marketplace SKUs holding safe transferable surplus while sibling
            verified stores face shortfalls.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
          No actionable same-city imbalances detected right now.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((im) => (
            <div key={im.key} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="font-mono text-sm text-[#0B1220]">
                  {im.platform} · {im.city} · {im.sku}
                </strong>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                  {im.transferableUnits} transferable
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-rose-700">
                    Deficit ({im.totalShortfall}u)
                  </p>
                  <div className="mt-1 space-y-1">
                    {im.deficitStores.map((d) => (
                      <button
                        key={d.id}
                        onClick={() => view(d.id)}
                        className="block text-left text-rose-800 underline"
                      >
                        {d.store}: need {d.need}u ({num(d.cover, "d")})
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-emerald-700">
                    Surplus ({im.totalExcess}u)
                  </p>
                  <div className="mt-1 space-y-1">
                    {im.surplusStores.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => view(s.id)}
                        className="block text-left text-emerald-800 underline"
                      >
                        {s.store}: +{s.excess}u (exp {num(s.daysToExpiry, "d")})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Details({ s, change }: { s: Store; change?: () => void }) {
  const p = s.profile;
  return (
    <div className="space-y-4">
      <section className={card + " space-y-4"}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[#0B1220]">
                {s.platform} · {s.store}
                {p?.storeName ? ` — ${p.storeName}` : ""}
              </h2>
              <Badge label={storeState(s)} />
              <ConfidencePill level={s.confidence} />
              <Badge label={s.lastLifecycleAction} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {s.city || "City unknown"}
              {p?.zone ? ` · ${p.zone}` : ""}
              {s.openedAt ? ` · Opened ${ist(s.openedAt)}` : ""}
              {s.closedAt ? ` · Closed ${ist(s.closedAt)}` : ""}
              {s.performanceScore !== null ? ` · Performance Score: ${s.performanceScore}/100` : ""}
            </p>
          </div>
          {change && (
            <button className={btn} onClick={change}>
              {p ? "Edit store" : "Register inferred store"}
            </button>
          )}
        </div>

        {s.uncertaintyReasons.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={14} /> Explicit Uncertainty Notices ({s.uncertaintyReasons.length})
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[11px]">
              {s.uncertaintyReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Available", s.reported ? num(s.availableTotal) : "—"],
            ["Reserved", s.reported ? num(s.reserved) : "—"],
            ["Blocked", s.reported ? num(s.blocked) : "—"],
            ["In-Transit", s.reported ? num(s.inbound) : "—"],
            ["Capacity", num(p?.capacity)],
            ["Free Room", num(s.room)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="font-mono text-[10px] uppercase text-slate-500">{k}</p>
              <strong className="mt-0.5 block font-mono text-base text-[#0B1220] tabular-nums">
                {v}
              </strong>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          {s.reported} of {s.lines.length} SKUs have fresh 24h reports. Forecasts: 7d{" "}
          <strong>{num(s.forecast)}</strong> · 14d <strong>{num(s.forecast14d)}</strong> · 30d{" "}
          <strong>{num(s.forecast30d)}</strong>.{" "}
          {p && s.overCapacityBy > 0 && (
            <strong className="text-rose-700">
              Over capacity by {s.overCapacityBy} units ({s.utilizationPct}% utilized).
            </strong>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <MapPin size={15} className="text-[#059669]" />
          <strong>Service PINs:</strong>
          {p?.pins.map((pin) => (
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-900" key={pin}>
              {pin} · {p.verified ? "Verified" : "Declared"}
            </span>
          ))}
          {s.inferred.map((pin) => (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] text-amber-900" key={pin}>
              {pin} · Inferred
            </span>
          ))}
          {!allPins(s).length && <span className="text-slate-400">No mapping yet</span>}
        </div>

        <details className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-[#0B1220]">
            Opening, closure &amp; coverage history ({s.history.length})
          </summary>
          <div className="mt-2 divide-y divide-slate-200/70">
            {s.history.map((h, i) => (
              <p className="py-2 break-words text-[11px] text-slate-600" key={i}>
                <strong className="text-[#0B1220]">{ist(h.at)}</strong> ·{" "}
                <span className={h.active ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}>
                  {h.active ? "Open" : "Closed"}
                </span>{" "}
                · {h.city} · {h.verified ? "Verified" : "Declared"} · {h.capacity} units ·{" "}
                {h.pins.join(", ")} · {h.actor} · <em>{h.evidence}</em>
              </p>
            ))}
          </div>
        </details>
      </section>

      <section className={card}>
        <h2 className="text-base font-bold text-[#0B1220]">SKU Balances &amp; Demand Forecasts</h2>
        <p className="mt-1 text-xs text-slate-500">
          Available units exclude reserved and blocked stock. Expired stock stays on hold.
          Forecasts use average daily sales. The 7-day range is a planning estimate based on the sales window.
          Targets cover at least seven days or lead time plus safety days, whichever is longer.
        </p>
        {!s.lines.length && <p className="mt-4 text-xs text-slate-500">Awaiting inventory evidence.</p>}
        {s.lines.map((l) => {
          return (
            <details className="mt-3 rounded-xl border border-slate-200 p-3.5 text-xs" key={l.sku}>
              <summary className="grid cursor-pointer grid-cols-2 items-center gap-2 sm:grid-cols-4 lg:grid-cols-6">
                <div>
                  <strong className="block break-all font-mono text-sm text-[#0B1220]">{l.sku}</strong>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge label={l.status} />
                    <ConfidencePill level={l.confidence} />
                  </div>
                </div>
                <div>
                  <strong className="font-mono">{num(l.available)}</strong> avail
                  <p className="text-[11px] text-slate-500">
                    {num(l.physical)} phys · {num(l.reserved)} rsv · {num(l.blocked)} blk
                  </p>
                </div>
                <div>
                  <span className="font-mono">{num(l.inbound)}</span> in-transit
                  <p className="text-[11px] text-slate-500">
                    {num(l.cover, "d")} cover ({num(l.coverWithInbound, "d")} w/ in-tr)
                  </p>
                </div>
                <div>
                  <span className="font-mono">{num(l.velocity)}</span> u/day
                  <p className="text-[11px] text-slate-500">
                    7d: {num(l.forecast)} ({num(l.forecast7dLow)}–{num(l.forecast7dHigh)})
                  </p>
                </div>
                <div>
                  <span className="font-mono">{num(l.fill, "%")}</span> fill
                  <p className="text-[11px] text-slate-500">
                    {l.requested ? `${l.filled}/${l.requested} units` : "No fill report"}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-emerald-700">{num(l.need)} need</span>
                  <p className="text-[11px] text-slate-500">{num(l.excess)} excess</p>
                </div>
              </summary>
              <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-[11px]">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                  <span>
                    Last read: <strong>{ist(l.observed)}</strong>
                  </span>
                  <span>
                    30d Availability: <strong>{num(l.availability, "%")}</strong> ({l.observations} obs, {l.episodes} outages)
                  </span>
                  <span>
                    Forecast: 14d <strong>{num(l.forecast14d)}</strong> · 30d <strong>{num(l.forecast30d)}</strong> ({l.forecastConfidence})
                  </span>
                  <span>
                    Expiry: <strong>{l.lastReport?.expiry || "Unknown"}</strong> ({l.expiryStatus})
                  </span>
                  <span>
                    Target: {l.targetDays}d · <strong>{num(l.target)} units</strong>
                  </span>
                </div>
                {l.uncertaintyReasons.length > 0 && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-900">
                    <strong>Uncertainty:</strong> {l.uncertaintyReasons.join(" · ")}
                  </p>
                )}
                {l.history.map((h, i) => (
                  <div className="break-words border-t border-slate-200 pt-2 text-slate-600" key={i}>
                    <strong>{ist(h.at)}</strong> · {h.status} · {num(h.qty)} units · {h.source}
                    {h.stock && (
                      <p className="text-[10.5px] text-slate-500">
                        Physical {h.stock.physical} · reserved {h.stock.reserved} · blocked{" "}
                        {h.stock.blocked} · inbound {h.stock.inbound} · sold {h.stock.sold} in{" "}
                        {h.stock.days}d · filled {h.stock.filled}/{h.stock.requested} · expiry{" "}
                        {h.stock.expiry || "unknown"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}

function Recommendations({
  rows,
  view,
  onExport,
}: {
  rows: Priority[];
  view: (id: string) => void;
  onExport: () => void;
}) {
  return (
    <section className={card + " space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#0B1220]">
            Prioritized Replenishment &amp; Transfer Queue ({rows.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by cover, shortfall &amp; recurring outages. Only same-city, safe-expiry surplus
            is proposed for transfers. No stock moves automatically.
          </p>
        </div>
        <button type="button" onClick={onExport} className={btn + " inline-flex items-center gap-1.5"}>
          <Download size={12} /> Export Plan CSV
        </button>
      </div>
      {!rows.length && (
        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
          No actionable shortfalls. Check store verification, fresh 24h reports and sales history.
        </p>
      )}
      {rows.map((r, i) => (
        <div key={r.id + r.sku} className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              className="break-all text-left font-bold text-emerald-800 underline"
              onClick={() => view(r.id)}
            >
              {i + 1}. {r.id} · {r.sku}
            </button>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge label={r.priorityLevel} />
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                Urgency {r.urgencyScore}/100
              </span>
              <Badge label={r.cover === 0 ? "Out of stock" : num(r.cover, "d cover")} />
              <ConfidencePill level={r.confidence} />
            </div>
          </div>
          <p className="text-slate-600">
            <strong>{r.priorityReason}</strong> · Target {num(r.target)} · Shortfall {r.needed} ·
            Within capacity {r.allowed}
          </p>
          {r.donorDetails.map((d) => (
            <button
              key={d.from}
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-left text-emerald-900 transition hover:bg-emerald-100"
              onClick={() => view(d.from)}
            >
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={13} className="text-[#059669]" />
                Transfer {d.qty} units from {d.from} → {r.id}
              </span>
              <span className="font-mono text-[10.5px] text-emerald-800">
                Donor exp {d.donorExpiryDays}d · excess {d.donorExcessBefore} → {d.donorExcessAfter}
              </span>
            </button>
          ))}
          {!!r.buy && (
            <p className="font-semibold text-[#0B1220]">Source {r.buy} units from warehouse or purchase order</p>
          )}
          {!!r.held && (
            <p className="text-amber-800">
              Hold {r.held} ·{" "}
              {r.incomplete ? "Complete missing inventory reports" : "Insufficient store capacity"}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}
