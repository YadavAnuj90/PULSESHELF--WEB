"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Download, RadioTower } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";

type Reading = {
  platform: string;
  listing: string;
  title: string;
  pack: string;
  variant: string;
  sku: string;
  store: string;
  pin: string;
  status: string;
  qty?: number;
  price?: number;
  mrp?: number;
  observed: string;
  source: string;
  stale?: boolean;
};
type Data = {
  canWrite: boolean;
  header: string;
  sheets: boolean;
  sources: {
    platform: string;
    kind?: string;
    minutes?: number;
    latest?: string;
    lastSuccess?: string;
    count: number;
    stale: number;
    retryAt?: number;
  }[];
  skus: { id: string; sku: string; title: string }[];
  rows: Reading[];
  snapshots: { id: string; rows: Reading[] }[];
  review: {
    id: string;
    platform: string;
    items: { listing: string; title: string; pack: string; variant: string; ean: string }[];
  }[];
  runs: {
    id: string;
    source: string;
    actor: string;
    createdAt: string;
    platform: string;
    status: string;
    message: string;
    count: number;
    digest?: string;
  }[];
};
const url = "/api/connectors/marketplace";
const time = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
const price = (p?: number) => (p === undefined ? "—" : "₹" + (p / 100).toFixed(2));
const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-600 disabled:opacity-50";
const green =
  "rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
const input = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900";
export default function MarketplaceFeeds() {
  const [data, setData] = useState<Data>(),
    [market, setMarket] = useState("Blinkit"),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Availability"),
    [csv, setCsv] = useState(""),
    [supplier, setSupplier] = useState(false),
    [query, setQuery] = useState(""),
    [snapshot, setSnapshot] = useState(""),
    [limit, setLimit] = useState(30);
  const load = useCallback(async (action?: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (action) {
        try {
          const r = await apiFetch<{ message: string }>(url, {
            method: "POST",
            body: JSON.stringify(action),
            signal: AbortSignal.timeout(55000),
          });
          setMessage(r.message);
          if (action.kind === "csv") setCsv("");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Sync failed");
        }
      }
      setData(await apiFetch<Data>(url));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load feed status");
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const selected = data?.sources.find((s) => s.platform === market);
  const rows =
    (snapshot ? data?.snapshots.find((s) => s.id === snapshot)?.rows : data?.rows)?.filter(
      (r) =>
        r.platform === market &&
        [r.sku, r.listing, r.title, r.store, r.pin, r.status]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    ) || [];
  const review = data?.review.filter((r) => r.platform === market) || [];
  return (
    <section
      className="card-corp min-w-0 space-y-4 rounded-2xl bg-white p-4 text-sm text-slate-900 sm:p-6"
      aria-label="Marketplace feeds"
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <RadioTower size={20} className="text-emerald-700" />
            Marketplace feeds
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Track availability by listing, PIN and store. Match products before sending purchase orders
            to Operations. <Link className="font-semibold underline" href="/growth/collection">Schedules and coverage</Link>
          </p>
        </div>
        <button className={button} aria-label="Refresh feeds" disabled={busy} onClick={() => load()}>
          <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
        </button>
      </header>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-slate-100 p-3">
          {message}
        </p>
      )}
      {!data && busy && <p>Loading source health…</p>}
      {data && selected && (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            {data.sources.map((s) => (
              <button
                key={s.platform}
                disabled={busy}
                aria-pressed={market === s.platform}
                onClick={() => {
                  setMarket(s.platform);
                  setCsv("");
                  setSnapshot("");
                  setQuery("");
                  setMessage("");
                  setError("");
                  setLimit(30);
                }}
                className={
                  "min-w-0 rounded-xl border p-3 text-left " +
                  (market === s.platform ? "border-emerald-600 bg-emerald-50" : "border-slate-200")
                }
              >
                <strong className="block truncate">
                  {s.platform === "Minutes" ? "Flipkart Minutes" : s.platform}
                </strong>
                <span className="block py-1 text-xs">
                  {s.count} listings · {s.stale} stale
                </span>
                <span
                  className={
                    "text-xs font-medium " + (s.latest === "Failed" ? "text-rose-700" : "text-slate-600")
                  }
                >
                  {s.kind || "Manual"} · {s.latest || "No runs"}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {selected.lastSuccess ? "Last sync " + time(selected.lastSuccess) : "No successful sync"}
              {selected.minutes ? " · every " + selected.minutes + " min" : ""}
            </span>
            <Link href="/operations?tab=pins" className="font-semibold text-emerald-800">
              Open PIN monitors →
            </Link>
          </div>
          <div className="flex flex-wrap gap-1 border-b border-slate-200">
            {["Availability", "Sync data", "Review", "History"].map((t) => (
              <button
                key={t}
                className={
                  "border-b-2 px-2 py-2 text-xs font-semibold " +
                  (tab === t
                    ? "border-emerald-600 text-emerald-800"
                    : "border-transparent text-slate-600")
                }
                onClick={() => setTab(t)}
              >
                {t}
                {t === "Review" ? " (" + review.length + ")" : ""}
              </button>
            ))}
          </div>
          {tab === "Sync data" &&
            (data.canWrite ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {selected.kind ? (
                    <button
                      disabled={busy || (!!selected.retryAt && selected.retryAt > Date.now())}
                      className={green}
                      onClick={() => load({ kind: "pull", platform: market })}
                    >
                      Sync {market} feed
                    </button>
                  ) : (
                    <span className="text-xs text-slate-600">No authorized API feed configured.</span>
                  )}
                  {selected.retryAt && selected.retryAt > Date.now() && (
                    <span>Retry after {time(new Date(selected.retryAt).toISOString())}</span>
                  )}
                  {data.sheets ? (
                    <button
                      disabled={busy}
                      className={button}
                      onClick={() => load({ kind: "sheet", platform: market })}
                    >
                      Sync Google Sheets · {market}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-600">
                      Sheets grant required for cloud imports.
                    </span>
                  )}
                </div>
                <div className="space-y-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>Import {market} report</strong>
                    <button
                      className={button}
                      onClick={() =>
                        triggerCsvDownload(market + "-availability.csv", data.header + "\r\n")
                      }
                    >
                      <Download size={13} className="mr-1 inline" />
                      CSV template
                    </button>
                  </div>
                  <p className="text-xs leading-5 text-slate-600">
                    Use the template for CSV or a Sheets tab named {market}. Up to 500 rows. Use ISO
                    timestamps with an offset, INR prices, ETA in minutes and a six-digit PIN. Leave
                    unknown quantities blank. Supply PO, units, cost and credit days together. The SKU
                    master determines the supply model.
                  </p>
                  <details className="text-xs">
                    <summary className="cursor-pointer font-semibold">
                      Accepted values &amp; matching rules
                    </summary>
                    <p className="mt-2 leading-5">
                      Use IN_STOCK, LOW_STOCK, OOS, DELISTED, NON_SERVICEABLE or UNKNOWN. A listing ID or
                      unique EAN-13 links to the product master. Include pack and variant for
                      verification. Only recent, measured stock matching an enabled monitor by SKU, PIN
                      and store updates Operations.
                    </p>
                  </details>
                  <input
                    className="block w-full text-xs"
                    type="file"
                    accept=".csv,text/csv"
                    aria-label="Choose marketplace CSV"
                    disabled={busy}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      setCsv("");
                      if (f.size > 1500000) {
                        setError("File exceeds 1.5 MB");
                        return;
                      }
                      setBusy(true);
                      try {
                        setCsv(await f.text());
                      } catch {
                        setError("Unable to read file");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                  <textarea
                    className={input + " w-full font-mono"}
                    rows={4}
                    placeholder={data.header}
                    aria-label="Marketplace CSV"
                    disabled={busy}
                    value={csv}
                    onChange={(e) => setCsv(e.target.value)}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-xs">
                      <input
                        type="checkbox"
                        checked={supplier}
                        onChange={(e) => setSupplier(e.target.checked)}
                      />{" "}
                      Supplier portal report
                    </label>
                    <button
                      className={green}
                      disabled={busy || !csv.trim()}
                      onClick={() => load({ kind: "csv", platform: market, csv, supplier })}
                    >
                      Import {market} CSV
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p>Only founders and CAs can import feeds.</p>
            ))}
          {tab === "Review" && (
            <div className="space-y-4">
              {!review.length && <p>No batches awaiting review.</p>}
              {review.map((r) => (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4" key={r.id}>
                  <strong>
                    {r.id.slice(0, 8)} · {r.items.length} unmatched
                  </strong>
                  {r.items.map((i) => (
                    <form
                      key={i.listing}
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void load({
                          kind: "map",
                          platform: market,
                          id: r.id,
                          listing: i.listing,
                          sku: new FormData(e.currentTarget).get("sku"),
                        });
                      }}
                    >
                      <span className="min-w-0 break-words">
                        {[i.listing, i.title, i.variant, i.pack, i.ean].filter(Boolean).join(" · ")}
                      </span>
                      <select
                        name="sku"
                        aria-label={"SKU for " + i.listing}
                        className={input + " max-w-full"}
                        required
                      >
                        <option value="">Select SKU</option>
                        {data.skus.map((s) => (
                          <option value={s.id} key={s.id}>
                            {s.sku} · {s.title}
                          </option>
                        ))}
                      </select>
                      <button className={button} disabled={busy || !data.canWrite}>
                        Confirm match
                      </button>
                    </form>
                  ))}
                  {!r.items.length && (
                    <button
                      className={green}
                      disabled={busy || !data.canWrite}
                      onClick={() => load({ kind: "replay", platform: market, id: r.id })}
                    >
                      Apply reviewed batch
                    </button>
                  )}
                </div>
              ))}
              <Link href="/skus" className="text-emerald-800 underline">
                Manage SKU master
              </Link>
            </div>
          )}
          {tab === "History" && (
            <div className="divide-y divide-slate-100">
              {!data.runs.some((r) => r.platform === market) && <p>No runs recorded.</p>}
              {data.runs
                .filter((r) => r.platform === market)
                .map((r) => (
                  <div key={r.id} className="space-y-1 py-3 text-xs">
                    <strong>
                      {time(r.createdAt)} · {r.source} · {r.status}
                    </strong>
                    <p>{r.message}</p>
                    <details className="break-all text-slate-500">
                      <summary>Source audit</summary>Run {r.id} · Actor {r.actor} · SHA-256{" "}
                      {r.digest || "unavailable"}
                    </details>
                    {data.snapshots.some((s) => s.id === r.id && s.rows.length) && (
                      <button
                        className={button}
                        onClick={() => {
                          setSnapshot(r.id);
                          setTab("Availability");
                          setQuery("");
                        }}
                      >
                        View changes
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
          {tab === "Availability" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  aria-label="Search availability"
                  className={input + " max-w-full flex-1"}
                  placeholder="Search SKU, listing, PIN or store"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {snapshot && (
                  <button className={button} onClick={() => setSnapshot("")}>
                    Back to current readings
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {snapshot
                  ? "Historical changes · " + snapshot.slice(0, 8)
                  : "Readings older than 24 hours are shown as unknown."}
              </p>
              {rows.length ? (
                <div className="max-w-full overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {[
                          "SKU / listing",
                          "PIN / store",
                          "Availability",
                          "Units",
                          "Price / MRP",
                          "Discount",
                          "Observed",
                        ].map((h) => (
                          <th className="p-3" key={h}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, limit).map((r, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          <td className="p-3 font-semibold">
                            {r.sku} · {r.listing}
                            <div className="font-normal">
                              {r.variant} {r.pack}
                            </div>
                          </td>
                          <td className="p-3">
                            {r.pin || "—"} · {r.store || "—"}
                          </td>
                          <td
                            className={
                              "p-3 font-semibold " + (r.status === "OOS" ? "text-rose-700" : "")
                            }
                          >
                            {r.status}
                            {r.stale ? " · stale" : ""}
                          </td>
                          <td className="p-3">{r.stale ? "—" : (r.qty ?? "—")}</td>
                          <td className="p-3">
                            {price(r.price)} / {price(r.mrp)}
                          </td>
                          <td className="p-3">
                            {r.price && r.mrp ? ((1 - r.price / r.mrp) * 100).toFixed(1) + "%" : "—"}
                          </td>
                          <td className="p-3">
                            {time(r.observed)}
                            <div>{r.source}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rows.length > limit && (
                    <button className={button} onClick={() => setLimit(limit + 30)}>
                      Show more
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-5 text-center text-slate-600">
                  {query ? "No matching readings." : "No measured availability for " + market + "."}{" "}
                  {data.canWrite && (
                    <button className="text-emerald-800 underline" onClick={() => setTab("Sync data")}>
                      Sync data
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
