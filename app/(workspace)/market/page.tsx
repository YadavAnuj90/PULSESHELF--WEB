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
type Data = {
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
  "Availability",
  "Competitors",
  "Digital shelf",
  "Campaigns",
  "Actions",
  "Sources",
  "Import",
];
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
            aria-pressed={t === tab} className={t === tab ? primary : btn}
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
                {kind === "shelf"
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
