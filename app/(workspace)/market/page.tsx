"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
type Reading = {
  id: string;
  source: string;
  at: string;
  reliability: string;
  platform: string;
  city: string;
  pin: string;
  store: string;
  sku: string;
};
type Shelf = Reading & {
  owner: string;
  brand: string;
  product: string;
  category: string;
  stock: number | null;
  rate: number | null;
  price: number | null;
  mrp: number | null;
  pack: number | null;
  unit: string;
  title: string;
  images: number | null;
  rating: number | null;
  reviews: number | null;
};
type Product = Shelf & {
  stockId?: string;
  ageHours: number;
  fresh: boolean;
  discount: number | null;
  complete: number | null;
  history: Shelf[];
  hours: number;
  availability: number | null;
  outHours: number;
  currentHours: number | null;
  loss: number | null;
  lossHours: number;
  suggested: number | null;
  ratingDelta: number | null;
  reviewDelta: number | null;
};
type Keyword = Reading & {
  keyword: string;
  spend: number;
  paid: number;
  orders: number;
  impressions: number;
  clicks: number;
  ctr: number | null;
  roas: number | null;
  profit: number;
  stock: number | null;
  warning: string | null;
  stockId?: string;
};
type Campaign = {
  flaggedSpend: number;
  headroom: number;
  marginPct: number | null;
  target: string;
  latest: boolean;
  day: string;
  platform: string;
  campaign: string;
  budget: number;
  pacing: number | null;
  spend: number;
  paid: number;
  organic: number;
  profit: number;
  status: string;
  recommendation: string;
  keywords: Keyword[];
};
type RecordRow = {
  id: string;
  actor: string;
  createdAt: string;
  payload: { record: { kind: string; at?: string }; source: string; reliability: string };
};
type Site = Pick<Reading, "platform" | "city" | "pin" | "store"> & { ids: string[] };
type Side = { items: number; known: number; available: number | null; discount: number | null };
type Coverage = Site & {
  latitude: number | null;
  longitude: number | null;
  observed: number;
  known: number;
  own: number;
  inStock: number;
  stale: number;
};
type Data = {
 sellers:{at:string;platform:string;pin:string;store:string;product:string;seller:string;status:string;fresh:boolean;reference:string;rule?:string;ids:string[]}[];
  license: { reference?: string; expires?: string; platforms?: string[] } | null;
  coverage: Coverage[];
  health: (Pick<Reading, "source" | "platform" | "at" | "reliability"> & {
    kind: string;
    count: number;
    age: number;
    fresh: boolean;
    ids: string[];
  })[];
  offers: (Reading & {
    product: string;
    offer: string;
    ends: string;
    active: boolean;
    fresh: boolean;
  })[];
  benchmarks: {
    platform: string;
    city: string;
    category: string;
    own: Side;
    rival: Side;
    ids: string[];
  }[];
  growth: (Site & {
    sku: string;
    action: string;
    rivals: number;
    stock: number | null;
    days: number;
    demand: number | null;
    units: number | null;
    margin: number | null;
    contribution: number | null;
  })[];
  studies: (Site & {
    campaign: string;
    study: string;
    sku: string;
    at: string;
    exposed: number;
    holdout: number;
    exposedSales: number;
    baseline: number;
    incremental: number;
    iroas: number | null;
  })[];
  asOf: string;
  revision: number;
  formats: Record<string, string>;
  provider: string | null;
  products: Product[];
  geography: {
    platform: string;
    city: string;
    pin: string;
    available: number | null;
    samples: number;
    stores: number;
    own: number;
    rivals: number;
    ids: string[];
  }[];
  comparisons: {
    label: string;
    own?: string;
    rival: string;
    unitDelta: number | null;
    ownStock: number | null;
    rivalStock: number | null;
  }[];
  alerts: { type: string; label: string; ids: string[] }[];
  visibility: {
    at: string;
    platform: string;
    store: string;
    pin: string;
    keyword: string;
    channel: string;
    share: number;
    observed: number;
    depth: number;
    best: number | null;
    list: (Reading & { rank: number; product: string })[];
  }[];
  categories: { platform: string; category: string; share: number; ids: string[] }[];
  campaigns: Campaign[];
  audit: {
    id: string;
    campaign: string;
    platform: string;
    state: string;
    action: string;
    createdAt: string;
    reason: string;
    saved: number | null;
    proof?: { id: string };
    evidence: { id: string }[];
  }[];
  events: RecordRow[];
};
const card = "card-corp min-w-0 space-y-3 p-4",
  btn =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50",
  input = "min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm";
const money = (n?: number | null) =>
  n == null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const pct = (n?: number | null) => (n == null ? "—" : n + "%");
const time = (s: string) =>
  new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });
const tabs = [
  "Opportunities",
  "Coverage",
  "Growth",
  "Availability",
  "Competitors",
  "Digital shelf",
  "Campaigns",
  "Actions",
  "Sources",
  "Import",
];
function StoreMap({ rows }: { rows: Coverage[] }) {
  const points = rows.flatMap((s) =>
    s.latitude == null || s.longitude == null ? [] : [{ ...s, x: s.longitude, y: s.latitude }],
  );
  if (!points.length)
    return (
      <p className="deskEmpty">
        Import authorized coordinates under geo to plot stores. PINs without coordinates remain in
        the table.
      </p>
    );
  const west = Math.min(...points.map((p) => p.x)),
    east = Math.max(...points.map((p) => p.x)),
    north = Math.max(...points.map((p) => p.y)),
    south = Math.min(...points.map((p) => p.y));
  const ratio = Math.cos(((north + south) * Math.PI) / 360),
    scale = Math.min(
      590 / Math.max(0.01, (east - west) * ratio),
      254 / Math.max(0.01, north - south),
    );
  return (
    <figure>
      <svg
        viewBox="0 0 720 324"
        role="img"
        aria-label="Store coordinates, north up"
        className="mx-auto max-h-96 w-full rounded-xl bg-slate-50"
      >
        <defs>
          <pattern id="marketGrid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M36 0H0V36" stroke="#dee7ea" fill="none" />
          </pattern>
        </defs>
        <rect width="720" height="324" fill="url(#marketGrid)" />
        <text x="18" y="26" fontSize="13" fill="#475569">
          N ↑
        </text>
        {points.map((p, i) => (
          <g
            key={i}
            transform={
              "translate(" +
              (360 + (p.x - (west + east) / 2) * ratio * scale) +
              " " +
              (162 + ((north + south) / 2 - p.y) * scale) +
              ")"
            }
          >
            <title>
              {p.platform +
                " · " +
                p.city +
                " " +
                p.pin +
                " / " +
                p.store +
                " · " +
                p.inStock +
                " of " +
                p.known +
                " in stock"}
            </title>
            <circle
              r="8"
              stroke="white"
              strokeWidth="2"
              fill={!p.known ? "#64748b" : p.inStock === p.known ? "#047857" : "#bd510c"}
            />
            {points.length < 10 && (
              <text textAnchor="middle" y="-13" fontSize="12" fill="#334155">
                {p.pin}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-xs text-slate-600">
        {points.length} of {rows.length} store locations plotted · Green means all measured listings
        in stock, orange indicates a stockout, grey means no current reading. Shared coordinates may
        overlap.
      </figcaption>
    </figure>
  );
}
function table(title: string, headers: string, rows: ReactNode[][]) {
  return (
    <section className={card}>
      <h2 className="font-semibold">
        {title} · {rows.length}
      </h2>
      {!rows.length ? (
        <p className="deskEmpty">No matching observations</p>
      ) : (
        <div className="max-h-[30rem] overflow-auto">
          <table className="w-full whitespace-nowrap text-left tabular-nums">
            <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
              <tr>
                {headers.split("|").map((k) => (
                  <th key={k} className="p-2">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-slate-100 align-top hover:bg-emerald-50">
                  {r.map((x, j) => (
                    <td key={j} className="p-2">
                      {x ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Market intelligence"
      subtitle="Compare observed shelves, stock exposure and attributed campaign results."
      actions={
        <Link className={btn} href="/supply">
          Supply desk
        </Link>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [d, set] = useState<Data>(),
    [tab, select] = useState(tabs[0]),
    [tick, refresh] = useState(0),
    [q, query] = useState(""),
    [ids, filter] = useState<string[]>([]),
    [kind, type] = useState("shelf"),
    [csv, edit] = useState(""),
    [source, setSource] = useState(""),
    [consent, allow] = useState(false),
    [busy, work] = useState(false),
    [err, error] = useState(""),
    [notice, notify] = useState(""),
    [intent, choose] = useState<{ action: string; c: Campaign }>(),
    [reason, explain] = useState("");
  useEffect(() => {
    let live = true;
    apiFetch<Data>("/api/market")
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) error(e.message);
      });
    return () => {
      live = false;
    };
  }, [tick]);
  function reload() {
    error("");
    set(undefined);
    refresh((x) => x + 1);
  }
  function go(t: string, list: string[] = []) {
    select(t);
    filter(list);
    query("");
    error("");
    notify("");
    choose(undefined);
    explain("");
  }
  async function save() {
    if (!d) return;
    work(true);
    error("");
    notify("");
    try {
      const result = await apiFetch<{ count: number }>("/api/market", {
        method: "POST",
        body: JSON.stringify({
          revision: d.revision,
          authorized: consent,
          source: intent ? "Campaign operator" : source,
          data: intent
            ? { kind: "request", target: intent.c.target, action: intent.action, reason }
            : { kind, csv: d.formats[kind] + "\n" + csv },
        }),
      });
      go(intent ? "Actions" : "Sources");
      notify(
        intent
          ? "Request queued. Awaiting provider confirmation."
          : "Imported " + result.count + " observations.",
      );
      allow(false);
      edit("");
      reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      work(false);
    }
  }
  useEffect(() => {
    if (!d || busy || intent || tab === "Import" || tab === "Sources") return;
    let active = true;
    const id = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const next = await apiFetch<Data>("/api/market");
        if (active) set((last) => (!last || last.asOf < next.asOf ? next : last));
      } catch {
        if (active) error("Refresh failed. Showing the last snapshot. Reload before acting.");
      }
    }, 60000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [d, busy, intent, tab]);
  const match = (x: unknown) => JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase());
  function trace(list: (string | undefined)[], label = "Evidence") {
    return (
      <button
        className="font-medium text-emerald-800 underline"
        onClick={() =>
          go(
            "Sources",
            list.filter((x): x is string => !!x),
          )
        }
      >
        {label}
      </button>
    );
  }
  const products = d?.products.filter(match) ?? [];
  const byId = new Map(d?.products.map((p) => [p.id, p]));
  const price = (p?: Product) =>
    p ? money(p.price) + (p.pack ? " / " + p.pack + " " + p.unit : "") : "Unobserved";
  const place = (p: Reading) => p.platform + " · " + p.pin + " / " + p.store;
  const savings = d?.audit.filter((x) => x.saved != null) ?? [];
  return (
    <div className="min-w-0 space-y-4 text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={reload} disabled={busy}>
          Reload
        </button>
        {d && (
          <>
            <span className="mr-auto text-slate-500">
              {time(d.asOf)} IST ·{" "}
              {d.provider ? "Provider configured · " + d.provider : "No signed provider configured"}
            </span>
            <button
              className={btn}
              onClick={() => download("market-" + d.revision + ".json", JSON.stringify(d, null, 2))}
            >
              Export audit JSON
            </button>
          </>
        )}
      </div>
      <nav aria-label="Workspace views" className="viewRail">
        {tabs.map((t) => (
          <button
            disabled={busy}
            aria-pressed={t === tab}
            className={t === tab ? primary : btn}
            key={t}
            onClick={() => {
              go(t);
              allow(false);
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {err && (
        <p className="rounded-lg bg-red-50 p-3 text-red-800" role="alert">
          {err}
        </p>
      )}
      {notice && (
        <p className="rounded-lg bg-emerald-50 p-3" role="status">
          {notice}
        </p>
      )}
      {!d ? (
        !err && "Loading observations…"
      ) : (
        <>
          {tab !== "Import" && (
            <input
              className={input + " w-full"}
              type="search"
              placeholder="Filter by marketplace, location, SKU or keyword"
              aria-label="Filter observations"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          )}
          {tab === "Coverage" && (
            <>
              <section className={card}>
                <h2 className="font-semibold">Dark-store coverage</h2>
                <p>
                  Readings expire after 24 hours. Counts cover observed store listings only. This
                  view refreshes every minute while open.
                </p>
                <StoreMap rows={d.coverage.filter(match)} />
              </section>
              {table(
                "PIN and store coverage",
                "Marketplace|City|PIN|Store|Listings|Current stock readings|Own / rival measured|In stock|Stale listings|Trace",
                d.coverage
                  .filter(match)
                  .map((x) => [
                    x.platform,
                    x.city,
                    x.pin,
                    x.store,
                    x.observed,
                    x.known,
                    x.own + " / " + (x.known - x.own),
                    x.inStock,
                    x.stale,
                    trace(x.ids),
                  ]),
              )}
              <section className={card}>
                <h2 className="font-semibold">Feed authorization</h2>
                {d.license?.reference ? (
                  <p>
                    {d.license.reference} · {d.license.platforms?.join(", ")} ·{" "}
                    {d.license.expires && "expires " + time(d.license.expires) + " IST"}
                  </p>
                ) : (
                  <p>
                    No active licence reference configured. Manual uploads require your
                    authorization declaration.
                  </p>
                )}
                <p>
                  Latest observation per source and platform. A signature identifies the configured
                  sender. Coverage and rights remain subject to the provider agreement.
                </p>
              </section>
              {table(
                "Source freshness",
                "Source|Origin|Platform|Feed|Rows|Latest IST|Age|Status|Trace",
                d.health
                  .filter(match)
                  .map((x) => [
                    x.source,
                    x.reliability,
                    x.platform,
                    x.kind,
                    x.count,
                    time(x.at),
                    x.age + " h",
                    x.fresh ? "Within 24 h" : "Older than 24 h",
                    trace(x.ids),
                  ]),
              )}
            </>
          )}
          {tab === "Growth" && (
            <>
              <section className={card}>
                <h2 className="font-semibold">Where to expand or replenish</h2>
                <p>
                  Seven-day demand uses the latest daily unit rate from each observed IST date over
                  seven days. Estimates require three dates and a reading within 24 hours. Missing
                  own listings need verification before expansion.
                </p>
                <p>
                  Gap units are forecast demand rounded up less available inventory, floored at
                  zero. Potential contribution uses the gap times net proceeds less variable cost
                  per unit, with economics up to 30 days old. These scenarios are excluded from
                  booked earnings.
                </p>
              </section>
              {table(
                "Assortment opportunities",
                "Action|Marketplace|City|PIN / store|SKU|Rivals in stock|Own units|Days sampled|7d demand|Gap units|Unit margin|Potential contribution|Trace",
                d.growth
                  .filter(match)
                  .map((x) => [
                    x.action,
                    x.platform,
                    x.city,
                    x.pin + " / " + x.store,
                    x.sku,
                    x.rivals,
                    x.stock ?? "Unknown",
                    x.days,
                    x.demand ?? "—",
                    x.units ?? "—",
                    money(x.margin),
                    money(x.contribution),
                    trace(x.ids),
                  ]),
              )}
            </>
          )}
          {tab === "Opportunities" && (
            <>
              {!d.revision && (
                <section className={card}>
                  <h2 className="font-semibold">Start with an authorized shelf file</h2>
                  <p>
                    Map each product to your SKU and store. Add competitor observations, search
                    results or daily campaign reports as they become available.
                  </p>
                  <button className={primary} onClick={() => go("Import")}>
                    Import observations
                  </button>
                </section>
              )}
              <section className={card}>
                <h2 className="font-semibold">Availability heatmap · city and PIN</h2>
                <p className="text-slate-500">
                  Share of observed own listings with stock in the last 24 hours. Gray indicates
                  unknown coverage.
                </p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {d.geography.filter(match).map((x, i) => (
                    <button
                      key={i}
                      onClick={() => go("Sources", x.ids)}
                      className={
                        "space-y-1 rounded-xl p-4 text-left " +
                        (x.available == null
                          ? "bg-slate-100"
                          : x.available < 50
                            ? "bg-rose-100 text-rose-900"
                            : x.available < 90
                              ? "bg-amber-100 text-amber-950"
                              : "bg-emerald-100 text-emerald-950")
                      }
                    >
                      <p className="font-medium">
                        {x.city} · {x.pin}
                      </p>
                      <p>
                        {x.platform} · {x.stores} stores
                      </p>
                      <strong className="text-2xl">{pct(x.available)}</strong>
                      <p>{x.samples} stock readings</p>
                      <p>
                        Products · {x.own} own / {x.rivals} rival
                      </p>
                    </button>
                  ))}
                </div>
              </section>
              {table(
                "Opportunity and change alerts",
                "Signal|Location and product|Sources",
                d.alerts.filter(match).map((a) => [a.type, a.label, trace(a.ids)]),
              )}
            </>
          )}
          {tab === "Availability" && (
            <>
              <p>
                Each stock reading covers the interval until the next reading, capped at 24 hours.
                Loss uses recorded out-of-stock hours, daily demand and observed price. Suggested
                units target four days of cover.
              </p>
              {table(
                "Store availability",
                "Store|SKU|Product|Units|Availability|Covered hours|OOS hours|Current OOS hours|Suggested units|Est. loss|Loss coverage h|Stock source|History",
                products.map((p) => [
                  place(p),
                  p.sku,
                  p.product,
                  p.stock,
                  pct(p.availability),
                  p.hours,
                  p.outHours,
                  p.currentHours,
                  p.suggested,
                  money(p.loss),
                  p.lossHours,
                  p.stockId ? trace([p.stockId], "Reading") : "Unknown",
                  trace(p.history.map((x) => x.id)),
                ]),
              )}
              {table(
                "Freshness and mapping",
                "Marketplace|City|PIN|Store|Product|Owner|Source|Reliability|Latest IST|Age h|Status",
                products.map((p) => [
                  p.platform,
                  p.city,
                  p.pin,
                  p.store,
                  p.product,
                  p.owner,
                  p.source,
                  p.reliability,
                  time(p.at),
                  p.ageHours,
                  p.fresh ? "Recent" : "Stale",
                ]),
              )}
            </>
          )}
          {tab === "Competitors" && (
            <>
              <p>
                Premium compares your price per gram, millilitre or item to the mapped competitor.
                Comparisons require matching units. An unobserved listing needs verification.
              </p>
              {table(
                "Category benchmarks · fresh listings",
                "Platform|City|Category|Own / rival products|Measured own / rival|Own availability|Rival availability|Mean own discount|Mean rival discount|Trace",
                d.benchmarks
                  .filter(match)
                  .map((x) => [
                    x.platform,
                    x.city,
                    x.category,
                    x.own.items + " / " + x.rival.items,
                    x.own.known + " / " + x.rival.known,
                    pct(x.own.available),
                    pct(x.rival.available),
                    pct(x.own.discount),
                    pct(x.rival.discount),
                    trace(x.ids),
                  ]),
              )}
              {table(
                "Promotion history",
                "Platform|Store|SKU|Product|Offer|Observed IST|Ends IST|Status|Trace",
                d.offers
                  .filter(match)
                  .map((x) => [
                    x.platform,
                    x.pin + " / " + x.store,
                    x.sku,
                    x.product,
                    x.offer,
                    time(x.at),
                    time(x.ends),
                    !x.active ? "Ended" : x.fresh ? "Reported active" : "Recheck",
                    trace([x.id]),
                  ]),
              )}
              {table(
                "Matched products",
                "Market / SKU|Own price|Rival price|Own premium|Own units|Rival units|Sources",
                d.comparisons
                  .filter(match)
                  .map((x) => [
                    x.label,
                    price(byId.get(x.own ?? "")),
                    price(byId.get(x.rival)),
                    pct(x.unitDelta),
                    x.ownStock,
                    x.rivalStock,
                    trace([x.own, x.rival]),
                  ]),
              )}
              {table(
                "Price history",
                "Store|Brand|Mapped SKU|Product|Owner|Price / pack|MRP|Discount|Observed IST|Source",
                products.flatMap((p) =>
                  p.history.map((h) => [
                    place(h),
                    h.brand,
                    h.sku,
                    h.product,
                    h.owner,
                    money(h.price) + " / " + (h.pack ?? "—") + h.unit,
                    money(h.mrp),
                    h.price != null && h.mrp
                      ? pct(Math.round((1 - h.price / h.mrp) * 10000) / 100)
                      : "—",
                    time(h.at),
                    trace([h.id], h.source),
                  ]),
                ),
              )}
            </>
          )}
          {tab === "Digital shelf" && (
            <>
              <p>
                Seller checks use the most recent authorization on file at the time of observation. Verify unmatched sellers before acting.
              </p>
              {table("Seller verification","Platform|PIN / store|Product|Seller|Status|Reading|Observation|Authorization|History",d.sellers.filter(match).map(x=>[x.platform,x.pin+" / "+x.store,x.product,x.seller,x.status,x.fresh?"Current":"Stale",x.reference,x.rule||"No record",trace(x.ids)]))}
              <p>
                Search share counts recorded own positions divided by search depth. Partial
                snapshots are lower bounds. Category visibility uses tracked listings only.
              </p>
              {table(
                "Search rankings",
                "Time IST|Platform|PIN / store|Keyword|Placement|Best own rank|Own share|Coverage|Results",
                d.visibility.filter(match).map((x) => [
                  time(x.at),
                  x.platform,
                  x.pin + " / " + x.store,
                  x.keyword,
                  x.channel,
                  x.best,
                  pct(x.share),
                  x.observed + " / " + x.depth,
                  trace(
                    x.list.map((y) => y.id),
                    x.list.map((y) => y.rank + " · " + y.product).join(", "),
                  ),
                ]),
              )}
              {table(
                "Category visibility",
                "Platform|Category|Own share|Sources",
                d.categories
                  .filter(match)
                  .map((x) => [x.platform, x.category, pct(x.share), trace(x.ids)]),
              )}
              {table(
                "Listing content and reviews",
                "Store|Product|Title|Images|Complete|Rating|Change|Reviews|New reviews|History",
                products.map((x) => [
                  place(x),
                  x.product,
                  x.title,
                  x.images,
                  pct(x.complete),
                  x.rating,
                  x.ratingDelta,
                  x.reviews,
                  x.reviewDelta,
                  trace(x.history.map((y) => y.id)),
                ]),
              )}
            </>
          )}
          {tab === "Campaigns" && (
            <>
              {intent && (
                <section className={card}>
                  <h2 className="font-semibold">
                    {intent.action} · {intent.c.platform} / {intent.c.campaign}
                  </h2>
                  <p>
                    The connected provider can execute this request. It remains pending until a
                    signed receipt arrives.
                  </p>
                  <input
                    className={input + " w-full"}
                    value={reason}
                    onChange={(e) => explain(e.target.value)}
                    placeholder="Reason for this change"
                  />
                  <label className="block">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => allow(e.target.checked)}
                    />{" "}
                    I authorize this campaign change
                  </label>
                  <button
                    className={primary}
                    disabled={!consent || !reason.trim() || busy}
                    onClick={save}
                  >
                    Queue {intent.action}
                  </button>{" "}
                  <button
                    className={btn}
                    onClick={() => {
                      choose(undefined);
                      allow(false);
                    }}
                  >
                    Cancel
                  </button>
                </section>
              )}
              <p>
                Daily pacing is spend divided by budget. Contribution deducts attributed cost and
                spend from paid sales. Recommendations use current stock. Paid and organic
                attribution comes from the source report.
              </p>
              {table(
                "Budget review",
                "Day IST|Platform|Campaign|Contribution margin|Spend flagged|Unused budget|Recommendation|Trace",
                d.campaigns
                  .filter(match)
                  .map((x) => [
                    x.day,
                    x.platform,
                    x.campaign,
                    pct(x.marginPct),
                    money(x.flaggedSpend),
                    money(x.headroom),
                    x.recommendation === "Monitor" && x.flaggedSpend
                      ? "Review keyword spend before scaling"
                      : x.recommendation,
                    trace(x.keywords.map((k) => k.id)),
                  ]),
              )}
              <p>
                Flagged spend counts each keyword slice with no orders or negative contribution
                once. Unused budget is daily budget less spend, floored at zero. Neither represents
                savings.
              </p>
              {table(
                "Incremental sales · daily holdout estimates",
                "Study|Time IST|Platform|Campaign|Store|SKU|Exposed / holdout|Exposed sales|Scaled control|Estimated lift|Incremental ROAS|Trace",
                d.studies
                  .filter(match)
                  .map((x) => [
                    x.study,
                    time(x.at),
                    x.platform,
                    x.campaign,
                    x.pin + " / " + x.store,
                    x.sku,
                    x.exposed + " / " + x.holdout,
                    money(x.exposedSales),
                    money(x.baseline),
                    money(x.incremental),
                    x.iroas ?? "—",
                    trace(x.ids),
                  ]),
              )}
              <p>
                Sales lift subtracts holdout sales scaled to the exposed audience. Incremental ROAS
                divides lift by matching daily spend. Use comparable randomized groups and a common
                measurement window. These estimates do not establish statistical significance.
              </p>
              {table(
                "Campaign performance",
                "Day IST|Platform|Campaign|Budget|Spend|Pacing|Paid|Organic|Contribution|Current state|Recommendation|Action",
                d.campaigns
                  .filter(match)
                  .reverse()
                  .map((c) => [
                    c.day,
                    c.platform,
                    c.campaign,
                    money(c.budget),
                    money(c.spend),
                    pct(c.pacing),
                    money(c.paid),
                    money(c.organic),
                    money(c.profit),
                    c.status,
                    c.recommendation,
                    c.latest && d.provider && c.status !== "PENDING" ? (
                      <button
                        key={c.target}
                        className={btn}
                        disabled={busy}
                        onClick={() => {
                          allow(false);
                          explain("");
                          choose({ action: c.status === "PAUSED" ? "RESUME" : "PAUSE", c });
                        }}
                      >
                        Review {c.status === "PAUSED" ? "resume" : "pause"}
                      </button>
                    ) : null,
                  ]),
              )}
              {table(
                "Keywords and spend at risk",
                "Campaign|Store|SKU|Keyword|Spend|Clicks|CTR|Orders|ROAS|Contribution|Stock now|Signal|Sources",
                d.campaigns.flatMap((c) =>
                  c.keywords
                    .filter(match)
                    .map((x) => [
                      c.campaign,
                      place(x),
                      x.sku,
                      x.keyword,
                      money(x.spend),
                      x.clicks,
                      pct(x.ctr),
                      x.orders,
                      x.roas,
                      money(x.profit),
                      x.stock,
                      x.warning,
                      trace([x.id, x.stockId]),
                    ]),
                ),
              )}
            </>
          )}
          {tab === "Actions" && (
            <>
              <section className={card}>
                <p>Provider-confirmed savings · all time</p>
                <strong className="text-2xl">
                  {savings.length
                    ? money(savings.reduce((n, r) => n + (r.saved ?? 0), 0))
                    : "No savings evidence"}
                </strong>
                <p>
                  Uses signed baseline and actual spend windows following confirmed pauses. A pause
                  receipt alone earns no savings.
                </p>
              </section>
              {table(
                "Campaign requests",
                "Time IST|Platform|Campaign|Action|Reason|State|Savings|Trace",
                d.audit
                  .filter(match)
                  .reverse()
                  .map((r) => [
                    time(r.createdAt),
                    r.platform,
                    r.campaign,
                    r.action,
                    r.reason,
                    r.state,
                    money(r.saved),
                    trace([r.id, r.proof?.id, ...r.evidence.map((e) => e.id)]),
                  ]),
              )}
            </>
          )}
          {tab === "Sources" && (
            <>
              {ids.length > 0 && (
                <button className={btn} onClick={() => filter([])}>
                  Clear trace
                </button>
              )}
              <p>
                Financial fields in the source register and JSON export use integer paise. Provider
                signatures authenticate origin. Workspace uploads are self-declared.
              </p>
              {table(
                "Source register",
                "ID|Kind|Observed IST|Source|Reliability|Recorded by|Record",
                d.events
                  .filter((x) => (!ids.length || ids.includes(x.id)) && match(x))
                  .reverse()
                  .map((x) => [
                    x.id.slice(0, 8),
                    x.payload.record.kind,
                    time(x.payload.record.at ?? x.createdAt),
                    x.payload.source,
                    x.payload.reliability,
                    x.actor,
                    <details key={x.id}>
                      <summary className="cursor-pointer">Inspect</summary>
                      <pre className="max-w-md whitespace-pre-wrap">
                        {JSON.stringify(x, null, 2)}
                      </pre>
                    </details>,
                  ]),
              )}
            </>
          )}
          {tab === "Import" && (
            <fieldset disabled={busy} className={card}>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Observation type"
                  className={input}
                  value={kind}
                  onChange={(e) => {
                    type(e.target.value);
                    edit("");
                    allow(false);
                    error("");
                  }}
                >
                  {Object.keys(d.formats).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <button
                  className={btn}
                  onClick={() => download(kind + ".csv", d.formats[kind] + "\n")}
                >
                  Download template
                </button>
                <input
                  key={kind}
                  type="file"
                  accept=".csv"
                  aria-label="Upload CSV"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const [header, ...rows] = (await f.text()).split(/\r?\n/);
                    if (header !== d.formats[kind]) {
                      error("Use the exact template header");
                      edit("");
                      return;
                    }
                    error("");
                    edit(rows.join("\n"));
                  }}
                />
              </div>
              <p>
                Use ISO timestamps with timezone, INR, and a six-digit PIN. Enter up to 500
                observations. Platforms include Blinkit, Zepto, Instamart, Minutes and BigBasket.
              </p>
              <p>
                {kind==="seller"?"Map your own product on shelf first. Use approved, revoked or observed with a dated source reference for each store.":kind === "geo"
                  ? "Provide store latitude and longitude in decimal degrees in India. Use the same store and PIN as shelf."
                  : kind === "promotion"
                    ? "Map the product on shelf first. Supply the observed offer and its end timestamp."
                    : kind === "economics"
                      ? "Map an own listing first. Enter INR net proceeds and variable costs per unit. Include fees, freight and ad allocations once."
                      : kind === "lift"
                        ? "Import the daily campaign first. Enter study ID, exposed and holdout audience counts and total sales in INR for each group. One comparison per IST day, store, SKU and campaign."
                        : kind === "shelf"
                          ? "Map own and rival product IDs to the same internal SKU. Use own or rival, daily unit demand for rate, g / ml / each for unit, and yes or no for description. Leave unknown metrics blank."
                          : kind === "search"
                            ? "Map products under shelf first. Use organic or sponsored. Record one result per position with the same snapshot time and depth."
                            : "Use a stable campaign identifier. One daily row per store, SKU and keyword. Repeat the daily campaign budget. Split spend, paid and organic sales and paid product costs into non-overlapping rows."}
              </p>
              <input
                className={input + " w-full"}
                placeholder="Source name and report reference"
                aria-label="Source reference"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
              <code className="block overflow-auto rounded-lg bg-slate-100 p-3">
                {d.formats[kind]}
              </code>
              <textarea
                aria-label="Observation rows"
                className={input + " min-h-36 w-full font-mono"}
                placeholder="Paste rows without header"
                value={csv}
                onChange={(e) => edit(e.target.value)}
              />
              <label className="block">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => allow(e.target.checked)}
                />{" "}
                I have permission to use these observations.
              </label>
              <button
                className={primary}
                disabled={busy || !consent || source.trim().length < 2 || !csv.trim()}
                onClick={save}
              >
                Import {kind}
              </button>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
