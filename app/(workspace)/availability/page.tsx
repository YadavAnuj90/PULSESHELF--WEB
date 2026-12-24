"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import PinMap, { type Location, type Marker } from "./PinMap";
import Directory, { endpoint, input, btn, green, type Territory } from "./Directory";
const colors: Record<string, string> = {
  OOS: "#b91c1c",
  DELISTED: "#6337a3",
  LOW_STOCK: "#b45309",
  AT_RISK: "#c2410c",
  UNKNOWN: "#64748b",
  NON_SERVICEABLE: "#2556ac",
  IN_STOCK: "#047857",
};
const labels: Record<string, string> = {
  OOS: "Out of stock",
  DELISTED: "Delisted",
  LOW_STOCK: "Low stock",
  AT_RISK: "At risk",
  UNKNOWN: "Unknown",
  NON_SERVICEABLE: "Non-serviceable",
  IN_STOCK: "Available",
};
type Reading = { at: number; status: string; qty?: number; source: string };
type Row = {
  pin: string;
  platform: string;
  sku: string;
  store: string;
  city: string;
  postalArea: boolean;
  priority: number;
  rate?: number;
  status: string;
  previous: string;
  qty?: number;
  stale: boolean;
  observed?: number;
  remaining: number | null;
  price?: number;
  episodes: number;
  oos: number;
  covered: number;
  restocked: number;
  latestRestock?: number;
  meanRestock: number | null;
  lost: number | null;
  exposure: number | null;
  history: Reading[];
};
type Data = {
  rows: Row[];
  locations: Location[];
  now: number;
  days: number;
  finance: boolean;
  template: string;
  territories: Territory[];
  revision: number;
};
type Base = { points: number[][]; total: number; states: string[] };
const money = (n?: number | null) =>
  n == null ? "—" : "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const time = (n?: number) =>
  n
    ? new Date(n).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }) + " IST"
    : "No reading";
const duration = (n: number | null) =>
  n === null
    ? "—"
    : n < 60000
      ? n
        ? "<1 min"
        : "0h"
      : n < 3600000
        ? Math.round(n / 60000) + " min"
        : (n / 3600000).toFixed(1) + "h";
function ratio(rows: Row[], key: "status" | "previous" = "status") {
  const ready = rows.filter((r) => ["IN_STOCK", "AT_RISK", "LOW_STOCK"].includes(r[key])).length;
  const known = ready + rows.filter((r) => r[key] === "OOS").length;
  return known ? ((100 * ready) / known).toFixed(1) + "%" : "—";
}
function total(rows: Row[], key: "exposure" | "lost") {
  const values = rows.flatMap((r) => (r[key] === null ? [] : [r[key]]));
  return values.length ? values.reduce((a, b) => a + b, 0) : null;
}
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();
const plural = (count: number, singular: string, pluralForm = singular + "s") =>
  `${count.toLocaleString("en-IN")} ${count === 1 ? singular : pluralForm}`;
function Badge({ state }: { state: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold"
      style={{ backgroundColor: colors[state] + "12", color: colors[state] }}
    >
      <span className="h-2 w-2 rounded-full bg-current" />
      {labels[state]}
    </span>
  );
}
export default function Availability() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="PIN availability"
      subtitle="Find stockouts by marketplace, product and location."
      actions={
        <><Link className={btn} href="/dark-stores">Dark stores</Link> <Link className={green} href="/operations?tab=pins">
          PIN incidents →
        </Link></>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [data, set] = useState<Data>(),
    [base, geo] = useState<Base>(),
    [busy, working] = useState(false),
    [error, fail] = useState(""),
    [message, note] = useState("");
  const [days, period] = useState(7),
    [tab, page] = useState("Map"),
    [market, platform] = useState(""),
    [product, sku] = useState(""),
    [state, status] = useState(""),
    [city, town] = useState(""),
    [territory, zone] = useState(""),
    [q, search] = useState(""),
    [lookup, pick] = useState<Location>(),
    [limit, more] = useState(40);
  const load = useCallback(async () => {
    working(true);
    fail("");
    try {
      const [result, map] = await Promise.all([
        apiFetch<Data>(endpoint + "?days=" + days),
        apiFetch<Base>(endpoint + "/directory?map=1"),
      ]);
      set(result);
      geo(map);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to load availability");
    } finally {
      working(false);
    }
  }, [days]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (busy || tab === "Directory") return;
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 300000);
    return () => clearInterval(timer);
  }, [load, busy, tab]);
  async function save(action: object) {
    working(true);
    note("");
    fail("");
    try {
      const res = await apiFetch<{ message: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify(action),
        signal: AbortSignal.timeout(45000),
      });
      note(res.message);
      await load();
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Save failed");
      working(false);
      return false;
    }
  }
  const notice = (
    <>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
          {error}{" "}
          <button className="underline" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
          {message}
        </p>
      )}
    </>
  );
  if (!data || !base)
    return (
      <>
        {notice}
        {!error && <p>Loading postal coverage…</p>}
      </>
    );
  const places = new Map(data.locations.map((l) => [l.pin, l]));
  if (lookup) places.set(lookup.pin, lookup);
  const selected = data.territories.find((t) => t.id === territory);
  const area = new Set(selected?.pins);
  const query = q.toLowerCase().trim();
  const rows = data.rows.filter(
    (r) =>
      (!market || r.platform === market) &&
      (!product || r.sku === product) &&
      (!city || r.city === city) &&
      (!selected || area.has(r.pin)) &&
      (!state || r.status === state) &&
      (!query ||
        (lookup
          ? r.pin === lookup.pin
          : [
              r.pin,
              r.store,
              r.city,
              r.sku,
              places.get(r.pin)?.district,
              places.get(r.pin)?.state,
              ...(places.get(r.pin)?.offices || []),
            ]
              .join(" ")
              .toLowerCase()
              .includes(query))),
  );
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    if (!groups.has(r.pin)) groups.set(r.pin, []);
    groups.get(r.pin)!.push(r);
  }
  const markers: Marker[] = [];
  for (const pin of new Set([
    ...groups.keys(),
    ...(!query && !state ? [...area] : []),
    ...(lookup ? [lookup.pin] : []),
  ])) {
    const l = places.get(pin),
      r = groups.get(pin)?.[0];
    if (l?.lat && l?.lng)
      markers.push({
        pin,
        lat: l.lat,
        lng: l.lng,
        color: colors[r?.status || "UNKNOWN"],
        label: l.area + " · " + labels[r?.status || "UNKNOWN"],
      });
  }
  const priority = [...groups.entries()].sort(
    ([, a], [, b]) =>
      b[0].priority - a[0].priority ||
      (total(b, "exposure") ?? 0) - (total(a, "exposure") ?? 0) ||
      b.reduce((sum, r) => sum + r.oos, 0) - a.reduce((sum, r) => sum + r.oos, 0),
  );
  const opportunities = priority
    .map(([pin, rs]) => ({
      pin,
      city: rs[0].city,
      lost: total(rs, "lost"),
      exposure: total(rs, "exposure"),
      episodes: rs.reduce((n, r) => n + r.episodes, 0),
      covered: rs.reduce((n, r) => n + r.covered, 0),
      oos: rs.reduce((n, r) => n + r.oos, 0),
    }))
    .sort((a, b) => (b.lost || 0) - (a.lost || 0) || b.oos - a.oos);
  function reset() {
    search("");
    zone("");
    platform("");
    sku("");
    town("");
    status("");
    pick(undefined);
    more(40);
  }
  function locate(l: Location) {
    reset();
    search(l.pin);
    pick(l);
    page("Map");
  }
  function filter(title: string, items: string[], value: string, change: (value: string) => void) {
    return (
      <select
        aria-label={title}
        className={input}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">All {title}</option>
        {items.map((t) => (
          <option value={t} key={t}>
            {t === "Minutes" ? "Flipkart Minutes" : t}
          </option>
        ))}
      </select>
    );
  }
  const lostSalesTotal = total(rows, "lost");
  const pricedOutagesCount = rows.filter((r) => r.lost !== null).length;
  const hasUnpricedOutages =
    lostSalesTotal === null &&
    rows.some((r) => r.status === "OOS" || r.oos > 0 || r.episodes > 0);

  const stats: Array<{ name: string; value: string; hint: React.ReactNode }> = [
    { name: "Availability", value: ratio(rows), hint: ratio(rows, "previous") + " at start" },
    {
      name: "PINs out of stock",
      value: priority.filter(([, rs]) => rs.some((r) => r.status === "OOS")).length + "",
      hint: `${plural(groups.size, "PIN")} in selection`,
    },
    {
      name: "Low or at risk",
      value: rows.filter((r) => ["AT_RISK", "LOW_STOCK"].includes(r.status)).length + "",
      hint: "Low stock or ≤48h cover",
    },
    {
      name: "Unknown",
      value: rows.filter((r) => r.status === "UNKNOWN").length + "",
      hint: plural(rows.filter((r) => r.stale).length, "stale reading"),
    },
    ...(data.finance
      ? [
          {
            name: "Est. lost sales",
            value: money(lostSalesTotal),
            hint: hasUnpricedOutages ? (
              <Link
                href="/skus"
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline-offset-2 transition hover:text-emerald-800 hover:underline"
              >
                Add SKU price/DRR →
              </Link>
            ) : (
              `${plural(pricedOutagesCount, "priced outage")} · ${data.days}d`
            ),
          },
        ]
      : []),
  ];
  return (
    <div className="min-w-0 space-y-4 pb-8 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap rounded-lg border border-slate-200 bg-white p-1">
          {["Map", "Compare", "Directory"].map((t) => (
            <button
              className={
                "rounded-md px-4 py-2 text-xs font-semibold " +
                (t === tab ? "bg-emerald-800 text-white" : "text-slate-600")
              }
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                page(t);
                note("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>{time(data.now)}</span>
          <button className={btn} onClick={load} disabled={busy}>
            {busy ? "Updating…" : "Refresh"}
          </button>
        </div>
      </div>
      {notice}
      {tab === "Directory" ? (
        <Directory {...data} states={base.states} busy={busy} save={save} locate={locate} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
            <input
              className={input}
              type="search"
              aria-label="Find PIN or SKU"
              placeholder="PIN, store, locality…"
              value={q}
              onChange={(e) => {
                search(e.target.value);
                pick(undefined);
              }}
            />
            {filter(
              "platforms",
              ["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"],
              market,
              platform,
            )}
            {filter("products", unique(data.rows.map((r) => r.sku)), product, sku)}
            {filter("cities / areas", unique(data.rows.map((r) => r.city)), city, town)}
            <select
              className={input}
              aria-label="Territory"
              value={territory}
              onChange={(e) => {
                zone(e.target.value);
                search("");
                pick(undefined);
              }}
            >
              <option value="">All territories</option>
              {data.territories.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              className={input}
              aria-label="Status"
              value={state}
              onChange={(e) => status(e.target.value)}
            >
              <option value="">All statuses</option>
              {Object.keys(labels).map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
            <select
              className={input}
              aria-label="Comparison period"
              value={days}
              disabled={busy}
              onChange={(e) => period(Number(e.target.value))}
            >
              {[1, 7, 30].map((n) => (
                <option key={n} value={n}>
                  Last {n === 1 ? "24 hours" : n + " days"}
                </option>
              ))}
            </select>
            <button className={btn} onClick={reset}>
              Reset filters
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:flex">
            {stats.map(({ name, value, hint }) => (
              <div key={name} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-600">{name}</p>
                <p className="my-1 break-words text-xl font-bold tabular-nums">{value}</p>
                <div className="text-[11px] text-slate-500">{hint}</div>
              </div>
            ))}
          </div>
          {tab === "Map" ? (
            <div className="grid min-w-0 gap-4 xl:grid-cols-[1.5fr_1fr]">
              <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">Availability by PIN</h2>
                  <span className="text-xs text-slate-500">
                    {markers.length} mapped · {priority.filter(([pin]) => !places.get(pin)?.lat).length}{" "}
                    without coordinates
                  </span>
                </div>
                <PinMap
                  key={[city, territory, lookup?.pin].join(":")}
                  auto={!!(city || territory || lookup)}
                  markers={markers}
                  points={base.points}
                  choose={(pin) => {
                    search(pin);
                    pick(places.get(pin));
                  }}
                />
                <div className="flex flex-wrap gap-1">
                  {Object.keys(colors).map((k) => (
                    <button
                      key={k}
                      aria-label={"Filter " + labels[k]}
                      aria-pressed={state === k}
                      className={state === k ? "rounded-full ring-1" : ""}
                      onClick={() => status(state === k ? "" : k)}
                    >
                      <Badge state={k} />
                    </button>
                  ))}
                </div>
              </section>
              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="font-bold">Priority PINs</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Ranked by severity, daily sales exposure and outage time.
                </p>
                {lookup && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs">
                    {lookup.pin} · {lookup.area}, {lookup.district}, {lookup.state} ·{" "}
                    {lookup.lat ? lookup.lat + ", " + lookup.lng : "No coordinates"}
                  </p>
                )}
                {!rows.length && (
                  <div className="my-6 space-y-3 text-sm text-slate-600">
                    <p>No readings for this selection. Availability is unknown.</p>
                    <button className={btn} onClick={() => page("Directory")}>
                      Browse directory
                    </button>{" "}
                    <Link className="text-emerald-800 underline" href="/settings?tab=connectors">
                      Import a feed
                    </Link>
                  </div>
                )}
                <div className="mt-2 max-h-[480px] divide-y divide-slate-100 overflow-y-auto">
                  {priority.map(([pin, rs], i) => (
                    <button
                      key={pin}
                      className="block w-full space-y-1 py-3 text-left text-xs hover:bg-emerald-50"
                      onClick={() => {
                        pick(places.get(pin));
                        search(pin);
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <strong>
                          {i + 1}. {pin} · {rs[0].city}
                        </strong>
                        <Badge state={rs[0].status} />
                      </div>
                      <p className="break-words">
                        {rs[0].platform} · {rs[0].sku}{" "}
                        {rs.length > 1 ? " + " + (rs.length - 1) + " more" : ""}
                      </p>
                      <p className="text-slate-500">
                        {ratio(rs)} available{" "}
                        {data.finance && total(rs, "exposure") != null
                          ? " · " + money(total(rs, "exposure")) + "/day at risk"
                          : ""}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="font-bold">Platform comparison</h2>
              {unique(rows.map((r) => r.platform)).map((p) => {
                const list = rows.filter((r) => r.platform === p);
                return (
                  <div
                    key={p}
                    className="grid gap-3 border-b border-slate-100 py-4 text-xs sm:grid-cols-4"
                  >
                    <strong>{p}</strong>
                    <span>
                      {ratio(list, "previous")} → {ratio(list)} available
                    </span>
                    <span>
                      {list.filter((r) => r.status === "OOS").length} out of stock ·{" "}
                      {plural(list.reduce((n, r) => n + r.episodes, 0), "outage")}
                    </span>
                    <span>
                      {data.finance
                        ? total(list, "lost") === null &&
                          list.some((r) => r.status === "OOS" || r.oos > 0 || r.episodes > 0)
                          ? (
                              <Link
                                href="/skus"
                                className="font-semibold text-emerald-700 underline-offset-2 hover:text-emerald-800 hover:underline"
                              >
                                Add SKU price/DRR →
                              </Link>
                            )
                          : money(total(list, "lost")) + " est. lost sales"
                        : plural(list.length, "monitored combination")}
                    </span>
                  </div>
                );
              })}
              {!rows.length && <p>No observations to compare.</p>}
            </section>
          )}
          {tab === "Compare" && opportunities.length > 0 && (
            <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="font-bold">Geographic opportunity</h2>
              <p className="mt-1 text-xs text-slate-500">
                Ranked by estimated lost sales, then total stockout hours. Time availability includes
                only periods with known stock across matching listings.
              </p>
              <div className="mt-3 max-h-96 divide-y divide-slate-100 overflow-auto">
                {opportunities.map((o) => (
                  <button
                    className="grid w-full grid-cols-2 gap-2 py-3 text-left text-xs hover:bg-slate-50 md:grid-cols-5"
                    key={o.pin}
                    onClick={() => {
                      pick(places.get(o.pin));
                      search(o.pin);
                      page("Map");
                    }}
                  >
                    <strong>
                      {o.pin} · {o.city}
                    </strong>
                    <span>
                      {o.covered ? ((1 - o.oos / o.covered) * 100).toFixed(1) + "%" : "—"} time available
                    </span>
                    <span>
                      {plural(o.episodes, "outage")} · {duration(o.oos)} out
                    </span>
                    {data.finance && (
                      <>
                        <span>{money(o.lost)} estimated loss</span>
                        <span>{money(o.exposure)} daily exposure</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Listing history · {rows.length}</h2>
              <span className="text-xs text-slate-500">
                Select a row for evidence and recovery times
              </span>
            </div>
            {rows.slice(0, limit).map((r) => (
              <details
                key={JSON.stringify([r.pin, r.sku, r.platform, r.store])}
                className="border-t border-slate-100 py-3 text-xs"
              >
                <summary className="grid cursor-pointer items-center gap-2 break-words sm:grid-cols-3 lg:grid-cols-5">
                  <span>
                    <strong>
                      {r.pin} · {r.city}
                    </strong>
                    <br />
                    {r.platform} · {r.store || "Store unknown"}
                  </span>
                  <strong>{r.sku}</strong>
                  <span>
                    <Badge state={r.status} />
                    <br />
                    {r.stale ? "Stale · " : ""}
                    {time(r.observed)}
                  </span>
                  <span>
                    {duration(r.oos)} out · {plural(r.episodes, "start")}
                    <br />
                    {plural(r.restocked, "restock")}
                  </span>
                  <span>
                    {r.qty == null ? "— units" : plural(r.qty, "unit")} ·{" "}
                    {r.remaining == null ? "—" : r.remaining.toFixed(1) + "h"} cover
                    <br />
                    {data.finance && money(r.lost) + " estimated loss"}
                  </span>
                </summary>
                <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                  <p>
                    {r.postalArea ? "Postal area" : "Monitor city"} · {r.city} ·{" "}
                    {places.get(r.pin)?.district} · {places.get(r.pin)?.state}
                  </p>
                  <p>
                    At start · {labels[r.previous]} · Known coverage {duration(r.covered)} · Mean restock{" "}
                    {duration(r.meanRestock)} · Latest restock{" "}
                    {r.latestRestock ? time(r.latestRestock) : "—"}
                  </p>
                  <p>
                    Daily demand {r.rate ?? "—"}{" "}
                    {data.finance
                      ? " · Selling price " + money(r.price) + " · Daily exposure " + money(r.exposure)
                      : ""}
                  </p>
                  {r.history.map((h) => (
                    <p key={h.at} className="break-all">
                      {time(h.at)} · {labels[h.status]} ·{" "}
                      {h.qty == null ? "— units" : plural(h.qty, "unit")} · {h.source}
                    </p>
                  ))}
                </div>
              </details>
            ))}
            {rows.length > limit && (
              <button className={btn} onClick={() => more(limit + 40)}>
                Load more
              </button>
            )}
          </section>
          <details className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5">
            <summary className="cursor-pointer font-semibold">
              How availability and lost sales are calculated
            </summary>
            <p>
              Availability counts purchasable PIN, platform, SKU and store combinations, including low
              and at-risk stock, divided by those plus confirmed stockouts. Unknown, delisted and
              non-serviceable readings are excluded. The comparison uses this selection at the start of
              the period.
            </p>
            <p>
              Stock cover uses units divided by daily demand. At risk means up to 48 hours of cover. Each
              reading lasts until the next reading or its freshness limit, normally 24 hours or the
              monitor schedule. Gaps do not count as outages or recoveries. History shows up to 50 recent
              readings per row.
            </p>
            <p>
              Estimated loss uses reported selling price × daily demand × observed outage days. Only
              fully priced outages with demand are included. Use distinct PIN demand to avoid overlap.
              Estimates are separate from booked revenue.
            </p>
          </details>
        </>
      )}
      <footer className="break-words text-xs leading-5 text-slate-500">
        Department of Posts ·{" "}
        <a
          className="underline"
          href="https://data.gov.in/resource/all-india-pincode-directory-till-last-month"
        >
          Postal directory
        </a>{" "}
        ({plural(base.total, "PIN")}) ·{" "}
        <a
          className="underline"
          href="https://www.data.gov.in/catalog/all-india-pincode-boundary-geo-json"
        >
          PIN boundaries
        </a>{" "}
        ({plural(base.points.length, "match", "matches")}) · GODL-India. Offline snapshots. Postal coverage does not imply
        marketplace serviceability.
      </footer>
    </div>
  );
}
