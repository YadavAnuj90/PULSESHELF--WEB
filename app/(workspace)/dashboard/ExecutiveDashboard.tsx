"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownUp,
  ArrowUpRight,
  ArrowRight,
  Boxes,
  Building2,
  Bookmark,
  ChartColumnIncreasing,
  Database,
  Download,
  Layers,
  MapPin,
  Megaphone,
  RefreshCw,
  Store,
  Tags,
  TrendingUp,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { DateRangePicker, Select, PlatformBadge } from "@/components/ui-v2";
import { apiFetch } from "@/lib/api";
import { formatPaise, formatInr } from "@/lib/money";
import { GrowthReview } from "./GrowthReview";
import type { Desk } from "./CommandHome";
import type { WorkspaceOverview, ChannelStat } from "./types";
import { Plot, hasActivity, financePoints, type Point } from "./PerformancePlot";
import x from "./executive.module.css";

type Props = {
  d: Desk;
  firstName: string;
  subtitle: string;
  finance: (preview?: boolean) => void;
  tasks: Desk["tasks"];
  select: (tab: "overview" | "actions" | "setup") => void;
  busy: boolean;
  historical: boolean;
  filter: string;
  apply: (filter: string) => void;
  save: (payload: object, message: string) => Promise<void>;
  refresh: () => void;
  error: string;
  message: string;
};
type AdDay = { date: string; spendPaise: number; totalSalesPaise: number };
type RankDay = { date: string; avgOrganicRank: number | null; avgSponsoredRank: number | null };
type Channel = Desk["total"] & { fin?: ChannelStat };
type Info = {
  source: Desk;
  finance?: WorkspaceOverview;
  ad?: AdDay[];
  rank?: RankDay[];
  failures: string[];
};
type Tile = {
  label: string;
  value: string;
  hint: string;
  href: string;
  tone: string;
  icon: LucideIcon;
  badge?: string;
  title?: string;
};
const platforms = ["Blinkit", "Zepto", "Instamart", "BigBasket", "Minutes"];
const count = (value: number, label: string) => value + " " + label + (value === 1 ? "" : "s");
const percentage = (n: number | null) => (n == null ? "—" : Number(n.toFixed(1)) + "%");
const cash = (v: number | null | undefined) => formatPaise(v, { compact: true });
const inr = (v: number | null | undefined) => formatInr(v, { compact: true });
const asDate = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
const fresh = (s: string | null) =>
  s
    ? "Latest " +
      asDate(s) +
      (s.length > 10
        ? " · " +
          new Date(s).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
          }) +
          " IST"
        : "")
    : "No observations";
const color = (p: string) => "var(--ui-donut-" + p.toLowerCase() + ")";
function useReports(d: Desk) {
  const [result, set] = useState<Info>();
  useEffect(() => {
    const controller = new AbortController();
    const out: Info = { source: d, failures: [] };
    const market = d.platform ? "?platform=" + encodeURIComponent(d.platform) : "";
    const adQuery = new URLSearchParams({ dateFrom: d.from, dateTo: d.to });
    if (d.platform) adQuery.set("platform", d.platform);
    async function load<T>(title: string, url: string, store: (data: T) => void) {
      try {
        store(
          await apiFetch<T>(url, {
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
          }),
        );
      } catch {
        out.failures.push(title);
      }
    }
    void Promise.all([
      d.access.finance
        ? load<WorkspaceOverview>("Finance", "/api/workspace/overview", (r) => {
            out.finance = r;
          })
        : null,
      d.access.ads && d.total.days
        ? load<{ dailyTrend: AdDay[] }>("Ads", "/api/growth/ads?" + adQuery, (r) => {
            out.ad = r.dailyTrend;
          })
        : null,
      d.total.rankAt
        ? load<{ trendline: RankDay[] }>("Rank", "/api/growth/search-rank" + market, (r) => {
            out.rank = r.trendline.filter((p) => p.date >= d.from && p.date <= d.to);
          })
        : null,
    ]).then(() => {
      if (!controller.signal.aborted) set(out);
    });
    return () => {
      controller.abort();
    };
  }, [d]);
  return result?.source === d ? result : undefined;
}
function TileCard({ tile, small = false }: { tile: Tile; small?: boolean }) {
  const Icon = tile.icon;
  return (
    <Link
      className={small ? x.mini : x.tile}
      data-tone={tile.tone}
      href={tile.href}
      title={tile.title || tile.hint}
    >
      <span className={x.icon}>
        <Icon size={small ? 17 : 21} strokeWidth={2.1} />
      </span>
      <div>
        <span className={x.caption}>{tile.label}</span>
        <div className={x.value}>
          <b>{tile.value}</b>
          {tile.badge && <span className={x.badge}>{tile.badge}</span>}
        </div>
        <small>{tile.hint}</small>
      </div>
    </Link>
  );
}
function Toolbar({
  d,
  firstName,
  subtitle,
  select,
  busy,
  filter,
  apply,
  save,
  refresh,
  finance,
}: Props) {
  const params = new URLSearchParams(filter);
  const hour = new Date(Date.now() + 19800000).getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const field = (key: string, value: string) =>
    value ? params.set(key, value) : params.delete(key);
  const [validation, warn] = useState("");
  return (
    <>
      <header className={x.header}>
        <div>
          <h1>
            {greeting}, {firstName || "there"} <span aria-hidden>👋</span>
          </h1>
          <p>
            {subtitle} · {asDate(d.from)} – {asDate(d.to)} · {d.days}{" "}
            {d.days === 1 ? "day" : "days"} · IST · {d.platform || "All marketplaces"}
          </p>
        </div>
        <div className={x.filters}>
          <DateRangePicker
            className={x.dates}
            from={params.get("from") || ""}
            to={params.get("to") || ""}
            placeholder="Last 7 days"
            onChange={({ from, to }) => {
              if (
                (to && to > d.today) ||
                (from && to && Date.parse(to) - Date.parse(from) > 89 * 86400000)
              )
                return warn("Choose up to 90 days ending today or earlier.");
              warn("");
              field("from", from);
              field("to", to);
              apply(params.toString());
            }}
          />
          <Select
            ariaLabel="Marketplace"
            disabled={busy}
            className={x.select}
            value={params.get("platform") || ""}
            options={[
              { value: "", label: "All marketplaces" },
              ...platforms.map((value) => ({
                value,
                label: value === "Minutes" ? "Flipkart Minutes" : value,
              })),
            ]}
            onChange={(value) => {
              field("platform", value);
              apply(params.toString());
            }}
          />
          <span className={x.live} data-live={d.access.live}>
            <i />
            {busy ? "Updating" : d.access.live ? "Live" : "Sandbox"}
          </span>
          <button
            className={x.refresh}
            aria-label="Refresh overview"
            disabled={busy}
            onClick={refresh}
          >
            <RefreshCw className={busy ? "animate-spin" : ""} size={16} />
          </button>
        </div>
      </header>
      {validation && (
        <div role="alert" className={x.notice}>
          {validation}
        </div>
      )}
      <div className={x.toolbar}>
        <nav aria-label="Growth workspace">
          <button aria-current="page" onClick={() => apply("")}>
            Overview
          </button>
          <button onClick={() => select("actions")} disabled={busy} aria-label="Daily actions">
            Daily actions{" "}
            <em aria-hidden>
              {
                d.tasks.filter((t) => !["Snoozed", "Resolved", "Dismissed"].includes(t.status))
                  .length
              }
            </em>
          </button>
          {d.access.setup && (
            <button onClick={() => select("setup")} disabled={busy}>
              Brand setup
            </button>
          )}
          {d.access.finance && <button onClick={() => finance()}>Finance overview</button>}
        </nav>
        <div className={x.tools}>
          {d.access.setup && !d.profileSaved && (
            <button className={x.textButton} onClick={() => select("setup")} disabled={busy}>
              Start brand setup <ArrowRight size={13} />
            </button>
          )}
          {d.views.map((v) => (
            <div className={x.saved} key={v.id}>
              <button
                disabled={busy}
                onClick={() => {
                  const q = new URLSearchParams();
                  for (const k of ["platform", "from", "to"] as const) if (v[k]) q.set(k, v[k]);
                  apply(q.toString());
                }}
              >
                {v.label}
              </button>
              {d.access.saveViews && (
                <button
                  disabled={busy}
                  aria-label={"Delete view " + v.label}
                  onClick={() => save({ kind: "forget", id: v.id }, "View removed.")}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {filter && (
            <button
              disabled={busy}
              className={x.textButton}
              onClick={() => {
                warn("");
                apply("");
              }}
            >
              Reset
            </button>
          )}
          {d.access.saveViews && (
            <details className={x.pop}>
              <summary>
                <Bookmark size={14} /> <span>Save current view</span>
              </summary>
              <form
                className={x.fly}
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  void save(
                    {
                      kind: "view",
                      label: new FormData(form).get("label"),
                      ...Object.fromEntries(params),
                    },
                    "View saved.",
                  );
                  form.reset();
                  form.closest("details")?.removeAttribute("open");
                }}
              >
                <input
                  name="label"
                  minLength={2}
                  maxLength={80}
                  required
                  placeholder="View name"
                  aria-label="View name"
                />
                <button disabled={busy} className={x.primary}>
                  Save view
                </button>
              </form>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
function Trend({
  d,
  info,
  channels,
  apply,
  filter,
  costKnown,
  preview,
}: {
  d: Desk;
  info?: Info;
  channels: Channel[];
  apply: Props["apply"];
  filter: string;
  costKnown: boolean;
  preview: () => void;
}) {
  const [chosen, pick] = useState<string>();
  const ads = info?.ad ?? [],
    rank = info?.rank ?? [];
  const rows = channels.flatMap((c) => (c.fin ? [c.fin] : []));
  const choices = [
    ...(d.access.ads ? [{ id: "sales", title: "Ads" }] : []),
    { id: "rank", title: "Rank" },
    ...(d.access.stock ? [{ id: "rates", title: "Stock" }] : []),
    ...(d.access.finance ? [{ id: "market", title: "Sales" }] : []),
  ];
  const mode =
    chosen ??
    (ads.length
      ? "sales"
      : rank.some((r) => r.avgOrganicRank != null || r.avgSponsoredRank != null)
        ? "rank"
        : d.access.stock &&
            (d.total.known || d.total.slots) &&
            !financePoints(rows, costKnown).length
          ? "rates"
          : d.access.finance
            ? "market"
            : choices[0].id);
  const isMarket = mode === "market",
    isRank = mode === "rank",
    isStock = mode === "rates";
  const points: Point[] = isStock
    ? channels.map((c) => ({ label: c.platform, a: c.availability, b: c.share }))
    : isMarket
      ? financePoints(rows, costKnown)
      : isRank
        ? rank.map((r) => ({
            label: asDate(r.date),
            date: r.date,
            a: r.avgOrganicRank,
            b: r.avgSponsoredRank,
          }))
        : ads.map((r) => ({
            label: asDate(r.date),
            date: r.date,
            a: r.totalSalesPaise,
            b: r.spendPaise,
          }));
  return (
    <section className={x.panel + " " + x.trend}>
      <div className={x.head}>
        <h2>
          {isStock
            ? "Availability & shelf share"
            : isMarket
              ? "Gross sales & net contribution"
              : isRank
                ? "Search rank trend"
                : "Ad sales & spend"}
        </h2>
        <div className={x.segment}>
          {choices.map((v) => (
            <button key={v.id} onClick={() => pick(v.id)} aria-pressed={v.id === mode}>
              {v.title}
            </button>
          ))}
        </div>
      </div>
      {info ? (
        <Plot
          key={mode}
          points={points}
          rates={isStock ? [d.total.availability, d.total.share] : undefined}
          labels={
            isStock
              ? ["PIN availability", "Top-10 shelf"]
              : isMarket
                ? ["Gross sales", "Net contribution"]
                : isRank
                  ? ["Organic", "Sponsored"]
                  : ["Attributed sales", "Ad spend"]
          }
          mode={isStock ? "rates" : isMarket ? "market" : isRank ? "rank" : "sales"}
          empty={
            info.failures.includes(isMarket ? "Finance" : isRank ? "Rank" : isStock ? "" : "Ads")
              ? "Report unavailable"
              : isStock
                ? "No stock or shelf observations"
                : isMarket
                  ? "No settlement records"
                  : isRank
                    ? "No rank captures for these dates"
                    : "No ad reports for these dates"
          }
          action={
            <div className={x.tools}>
              <Link
                href={
                  isStock
                    ? "/availability"
                    : isMarket
                      ? "/imports"
                      : isRank
                        ? "/growth/search-rank"
                        : "/growth/ads"
                }
              >
                {isStock
                  ? "Open availability"
                  : isMarket
                    ? "Import settlements"
                    : "Open " + (isRank ? "shelf tracking" : "ads")}{" "}
                ↗
              </Link>
              {d.access.finance && (
                <button className={x.textButton} onClick={preview}>
                  Sample preview
                </button>
              )}
            </div>
          }
        />
      ) : (
        <div role="status" className={x.empty}>
          Loading reports…
        </div>
      )}
      <div className={x.plotFooter}>
        <small>
          {isStock
            ? "Observed PIN and SKU pairs · top 10 search positions"
            : isMarket
              ? costKnown
                ? "All recorded settlements · by marketplace"
                : "All settlements · net needs complete cost data"
              : isRank
                ? "Latest rank · lower is better"
                : count(ads.length, "reported day") + " · sales attributed to ads"}
        </small>
        {!isMarket && (
          <div className={x.segment}>
            {[7, 14, 30, 90].map((days) => (
              <button
                key={days}
                aria-pressed={days === d.days}
                onClick={() => {
                  const q = new URLSearchParams(filter);
                  q.set(
                    "from",
                    new Date(Date.parse(d.to) - (days - 1) * 86400000).toISOString().slice(0, 10),
                  );
                  q.set("to", d.to);
                  apply(q.toString());
                }}
              >
                {days}D
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
function Mix({
  d,
  channels,
  choose,
}: {
  d: Desk;
  channels: Channel[];
  choose: (p: string) => void;
}) {
  const [choice, pick] = useState<string>();
  const variants = [
    ...(d.access.finance
      ? [
          {
            key: "Leakage",
            metric: (c: Channel) => (c.fin == null ? null : Math.round(c.fin.leakageInr * 100)),
          },
        ]
      : []),
    ...(d.access.ads
      ? [{ key: "Ad spend", metric: (c: Channel) => (c.days ? c.spend : null) }]
      : []),
    ...(d.access.stock
      ? [{ key: "Stockouts", metric: (c: Channel) => (c.known ? c.outages : null) }]
      : []),
    { key: "Shelf slots", metric: (c: Channel) => c.slots || null },
  ];
  const selected =
    variants.find((v) => v.key === choice) ??
    variants.find((v) => channels.some((c) => (v.metric(c) ?? 0) > 0)) ??
    variants[0];
  const amounts = channels.map((c) => selected.metric(c));
  const total = amounts.reduce<number>((n, v) => n + (v ?? 0), 0);
  const [over, focus] = useState<string>();
  const index = channels.findIndex((c) => c.platform === over);
  const display = (n: number | null) =>
    n == null
      ? "—"
      : selected.key === "Leakage" || selected.key === "Ad spend"
        ? cash(n)
        : String(n);
  let start = 0;
  return (
    <section className={x.panel + " " + x.mix}>
      <div className={x.head}>
        <h2>Marketplace mix</h2>
        <Select
          ariaLabel="Distribution metric"
          size="sm"
          value={selected.key}
          options={variants.map((v) => ({ label: v.key, value: v.key }))}
          onChange={pick}
        />
      </div>
      <div className={x.donuts}>
        <div className={x.ring}>
          <svg viewBox="0 0 128 128" aria-hidden>
            <circle cx="64" cy="64" r="54" stroke="var(--ui-rule)" fill="none" strokeWidth="15" />
            {channels.map((c, i) => {
              const share = total ? ((amounts[i] ?? 0) * 100) / total : 0;
              const offset = start;
              start += share;
              return share > 0 ? (
                <circle
                  key={c.platform}
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  pathLength={100}
                  strokeWidth={index === i ? 18 : 15}
                  stroke={color(c.platform)}
                  opacity={index < 0 || index === i ? 1 : 0.32}
                  strokeDasharray={Math.max(0.01, share - (share === 100 ? 0 : 0.5)) + " 100"}
                  strokeDashoffset={-offset}
                  onPointerEnter={() => focus(c.platform)}
                  onPointerLeave={() => focus(undefined)}
                  onClick={() => choose(c.platform)}
                />
              ) : null;
            })}
          </svg>
          <div>
            <b>
              {display(
                index >= 0 ? amounts[index] : amounts.every((v) => v === null) ? null : total,
              )}
            </b>
            <small>{index >= 0 ? over : selected.key}</small>
          </div>
        </div>
        <div className={x.breakdown}>
          {channels.map((c, i) => (
            <button
              key={c.platform}
              onClick={() => choose(c.platform)}
              onFocus={() => focus(c.platform)}
              onBlur={() => focus(undefined)}
              onPointerEnter={() => focus(c.platform)}
              onPointerLeave={() => focus(undefined)}
            >
              <i style={{ background: color(c.platform) }} />
              <span>{c.platform}</span>
              <small>
                {total && amounts[i] !== null
                  ? Math.round(((amounts[i] ?? 0) * 100) / total) + "%"
                  : "—"}
              </small>
              <b>{display(amounts[i])}</b>
            </button>
          ))}
        </div>
      </div>
      <small>
        {selected.key === "Leakage"
          ? "All outstanding claims"
          : selected.key === "Stockouts"
            ? "Confirmed PIN and SKU outages"
            : selected.key === "Shelf slots"
              ? "Observed top 10 positions"
              : "Reported ad spend"}{" "}
        · {d.platform ? "Select again to reset" : "Select a market to filter"}
      </small>
    </section>
  );
}

function Matrix({
  channels,
  d,
  choose,
  costKnown,
}: {
  channels: Channel[];
  d: Desk;
  choose: (market: string) => void;
  costKnown: boolean;
}) {
  const [order, sort] = useState({ key: "", desc: true });
  const dataset = channels.some((c) => c.fin);
  const cols: {
    key: string;
    read: (c: Channel) => number | null;
    fmt: (n: number | null) => string;
    tone?: string;
  }[] = [
    ...(d.access.finance && dataset
      ? [
          { key: "Gross", read: (c: Channel) => c.fin?.grossSalesInr ?? null, fmt: inr },
          {
            key: "Leakage",
            read: (c: Channel) => c.fin?.leakageInr ?? null,
            fmt: inr,
            tone: "coral",
          },
          {
            key: "Net",
            read: (c: Channel) => (costKnown ? (c.fin?.netMarginInr ?? null) : null),
            fmt: inr,
            tone: "mint",
          },
        ]
      : []),
    ...(d.access.stock
      ? [{ key: "In stock", read: (c: Channel) => c.availability, fmt: percentage }]
      : []),
    { key: "Shelf", read: (c) => c.share, fmt: percentage },
    {
      key: "Signals",
      read: (c) => (c.rankAt || c.pairs || c.known ? c.drops + c.undercuts + c.outages : null),
      fmt: (n) => (n == null ? "—" : n === 0 ? "Clear" : String(n)),
    },
    ...(d.access.ads
      ? [
          {
            key: "ROAS",
            read: (c: Channel) => c.roas,
            fmt: (n: number | null) => (n == null ? "—" : n + "×"),
          },
        ]
      : []),
  ];
  const col = cols.find((c) => c.key === order.key);
  const sorted = [...channels].sort((a, b) => {
    if (!col) return 0;
    const left = col.read(a),
      right = col.read(b);
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return (left - right) * (order.desc ? -1 : 1);
  });
  function download() {
    const csv = [
      [
        "Marketplace",
        "Growth from IST",
        "Growth to IST",
        ...cols.map((c) =>
          c.key === "Signals"
            ? "PIN outages + rank drops + undercuts"
            : ["Net", "Gross", "Leakage"].includes(c.key)
              ? c.key + " INR (all records)"
              : c.key,
        ),
      ],
      ...sorted.map((c) => [c.platform, d.from, d.to, ...cols.map((col) => col.read(c) ?? "")]),
    ]
      .map((r) => r.join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "PulseShelf-markets-" + d.to + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className={x.panel + " " + x.matrix}>
      <div className={x.head}>
        <h2>Omnichannel Command Matrix</h2>
        <button onClick={download} className={x.export}>
          <Download size={14} /> Export CSV
        </button>
      </div>
      <div className={x.tableWrap} tabIndex={0} role="region" aria-label="Marketplace comparison">
        <table>
          <thead>
            <tr>
              <th>Marketplace</th>
              {cols.map((c) => (
                <th
                  key={c.key}
                  aria-sort={
                    order.key === c.key ? (order.desc ? "descending" : "ascending") : "none"
                  }
                >
                  <button
                    onClick={() =>
                      sort({ key: c.key, desc: order.key === c.key ? !order.desc : true })
                    }
                  >
                    {c.key}
                    <ArrowDownUp size={10} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.platform}>
                <th scope="row">
                  <button onClick={() => choose(c.platform)}>
                    <PlatformBadge platform={c.platform} size="sm" />
                  </button>
                </th>
                {cols.map((col) => {
                  const n = col.read(c);
                  return (
                    <td
                      key={col.key}
                      title={
                        col.key === "Signals"
                          ? c.outages +
                            " stockouts · " +
                            c.drops +
                            " drops · " +
                            c.undercuts +
                            " undercuts"
                          : col.key === "Shelf"
                            ? fresh(c.rankAt)
                            : col.key === "In stock"
                              ? fresh(c.stockAt)
                              : col.key === "ROAS"
                                ? fresh(c.adAt)
                                : formatInr(n, { decimals: 2 })
                      }
                    >
                      <span
                        className={col.key === "Signals" && n !== null ? x.badge : ""}
                        data-tone={
                          n == null
                            ? undefined
                            : col.key === "Signals"
                              ? n
                                ? "amber"
                                : "mint"
                              : n < 0
                                ? "coral"
                                : n
                                  ? col.tone
                                  : undefined
                        }
                      >
                        {col.fmt(n)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        {dataset ? "Finance covers all records. " : ""}Signals combine PIN outages, rank drops and
        undercuts. A dash means unavailable.
      </small>
    </section>
  );
}
function Priorities({ tasks, select, historical, d }: Props) {
  return (
    <section className={x.panel + " " + x.queue}>
      <div className={x.head}>
        <h2>
          <Zap size={17} />
          {historical ? "Period signals" : "Priority actions"}
        </h2>
        <button className={x.textButton} onClick={() => select("actions")}>
          View all <ArrowRight size={13} />
        </button>
      </div>
      <small>
        {historical
          ? "Daily actions always use current data."
          : "Escalations and urgent issues first"}
      </small>
      {tasks.length ? (
        tasks.slice(0, 5).map((t) => (
          <Link href={t.href} key={t.key} className={x.issue}>
            <div>
              <PlatformBadge platform={t.platform} size="sm" />
              <span data-tone={t.priority > 1 ? "coral" : "brand"} className={x.badge}>
                {t.priority > 2 ? "Overdue" : t.priority === 2 ? "Urgent" : t.area}
              </span>
              {t.impact !== null && <b title={t.basis}>{cash(t.impact)}</b>}
            </div>
            <strong>
              {t.title}
              <ArrowUpRight size={15} />
            </strong>
            <small>{t.detail}</small>
            {t.impact !== null && <small>{t.basis}</small>}
          </Link>
        ))
      ) : (
        <div className={x.empty}>
          <Activity size={23} />
          <strong>No active signals</strong>
          {d.access.coverage ? (
            <Link href="/growth/collection">Review data coverage ↗</Link>
          ) : (
            <Link href="/growth/search-rank">Review search rank ↗</Link>
          )}
        </div>
      )}
    </section>
  );
}
function Health({ d }: { d: Desk }) {
  return (
    <section className={x.panel + " " + x.health}>
      <div className={x.head}>
        <h2>Brand health</h2>
        <b>{d.health.score ?? "—"} / 100</b>
      </div>
      {d.health.factors
        .filter(
          (f) => d.access.stock || !["PIN availability", "Store availability"].includes(f.name),
        )
        .map((f) => (
          <div key={f.name}>
            <span>{f.name}</span>
            <div>
              <i style={{ width: percentage(f.value ?? 0) }} />
            </div>
            <b>{percentage(f.value)}</b>
          </div>
        ))}
      <small>
        Average of at least two available signals. Stale rank and ad reports are excluded. ROAS is
        capped at the goal.
      </small>
    </section>
  );
}
function DetailList({
  title,
  children,
  href,
  action,
}: {
  title: string;
  children: ReactNode;
  href: string;
  action: string;
}) {
  return (
    <section className={x.panel + " " + x.details}>
      <div className={x.head}>
        <h2>{title}</h2>
        <Link href={href}>{action} ↗</Link>
      </div>
      {children}
    </section>
  );
}
export default function ExecutiveDashboard(props: Props) {
  const { d, finance, busy, message, error, filter, apply } = props;
  const info = useReports(d);
  const t = d.total,
    ws = info?.finance;
  const costKnown = Boolean(ws?.rbac.canViewCogs && !ws.kpis.missingCosts?.length);
  const channels: Channel[] = d.channels.map((c) => ({
    ...c,
    // The report includes zero-filled placeholders for inactive marketplaces.
    fin: ws?.channelBreakdown?.find((f) => f.platform === c.platform && hasActivity(f)),
  }));
  const choose = (p: string) => {
    const params = new URLSearchParams(filter);
    if (p === d.platform) params.delete("platform");
    else params.set("platform", p);
    apply(params.toString());
  };
  const selected = channels[0]?.fin;
  const gross = ws
    ? channels.reduce((n, c) => n + Math.round((c.fin?.grossSalesInr ?? 0) * 100), 0)
    : null;
  const net = costKnown
    ? d.platform
      ? selected?.netMarginInr
      : ws?.kpis.netContributionInr
    : null;
  const leakage = d.platform ? selected?.leakageInr : ws?.kpis.recoverableInr;
  const claims = ws?.exceptions.filter((r) => !d.platform || r.platform === d.platform) ?? [];
  const urgent = claims.filter((r) => r.deadlineHours <= 24).length;
  const alerts = props.tasks.filter((t) => t.observed && t.area === "Inventory");
  const mixHasFinance = d.access.finance && channels.some((c) => c.fin);
  const loaded = info !== undefined;
  const pin: Tile = {
    label: "PIN availability",
    value: percentage(t.availability),
    hint: t.known
      ? t.outages + " out · " + t.known + " observed"
      : t.unknown
        ? t.unknown + " unknown"
        : "Connect stock readings",
    title: fresh(t.stockAt),
    tone: "brand",
    icon: MapPin,
    href: "/availability",
  };
  const shelf: Tile = {
    label: "Top-10 Shelf Share",
    value: percentage(t.share),
    hint: t.slots
      ? count(t.drops, "rank drop") + " · " + count(t.slots, "slot")
      : "Track your keywords",
    title: fresh(t.rankAt),
    tone: "sky",
    icon: Layers,
    href: "/growth/search-rank",
    badge: t.stale ? "Stale" : undefined,
  };
  const price: Tile = {
    label: "Price & Undercuts",
    value: t.pairs ? String(t.undercuts) : "—",
    hint: t.pairs ? count(t.pairs, "matched listing") : "Compare listings",
    title: fresh(t.priceAt),
    tone: "coral",
    icon: Tags,
    href: "/growth/pricing",
  };
  const ads: Tile = {
    label: "Ad ROAS",
    value: t.roas == null ? "—" : t.roas + "×",
    hint: t.days ? cash(t.spend) + " spend · " + d.target + "× goal" : "Import ad reports",
    badge: t.staleAds
      ? "Stale"
      : t.roas !== null
        ? t.roas >= d.target
          ? "On target"
          : "Below goal"
        : undefined,
    title: fresh(t.adAt),
    tone: "brand",
    icon: Megaphone,
    href: "/growth/ads",
  };
  const stock: Tile = {
    label: "Store outages",
    value: t.stores ? String(t.storeOut) : "—",
    hint: t.stores ? count(t.stores, "store–SKU pair") : "Check store mappings",
    title: fresh(t.storeAt),
    tone: "mint",
    icon: Store,
    href: "/dark-stores",
  };
  const loss: Tile = {
    label: "Lost sales estimate",
    value: cash(d.loss?.value),
    hint: d.loss?.missing ? count(d.loss.missing, "unpriced outage") : "From stockout intervals",
    tone: "amber",
    icon: Boxes,
    href: "/availability",
  };
  const financeTiles: Tile[] = [
    {
      label: "Gross sales",
      value: cash(gross),
      hint: "All settlement records",
      title: gross === null ? "Unavailable" : formatPaise(gross),
      icon: Building2,
      tone: "sky",
      href: "/financial-overview",
    },
    {
      label: "Recoverable leakage",
      value: inr(leakage),
      hint: count(claims.length, "open claim"),
      badge: urgent ? urgent + " urgent" : undefined,
      title: "All outstanding claims · " + formatInr(leakage),
      tone: "coral",
      icon: Database,
      href: "/claims",
    },
    {
      label: "Net contribution",
      value: inr(net),
      hint: costKnown ? "After fees, ads & costs" : "Cost data incomplete",
      badge:
        gross && gross > 0 && net != null
          ? percentage((Math.round(net * 100) * 100) / gross) + " margin"
          : undefined,
      title: "All records · " + formatInr(net),
      tone: "mint",
      icon: TrendingUp,
      href: "/profitability",
    },
  ];
  const healthTile: Tile = {
    label: "Brand score",
    value: d.health.score == null ? "—" : String(d.health.score),
    hint: "View score breakdown",
    tone: "mint",
    icon: Activity,
    href: "#health",
  };
  const hero = mixHasFinance
    ? [...financeTiles, d.access.ads ? ads : d.access.stock ? pin : shelf]
    : [
        d.access.stock ? pin : shelf,
        d.access.stock ? shelf : price,
        d.access.stock ? price : healthTile,
        ...(d.access.ads ? [ads] : d.access.stock ? [stock] : []),
      ];
  const extras = mixHasFinance
    ? [...(d.access.stock ? [pin] : []), shelf, price, d.loss ? loss : healthTile]
    : [
        ...(d.access.stock ? [stock] : []),
        ...(d.loss ? [loss] : []),
        ...(d.access.ads
          ? [
              {
                label: "Ad sales",
                value: t.days ? cash(t.sales) : "—",
                hint: "Attributed revenue",
                tone: "mint",
                icon: TrendingUp,
                href: "/growth/ads",
              },
            ]
          : []),
        {
          label: "Rank drops",
          value: t.rankAt ? String(t.drops) : "—",
          hint: "Tracked search results",
          tone: "sky",
          icon: ChartColumnIncreasing,
          href: "/growth/search-rank",
        },
      ];
  const mini = extras.filter((row) => !hero.includes(row));
  return (
    <div className={x.desk} aria-busy={busy}>
      <Toolbar {...props} />
      {error && (
        <div className={x.notice} role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className={x.success} role="status">
          {message}
        </div>
      )}
      {!d.access.live && (
        <div className={x.notice}>Sandbox · Sample records are separate from live data.</div>
      )}
      {!!info?.failures.length && (
        <div className={x.notice} role="status">
          {info.failures.join(", ")} unavailable.{" "}
          <button className={x.textButton} onClick={props.refresh}>
            Retry
          </button>
        </div>
      )}
      <div className={x.hero}>
        {hero.map((tile) => (
          <TileCard key={tile.label} tile={tile} />
        ))}
      </div>
      <div className={x.columns}>
        <Trend
          d={d}
          info={info}
          channels={channels}
          filter={filter}
          apply={apply}
          costKnown={costKnown}
          preview={() => finance(true)}
        />
        <Mix d={d} channels={channels} choose={choose} />
      </div>
      <div className={x.columns}>
        <div className={x.stack}>
          <div className={x.minis}>
            {mini.map((tile) => (
              <TileCard key={tile.label} tile={tile} small />
            ))}
          </div>
          <Matrix channels={channels} d={d} choose={choose} costKnown={costKnown} />
        </div>
        <Priorities {...props} />
      </div>
      {d.dataHealth && (
        <div className={x.coverage}>
          <Activity size={16} />
          <strong>Data coverage</strong>
          <span>
            {d.dataHealth.expected
              ? count(d.dataHealth.gaps, "gap") +
                " across " +
                count(d.dataHealth.expected, "target")
              : "Set your coverage targets"}
          </span>
          {d.dataHealth.reliability.map((r) => (
            <Link
              className={x.badge}
              data-tone="amber"
              key={r.platform}
              href={"/growth/collection?market=" + encodeURIComponent(r.platform)}
            >
              {r.platform} · {r.state} · {r.issues || r.expiring} ↗
            </Link>
          ))}
          <Link href="/growth/collection">Check sources ↗</Link>
        </div>
      )}
      {d.opportunity && (
        <GrowthReview
          key={d.from + d.to + d.platform}
          d={d}
          actions={() => props.select("actions")}
        />
      )}
      <div className={x.more} id="health">
        <Health d={d} />
        {d.access.stock && (
          <DetailList title="Critical stockouts" href="/availability" action="PIN map">
            {alerts.slice(0, 4).map((t) => (
              <Link href={t.href} key={t.key}>
                <strong>{t.title}</strong>
                <small>
                  {t.platform} · {t.detail} · {fresh(t.asOf)}
                </small>
              </Link>
            ))}
            {!alerts.length && <small>No outages confirmed by current readings.</small>}
          </DetailList>
        )}
        <DetailList title="Competitor prices" href="/growth/pricing" action="History">
          {d.changes.slice(0, 4).map((r, i) => (
            <div key={i}>
              <strong>
                {r.brand} · {r.sku}
              </strong>{" "}
              {cash(r.from)} → {cash(r.to)}
              <small>
                {r.platform} · {r.city} {r.pin} · {fresh(r.at)}
              </small>
            </div>
          ))}
          {!d.changes.length && <small>No price changes between comparable captures.</small>}
        </DetailList>
      </div>
      <footer className={x.footer}>
        {loaded && ws && !d.platform && (
          <Link href="/financial-overview">
            <Wallet size={15} />
            Bank UTR shortfall · {inr(ws.kpis.bankUtrShortfallInr)} ·{" "}
            {ws.kpis.bankUtrMatchedCount ?? 0} matched
          </Link>
        )}
        {d.access.finance && (
          <>
            <Link href="/actions">Finance automation ↗</Link>
            <button onClick={() => finance(true)}>Sample preview</button>
          </>
        )}
        {d.access.role !== "agency" && <Link href="/growth/weekly">Weekly growth report ↗</Link>}
      </footer>
    </div>
  );
}
