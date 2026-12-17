"use client";
import { useState, useEffect, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type N = number | null;
type Area = { name: string; forecast: number; need: number; assigned: number };
type Destination = {
  city: string;
  platform: string;
  store: string;
  warehouse?: string;
  minimum: N;
  forecast: number;
  onHand: number;
  need: number;
  assigned: number;
  picks: { from: string; batch: string; qty: number }[];
};
type Row = {
  sku: string;
  source: string;
  observed: number;
  rate: N;
  forecast: N;
  baseline: N;
  seasonLift: N;
  promotionLift: N;
  festivalLift: N;
  free: number;
  held: number;
  physical: number;
  usable: N;
  expiry: N;
  status: string;
  safety: N;
  reorder: N;
  target: N;
  order: N;
  gap: N;
  lead: N;
  pack: number;
  moq: number;
  destinations: Destination[];
  financial: { capital: N; carry: N; expiry: N; lost: N; roi: N } | null;
  plan?: {
    lead: number;
    supplier: string;
    season: number;
    festival: number;
    promotion: number;
    until: string;
  };
  policy?: { analog?: string; scale: number };
};
type Report = {
  asOf: string;
  finance: boolean;
  rows: Row[];
  cities: Area[];
  markets: Area[];
  revision: string;
  excluded: number;
  routes: [string, string][];
  locations: string[];
  scenario: { horizon: number; demand: number; delay: number; carrying: number };
  vendors: {
    name: string;
    lines: number;
    fill: N;
    onTime: N;
    rejection: N;
    reasons: { reason: string; units: number; lines: number }[];
  }[];
  warehouses: {
    name: string;
    shipments: number;
    fill: N;
    onTime: N;
    issues: { sku: string; units: number; shipments: number }[];
  }[];
};
const box = "min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4";
const note = "text-xs leading-5 text-slate-600";
const button =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50";
const active = "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
const field = button + " block mt-1 w-full min-w-0";
const count = (n: N) => (n === null ? "—" : n.toLocaleString("en-IN"));
const money = (n: N) =>
  n === null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const percent = (n: N) => (n === null ? "—" : n + "%");
function table(names: string, rows: ReactNode[][]) {
  return rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {names.split("|").map((h) => (
              <th
                key={h}
                className="whitespace-nowrap bg-slate-50 p-3 text-xs font-medium text-slate-600"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100 align-top">
              {r.map((v, j) => (
                <td key={j} className="min-w-20 p-3 tabular-nums">
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={note}>No matching records yet.</p>
  );
}
function input(
  name: string,
  title: string,
  value?: string | number,
  type = "text",
  min?: number,
  max?: number,
  required = true,
) {
  return (
    <label className="min-w-0 text-xs font-medium">
      {title}
      <input
        name={name}
        className={field}
        defaultValue={value}
        type={type}
        required={required}
        min={min}
        max={max}
        step={["scale", "season", "festival", "promotion"].includes(name) ? 0.01 : 1}
      />
    </label>
  );
}
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget;
  return Object.fromEntries(
    [...new FormData(form)]
      .filter(([k, v]) => v || k === "warehouse")
      .map(([k, v]) => [
        k,
        form.querySelector<HTMLInputElement>('input[name="' + k + '"]')?.type === "number"
          ? Number(v)
          : v || null,
      ]),
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Inventory planning"
      subtitle="Forecast demand, check stock coverage and compare supplier performance."
      actions={
        <Link href="/supply" className={button}>
          Supply desk
        </Link>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [view, set] = useState<Report>(),
    [query, simulate] = useState(""),
    [tick, reload] = useState(0),
    [tab, show] = useState("Replenishment"),
    [search, find] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, tell] = useState(""),
    [sku, choose] = useState("");
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    apiFetch<Report>("/api/supply/planning" + query)
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [tick, query]);
  const refresh = () => reload((i) => i + 1);
  if (!view)
    return error ? (
      <p role="alert">
        {error}{" "}
        <button
          className={button}
          onClick={() => {
            simulate("");
            refresh();
          }}
        >
          Reload default plan
        </button>
      </p>
    ) : (
      <p role="status">Calculating inventory needs…</p>
    );
  const d = view,
    q = d.scenario,
    rows = d.rows
      .filter((x) => x.sku.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => (b.order ?? -1) - (a.order ?? -1)),
    stores = rows.flatMap((x) => x.destinations.map((y) => ({ ...y, sku: x.sku })));
  const sum = (f: (x: Row) => N) => d.rows.reduce((n, x) => n + (f(x) ?? 0), 0);
  const known = d.rows.filter((x) => x.forecast !== null).length;
  const picks = stores.flatMap((x) => x.picks.map((p) => ({ ...p, ...x })));
  const current = d.rows.find((x) => x.sku === sku);
  async function save(e: FormEvent<HTMLFormElement>, kind: string) {
    const action = { kind, ...values(e) };
    wait(true);
    tell("");
    fail("");
    try {
      await apiFetch("/api/supply", {
        method: "POST",
        body: JSON.stringify({ revision: d.revision, action }),
      });
      tell("Saved to the supply journal.");
      refresh();
    } catch (err) {
      fail(err instanceof Error ? err.message : "Unable to save");
    } finally {
      wait(false);
    }
  }
  function form(title: string, kind: string, children: ReactNode) {
    return (
      <form className={box} onSubmit={(e) => save(e, kind)}>
        <h2 className="font-semibold">{title}</h2>
        <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
          {children}
          {input("evidence", "Evidence reference")}
          <button className={active + " self-end"}>Save {title.toLowerCase()}</button>
        </fieldset>
      </form>
    );
  }
  function selectSku(code: string) {
    choose(code);
    show("Settings");
  }
  function focus(x: Row) {
    return (
      <button
        className="font-semibold text-teal-800 underline underline-offset-4"
        onClick={() => selectSku(x.sku)}
      >
        {x.sku}
      </button>
    );
  }
  const areas = (list: Area[]) =>
    table(
      "Location|Demand|Need|Assigned|Coverage",
      list.map((x) => [
        x.name,
        x.forecast,
        x.need,
        x.assigned,
        x.need ? (
          <div>
            <progress
              aria-label={x.name}
              className="w-20 accent-teal-700"
              max={x.need}
              value={x.assigned}
            />
            <p>{Math.round((x.assigned * 100) / x.need)}%</p>
          </div>
        ) : (
          "Covered"
        ),
      ]),
    );
  const settings = <input type="hidden" name="sku" value={sku} />;
  return (
    <div className="min-w-0 space-y-4 break-words text-sm text-slate-800">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <p className="text-xs font-medium text-teal-200">
            {q.horizon} DAY DEMAND · {d.asOf}
          </p>
          <p className="my-2 text-2xl font-semibold">
            {known ? count(sum((x) => x.forecast)) : "—"} units
          </p>
          <p className="text-xs">
            {known} of {d.rows.length} SKUs with a forecast
          </p>
        </div>
        {[
          [
            "Suggested purchase",
            d.rows.some((x) => x.order != null) ? count(sum((x) => x.order)) : "—",
            d.rows.filter((x) => x.order === null).length + " SKUs missing inputs",
          ],
          [
            "Store allocation",
            count(d.markets.reduce((n, x) => n + x.assigned, 0)),
            d.excluded + " stale or invalid feeds excluded",
          ],
          [
            "Potential expiry",
            d.rows.some((x) => x.expiry != null) ? count(sum((x) => x.expiry)) : "—",
            d.rows.filter((x) => x.expiry == null).length + " unknown exposures",
          ],
        ].map(([title, val, hint]) => (
          <div key={title} className={box}>
            <p>{title}</p>
            <p className="text-xl font-semibold">{val} units</p>
            <p className={note}>{hint}</p>
          </div>
        ))}
      </div>
      <details className={box} open={!!query}>
        <summary className="cursor-pointer font-semibold">
          Simulate supply · {q.horizon} days · {q.demand}% demand · +{q.delay} lead days
        </summary>
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) =>
            simulate(
              "?" +
                new URLSearchParams(
                  Object.entries(values(e)).map(([k, v]) => [k, String(v)]),
                ).toString(),
            )
          }
        >
          {input("horizon", "Review days", q.horizon, "number", 1, 90)}
          {input("demand", "Demand (%)", q.demand, "number", 0, 300)}
          {input("delay", "Extra lead days", q.delay, "number", 0, 90)}
          {d.finance && input("carrying", "Annual carrying cost (%)", q.carrying, "number", 0, 100)}
          <div className="flex gap-2 self-end">
            <button className={active}>Simulate</button>
            <button
              className={button}
              type="button"
              onClick={() => {
                simulate("");
                refresh();
              }}
            >
              Reset
            </button>
          </div>
        </form>
        <p className={note}>
          Changes apply to this preview only. Recommendations never move stock or submit orders.
        </p>
      </details>
      <nav aria-label="Planning sections" className="flex flex-wrap gap-2">
        {[
          "Replenishment",
          "Forecast",
          "Allocation",
          ...(d.finance ? ["Capital"] : []),
          "Performance",
          "Settings",
        ].map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            className={tab === t ? active : button}
            onClick={() => {
              show(t);
              find("");
            }}
          >
            {t}
          </button>
        ))}
        <button disabled={busy} className={button + " ml-auto"} onClick={refresh}>
          Refresh
        </button>
      </nav>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-teal-800">
          {notice}
        </p>
      )}
      {!d.rows.length && (
        <p className={box}>
          Add SKUs or import orders in{" "}
          <Link className="underline" href="/imports">
            Imports
          </Link>
          . You can also enter daily demand in Settings.
        </p>
      )}
      {!["Settings", "Performance"].includes(tab) && (
        <input
          type="search"
          className={button + " w-full sm:max-w-xs"}
          placeholder="Filter SKU rows"
          aria-label="Filter SKU rows"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
      )}
      {tab === "Replenishment" && (
        <section className={box}>
          <h2 className="font-semibold">Purchase recommendations · units</h2>
          <p className={note}>
            Select a SKU to edit lead time, carton size or minimum order. At or below the reorder
            point, buy enough for lead time plus the review window and safety stock. Check open
            inbound orders before buying.
          </p>
          {table(
            "SKU|Free|Usable before expiry|Lead days|Safety|Reorder at|Target|MOQ / pack|Buy|Lead gap",
            rows.map((x) => [
              focus(x),
              x.free,
              x.usable,
              x.lead,
              x.safety,
              x.reorder,
              x.target,
              x.moq + " / " + x.pack,
              x.order == null ? (
                <button className="text-teal-800 underline" onClick={() => selectSku(x.sku)}>
                  {x.lead ? "Add demand" : "Set lead"}
                </button>
              ) : (
                <strong>{count(x.order)}</strong>
              ),
              x.gap,
            ]),
          )}
          <p className={note}>
            Safety stock uses 1.65 × daily variability × √lead days, scaled for planned demand.
            Daily variability uses at least the square root of average demand. Free stock excludes
            reservations, recalls, damage, quarantine and expired lots.
          </p>
        </section>
      )}
      {tab === "Forecast" && (
        <section className={box}>
          <h2 className="font-semibold">Demand drivers · units</h2>
          {table(
            "SKU|Source|Observed days|Daily base|Base window|Season Δ|Festival Δ|Promo Δ|Combined",
            rows.map((x) => [
              focus(x),
              x.source,
              x.observed,
              x.rate,
              x.baseline,
              x.seasonLift,
              x.festivalLift,
              x.promotionLift,
              <strong key="v">{count(x.forecast)}</strong>,
            ]),
          )}
          <p className={note}>
            Uses 28 calendar days of order quantities. Daily entries replace order demand for that
            day. Missing days count as zero. With 21 observed days, weekday averages and the overall
            mean carry equal weight. Without local history, fresh store rates take precedence over a
            scaled reference SKU. Each uplift shows one supplier-plan multiplier in isolation.
            Combined demand multiplies active factors through the plan end date.
          </p>
        </section>
      )}
      {tab === "Allocation" && (
        <>
          <div className="grid gap-3 xl:grid-cols-2">
            <section className={box}>
              <h2 className="font-semibold">All cities</h2>
              {areas(d.cities)}
            </section>
            <section className={box}>
              <h2 className="font-semibold">All marketplaces</h2>
              {areas(d.markets)}
            </section>
          </div>
          <section className={box}>
            <h2 className="font-semibold">Dark-store replenishment</h2>
            <p className={note}>
              Uses store rates synced within 24 hours. Need includes store safety days less on-hand
              units. This separate demand view can differ from order history. Supply is split
              proportionally, then redistributed where shelf-life rules allow.
            </p>
            {table(
              "SKU|Marketplace|City|Store|Demand|On hand|Need|Assigned|Missing|Min. shelf life",
              stores.map((x) => [
                x.sku,
                x.platform,
                x.city,
                x.store,
                x.forecast,
                x.onHand,
                x.need,
                x.assigned,
                x.need - x.assigned,
                x.minimum == null ? "Set rule" : percent(x.minimum),
              ]),
            )}
          </section>
          <section className={box}>
            <h2 className="font-semibold">Batch picks and suggested transfers</h2>
            <p className={note}>
              Assign preferred warehouses by city in Settings. Check shelf life for the actual
              delivery date in the supply desk.
            </p>
            {table(
              "SKU|Batch|Source|Action|Marketplace|Store|Units",
              picks.map((x) => [
                x.sku,
                x.batch,
                x.from,
                x.warehouse && x.warehouse !== x.from ? "Transfer to " + x.warehouse : "Direct",
                x.platform,
                x.store,
                x.qty,
              ]),
            )}
          </section>
        </>
      )}
      {tab === "Capital" && d.finance && (
        <section className={box}>
          <h2 className="font-semibold">
            Working capital · {count(sum((x) => (x.financial?.capital != null ? 1 : 0)))} costed
            SKUs
          </h2>
          <p className={note}>
            Known inventory value{" "}
            {d.rows.some((x) => x.financial?.capital != null)
              ? money(sum((x) => x.financial?.capital ?? null))
              : "—"}
            . Dashes indicate unavailable estimates.
          </p>
          {table(
            "SKU|Movement|Physical|Held|Capital|Expiry units|Expiry cost|Carry|Lost sales|ROI",
            rows.map((x) => [
              focus(x),
              x.status,
              x.physical,
              x.held,
              money(x.financial!.capital),
              x.expiry,
              money(x.financial!.expiry),
              money(x.financial!.carry),
              money(x.financial!.lost),
              percent(x.financial!.roi),
            ]),
          )}
          <p className={note}>
            Capital values physical stock at base cost. Carry uses {q.carrying}% annually for{" "}
            {q.horizon} days. Expiry estimates apply demand to free units in earliest-expiry order
            plus already expired stock. Lost sales value the lead-time gap at MRP. Scenario ROI
            divides projected gross profit on usable units at MRP less carry by inventory cost.
            Marketplace fees and discounts are excluded. Slow moving means over 90 days of cover.
            Dead stock requires 28 observed zero-demand days.
          </p>
        </section>
      )}
      {tab === "Performance" && (
        <>
          <section className={box}>
            <h2 className="font-semibold">Vendors · inbound receipt lines</h2>
            {table(
              "Vendor|Lines|Fill|On time|Rejected|Reasons",
              d.vendors.map((x) => [
                x.name,
                x.lines,
                percent(x.fill),
                percent(x.onTime),
                percent(x.rejection),
                x.reasons
                  .map((y) => y.reason + " · " + y.units + " units / " + y.lines + " lines")
                  .join(", "),
              ]),
            )}
          </section>
          <section className={box}>
            <h2 className="font-semibold">Outbound warehouses · received shipments</h2>
            {table(
              "Warehouse|Shipments|Accepted / picked|On time|Short by SKU",
              d.warehouses.map((x) => [
                x.name,
                x.shipments,
                percent(x.fill),
                percent(x.onTime),
                x.issues
                  .map((y) => y.sku + " · " + y.units + " units / " + y.shipments + " shipments")
                  .join(", "),
              ]),
            )}
          </section>
          <p className={note}>
            Record one line per supplier, receipt and SKU for performance tracking. This does not
            add inventory. Arrival is compared with the promised date.
          </p>
          {form(
            "Vendor receipt",
            "vendorReceipt",
            <>
              {input("supplier", "Vendor")}
              {input("receipt", "Receipt number")}
              {input("sku", "SKU")}
              {input("warehouse", "Warehouse")}
              {input("ordered", "Ordered units", undefined, "number", 1)}
              {input("received", "Received including rejected", undefined, "number", 1)}
              {input("rejected", "Rejected units", 0, "number", 0)}
              {input(
                "reason",
                "Reason if rejected",
                undefined,
                "text",
                undefined,
                undefined,
                false,
              )}
              {input("due", "Promised date", undefined, "date")}
              {input("arrived", "Received date", d.asOf, "date")}
            </>,
          )}
        </>
      )}
      {tab === "Settings" && (
        <>
          <label className="block font-semibold">
            SKU to configure
            <input
              className={field}
              value={sku}
              list="skuList"
              onChange={(e) => choose(e.target.value.toUpperCase())}
              placeholder="Select or enter an SKU"
            />
          </label>
          <datalist id="skuList">
            {d.rows.map((x) => (
              <option key={x.sku} value={x.sku} />
            ))}
          </datalist>
          <div key={sku} className="grid items-start gap-4 xl:grid-cols-2">
            {sku.trim() && (
              <>
                {form(
                  "Supplier plan",
                  "plan",
                  <>
                    {settings}
                    {input("supplier", "Supplier", current?.plan?.supplier)}
                    {input("lead", "Lead days", current?.plan?.lead, "number", 1, 365)}
                    {input("until", "Multipliers through", current?.plan?.until, "date")}
                    {(["season", "festival", "promotion"] as const).map((k) => (
                      <div key={k}>
                        {input(k, k + " multiplier", current?.plan?.[k] ?? 1, "number", 0.1, 5)}
                      </div>
                    ))}
                  </>,
                )}
                {form(
                  "Order rules",
                  "planning",
                  <>
                    {settings}
                    {input("moq", "Minimum order", current?.moq ?? 1, "number", 1)}
                    {input("pack", "Pack multiple", current?.pack ?? 1, "number", 1)}
                    {input(
                      "analog",
                      "Reference SKU (optional)",
                      current?.policy?.analog,
                      "text",
                      undefined,
                      undefined,
                      false,
                    )}
                    {input(
                      "scale",
                      "Reference demand factor",
                      current?.policy?.scale ?? 1,
                      "number",
                      0.1,
                      5,
                    )}
                  </>,
                )}
                {form(
                  "Daily demand",
                  "demand",
                  <>
                    {settings}
                    {input("date", "Business date", d.asOf, "date")}
                    {input("qty", "Units", undefined, "number", 0)}
                  </>,
                )}
              </>
            )}
            {form(
              "City route",
              "route",
              <>
                {input("city", "City")}
                <label className="text-xs">
                  Preferred warehouse
                  <select name="warehouse" className={field}>
                    <option value="">Clear preference</option>
                    {d.locations.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </>,
            )}
            {d.routes.length > 0 && (
              <section className={box}>{table("City|Preferred warehouse", d.routes)}</section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
