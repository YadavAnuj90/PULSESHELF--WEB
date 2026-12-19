"use client";
import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
type Line = {
  key: string;
  id: string;
  po: string;
  sku: string;
  platform: string;
  state: string;
  qty: number;
  remaining: number;
  accepted: number;
  fill: number;
  otif: boolean | null;
  minimum: number | null;
  due?: string;
  warnings: string[];
  versions: { id: string; qty: number; created: string }[];
  grns: { id: string; invoicedQty: number; grnAcceptedQty: number; grnDate: string }[];
  financial?: { invoiceOpen: number; posted: boolean; net: number; cash: number; open: number; status: string };
};
type Picked = {
  lot: string;
  batch: string;
  warehouse: string;
  qty: number;
  expiry: string;
  minimum: number;
  remaining: number;
};
type Ship = {
  asn: string;
  key: string;
  state: string;
  dispatch: string;
  appointment: string;
  delivery?: string;
  qty: number;
  picks: Picked[];
  po: { poNumber: string; internalSku: string; platform: string };
  grn?: { grnAcceptedQty: number; grnRejectedQty: number };
};
type Bin = { warehouse: string; held: number; free: number; damaged: number; quarantine: number };
type Batch = {
  pending: string[];
  eligible: boolean;
  id: string;
  batch: string;
  sku: string;
  bins: Bin[];
  expiry: string;
  days: number;
  atRisk: number | null;
  loss: number | null;
  recall?: string;
  trace: string[];
  action: string;
  profit: number | null;
  net: number | null;
  units: number;
};
type Plan = {
  sku: string;
  plan?: {
    supplier: string;
    lead: number;
    season: number;
    festival: number;
    promotion: number;
    until: string;
  };
  history: [string, number][];
  available: number;
  rate: number | null;
  safety: number;
  reorder: number;
  suggested: number;
  excess: number;
  short: number;
  lost: number | null;
};
type Data = {
  asOf: string;
  revision: string;
  finance: boolean;
  lines: Line[];
  shipments: Ship[];
  batches: Batch[];
  forecasts: Plan[];
  otif: number | null;
  events: {
    sequence: number;
    actor: string;
    createdAt: string;
    payload: { key?: string; input: { kind: string; evidence: string } };
  }[];
};
type Task = { kind: string; line?: Line; ship?: Ship; batch?: Batch; bin?: Bin; plan?: Plan };
const btn =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white disabled:opacity-40",
  card = "card-corp min-w-0 space-y-4 p-4",
  input = "min-w-0 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900";
const names: Record<string, string> = {
  accept: "Accept PO",
  reject: "Reject PO",
  withdraw:"Cancel PO",
  revise: "Revise",
  reserve: "Reserve FEFO",
  pick: "Confirm pick", pack:"Confirm packing",
  approve: "Approve QC",
  inspect: "Inspect",
  dispatch: "Dispatch",
  deliver: "Record POD",
  receive: "Link GRN",
  cancel: "Cancel reservation",
  increase: "Add stock",
  decrease: "Adjust down",
  transfer: "Transfer",
  damage: "Mark damage",
  rtv: "Return to vendor",
  disposition: "Record disposition",
  recall: "Recall batch",
  closeRecall: "Close recall",
  plan: "Supplier plan",
  demand: "Daily demand",
};
const money = (v?: number | null) =>
  v == null ? "—" : (v / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
function table(headers: string, rows: ReactNode[][]) {
  return rows.length ? (
    <div className="max-h-[34rem] overflow-auto">
      <table className="w-full whitespace-nowrap text-left tabular-nums">
        <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
          <tr>
            {headers.split("|").map((h) => (
              <th key={h} className="p-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-slate-100 align-top hover:bg-slate-50">
              {row.map((v, j) => (
                <td key={j} className="p-2">
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="deskEmpty">No matching records</p>
  );
}
function download(name: string, v: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(v, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function details(v: unknown, label = "Details") {
  return (
    <details>
      <summary className="cursor-pointer text-emerald-800">{label}</summary>
      <pre className="max-w-md whitespace-pre-wrap break-words text-xs">
        {JSON.stringify(v, null, 2)}
      </pre>
    </details>
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Supply desk"
      subtitle="Track purchase orders, stock and dispatch evidence through settlement."
      actions={
        <>
          {me && ["founder","ca"].includes(me.rbac?.effectiveRole ?? me.user.role) && <Link href="/revenue?view=Dispatch" className={btn}>Check order terms</Link>}
          <Link href="/planning" className={btn}>Inventory planning</Link>
          <Link href="/imports" className={btn}>
            Import orders
          </Link>
          <Link href="/stockouts?tab=batches" className={btn}>
            Batch registry
          </Link>
        </>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [d, set] = useState<Data>(),
    [tab, select] = useState("Orders"),
    [q, query] = useState(""),
    [task, edit] = useState<Task>(),
    [tick, tock] = useState(0),
    [err, error] = useState(""),
    [notice, notify] = useState(""),
    [busy, working] = useState(false);
  useEffect(() => {
    let live = true;
    if(!tick) query(new URLSearchParams(window.location.search).get("order")||"");
    apiFetch<Data>("/api/supply")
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
    set(undefined);
    edit(undefined);
    error("");
    tock((n) => n + 1);
  }
  async function submit(action: unknown) {
    working(true);
    error("");
    notify("");
    try {
      const result = await apiFetch<{ asn?: string }>("/api/supply", {
        method: "POST",
        body: JSON.stringify({ revision: d?.revision, action }),
      });
      notify("Recorded in supply journal" + (result.asn ? " · " + result.asn : ""));
      if (result.asn) {
        select("Dispatch");
        query(result.asn);
      }
      reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }
  function start(t: Task) {
    edit(t);
    notify("");
    error("");
    requestAnimationFrame(() =>
      document.getElementById("supply-action")?.scrollIntoView({ block: "center" }),
    );
  }
  function move(t: string, search = "") {
    select(t);
    query(search);
    edit(undefined);
    notify("");
    error("");
  }
  const actions = (kinds: string[], p: Omit<Task, "kind">) => (
    <div className="flex max-w-sm flex-wrap gap-1">
      {kinds.map((k) => (
        <button disabled={busy} key={k} className={btn} onClick={() => start({ ...p, kind: k })}>
          {names[k]}
        </button>
      ))}
    </div>
  );
  const match = (x: unknown) => JSON.stringify(x).toLowerCase().includes(q.toLowerCase().trim());
  const lines = d?.lines.filter(match) ?? [];
  return (
    <div className="min-w-0 space-y-4 text-sm text-slate-800">
      <div className="viewRail">
        {["Orders", "Dispatch", "Inventory", "Shelf life", "Demand", "Journal"].map((t) => (
          <button
            key={t}
            aria-pressed={t === tab} className={t === tab ? primary : btn}
            disabled={busy}
            onClick={() => move(t)}
          >
            {t}
          </button>
        ))}
        <button className={btn} disabled={busy} onClick={reload}>
          Reload
        </button>
        {d && (
          <button className={btn} onClick={() => download("supply-" + d.asOf, d)}>
            Export JSON
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="break-all rounded-lg bg-emerald-50 p-3">
          {notice}
        </p>
      )}
      {err && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {err}
        </p>
      )}
      {!d ? (
        !err && "Loading supply journal…"
      ) : (
        <>
          {task && (
            <Editor
              key={JSON.stringify(task)}
              t={task}
              d={d}
              busy={busy}
              save={submit}
              close={() => {
                edit(undefined);
                error("");
              }}
            />
          )}
          <div className="deskMetrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["PO lines", d.lines.length],
              ["At risk", d.lines.filter((x) => x.warnings.length).length],
              ["OTIF", d.otif == null ? "—" : d.otif + "%"],
              ["Reserved units", d.batches.flatMap((x) => x.bins).reduce((s, b) => s + b.held, 0)],
            ].map(([label, n]) => (
              <div key={label} className={card}>
                <p className="text-slate-500">{label}</p>
                <strong className="text-xl">{n}</strong>
              </div>
            ))}
          </div>
          <input
            type="search"
            className={input}
            aria-label="Filter supply records"
            placeholder="Filter by PO, SKU, warehouse or reference"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          {tab === "Orders" && (
            <>
              <section className={card}>
                <h2 className="font-semibold">Purchase order lines</h2>
                {!d.lines.length && (
                  <p>
                    Import a PO in Imports &amp; Vault. Register stock in Batch registry before
                    reserving.
                  </p>
                )}
                {table(
                  "PO / SKU|Marketplace|Stage|Accepted / ordered|Free to reserve on PO|Due|Fill|OTIF|Risk|Actions",
                  lines.map((x) => [
                    <button
                      key={x.key}
                      className="text-emerald-800 underline"
                      onClick={() => move("Journal", x.id)}
                    >
                      {x.po} / {x.sku}
                    </button>,
                    x.platform,
                    x.state,
                    x.accepted + " / " + x.qty,
                    x.remaining,
                    x.due,
                    x.fill + "%",
                    x.otif == null ? "Pending" : x.otif ? "Met" : "Missed",
                    <div key={x.id} className="max-w-52 whitespace-normal text-amber-800">
                      {x.warnings.join(" · ")}
                    </div>,
                    actions(
                      x.state === "Received"
                        ? ["accept", "reject"]
                        : x.state === "Rejected"||x.state==="Cancelled"
                          ? ["revise"]
                          : [...(x.remaining ? ["reserve"] : []), "revise",...(x.state==="Accepted"?["withdraw"]:[])],
                      { line: x },
                    ),
                  ]),
                )}
              </section>
              {d.finance && (
                <section className={card}>
                  <h2 className="font-semibold">Reconciliation trail</h2>
                  {table(
                    "PO / SKU|Platform|Status|Invoice balance|Net payout|Linked cash|Open discrepancies|Source IDs",
                    lines.map((x) => [
                      x.po + " / " + x.sku,
                      x.platform,
                      x.financial?.status,
                      x.financial?.posted || x.financial?.invoiceOpen
                        ? money(x.financial.invoiceOpen)
                        : "Awaiting invoice",
                      money(x.financial?.net),
                      money(x.financial?.cash),
                      money(x.financial?.open),
                      details(x.financial),
                    ]),
                  )}
                </section>
              )}
            </>
          )}
          {tab === "Dispatch" && (
            <section className={card}>
              <h2 className="font-semibold">Shipments and advance shipping notices</h2>
              <p>
                Inspect every picked lot. A second team member approves QC before dispatch. Import
                the GRN after delivery.
              </p>
              {table(
                "PO / SKU|Stage|Dispatch|Appointment|Units|Lots|Actions|Evidence",
                d.shipments.filter(match).map((s) => [
                  s.po.platform + " · " + s.po.poNumber + " / " + s.po.internalSku,
                  s.state,
                  s.dispatch,
                  s.appointment,
                  s.qty,
                  details(s.picks, s.picks.map((x) => x.batch).join(", ")),
                  actions(
                    (
                      {
                        Reserved: ["pick","inspect", "cancel"],
                        Picked: ["pack","cancel"],
                        Packed:["inspect","cancel"],
                        Inspected: ["approve", "inspect", "cancel"],
                        Approved: ["dispatch", "cancel"],
                        Dispatched: ["deliver"],
                        Delivered: ["receive"],
                      } as Record<string, string[]>
                    )[s.state] ?? [],
                    { ship: s },
                  ),
                  <div key={s.asn} className="space-x-2">
                    {["Approved", "Dispatched", "Delivered", "Received"].includes(s.state) && (
                      <button
                        className={btn}
                        onClick={() =>
                          download(s.asn, {
                            asn: s.asn,
                            marketplace: s.po.platform,
                            po: s.po.poNumber,
                            sku: s.po.internalSku,
                            units: s.qty,
                            picks: s.picks.map((p) => ({
                              lot: p.lot,
                              batch: p.batch,
                              expiry: p.expiry,
                              qty: p.qty,
                              warehouse: p.warehouse,
                            })),
                            dispatch: s.dispatch,
                            appointment: s.appointment,
                          })
                        }
                      >
                        ASN JSON
                      </button>
                    )}
                    <button className={btn} onClick={() => move("Journal", s.asn)}>
                      Trace
                    </button>
                    {details(s, "Shipment")}
                  </div>,
                ]),
              )}
            </section>
          )}
          {tab === "Inventory" && (
            <section className={card}>
              <h2 className="font-semibold">Warehouse balances</h2>
              <p>
                Free stock excludes reservations, damage and quarantine. ATP also excludes expired
                and future stock. Marketplace gates apply on reservation.
              </p>
              {table(
                "SKU / batch|Warehouse|Free|ATP|Reserved|Damaged|Quarantine|Movements",
                d.batches.flatMap((batch) =>
                  batch.bins
                    .filter((bin) => match({ ...batch, bins: [bin] }))
                    .map((bin) => [
                      batch.sku + " / " + batch.batch,
                      bin.warehouse,
                      bin.free,
                      batch.days > 0 && batch.eligible ? bin.free : 0,
                      bin.held,
                      bin.damaged,
                      bin.quarantine,
                      actions(
                        batch.recall
                          ? ["rtv"]
                          : ["transfer", "increase", "decrease", "damage", "rtv"],
                        { batch, bin },
                      ),
                    ]),
                ),
              )}
            </section>
          )}
          {tab === "Shelf life" && (
            <section className={card}>
              <h2 className="font-semibold">Expiry and batch traceability</h2>
              <p>
                Loss estimates apply recent demand to free stock in expiry order. Batch contribution
                uses matched net payouts less the unit cost captured at reservation. It excludes
                overhead.
              </p>
              {table(
                "SKU / batch|Expiry|Days|Units at risk|Estimated loss|Action|Shipment trace|Matched units|Net payout|Contribution|Recall",
                d.batches.filter(match).map((b) => [
                  b.sku + " / " + b.batch,
                  b.expiry,
                  b.days,
                  b.atRisk,
                  money(b.loss),
                  b.action,
                  <div key={b.id}>
                    {b.trace.map((a) => (
                      <button
                        key={a}
                        className={btn + " block"}
                        onClick={() => move("Dispatch", a)}
                      >
                        {a.slice(0, 12)}
                      </button>
                    ))}
                  </div>,
                  b.units,
                  money(b.net),
                  money(b.profit),
                  b.recall === "Closed"
                    ? "Closed"
                    : b.pending.length
                      ? actions(["disposition"], { batch: b })
                      : b.recall && !d.finance
                        ? "Open"
                        : actions([b.recall ? "closeRecall" : "recall"], { batch: b }),
                ]),
              )}
            </section>
          )}
          {tab === "Demand" && (
            <section className={card}>
              <h2 className="font-semibold">Demand history and baseline estimates</h2>
              <p>
                28 calendar days of imported PO demand. Daily entries replace the estimate for that
                day. Missing days count as zero. Lost sales use MRP and an estimated lead-time
                shortage. This baseline assumes today’s multipliers stay constant. For dated uplifts,
                expiry, minimum orders and carton rounding, use{" "}
                <Link href="/planning" className="font-semibold text-teal-800 underline">Inventory planning</Link>.
              </p>
              {table(
                "SKU|Daily rate|ATP|Safety|Reorder point|Suggested|Excess|Short|Sales at risk|History|Actions",
                d.forecasts
                  .filter(match)
                  .map((p) => [
                    p.sku,
                    p.rate?.toFixed(2),
                    p.available,
                    p.safety,
                    p.reorder,
                    p.suggested,
                    p.excess,
                    p.short,
                    money(p.lost),
                    details({ plan: p.plan, daily: p.history }),
                    actions(["plan", "demand"], { plan: p }),
                  ]),
              )}
            </section>
          )}
          {tab === "Journal" && (
            <section className={card}>
              <h2 className="font-semibold">Supply journal</h2>
              {table(
                "Sequence|Time|Actor|Activity|Evidence|Record",
                d.events
                  .filter(match)
                  .reverse()
                  .map((e) => [
                    e.sequence,
                    e.createdAt,
                    e.actor,
                    names[e.payload.input.kind],
                    e.payload.input.evidence,
                    details(e.payload),
                  ]),
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Editor({
  t,
  d,
  busy,
  save,
  close,
}: {
  t: Task;
  d: Data;
  busy: boolean;
  save: (v: unknown) => void;
  close: () => void;
}) {
  const { kind: k, line: x, ship: s, batch: b, bin, plan: p } = t;
  const versions = x?.versions ?? [],
    grns = d.lines.find((l) => l.key === s?.key)?.grns ?? [];
  const field = (
    label: string,
    name: string,
    type = "text",
    value: string | number = "",
    min = 1,
    step = 1,
  ) => (
    <label className="grid gap-1 text-xs font-medium text-slate-600">
      {label}
      <input
        name={name}
        type={type}
        required
        className={input}
        min={type === "number" ? min : undefined}
        step={type === "number" ? step : undefined}
        defaultValue={value}
        maxLength={180}
      />
    </label>
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const a: Record<string, unknown> = { kind: k, evidence: f.get("evidence") };
    if (s) a.asn = s.asn;
    if (b) a.lot = b.id;
    if (bin) a.warehouse = bin.warehouse;
    if (p) a.sku = p.sku;
    if (x) a.po = x.id;
    for (const key of [
      "po",
      "due",
      "dispatch",
      "appointment",
      "grn",
      "to",
      "source",
      "warehouse",
      "date",
      "supplier",
      "shipment",
      "until",
    ])
      if (f.has(key)) a[key] = f.get(key);
    for (const key of ["qty", "lead", "season", "festival", "promotion"])
      if (f.has(key)) a[key] = Number(f.get(key));
    if (s && k === "inspect")
      a.scans = s.picks.map((v, i) => ({
        lot: v.lot,
        batch: f.get("batch" + i),
        ean: f.get("ean" + i),
        mrp: f.get("mrp" + i),
        label: f.has("label" + i),
      }));
    if (s && k === "receive") a.accepted = s.picks.map((v, i) => Number(f.get("accepted" + i)));
    save(a);
  }
  return (
    <form id="supply-action" className={card + " border-emerald-300"} onSubmit={submit}>
      <fieldset className="min-w-0 space-y-3" disabled={busy}>
        <h2 className="break-all font-semibold">
          {names[k]} ·{" "}
          {x
            ? x.platform + " " + x.po + " / " + x.sku
            : s
              ? s.asn
              : b
                ? b.batch + " " + (bin?.warehouse ?? "")
                : p?.sku}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {x && k !== "reserve" && (
            <label>
              Imported version
              <select name="po" required className={input} defaultValue={x.id}>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.created.slice(0, 10)} · {v.qty} units · {v.id}
                  </option>
                ))}
              </select>
            </label>
          )}
          {k === "disposition" && (
            <label>
              Affected shipment
              <select name="shipment" className={input} required>
                {b?.pending.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
          )}
          {["accept", "revise"].includes(k) &&
            field("Delivery deadline", "due", "date", x?.due ?? d.asOf)}
          {k === "reserve" && (
            <>
              <label>
                Warehouse
                <select name="warehouse" required className={input}>
                  <option value="">Select available stock</option>
                  {[
                    ...new Set(
                      d.batches
                        .filter((b) => b.sku === x?.sku.toUpperCase() && b.eligible && b.days > 0)
                        .flatMap((b) =>
                          b.bins.filter((bin) => bin.free).map((bin) => bin.warehouse),
                        ),
                    ),
                  ].map((wh) => (
                    <option key={wh}>{wh}</option>
                  ))}
                </select>
              </label>
              {field("Dispatch date", "dispatch", "date", d.asOf)}
              {field("Delivery appointment", "appointment", "date", x?.due ?? d.asOf)}
            </>
          )}
          {(bin || k === "reserve") && field("Units", "qty", "number", x?.remaining ?? 1)}
          {k === "transfer" && field("Destination warehouse", "to")}
          {k === "rtv" && (
            <label>
              From
              <select className={input} name="source">
                {["free", "damaged", "quarantine"].map((key) => (
                  <option key={key}>{key}</option>
                ))}
              </select>
            </label>
          )}
          {k === "receive" && (
            <>
              <label>
                Imported GRN
                <select className={input} name="grn" required>
                  <option value="">Select matching receipt</option>
                  {grns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.grnDate} · {g.grnAcceptedQty}/{g.invoicedQty} · {g.id}
                    </option>
                  ))}
                </select>
              </label>
              {s?.picks.map((v, i) => (
                <div key={v.lot}>
                  {field("Accepted · " + v.batch, "accepted" + i, "number", v.qty, 0)}
                </div>
              ))}
            </>
          )}
          {k === "demand" && (
            <>
              {field("Demand date", "date", "date", d.asOf)}
              {field("Actual units", "qty", "number", "", 0)}
            </>
          )}
          {k === "plan" && (
            <>
              {field("Supplier", "supplier", "text", p?.plan?.supplier)}
              {field("Lead time in days", "lead", "number", p?.plan?.lead)}
              {field("Multipliers valid through", "until", "date", p?.plan?.until)}
              {(["season", "festival", "promotion"] as const).map((key) => (
                <div key={key}>
                  {field(key + " multiplier", "" + key, "number", p?.plan?.[key] ?? 1, 0.1, 0.01)}
                </div>
              ))}
            </>
          )}
        </div>
        {k === "inspect" &&
          s?.picks.map((v, i) => (
            <div key={v.lot} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
              <p>
                {v.qty} units · {v.warehouse} · expires {v.expiry}
              </p>
              {field("Scanned batch", "batch" + i)}
              {field("EAN-13", "ean" + i)}
              {field("Printed MRP in INR", "mrp" + i)}
              <label>
                <input type="checkbox" name={"label" + i} required /> Label, manufacturing and
                expiry dates checked
              </label>
            </div>
          ))}
        {k === "approve" && details(s, "Review inspection and picked lots")}
        {k === "recall" && (
          <p>
            Recalling blocks this batch in every warehouse. Cancel pending reservations and trace
            dispatched units before closure.
          </p>
        )}
        {field(
          k === "deliver"
            ? "Proof of delivery reference"
            : k === "dispatch"
              ? "Dispatch document reference"
              : "Evidence reference or reason",
          "evidence",
        )}
        <button className={primary}>Confirm {names[k]}</button>{" "}
        <button type="button" className={btn} onClick={close}>
          Back
        </button>
      </fieldset>
    </form>
  );
}
