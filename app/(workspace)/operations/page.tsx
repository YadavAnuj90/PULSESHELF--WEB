"use client";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
import {
  RefreshCw,
  ArrowUpRight,
  PackageSearch,
  MapPin,
  Warehouse,
  FileCheck2,
  Plug,
  ListChecks,
  TrendingUp,
  Undo2,
} from "lucide-react";
import {
  OrderFinance,
  ShipmentTools,
  type Books,
  type BillingOption,
  type ShipmentUpdate,
} from "./OrderFinance";
type Ship = {
  model: string;
  tracking: ShipmentUpdate[];
  asn: string;
  state: string;
  qty: number;
  appointment: string;
  dispatch: string;
  delivery?: string;
  value: number | null;
  picks: {
    lot: string;
    batch: string;
    warehouse: string;
    qty: number;
    expiry: string;
    accepted?: number;
  }[];
};
type ReviewData = {
  forecasts: {
    sku: string;
    available: number;
    dormant: boolean;
    safety: number | null;
    reorder: number | null;
    suggested: number | null;
    excess: number | null;
    tested: number;
    mae: number | null;
    wape: number | null;
    projections: { days: number; units: number | null; risk: number | null; windows: number }[];
  }[];
  localDemand: {
    id: string;
    platform: string;
    pin: string;
    store: string;
    sku: string;
    projections: { days: number; units: number | null; gap: number | null }[];
  }[];
  returns: {
    id: string;
    lot: string;
    warehouse: string;
    asn?: string;
    party: string;
    direction: string;
    reference: string;
    qty: number;
    reason: string;
    stage: string;
    expected: number | null;
    settled: number | null;
    tracking?: string;
    timeline: { stage: string; ref: string; at: string; by: string; amount: number | null }[];
  }[];
  expiry: {
    batch: string;
    sku: string;
    days: number;
    loss: number | null;
    action: string;
    atRisk: number | null;
  }[];
};
function documentFor(line: DeskData["orders"][number], ship: Ship) {
  const win = window.open("", "_blank");
  if (!win) throw Error("Allow pop-ups to print documents");
  win.opener = null;
  const doc = win.document;
  doc.title = "Delivery note " + ship.asn;
  function add(tag: string, value: string) {
    const element = doc.createElement(tag);
    element.textContent = value;
    doc.body.appendChild(element);
  }
  add(
    "style",
    "body{max-width:850px;margin:48px auto;padding:16px;font:16px/1.6 system-ui;color:#133d34}h1{border-bottom:2px solid #088560}p{border-bottom:1px solid #ddd;padding:8px 0}",
  );
  add("h1", "PulseShelf · Delivery note");
  add("h2", line.platform + " · " + line.po + " · " + line.sku);
  add("p", ship.asn + " · " + ship.state);
  add(
    "p",
    "Dispatch " +
      ship.dispatch +
      " · Appointment " +
      ship.appointment +
      " · Delivered " +
      (ship.delivery || "Pending"),
  );
  for (const p of ship.picks)
    add(
      "p",
      p.warehouse + " · Batch " + p.batch + " · Expiry " + p.expiry + " · " + p.qty + " units",
    );
  add("h2", ship.qty + " units");
  add("p", "Received by _______________________     Date ____________");
  win.print();
}
type DeskData = ReviewData & {
  exceptions: {
    id: string;
    po: string;
    platform: string;
    sku: string;
    priority: number;
    due?: string;
    late: boolean;
    reasons: string[];
    notes: { owner: string; due: string; note: string; by: string; at: string }[];
  }[];
  incidents: {
    id: string;
    monitor: string;
    sku: string;
    pin: string;
    platform: string;
    start: string;
    end?: string;
    owner?: string;
    updates: { stage: string; note: string; at: string; by: string }[];
  }[];
  replenishment: {
    sku: string;
    stores: number;
    demand: number;
    picks: { qty: number; warehouse: string; batch: string; expiry: string }[];
    pending: number;
    inbound: number;
    gap: number;
    buy: number;
  }[];
  suppliers: {
    supplier: string;
    lines: number;
    received: number;
    ordered: number;
    overdue: number;
    fill: number;
    otif: number | null;
    onTime: number;
    scored: number;
  }[];
  quality: { area: string; record: string; reason: string; tab: number }[];
  version: string;
  finance: boolean;
  user: string;
  billing: BillingOption[];
  carriers: string[];
  today: string;
  sheet: boolean;
  orderHeader: string;
  referenceHeader: string;
  skus: string[];
  otif: number | null;
  orders: {
    id: string;
    platform: string;
    po: string;
    sku: string;
    qty: number;
    accepted: number;
    fill: number;
    due?: string;
    state: string;
    owner: string;
    value: number | null;
    warnings: string[];
    versions: { id: string }[];
    financial?: { status: string; open: number; contribution: number | null };
    books?: Books;
    shipments: Ship[];
    timeline: { evidence: string; step: string; at: string; by: string }[];
  }[];
  channels: { channel: string; id: string; delivery: string; gross?: number; gap: number | null }[];
  alerts: {
    id: string;
    platform: string;
    city: string;
    pinCode: string;
    internalSku: string;
    darkStoreCode: string;
    lastCheckedAt?: string;
    lastOnHandEstimate?: number;
    status: string;
    owner?: string;
    task?: string;
    incident: string;
    observationSource?: string;
    retailRisk: number | null;
    dailyUnitsAtRisk: number | null;
    suggested: number | null;
    history: { id: string; payload: { at: string; qty: number; status: string } }[];
  }[];
  configured: boolean;
  minutes: number;
  email: boolean;
  next?: string;
  lastProbe?: { createdAt: string; payload: { failed: number; checked: number; delivery: string } };
  batches: {
    id: string;
    sku: string;
    batch: string;
    expiry: string;
    action: string;
    bins: {
      lot: string;
      warehouse: string;
      free: number;
      held: number;
      damaged: number;
      quarantine: number;
    }[];
  }[];
  requests: {
    id: string;
    author: string;
    decision?: string;
    request: {
      kind: string;
      sku: string;
      lot: string;
      warehouse: string;
      counted: number;
      supplier: string;
      due: string;
      qty: number;
      rate: string | null;
      evidence: string;
    };
    received: number;
    remaining: number;
  }[];
  claims: {
    id: string;
    po: string;
    sku: string;
    platform: string;
    short: number;
    gap: number;
    note: string;
    expected: number;
    actual: number;
    amountPaisa: number;
    outstandingPaisa: number;
    writtenOffPaisa: number;
    recoveredPaisa: number;
  }[];
  verified: {
    id: string;
    at: string;
    by: string;
    own: boolean;
    evidence: string;
    review?: { approved: boolean; evidence: string };
    reviewer?: string;
    results: { id: string; differences: { field: string; deltaPaisa: number }[] }[];
  }[];
  connections: {
    id: string;
    retryFrom?: string;
    verify: boolean;
    canPull: boolean;
    label: string;
    provider: string;
    status: string;
    last?: string;
    next?: string;
    failures: number;
    attention: boolean;
    locked: boolean;
  }[];
};
const tabs = [
  "Orders",
  "PIN alerts",
  "Warehouse",
  "Finance checks",
  "Sources",
  "Review",
  "Forecasts",
  "Returns",
];
const icons = [PackageSearch, MapPin, Warehouse, FileCheck2, Plug, ListChecks, TrendingUp, Undo2];
const btn =
  "inline-flex items-center justify-center gap-2 bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-50 cursor-pointer";
const box =
  "rounded-2xl border border-slate-200 bg-white text-slate-900 p-4 space-y-3 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100";
const input = "min-w-0 w-full border border-slate-300 rounded-lg bg-transparent px-3 py-2 text-sm";
const muted = "text-xs text-slate-500 dark:text-slate-400";
const date = (x?: string) =>
  x
    ? new Date(x).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " IST"
    : "—";
const money = (p: number) =>
  (p / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
function jump(href: string, label: string) {
  return (
    <Link
      className="inline-flex gap-1 items-center text-emerald-700 dark:text-emerald-400 font-semibold"
      href={href}
    >
      {label}
      <ArrowUpRight size={15} />
    </Link>
  );
}
function field(
  name: string,
  label: string,
  type = "text",
  min?: number | string,
  max?: number | string,
) {
  return (
    <label className="grid gap-1 flex-1 min-w-36">
      {label}
      <input
        required
        name={name}
        type={type}
        min={min}
        max={max}
        step={name === "rate" ? "0.01" : undefined}
        list={name === "sku" ? "products" : undefined}
        className={input}
      />
    </label>
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Orders & availability"
      subtitle="From purchase order to shelf availability and payment."
      actions={<>{jump("/availability","PIN map")}{jump("/supply", "Supply desk")}</>}
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [d, set] = useState<DeskData>(),
    [queue, changeQueue] = useState(0),
    [tab, select] = useState(0),
    [q, search] = useState(""),
    [busy, work] = useState(false),
    [error, fail] = useState(""),
    [tick, reload] = useState(0),
    [notice, say] = useState("");
  useEffect(() => {
    let live = true;
    if (!tick) search(new URLSearchParams(window.location.search).get("order") || "");
    if (!tick && new URLSearchParams(window.location.search).get("tab") === "pins") select(1);
    if (!tick && new URLSearchParams(window.location.search).get("tab") === "review") select(5);
    if (!tick && new URLSearchParams(window.location.search).get("tab") === "forecasts") select(6);
    if (!tick && new URLSearchParams(window.location.search).get("tab") === "returns") select(7);
    apiFetch<DeskData>("/api/operations")
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [tick]);
  function refresh() {
    fail("");
    set(undefined);
    reload((x) => x + 1);
  }
  async function submit(e: FormEvent<HTMLFormElement>, base: Record<string, unknown>) {
    e.preventDefault();
    if (busy || !d) return;
    const form = new FormData(e.currentTarget);
    work(true);
    fail("");
    say("");
    try {
      const action = { ...base };
      for (const [k, v] of form.entries()) {
        if (v instanceof File) {
          if (v.size > 500000) throw Error("Choose a CSV under 500 KB");
          action[k] = await v.text();
        } else action[k] = ["counted", "qty", "minutes"].includes(k) ? Number(v) : v;
      }
      if (base.kind === "settle" && !action.receipt) delete action.receipt;
      if (base.kind === "invoice") {
        const lines = form.getAll("asn").map((asn, index) => {
          const value = (key: string) => String(form.getAll(key)[index] ?? "");
          return {
            asn,
            snapshot: value("snapshot") || undefined,
            units: Number(value("units")),
            gross: value("gross"),
            igst: value("igst"),
            cgst: value("cgst"),
            sgst: value("sgst"),
          };
        });
        Object.assign(action, lines[0], { extra: lines.slice(1) });
      }
      if (base.kind === "bulk") {
        action.lines = form.getAll("lines");
        if (action.decision === "reject") delete action.due;
        if (!Array.isArray(action.lines) || !action.lines.length || action.lines.length > 100)
          throw Error("Choose 1–100 order lines");
      }
      if (base.kind === "rma") {
        Object.assign(action, JSON.parse(String(action.route)));
        delete action.route;
      }
      if (base.kind === "schedule") action.email = !!action.minutes && form.has("email");
      if (base.kind === "sync") {
        const result = await apiFetch<{
          ingestedCount: number;
          partial?: boolean;
          missing?: string[];
        }>("/api/connectors/" + encodeURIComponent(String(base.id)) + "/run", {
          method: "POST",
          body: JSON.stringify({ days: Number(action.days) }),
        });
        say(
          result.ingestedCount +
            " records processed" +
            (result.partial ? " · More data pending" : "") +
            (result.missing?.length ? " · Reports missing " + result.missing.join(", ") : ""),
        );
        refresh();
        return;
      }
      if (base.kind === "observe") {
        await apiFetch("/api/simulator/pincode-monitors/poll", {
          method: "POST",
          body: JSON.stringify({
            monitorId: base.monitorId,
            overrides: [
              {
                monitorId: base.monitorId,
                status: action.status,
                onHandEstimate: action.qty,
                etaMinutes: Number(action.eta),
              },
            ],
          }),
        });
        say("Observation saved.");
        refresh();
        return;
      }
      const saved = await apiFetch<{ imported?: number }>("/api/operations", {
        method: "POST",
        body: JSON.stringify({ version: d.version, action }),
      });
      say(
        saved.imported === undefined
          ? "Saved to the workspace journal."
          : saved.imported + " new order lines imported.",
      );
      refresh();
    } catch (err) {
      fail(err instanceof Error ? err.message : "Could not save");
      window.scrollTo(0, 0);
    } finally {
      work(false);
    }
  }
  function form(base: Record<string, unknown>, label: string, children?: ReactNode) {
    return (
      <form
        onSubmit={(e) => submit(e, base)}
        className="flex flex-wrap gap-3 items-end text-xs font-medium"
      >
        {children}
        {!["schedule", "sync", "observe", "settle", "invoice", "registerCarrier"].includes(
          String(base.kind),
        ) &&
          field(
            "evidence",
            base.kind === "rma"
              ? "Unique return reference"
              : base.stage === "Credit"
                ? "Credit note number"
                : base.stage === "In transit"
                  ? "Tracking number"
                  : "Document or reason",
          )}
        <button className={btn} disabled={busy}>
          {label}
        </button>
      </form>
    );
  }
  function upload(kind: string, title: string, header: string) {
    return (
      <details className={box}>
        <summary className="font-semibold cursor-pointer">{title}</summary>
        <p>Use 1–500 rows. Enter amounts in rupees with up to two decimals.</p>
        <code className="block break-all">{header}</code>
        <a
          className="underline"
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(header + "\r\n")}
          download={kind + ".csv"}
        >
          Download template
        </a>
        {kind === "orders" && (
          <p>
            Use Blinkit, Zepto, Instamart, Minutes or BigBasket and an existing SKU. Model must be
            OUTRIGHT or SOR.
          </p>
        )}
        {form(
          { kind },
          kind === "orders" ? "Import orders" : "Compare amounts",
          <input type="file" className="max-w-full" name="csv" required accept=".csv" />,
        )}
      </details>
    );
  }
  const match = (...v: unknown[]) => v.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const alerts = (d?.alerts || []).filter((a) =>
    match(a.internalSku, a.pinCode, a.city, a.darkStoreCode, a.platform, a.status, a.owner),
  );
  const empty = <p className="deskEmpty">No matching records</p>;
  const orders = d?.orders.filter((x) => match(x.po, x.sku, x.state, x.owner, x.platform)) || [];
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={busy} className={btn} onClick={refresh}>
          <RefreshCw size={15} />
          Refresh
        </button>
        {notice && <span role="status">{notice}</span>}
      </div>
      {error && (
        <div
          role="alert"
          ref={(n) => n?.scrollIntoView({ block: "nearest" })}
          className="bg-rose-50 text-rose-800 rounded-xl p-4"
        >
          {error}
        </div>
      )}
      {!d && !error && <p>Loading workspace…</p>}
      {d && (
        <>
          <datalist id="products">
            {d.skus.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ["PO lines", d.orders.length],
              ["On time & in full", d.otif == null ? "—" : d.otif + "%"],
              ["Out of stock", d.alerts.filter((a) => a.status === "OOS").length],
              ["Awaiting approval", d.requests.filter((r) => !r.decision).length],
            ].map(([label, value]) => (
              <div key={label} className={box}>
                <p className={muted}>{label}</p>
                <strong className="text-2xl tabular-nums">{value}</strong>
              </div>
            ))}
          </div>
          <nav className="flex flex-wrap gap-2">
            {tabs.map((t, i) => {
              const Icon = icons[i];
              return i === 3 && !d.finance ? null : (
                <button
                  key={t}
                  aria-pressed={i === tab}
                  disabled={busy}
                  onClick={() => {
                    select(i);
                    search("");
                    say("");
                    fail("");
                  }}
                  className={i === tab ? btn : "inline-flex items-center gap-2 p-2 cursor-pointer"}
                >
                  <Icon size={16} />
                  {t}
                </button>
              );
            })}
          </nav>
          {tab !== 4 && (
            <input
              aria-label="Filter records"
              type="search"
              value={q}
              onChange={(e) => search(e.target.value)}
              className={input}
              placeholder={
                tab === 1 ? "Search PIN, city, store, SKU or platform" : "Filter records…"
              }
            />
          )}
          {tab === 5 && (
            <>
              <section className={box}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-semibold text-lg">Operations review</h2>
                  <span className={muted}>{d.today} · India</span>
                </div>
                <div className="grid gap-2 grid-cols-2 xl:grid-cols-5">
                  {[
                    "Order exceptions",
                    "PIN incidents",
                    "Replenishment",
                    "Suppliers",
                    "Data quality",
                  ].map((name, i) => (
                    <button
                      type="button"
                      key={name}
                      aria-pressed={queue === i}
                      onClick={() => {
                        changeQueue(i);
                        search("");
                        fail("");
                        say("");
                      }}
                      className={
                        "rounded-xl border p-3 text-left cursor-pointer " +
                        (queue === i
                          ? "bg-emerald-950 text-white border-emerald-900"
                          : "border-slate-200 hover:border-emerald-600")
                      }
                    >
                      <span className="block text-xs">{name}</span>
                      <b className="text-2xl tabular-nums">
                        {
                          [
                            d.exceptions.length,
                            d.incidents.filter(
                              (x) =>
                                !x.end &&
                                d.alerts.some((a) => a.id === x.monitor && a.incident === x.id),
                            ).length,
                            d.replenishment.length,
                            d.suppliers.length,
                            d.quality.length,
                          ][i]
                        }
                      </b>
                    </button>
                  ))}
                </div>
              </section>
              {queue === 0 && (
                <>
                  <p>
                    Overdue deliveries, missed follow-ups and recalls appear first. Resolve the
                    underlying issue in Supply to clear it.
                  </p>
                  {!d.exceptions.some((x) =>
                    match(x.po, x.platform, x.sku, x.reasons, x.notes[0]?.owner),
                  ) && empty}
                  {d.exceptions
                    .filter((x) => match(x.po, x.platform, x.sku, x.reasons, x.notes[0]?.owner))
                    .map((x) => (
                      <section key={x.id} className={box}>
                        <h3 className="font-bold">
                          {x.po} · {x.platform} · {x.sku}
                        </h3>
                        <p className={x.priority === 1 ? "text-rose-600 font-semibold" : ""}>
                          {x.reasons.join(" · ")} {x.due && " · Due " + x.due}
                        </p>
                        {x.notes[0] && (
                          <p>
                            {x.late ? "Missed follow-up" : "Next follow-up"} · {x.notes[0].due} ·{" "}
                            {x.notes[0].owner} · {x.notes[0].note}
                          </p>
                        )}
                        <details>
                          <summary className="cursor-pointer">Schedule follow-up</summary>
                          {form(
                            { kind: "exception", line: x.id },
                            "Save follow-up",
                            <>
                              {field("owner", "Owner")}
                              {field("due", "Follow-up date", "date", d.today)}
                            </>,
                          )}
                          {x.notes.map((n, i) => (
                            <p className={muted} key={i}>
                              {date(n.at)} · {n.by} · {n.owner} · {n.note} · Due {n.due}
                            </p>
                          ))}
                        </details>
                        {jump("/supply?order=" + encodeURIComponent(x.po), "Review order")}
                      </section>
                    ))}
                </>
              )}
              {queue === 1 && (
                <>
                  <p>
                    Active incidents stay open until an in-stock reading arrives. Times show
                    recorded observations.
                  </p>
                  {!d.incidents.some((x) =>
                    match(x.pin, x.platform, x.sku, x.owner, x.updates[0]?.stage),
                  ) && empty}
                  {d.incidents
                    .filter((x) => match(x.pin, x.platform, x.sku, x.owner, x.updates[0]?.stage))
                    .sort((a, b) => Number(!!a.end) - Number(!!b.end))
                    .map((x) => {
                      const monitor = d.alerts.find((a) => a.id === x.monitor);
                      const current =
                        !!monitor && monitor.incident === x.id && monitor.status !== "UNKNOWN";
                      return (
                        <section key={x.id} className={box}>
                          <div className="flex justify-between gap-2 flex-wrap">
                            <h3 className="font-bold">
                              {x.sku} · {x.platform} · {x.pin}
                            </h3>
                            <b>
                              {x.end
                                ? "Restocked"
                                : current
                                  ? x.updates[0]?.stage || "Unassigned"
                                  : monitor?.incident === x.id
                                    ? "Reading needed"
                                    : "Archived"}
                            </b>
                          </div>
                          <p>
                            First observed {date(x.start)} {x.end && " · Restocked " + date(x.end)}{" "}
                            {x.owner && " · " + x.owner}
                          </p>
                          {!x.end &&
                            current &&
                            (x.owner
                              ? form(
                                  { kind: "progress", incident: x.id, monitor: x.monitor },
                                  "Update incident",
                                  <select
                                    name="stage"
                                    aria-label="Next stage"
                                    className="p-2 rounded-lg border"
                                  >
                                    {["Investigating", "Escalated", "Awaiting restock"]
                                      .filter((s) => s !== x.updates[0]?.stage)
                                      .map((s) => (
                                        <option key={s}>{s}</option>
                                      ))}
                                  </select>,
                                )
                              : form(
                                  { kind: "ack", monitor: x.monitor, incident: x.id },
                                  "Assign incident",
                                  field("owner", "Owner"),
                                ))}
                          {x.updates.map((s, i) => (
                            <p key={i} className={muted}>
                              {date(s.at)} · {s.stage} · {s.by} · {s.note}
                            </p>
                          ))}
                          {!x.end && monitor?.incident === x.id && (
                            <button
                              className="cursor-pointer underline"
                              onClick={() => {
                                select(1);
                                search(x.pin);
                              }}
                            >
                              Check PIN readings
                            </button>
                          )}
                        </section>
                      );
                    })}
                </>
              )}
              {queue === 2 && (
                <>
                  <p>
                    Each store contributes its largest current shortfall. Picks use free stock
                    across warehouses in expiry order. Confirm delivery routes before moving stock.
                    These suggestions do not reserve stock.
                  </p>
                  {!d.replenishment.some((x) => match(x.sku)) && empty}
                  {d.replenishment
                    .filter((x) => match(x.sku))
                    .map((x) => (
                      <section className={box} key={x.sku}>
                        <h3 className="font-bold">
                          {x.sku} · {x.stores} stores · {x.demand} units needed
                        </h3>
                        {x.picks.map((p, i) => (
                          <p key={i}>
                            {p.qty} units from {p.warehouse} · Lot {p.batch} · Expires {p.expiry}
                          </p>
                        ))}
                        <p>
                          {x.inbound} approved inbound · {x.gap} uncovered · {x.pending} pending
                          approval
                        </p>
                        {x.buy > 0 &&
                          (d.skus.some((s) => s.toUpperCase() === x.sku) ? (
                            <details>
                              <summary className="font-semibold cursor-pointer">
                                Request up to {x.buy} units
                              </summary>
                              {form(
                                { kind: "requisition", sku: x.sku, replenishment: true },
                                "Submit for approval",
                                <>
                                  {field("supplier", "Supplier")}
                                  {field("warehouse", "Receiving warehouse")}
                                  {field("qty", "Units", "number", 1, x.buy)}
                                  {field("rate", "Unit cost (INR)", "number", 0.01)}
                                  {field("due", "Delivery date", "date", d.today)}
                                </>,
                              )}
                            </details>
                          ) : (
                            jump("/skus", "Map SKU before purchasing")
                          ))}
                        {jump("/supply", "Manage stock")}
                      </section>
                    ))}
                </>
              )}
              {queue === 3 && (
                <>
                  <p>
                    Approved purchases only. On-time performance counts complete receipts and
                    overdue lines. Partial receipts count toward fill.
                  </p>
                  {!d.suppliers.some((x) => match(x.supplier)) && empty}
                  {d.suppliers
                    .filter((x) => match(x.supplier))
                    .map((x) => (
                      <section className={box} key={x.supplier}>
                        <h3 className="font-bold">
                          {x.supplier} · {x.lines} approved lines
                        </h3>
                        <p>
                          {x.received} of {x.ordered} units received · {x.fill}% filled ·{" "}
                          {x.overdue} units overdue
                        </p>
                        <div className="h-2 bg-slate-200 rounded-full">
                          <div
                            style={{ width: x.fill + "%" }}
                            className="bg-emerald-600 rounded-full h-full"
                          />
                        </div>
                        <p>
                          On time and in full ·{" "}
                          {x.otif === null
                            ? "No scored deliveries"
                            : x.otif + "% (" + x.onTime + "/" + x.scored + ")"}
                        </p>
                        <button
                          className="underline cursor-pointer"
                          onClick={() => {
                            select(2);
                            search(x.supplier);
                          }}
                        >
                          Review supplier receipts
                        </button>
                      </section>
                    ))}
                </>
              )}
              {queue === 4 && (
                <>
                  <p>
                    Checks cover SKU mappings, stock freshness, demand, expiry, order evidence and
                    connection health.
                  </p>
                  {!d.quality.some((x) => match(x.record, x.reason, x.area)) && empty}
                  {d.quality
                    .filter((x) => match(x.record, x.reason, x.area))
                    .map((x, i) => (
                      <section key={i} className={box}>
                        <b>
                          {x.area} · {x.record}
                        </b>
                        <p>{x.reason}</p>
                        {x.area === "SKU" ? (
                          jump("/skus", "Open SKU master")
                        ) : (
                          <button
                            className="underline cursor-pointer"
                            onClick={() => {
                              select(x.tab);
                              search(
                                x.tab === 4 ? "" : x.record.split(" · ")[x.tab === 2 ? 0 : 1] || "",
                              );
                            }}
                          >
                            Review in {tabs[x.tab]}
                          </button>
                        )}
                      </section>
                    ))}
                </>
              )}
            </>
          )}
          {tab === 6 && (
            <>
              <section className={box}>
                <div className="flex flex-wrap gap-2 items-center justify-between">
                  <h2 className="text-lg font-bold">Demand outlook</h2>
                  {jump("/planning", "Plan stock and routes")}
                </div>
                <p>
                  Each weekday uses at least two observations from the previous four weeks. Demand
                  records override PO quantities. Active seasonal, festival and promotion factors
                  apply until their end date.
                </p>
                <p className={muted}>
                  Risk shows how often comparable historical windows exceeded current eligible
                  stock. It requires three complete windows and assumes no incoming stock. Backtests
                  use the unadjusted weekday baseline over up to 56 previous days.
                </p>
              </section>
              {!d.forecasts.some((f) => match(f.sku)) && empty}
              {d.forecasts
                .filter((f) => match(f.sku))
                .map((f) => (
                  <article key={f.sku} className={box}>
                    <h3 className="font-semibold">
                      {f.sku} · {f.available} available{" "}
                      {f.dormant && " · No demand for 90 recorded days"}
                    </h3>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      {f.projections.map((x) => (
                        <div key={x.days} className="rounded-xl bg-emerald-50 text-emerald-950 p-3">
                          <p className="text-xs">{x.days} days</p>
                          <strong className="block text-xl">
                            {x.units == null ? "Need history" : x.units + " units"}
                          </strong>
                          <span className="text-xs">
                            {x.risk == null ? "Risk unavailable" : x.risk + "% historical risk"} ·{" "}
                            {x.windows} windows
                          </span>
                        </div>
                      ))}
                    </div>
                    <p>
                      Safety stock {f.safety ?? "—"} · Reorder point {f.reorder ?? "—"} · Suggested{" "}
                      {f.suggested ?? "—"} · Excess {f.excess ?? "—"}
                    </p>
                    <p className={muted}>
                      {f.tested} backtest days · Mean absolute error {f.mae ?? "—"} units · Weighted
                      absolute percentage error {f.wape == null ? "—" : f.wape + "%"}
                    </p>
                  </article>
                ))}
              <h2 className="font-semibold">PIN and store estimates</h2>
              <p className={muted}>
                Uses the latest daily sales rate. Locations served by the same store may overlap.
              </p>
              {d.localDemand
                .filter((x) => match(x.sku, x.store, x.pin, x.platform))
                .map((x) => (
                  <article key={x.id} className={box}>
                    <b>
                      {x.sku} · {x.platform} · {x.pin} · {x.store}
                    </b>
                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                      {x.projections.map((p) => (
                        <p key={p.days}>
                          {p.days} days ·{" "}
                          {p.units == null
                            ? "Check rate or stock"
                            : p.units + " units · " + p.gap + " short"}
                        </p>
                      ))}
                    </div>
                  </article>
                ))}
              {jump("/operations?tab=review", "Review replenishment")}
            </>
          )}
          {tab === 7 && (
            <>
              <section className={box}>
                <h2 className="text-lg font-semibold">Returns and credits</h2>
                <p>
                  Supplier dispatch removes stock. Customer receipts enter quarantine. Credit
                  tracking here records document amounts separately from posted accounting entries.
                </p>
                {d.finance && (
                  <details>
                    <summary className="font-semibold cursor-pointer">Open a return</summary>
                    {form(
                      { kind: "rma" },
                      "Open case",
                      <>
                        <label>
                          Route
                          <select name="route" required className={input}>
                            <option value="">Select shipment or stock</option>
                            <optgroup label="Customer returns">
                              {d.orders.flatMap((x) =>
                                x.shipments.flatMap((s) =>
                                  s.picks
                                    .filter((p) => !!p.accepted)
                                    .map((p) => (
                                      <option
                                        key={s.asn + p.lot}
                                        value={JSON.stringify({
                                          direction: "Customer",
                                          lot: p.lot,
                                          warehouse: p.warehouse,
                                          asn: s.asn,
                                          source: "free",
                                        })}
                                      >
                                        {x.po} · {x.sku} · {p.batch} · {s.asn} · {p.accepted}{" "}
                                        accepted
                                      </option>
                                    )),
                                ),
                              )}
                            </optgroup>
                            <optgroup label="Supplier returns">
                              {d.batches.flatMap((b) =>
                                b.bins.flatMap((y) =>
                                  (["free", "damaged", "quarantine"] as const)
                                    .filter((k) => y[k] > 0)
                                    .map((k) => (
                                      <option
                                        key={JSON.stringify([b.id, y.warehouse, k])}
                                        value={JSON.stringify({
                                          direction: "Supplier",
                                          lot: b.id,
                                          warehouse: y.warehouse,
                                          source: k,
                                        })}
                                      >
                                        {b.sku} · {b.batch} · {y.warehouse} · {y[k]} {k}
                                      </option>
                                    )),
                                ),
                              )}
                            </optgroup>
                          </select>
                        </label>
                        {field("party", "Customer or supplier")}
                        {field("qty", "Units", "number", 1)}
                        <label>
                          Expected credit (INR)
                          <input
                            required
                            name="expected"
                            className={input}
                            type="number"
                            min="0"
                            step="0.01"
                          />
                        </label>
                        <label>
                          Reason
                          <select name="reason" className={input}>
                            {["Damage", "Expiry", "Quality", "Wrong item", "Recall", "Other"].map(
                              (r) => (
                                <option key={r}>{r}</option>
                              ),
                            )}
                          </select>
                        </label>
                      </>,
                    )}
                  </details>
                )}
                <div className="flex flex-wrap gap-2">
                  {[...new Set(d.returns.map((x) => x.reason))].map((reason) => (
                    <button
                      key={reason}
                      className="rounded-lg bg-slate-100 text-slate-800 p-2"
                      onClick={() => search(reason)}
                    >
                      {reason} ·{" "}
                      {d.returns
                        .filter((x) => x.reason === reason && x.stage !== "Cancelled")
                        .reduce((n, x) => n + x.qty, 0)}{" "}
                      units
                    </button>
                  ))}
                </div>
              </section>
              {!d.returns.length && empty}
              {d.returns
                .filter((r) =>
                  match(
                    r.reference,
                    r.party,
                    r.asn,
                    r.stage,
                    r.tracking,
                    r.reason,
                    r.warehouse,
                    d.batches.find((b) => b.id === r.lot)?.sku,
                  ),
                )
                .map((r) => {
                  const lot = d.batches.find((b) => b.id === r.lot);
                  const open = (r.expected ?? 0) - (r.settled ?? 0);
                  const step = (stage: string) => ({ kind: "returnStep", stage, id: r.id });
                  return (
                    <article key={r.id} className={box}>
                      <h3 className="font-semibold">
                        {r.reference} · {r.direction} · {r.party} · {r.stage}
                      </h3>
                      <p>
                        {lot?.sku} · {lot?.batch || r.lot} · {r.warehouse} · {r.qty} units ·{" "}
                        {r.reason} {r.asn}
                      </p>
                      {d.finance && (
                        <p>
                          Expected {money(r.expected!)} · Credited {money(r.settled!)} ·{" "}
                          {r.stage === "Cancelled" ? "Cancelled" : money(open) + " in open claims"}
                        </p>
                      )}
                      {r.stage === "Opened" && (
                        <>
                          {form(step("In transit"), "Record dispatch")}
                          {d.finance && form(step("Cancelled"), "Cancel return")}
                        </>
                      )}
                      {r.stage === "In transit" && form(step("Received"), "Confirm receipt")}
                      {d.finance &&
                        ["Received", "Credit"].includes(r.stage) &&
                        (open > 0
                          ? form(
                              step("Credit"),
                              "Apply credit",
                              <label>
                                Credit (INR)
                                <input
                                  required
                                  className={input}
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  max={open / 100}
                                  name="amount"
                                />
                              </label>,
                            )
                          : form(step("Closed"), "Close return"))}
                      {r.timeline.map((e, i) => (
                        <p key={i} className={muted}>
                          {date(e.at)} · {e.stage} · {e.ref} · {e.by}{" "}
                          {e.amount != null && money(e.amount)}
                        </p>
                      ))}
                    </article>
                  );
                })}
              <h2 className="font-semibold">Expiry exposure · 90 days</h2>
              {d.expiry
                .filter((x) => match(x.sku, x.batch))
                .map((x, i) => (
                  <article key={i} className={box}>
                    <b>
                      {x.sku} · {x.batch}
                    </b>
                    <p>
                      {x.days <= 0 ? "Expired" : x.days + " days left"} · {x.action} ·{" "}
                      {x.atRisk ?? "Unknown"} units at risk{" "}
                      {x.loss != null && " · Estimated cost " + money(x.loss)}
                    </p>
                  </article>
                ))}
              {jump("/supply", "Inspect stock and recalls")}
            </>
          )}{" "}
          {tab === 0 && (
            <>
              {d.finance && upload("orders", "Import purchase orders", d.orderHeader)}
              <details className={box}>
                <summary className="font-semibold cursor-pointer">Bulk PO decisions</summary>
                <p>
                  Choose up to 100 new order lines. Review amended orders individually in Supply. A
                  due date is required for acceptance.
                </p>
                {form(
                  { kind: "bulk" },
                  "Apply decisions",
                  <>
                    <div className="basis-full max-h-64 overflow-y-auto">
                      {orders
                        .filter((x) => x.state === "Received" && x.versions.length === 1)
                        .map((x) => (
                          <label key={x.id} className="flex items-center gap-2 p-2">
                            <input type="checkbox" name="lines" value={x.id} />
                            {x.po} · {x.platform} · {x.sku} · {x.qty} units
                          </label>
                        ))}
                    </div>
                    <select
                      name="decision"
                      required
                      aria-label="Decision"
                      className="p-2 border rounded-lg"
                      defaultValue=""
                    >
                      <option disabled value="">
                        Choose decision
                      </option>
                      <option value="accept">Accept selected</option>
                      <option value="reject">Reject selected</option>
                    </select>
                    <label>
                      Due date
                      <input type="date" name="due" min={d.today} className={input} />
                    </label>
                  </>,
                )}
              </details>
              {orders.length === 0 && empty}
              {orders.map((x) => (
                <details className={box} key={x.id}>
                  <summary className="cursor-pointer">
                    <b>
                      {x.po} · {x.sku}
                    </b>
                    　{x.platform} · {x.state} · {x.accepted}/{x.qty} accepted · {x.fill}% filled ·{" "}
                    {x.owner || "Unassigned"}
                  </summary>
                  <p>
                    Due {x.due || "unscheduled"} {x.value != null && " · " + money(x.value)}{" "}
                    {x.financial &&
                      " · " +
                        x.financial.status +
                        " · " +
                        money(x.financial.open) +
                        " in open claims"}
                  </p>
                  <p className="text-amber-700">{x.warnings.join(" · ")}</p>
                  {x.financial?.contribution != null && (
                    <p>Matched payout less batch cost · {money(x.financial.contribution)}</p>
                  )}
                  {x.shipments.map((y) => (
                    <div className="grid gap-2 border-t border-slate-200 pt-3" key={y.asn}>
                      {y.asn} · {y.state} · {y.qty} units · Appointment {y.appointment}
                      {["Approved", "Dispatched", "Delivered", "Received"].includes(y.state) && (
                        <span className="flex gap-3 flex-wrap">
                          <button
                            className="underline cursor-pointer"
                            onClick={() => {
                              try {
                                documentFor(x, y);
                              } catch {
                                fail("Allow pop-ups to print");
                              }
                            }}
                          >
                            Print delivery note
                          </button>
                        </span>
                      )}
                      <ShipmentTools
                        billing={d.billing}
                        ship={y}
                        books={x.books}
                        carriers={d.carriers}
                        form={form}
                        today={d.today}
                      />
                    </div>
                  ))}
                  {x.books && (
                    <OrderFinance po={x.po} books={x.books} today={d.today} form={form} />
                  )}
                  {x.timeline.map((y, i) => (
                    <p key={i} className={muted}>
                      {date(y.at)} · {y.step} · {y.by} · {y.evidence}
                    </p>
                  ))}
                  {form({ kind: "assign", line: x.id }, "Assign", field("owner", "Order owner"))}
                  {jump("/supply?order=" + encodeURIComponent(x.po), "Manage fulfilment")}
                </details>
              ))}
              {d.finance && (
                <section className={box}>
                  {jump("/commerce", "Marketplace and direct orders")}
                  {d.channels
                    .filter((x) => match(x.channel, x.id))
                    .map((x, i) => (
                      <p key={i}>
                        {x.channel} · {x.id} · {x.delivery} ·{" "}
                        {x.gross == null ? "—" : money(x.gross)} · Gap{" "}
                        {x.gap == null ? "—" : money(x.gap)}
                      </p>
                    ))}
                </section>
              )}
            </>
          )}
          {tab === 1 && (
            <>
              <section className={box}>
                {jump("/stockouts?tab=pincodes", "Manage monitors and check stock")}
                <p>
                  {d.configured ? "Provider configured" : "Provider unavailable"} ·{" "}
                  {d.minutes ? "Next check " + date(d.next) : "Automatic checks off"}
                </p>
                {d.lastProbe && (
                  <p>
                    Last run {date(d.lastProbe.createdAt)} · {d.lastProbe.payload.checked} checked ·{" "}
                    {d.lastProbe.payload.failed} failed · {d.lastProbe.payload.delivery}
                  </p>
                )}
                {d.finance &&
                  form(
                    { kind: "schedule" },
                    "Update monitoring",
                    <>
                      <select
                        aria-label="Check interval"
                        defaultValue={d.minutes}
                        name="minutes"
                        className="border rounded-lg p-2"
                      >
                        {[0, 15, 60, 1440].map((n) => (
                          <option key={n} value={n} disabled={!!n && !d.configured}>
                            {n ? n + " minutes" : "Off"}
                          </option>
                        ))}
                      </select>
                      <label>
                        <input name="email" type="checkbox" defaultChecked={d.email} /> Email
                        changes to me
                      </label>
                    </>,
                  )}
                <p className={muted}>
                  Refresh to see new readings. Older than {d.minutes || 1440} minutes counts as
                  unknown. Suggested units use daily demand and safety stock days.
                </p>
              </section>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {[...new Set(alerts.map((a) => a.city + " " + a.pinCode))].map((k) => {
                  const rows = alerts.filter((a) => a.city + " " + a.pinCode === k),
                    n = (s: string) => rows.filter((a) => a.status === s).length;
                  return (
                    <button
                      key={k}
                      onClick={() => search(k.split(" ").pop() || "")}
                      className={
                        "text-left rounded-xl p-3 " +
                        (n("OOS")
                          ? "bg-rose-50 text-rose-900"
                          : n("LOW_STOCK")
                            ? "bg-amber-50 text-amber-900"
                            : n("UNKNOWN")
                              ? "bg-slate-100 text-slate-800"
                              : "bg-emerald-50 text-emerald-900")
                      }
                    >
                      <b>{k}</b>
                      <p>
                        {n("OOS")} out · {n("LOW_STOCK")} low · {n("IN_STOCK")} available ·{" "}
                        {n("UNKNOWN")} unknown
                      </p>
                    </button>
                  );
                })}
              </div>
              {!alerts.length && empty}
              {alerts
                .sort(
                  (a, b) =>
                    ["OOS", "LOW_STOCK", "UNKNOWN", "IN_STOCK"].indexOf(a.status) -
                    ["OOS", "LOW_STOCK", "UNKNOWN", "IN_STOCK"].indexOf(b.status),
                )
                .map((a) => (
                  <section className={box} key={a.id}>
                    <div className="flex flex-wrap justify-between gap-2">
                      <b>
                        {a.internalSku} · {a.platform} · {a.pinCode}
                      </b>
                      <strong className={a.status === "OOS" ? "text-rose-600" : ""}>
                        {a.status.replaceAll("_", " ")}
                      </strong>
                    </div>
                    <p>
                      {a.city} · {a.darkStoreCode} · {date(a.lastCheckedAt)} ·{" "}
                      {a.observationSource || "Awaiting first reading"}
                    </p>
                    {a.status !== "UNKNOWN" && (
                      <p>
                        {a.lastOnHandEstimate} on hand · {a.suggested} suggested{" "}
                        {a.dailyUnitsAtRisk != null &&
                          " · " + a.dailyUnitsAtRisk + " units/day at risk"}
                      </p>
                    )}
                    {a.incident &&
                      a.status !== "UNKNOWN" &&
                      (a.owner ? (
                        <p>
                          Assigned to {a.owner} · {a.task}
                        </p>
                      ) : (
                        form(
                          { kind: "ack", monitor: a.id, incident: a.incident },
                          "Assign follow-up",
                          field("owner", "Stock owner"),
                        )
                      ))}
                    {a.retailRisk != null && (
                      <p>Estimated daily retail value at risk {money(a.retailRisk)} at MRP</p>
                    )}
                    <details>
                      <summary className="cursor-pointer">Record a manual observation</summary>
                      {form(
                        { kind: "observe", monitorId: a.id },
                        "Save observation",
                        <>
                          <select
                            name="status"
                            aria-label="Stock status"
                            className="border p-2 rounded-lg"
                          >
                            <option value="OOS">Out of stock</option>
                            <option value="LOW_STOCK">Low stock</option>
                            <option value="IN_STOCK">In stock</option>
                          </select>
                          {field("qty", "Units on hand", "number", 0)}
                          {field("eta", "ETA in minutes", "number", 0, 120)}
                        </>,
                      )}
                    </details>
                    <details>
                      <summary className="cursor-pointer">Recent observations</summary>
                      {a.history.map((h) => (
                        <p key={h.id}>
                          {date(h.payload.at)} · {h.payload.status} · {h.payload.qty} units
                        </p>
                      ))}
                    </details>
                  </section>
                ))}
              {jump("/planning", "Plan replenishment")}
            </>
          )}
          {tab === 2 && (
            <>
              <details className={box}>
                <summary className="font-semibold cursor-pointer">Request a purchase</summary>
                {form(
                  { kind: "requisition" },
                  "Request approval",
                  <>
                    {field("supplier", "Supplier")}
                    {field("sku", "SKU")}
                    {field("warehouse", "Warehouse")}
                    {field("qty", "Units", "number", 1)}
                    {field("rate", "Unit cost (INR)", "number", 0.01)}
                    {field("due", "Delivery due", "date", d.today)}
                  </>,
                )}
              </details>
              <h2 className="font-bold">Purchases and counts</h2>
              {d.requests
                .slice()
                .reverse()
                .filter((x) =>
                  match(x.request.sku, x.request.supplier, x.request.warehouse, x.request.evidence),
                )
                .map((x) => {
                  const r = x.request;
                  return (
                    <section key={x.id} className={box}>
                      <b>
                        {r.kind === "count"
                          ? "Count · " +
                            (d.batches.find((b) => b.id === r.lot)?.batch || r.lot) +
                            " · " +
                            r.counted +
                            " free"
                          : r.supplier +
                            " · " +
                            r.sku +
                            " · " +
                            x.received +
                            "/" +
                            r.qty +
                            " received · Due " +
                            r.due +
                            (r.rate ? " · INR " + r.rate + " each" : "")}{" "}
                        · {r.warehouse}
                      </b>
                      <p>
                        {r.evidence} ·{" "}
                        {x.decision === "approve"
                          ? "Approved"
                          : x.decision
                            ? "Rejected"
                            : "Awaiting independent review"}
                      </p>
                      {!x.decision && d.finance && x.author !== d.user && (
                        <>
                          {form({ kind: "approve", id: x.id }, "Approve")}
                          {form({ kind: "reject", id: x.id }, "Reject")}
                        </>
                      )}
                      {x.decision === "approve" &&
                        x.remaining > 0 &&
                        form(
                          { kind: "receive", id: x.id },
                          "Receive lot",
                          <>
                            {field("batch", "New lot")}
                            {field("qty", "Accepted units", "number", 1, x.remaining)}
                            {field("manufactured", "Manufactured", "date", undefined, d.today)}
                            {field("expiry", "Expires", "date", d.today)}
                          </>,
                        )}
                    </section>
                  );
                })}
              <h2 className="font-bold">
                Stock by lot　{jump("/supply", "Transfers and quality checks")}
              </h2>
              {!d.batches.length && empty}
              {d.batches.flatMap((b) =>
                b.bins
                  .filter((y) => match(y.warehouse, b.sku, b.batch))
                  .map((y) => (
                    <details className={box} key={JSON.stringify([y.lot, y.warehouse])}>
                      <summary className="cursor-pointer">
                        <b>
                          {y.warehouse} · {b.sku} · {b.batch}
                        </b>{" "}
                        · {y.free} free · {y.held} held · {y.quarantine} quarantined · {y.damaged}{" "}
                        damaged
                      </summary>
                      <p>
                        Expiry {b.expiry} · {b.action}
                      </p>
                      {form(
                        { kind: "count", lot: y.lot, warehouse: y.warehouse },
                        "Submit count",
                        field("counted", "Free units counted", "number", 0),
                      )}
                    </details>
                  )),
              )}
            </>
          )}
          {tab === 3 && d.finance && (
            <>
              {upload(
                "reference",
                "Compare independent figures with active claims",
                d.referenceHeader,
              )}
              {d.verified
                .slice()
                .reverse()
                .map((v) => (
                  <section className={box} key={v.id}>
                    <b>
                      {v.evidence} · {v.results.length} checked
                    </b>
                    <p>
                      {v.by} · {date(v.at)}
                    </p>
                    {v.results.map((r) => (
                      <p key={r.id}>
                        {r.id} ·{" "}
                        {r.differences
                          .map((a) => a.field + " Δ " + money(a.deltaPaisa))
                          .join(" · ") || "Matched"}
                      </p>
                    ))}
                    {v.review ? (
                      <p>
                        {v.review.approved ? "Approved" : "Returned"} by {v.reviewer} ·{" "}
                        {v.review.evidence}
                      </p>
                    ) : v.own ? (
                      <p>Awaiting another finance reviewer</p>
                    ) : (
                      <>
                        {v.results.every((r) => !r.differences.length) &&
                          form({ kind: "review", id: v.id, approved: true }, "Approve comparison")}
                        {form(
                          { kind: "review", id: v.id, approved: false },
                          "Return for correction",
                        )}
                      </>
                    )}
                  </section>
                ))}
              <h2 className="font-semibold">Active claims</h2>
              {!d.claims.length && empty}
              {d.claims
                .filter((c) => match(c.platform, c.po, c.sku, c.id))
                .map((c) => (
                  <section className={box} key={c.id}>
                    <b>
                      {c.platform} · {c.po} · {c.sku}
                    </b>
                    <p className="font-mono break-all">{c.id}</p>
                    <p>
                      {c.short > 0 && c.short + " units short · "}Expected ₹{c.expected} · Actual ₹
                      {c.actual} · Payment gap ₹{c.gap}
                    </p>
                    <p>
                      Claim {money(c.amountPaisa)} · Recovered {money(c.recoveredPaisa)} · Written
                      off {money(c.writtenOffPaisa)} · Open {money(c.outstandingPaisa)}
                    </p>
                    <p className={muted}>{c.note}</p>
                  </section>
                ))}
            </>
          )}
          {tab === 4 && (
            <>
              <section className={box}>
                {d.finance && (
                  <details>
                    <summary className="font-semibold cursor-pointer">
                      Google Sheets · Purchase orders
                    </summary>
                    <p>
                      Use an Orders tab with these seven columns and up to 500 rows. Keep order
                      numbers and SKUs as plain text. Matching lines are skipped. Changed terms
                      require review.
                    </p>
                    <code className="break-all">{d.orderHeader}</code>
                    {d.sheet ? (
                      form({ kind: "sheet" }, "Import new lines")
                    ) : (
                      <p>Workspace grant unavailable. Export as CSV and import in Orders.</p>
                    )}
                  </details>
                )}
                {jump("/imports", "Import files")}　
                {d.finance && jump("/settings?tab=connectors", "Configure feeds and retry")}
              </section>
              {!d.connections.length && <p className="deskEmpty">No connections configured</p>}
              {d.connections.map((x, i) => (
                <section className={box} key={i}>
                  <b>
                    {x.provider} · {x.label}
                  </b>
                  <p>
                    {x.status} · {x.locked ? "Running" : x.attention ? "Review required" : "Idle"} ·{" "}
                    {x.failures || 0} failures
                  </p>
                  <p>
                    Last {date(x.last)} · Next {date(x.next)}
                  </p>
                  {x.retryFrom && <p>Pending since {date(x.retryFrom)}</p>}
                  {x.canPull && !x.locked && (
                    <details>
                      <summary className="cursor-pointer">Retry or backfill</summary>
                      <p>Runs the configured connection and includes outstanding windows.</p>
                      {form(
                        { kind: "sync", id: x.id },
                        x.verify ? "Verify receipts" : "Import from provider",
                        field("days", "Days to check", "number", 1, 365),
                      )}
                    </details>
                  )}
                </section>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
