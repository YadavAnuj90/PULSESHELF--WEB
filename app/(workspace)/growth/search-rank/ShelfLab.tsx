"use client";
import { useState } from "react";
import { ArrowUpRight, ClipboardList, Radar, ScanSearch, Layers3, History } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { SearchRankResponse } from "./page";

type Rank = number | null;
type Point = {
  observedAt: string;
  organicRank: Rank;
  sponsoredRank: Rank;
  slots: number;
  conflicts: number;
};
export type Detail = {
  scope: string;
  proof: string;
  category: string;
  outside: boolean;
  score: Rank;
  stale: boolean;
  inStock: boolean | null;
  visible: boolean | null;
  conflicts: number;
  history: Point[];
  reasons: { points: number; signal: string; action: string }[];
};
type Brand = {
  brandName: string;
  isOwnBrand: boolean;
  top5SharePct: Rank;
  top10SharePct: Rank;
  top20SharePct: Rank;
  organicSharePct: Rank;
  sponsoredSharePct: Rank;
  pins: string[];
  cities: string[];
  keywords: string[];
};
type Place = { keyword: string; platform: string; city: string; pinCode: string };
type Movement = Place & {
  brandName: string;
  productTitle: string;
  skuCode: string;
  delta: Rank;
  paidDelta: Rank;
  organicRank: Rank;
  sponsoredRank: Rank;
  inStock: boolean | null;
  stockChanged: boolean;
  watched: boolean;
  firstSeen: boolean;
  priorAt: string | null;
  observedAt: string;
};
export type Shelf = {
  brands: Brand[];
  pins: number;
  totals: {
    top5Slots: number;
    top10Slots: number;
    top20Slots: number;
    organic: number;
    sponsored: number;
  };
  firstScreenPct: Rank;
  assessed: number;
  stale: number;
  conflicts: number;
  future: number;
  movements: Movement[];
  discovery: (Place & { source: string; examples: number })[];
};
type Evidence = {
  organicRank: number;
  observedAt: string;
  skuCode: string;
  inStock: boolean | null;
  at: string;
};
export type Action = Place & {
  id: string;
  revision: number;
  scope: string;
  status: string;
  task: string;
  owner: string;
  due: string;
  created: Evidence;
  applied?: Evidence;
  measured?: Evidence & { gain: number };
};
type Row = SearchRankResponse["rankCells"][number];
const pct = (x: Rank) => (x === null ? "—" : x + "%");
const pos = (x: Rank) => (x === null ? "—" : "#" + x);
const move = (x: Rank) => (x === null ? "—" : x > 0 ? "+" + x : String(x));
const stock = (x: boolean | null) =>
  x === null ? "Stock unknown" : x ? "In stock" : "Out of stock";
const date = (x: string) =>
  new Date(x).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }) + " IST";
const location = (x: Place) => [x.platform, x.city, x.pinCode].join(" · ");
const button =
  "inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50";
const field = "min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900";
const table =
  "w-full whitespace-nowrap text-left tabular-nums [&_th]:bg-slate-50 [&_th]:font-medium [&_th]:text-slate-600 [&_th]:p-3 [&_td]:p-3 [&_td]:border-b [&_td]:border-slate-100";
const tabs = [
  ["Opportunities", ScanSearch],
  ["Shelf mix", Layers3],
  ["Competitors", Radar],
  ["Discovery", ArrowUpRight],
  ["Actions", ClipboardList],
] as const;
export default function ShelfLab({
  data,
  canWrite,
  edit,
  reload,
  loading,
}: {
  data: SearchRankResponse;
  canWrite: boolean;
  edit: (keyword: string, city: string, pin: string, brand?: string) => void;
  reload: () => Promise<void>;
  loading: boolean;
}) {
  const [tab, select] = useState("Opportunities");
  const [view, setView] = useState("All products");
  const [query, setQuery] = useState("");
  const [active, open] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(10);
  const { shelf: s, rankCells: cells, actions } = data;
  const own = s.brands[0];
  const rivals = s.movements.filter(
    (m) =>
      m.brandName.toLowerCase().includes(query.trim().toLowerCase()) &&
      (view === "All products" ||
        (view === "Watched"
          ? m.watched
          : view === "First seen"
            ? m.firstSeen
            : view === "Stock changes"
              ? m.stockChanged
              : !!m.delta || !!m.paidDelta)),
  );
  const count =
    tab === "Opportunities"
      ? cells.length
      : tab === "Competitors"
        ? rivals.length
        : tab === "Discovery"
          ? s.discovery.length
          : tab === "Actions"
            ? actions.length
            : s.brands.length;
  async function send(payload: object) {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/growth/search-rank/actions", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await reload();
      open("");
      select("Actions");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this action.");
    } finally {
      setBusy(false);
    }
  }
  function controls(c: Row) {
    const tracked = actions.some(
      (a) => a.scope === c.scope && ["OPEN", "APPLIED"].includes(a.status),
    );
    if (tracked)
      return (
        <button className={button} onClick={() => select("Actions")}>
          View action
        </button>
      );
    if (!canWrite || c.score === null) return null;
    return (
      <button className={button} onClick={() => open(active === c.scope ? "" : c.scope)}>
        {active === c.scope ? "Cancel" : "Assign action"}
      </button>
    );
  }
  return (
    <section
      aria-label="Digital shelf"
      aria-busy={loading}
      className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-950">Digital shelf</h2>
          <p className="mt-1">
            Latest capture per search and PIN · {cells.length}{" "}
            {cells.length === 1 ? "result" : "results"} · {s.pins} {s.pins === 1 ? "PIN" : "PINs"}{" "}
            in the top 20
          </p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map(([label, Icon]) => (
            <button
              key={label}
              aria-pressed={tab === label}
              onClick={() => {
                select(label);
                setLimit(10);
                setError("");
              }}
              className={
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-semibold " +
                (tab === label ? "bg-white text-emerald-800 shadow-sm" : "hover:text-slate-950")
              }
            >
              <Icon size={14} />
              {label}
              {label === "Actions" ? " (" + actions.length + ")" : ""}
            </button>
          ))}
        </div>
      </div>
      {!!(s.stale || s.conflicts || s.future) && (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
          {s.stale} stale results · {s.conflicts} conflicting slots excluded · {s.future} future
          rows ignored. Refresh the feed before acting on affected results.
        </p>
      )}
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
      {tab === "Opportunities" && (
        <>
          <p>
            Priority sums the signals shown below, up to 100. Signals suggest what to check and do
            not prove the cause. For confirmed exits from the top 20, changes use 21 as a lower
            bound. A fresh organic rank and consistent slots are required for scoring.
          </p>
          {cells.slice(0, limit).map((c) => (
            <article key={c.scope} className="space-y-3 rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1 basis-44 break-words">
                  <h3 className="font-bold text-slate-900">
                    {c.keyword} · {c.skuCode || "No own SKU observed"}
                  </h3>
                  <p>
                    {location(c)} · {c.category}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {date(c.observedAt)} {c.stale ? "· Stale" : ""}
                  </p>
                </div>
                <div>
                  Organic · 7d
                  <p className="font-bold">
                    {c.organicDisplay} ({move(c.delta7d)})
                  </p>
                </div>
                <div>
                  Paid · 7d
                  <p className="font-bold">
                    {pos(c.sponsoredRank)} ({move(c.sponsoredDelta7d)})
                  </p>
                </div>
                <div>
                  First screen
                  <p className="font-bold">
                    {c.visible === null ? "Unknown" : c.visible ? "Visible" : "Absent"}
                  </p>
                </div>
                <div>
                  Priority
                  <p className="font-bold text-emerald-800">
                    {c.score === null ? "Unscored" : c.score + "/100"}
                  </p>
                </div>
                {controls(c)}
              </div>
              <div className="space-y-1 rounded-lg bg-slate-50 p-3">
                <p className="font-medium">
                  {c.productTitle} · {stock(c.inStock)}
                </p>
                {c.reasons.map((r) => (
                  <p key={r.signal}>
                    <strong>
                      {c.score !== null ? "+" + r.points + " · " : ""}
                      {r.signal}
                    </strong>{" "}
                    — {r.action}
                  </p>
                ))}
              </div>
              {active === c.scope && canWrite && (
                <form
                  key={c.proof}
                  className="flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send({
                      action: "create",
                      scope: c.scope,
                      proof: c.proof,
                      ...Object.fromEntries(new FormData(e.currentTarget)),
                    });
                  }}
                >
                  <input
                    className={field + " flex-1 basis-64"}
                    aria-label="Task"
                    required
                    minLength={2}
                    maxLength={400}
                    name="task"
                    defaultValue={c.reasons[0]?.action ?? "Review search visibility"}
                  />
                  <input
                    className={field}
                    aria-label="Owner"
                    required
                    name="owner"
                    placeholder="Owner"
                    maxLength={80}
                  />
                  <input type="date" className={field} aria-label="Due date" required name="due" />
                  <button className={button} disabled={busy || loading}>
                    Save action
                  </button>
                </form>
              )}
              <details>
                <summary className="cursor-pointer font-semibold text-emerald-800">
                  <History className="inline" size={13} /> Rank history ({c.history.length})
                </summary>
                <div className="mt-2 max-h-60 overflow-auto">
                  <table className={table}>
                    <thead>
                      <tr>
                        {["Capture", "Organic", "Sponsored", "Slots", "Conflicts"].map((x) => (
                          <th key={x}>{x}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {c.history.map((h) => (
                        <tr key={h.observedAt}>
                          <td>{date(h.observedAt)}</td>
                          <td>{pos(h.organicRank)}</td>
                          <td>{pos(h.sponsoredRank)}</td>
                          <td>{h.slots}</td>
                          <td>{h.conflicts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </article>
          ))}
        </>
      )}
      {tab === "Shelf mix" && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            {[
              ["Top 5", own.top5SharePct, s.totals.top5Slots],
              ["Top 10", own.top10SharePct, s.totals.top10Slots],
              ["Top 20", own.top20SharePct, s.totals.top20Slots],
              ["Organic", own.organicSharePct, s.totals.organic],
              ["Sponsored", own.sponsoredSharePct, s.totals.sponsored],
              ["First screen", s.firstScreenPct, s.assessed],
            ].map(([title, value, n]) => (
              <div key={title} className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
                {title}
                <div className="my-1 text-xl font-bold">{pct(value as Rank)}</div>
                {n}{" "}
                {title === "First screen"
                  ? n === 1
                    ? "search"
                    : "searches"
                  : n === 1
                    ? "slot"
                    : "slots"}
              </div>
            ))}
          </div>
          <p>
            Share uses observed slots only. Organic and sponsored shares use their own top 20 slots.
            First screen counts searches with a visible product or a fully observed screen, using
            each keyword’s cutoff. Filter by category to compare brands.
          </p>
          <div className="overflow-auto">
            <table className={table}>
              <thead>
                <tr>
                  {[
                    "Brand",
                    "Top 5",
                    "Top 10",
                    "Top 20",
                    "Organic",
                    "Sponsored",
                    "PIN reach",
                    "Cities",
                    "Keywords",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.brands.slice(0, limit).map((b) => (
                  <tr
                    key={String(b.isOwnBrand) + b.brandName}
                    className={b.isOwnBrand ? "font-bold text-emerald-800" : ""}
                  >
                    <td>{b.brandName}</td>
                    {[
                      b.top5SharePct,
                      b.top10SharePct,
                      b.top20SharePct,
                      b.organicSharePct,
                      b.sponsoredSharePct,
                    ].map((x, i) => (
                      <td key={i}>{pct(x)}</td>
                    ))}
                    <td>
                      {b.pins.length} / {s.pins}
                    </td>
                    <td>{b.cities.join(", ")}</td>
                    <td>{b.keywords.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Competitors" && (
        <>
          <div className="flex flex-wrap gap-2">
            <input
              className={field}
              aria-label="Find brand"
              placeholder="Find brand"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className={field}
              aria-label="Product changes"
              value={view}
              onChange={(e) => setView(e.target.value)}
            >
              {["All products", "Watched", "First seen", "Stock changes", "Rank changes"].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </div>
          <p>
            Compared with the previous observation of the same SKU for this search and PIN. Positive
            changes mean higher rank. First seen indicates a new observation in this location, not a
            confirmed launch.
          </p>
          <div className="overflow-auto">
            <table className={table}>
              <thead>
                <tr>
                  {[
                    "Product",
                    "Search",
                    "Organic · Δ",
                    "Paid · Δ",
                    "Availability",
                    "Compared with",
                    "Watchlist",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rivals.slice(0, limit).map((m) => (
                  <tr key={JSON.stringify([location(m), m.keyword, m.brandName, m.skuCode])}>
                    <td>
                      <strong>
                        {m.brandName} · {m.skuCode}
                      </strong>
                      <p>{m.productTitle}</p>
                      {m.firstSeen && <strong className="text-emerald-700">First seen</strong>}
                    </td>
                    <td>
                      {m.keyword}
                      <p>{location(m)}</p>
                      {date(m.observedAt)}
                    </td>
                    <td>
                      {pos(m.organicRank)} · {move(m.delta)}
                    </td>
                    <td>
                      {pos(m.sponsoredRank)} · {move(m.paidDelta)}
                    </td>
                    <td>
                      {stock(m.inStock)}
                      {m.stockChanged && <p className="font-bold text-amber-800">Stock changed</p>}
                    </td>
                    <td>{m.priorAt ? date(m.priorAt) : "—"}</td>
                    <td>
                      {canWrite ? (
                        <button
                          className={button}
                          onClick={() => edit(m.keyword, m.city, m.pinCode, m.brandName)}
                        >
                          {m.watched ? "Unwatch" : "Watch brand"}
                        </button>
                      ) : m.watched ? (
                        "Watched"
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Discovery" && (
        <>
          <p>
            Untracked searches and long-tail ideas from product titles. Counts are examples in this
            view, not search volume.
          </p>
          {s.discovery.slice(0, limit).map((k) => (
            <div
              key={k.keyword}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"
            >
              <div>
                <strong>{k.keyword}</strong> · {k.source} × {k.examples}
                <p>{location(k)}</p>
              </div>
              {canWrite && (
                <button className={button} onClick={() => edit(k.keyword, k.city, k.pinCode)}>
                  Track idea
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {tab === "Actions" && (
        <>
          <p>
            Mark a change applied after making it on the marketplace. This records a baseline.
            Measure after the next capture with the same leading SKU. Changes show association only.
          </p>
          {actions.slice(0, limit).map((a) => {
            const row = cells.find((c) => c.scope === a.scope);
            const ready =
              row &&
              row.score !== null &&
              row.skuCode === a.created.skuCode &&
              (!a.applied || row.observedAt > a.applied.at);
            const act = (action: string) =>
              void send({ action, id: a.id, revision: a.revision, proof: row?.proof });
            return (
              <article
                key={a.id}
                className="space-y-2 break-words rounded-xl border border-slate-200 p-3"
              >
                <strong className="text-emerald-800">{a.status}</strong> · {a.keyword} ·{" "}
                {a.created.skuCode} · {location(a)}
                <p className="font-semibold">{a.task}</p>
                <p>
                  {a.owner} · Due {a.due}
                </p>
                {a.applied && (
                  <p>
                    Baseline {pos(a.applied.organicRank)} · {stock(a.applied.inStock)} · Captured{" "}
                    {date(a.applied.observedAt)} · Applied {date(a.applied.at)}
                  </p>
                )}
                {a.measured && (
                  <p className="font-bold">
                    Measured {pos(a.measured.organicRank)} · {stock(a.measured.inStock)} · Rank
                    change {move(a.measured.gain)} · {date(a.measured.observedAt)}
                  </p>
                )}
                {canWrite && ["OPEN", "APPLIED"].includes(a.status) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      className={button}
                      disabled={!ready || busy || loading}
                      onClick={() => act(a.applied ? "measure" : "apply")}
                    >
                      {a.applied ? "Measure outcome" : "Mark applied"}
                    </button>
                    <button
                      disabled={busy || loading}
                      className={button}
                      onClick={() => act("dismiss")}
                    >
                      Dismiss
                    </button>
                    {!ready && "Waiting for a fresh matched capture."}
                  </div>
                )}
              </article>
            );
          })}
        </>
      )}
      {!count && (
        <p className="rounded-lg bg-slate-50 p-4">No matching {tab.toLowerCase()} in this view.</p>
      )}
      {count > limit && (
        <button className={button} onClick={() => setLimit(limit + 20)}>
          Show more ({count - limit})
        </button>
      )}
    </section>
  );
}
