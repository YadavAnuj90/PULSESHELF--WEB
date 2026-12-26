"use client";
import { useState, useEffect, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
type Metric = Record<string, number | null>;
type Entry = {
  id: string;
  actor: string;
  authorId: string;
  sequence: number;
  createdAt: string;
  payload: { kind: string; target?: string; [k: string]: unknown };
};
type Report = {
  month: string;
  revision: number;
  financeRevision: number;
  total: Metric | null;
  summary: string;
  budget: Metric | null;
  gap: number | null;
  issues: string[];
  digest: string;
  review?: Entry;
  dimensions: string[];
  costs: string[];
  groups: Record<string, (Metric & { label: string })[]>;
  variance: { field: string; impact: number }[];
  trends: {
    month: string;
    total: Metric | null;
    budget: Metric | null;
    gap: number | null;
    reviewed: boolean;
    exceptions: number;
  }[];
  quarters: { groups: Report["groups"]; label: string; months: string[]; total: Metric | null }[];
  rows: {
    dims: Record<string, string>;
    invoice: string;
    sale: string;
    units: number;
    figures: Metric;
    trace: { role: string; amount: number; weight?: number; base?: number; id: string }[];
  }[];
  documents: {
    id: string;
    kind: string;
    date: string;
    platform: string;
    gstin: string;
    invoice?: string;
    ref?: string;
    amount: number;
    mapped: boolean;
  }[];
  history: Entry[];
  evidence: Entry[];
};
const panel = "card-corp min-w-0 space-y-4 p-5",
  btn =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50",
  input = "w-full min-w-0 rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-900";
const labels: Record<string, string> = {
  sku: "SKU",
  platform: "Marketplace",
  store: "Dark store",
  warehouseCost: "Warehouse cost",
  product: "Product cost",
  gross: "Gross margin",
  promotion: "Promotional funding",
  advertising: "Advertising",
  realization: "Net realization",
  contribution: "Net contribution",
  trade: "Trade margin %",
  discount: "Discount %",
  price: "Selling price / unit",
  fulfilment: "Fulfilment / unit",
  fixed: "Fixed expenses",
  breakEvenPrice: "Break-even price",
  breakEvenAcos: "Break-even ACoS",
  cm1: "CM1",
  cm2: "CM2",
  cm3: "CM3",
  amount: "Amount",
  value: "Scope value",
  from: "Effective date",
  evidence: "Evidence reference",
};
const title = (k: string) => labels[k] || k.charAt(0).toUpperCase() + k.slice(1);
const money = (n?: number | null) =>
  n == null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const percent = (n?: number | null) => (n == null ? "—" : n + "%");
const stages = ["revenue", "realization", "gross", "cm1", "cm2", "cm3", "contribution"];
const tabs = [
  "Founder",
  "CFO",
  "Breakdown",
  "Trends",
  "Sources",
  "Costs & plan",
  "Scenarios",
  "Audit",
];
function table(head: string[], rows: ReactNode[][]) {
  return !rows.length ? (
    <p className="deskEmpty">No records for this view</p>
  ) : (
    <div className="max-h-[32rem] overflow-auto">
      <table className="w-full whitespace-nowrap text-left tabular-nums">
        <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
          <tr>
            {head.map((h) => (
              <th key={h} className="p-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100 hover:bg-emerald-50">
              {r.map((v, j) => (
                <td className="p-2" key={j}>
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const now = () => new Date(Date.now() + 19800000).toISOString().slice(0, 7);
function field(key: string, name = key, value = "", type = "text") {
  return (
    <label key={name} className="grid min-w-0 gap-1 text-xs font-medium text-slate-600">
      {title(key)}
      <input
        name={name}
        className={input}
        defaultValue={value}
        required
        type={type}
        min={key === "units" ? 1 : undefined}
        maxLength={120}
      />
    </label>
  );
}
const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Profit intelligence"
      subtitle="From booked sales to contribution, with the costs behind every line."
      actions={
        <Link href="/finance" className={btn}>
          Finance desk
        </Link>
      }
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [month, period] = useState(now),
    [tab, select] = useState("Founder"),
    [tick, tock] = useState(0),
    [d, data] = useState<Report>(),
    [err, error] = useState(""),
    [busy, working] = useState(false),
    [dim, group] = useState("sku"),
    [pick, filter] = useState(""),
    [target, choose] = useState(""),
    [notice, notify] = useState("");
  useEffect(() => {
    let live = true;
    apiFetch<Report>("/api/margins?month=" + month)
      .then((x) => {
        if (live) data(x);
      })
      .catch((e) => {
        if (live) error(e.message);
      });
    return () => {
      live = false;
    };
  }, [month, tick]);
  function reload() {
    data(undefined);
    tock((n) => n + 1);
    error("");
    filter("");
    choose("");
  }
  function change(t: string, id = "") {
    select(t);
    choose(id);
    filter("");
    error("");
    notify("");
  }
  async function save(command: unknown) {
    if (!d) return;
    working(true);
    error("");
    notify("");
    try {
      await apiFetch("/api/margins", {
        method: "POST",
        body: JSON.stringify({ command, revision: d.revision, financeRevision: d.financeRevision }),
      });
      notify("Saved to the cost journal.");
      reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }
  async function replay(id: string) {
    working(true);
    error("");
    try {
      const snapshot = await apiFetch<Report>("/api/margins/reviews/" + id);
      download(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }),
        "reviewed-" + snapshot.month + "-" + snapshot.revision + ".json",
      );
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }
  async function pdf() {
    working(true);
    error("");
    try {
      const token = getStoredToken(),
        res = await fetch("/api/margins/board.pdf?month=" + month, {
          headers: token ? { Authorization: "Bearer " + token } : {},
          credentials: "include",
        });
      if (!res.ok || !res.headers.get("Content-Type")?.includes("pdf"))
        throw Error("Unable to export this report. Reload and check inputs.");
      download(await res.blob(), "management-" + month + ".pdf");
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }
  const t = d?.total,
    groups = d?.groups[dim] ?? [],
    voided = new Set(
      d?.history.filter((e) => e.payload.kind === "void").map((e) => e.payload.target),
    );
  const doc = d?.documents.find((x) => x.id === target);
  const trend = d?.trends.filter((x) => x.month < month).at(-1);
  return (
    <div className="min-w-0 space-y-4 text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className={btn}
          aria-label="Profit month"
          type="month"
          min="2000-01"
          max="2099-12"
          disabled={busy}
          value={month}
          onChange={(e) => {
            if (e.target.value) {
              period(e.target.value);
              reload();
              notify("");
            }
          }}
        />
        <button className={btn} disabled={busy} onClick={reload}>
          Reload
        </button>
        {d && (
          <>
            <span className="mr-auto text-slate-500">
              {d.review ? "Reviewed by " + d.review.actor : "Draft"} · Books {d.financeRevision} ·
              Costs {d.revision}
            </span>
            <button
              className={btn}
              onClick={() =>
                download(
                  new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
                  "profit-" + month + ".json",
                )
              }
            >
              Audit JSON
            </button>
            <button className={primary} disabled={!t || busy} onClick={pdf}>
              Board PDF
            </button>
          </>
        )}
      </div>
      <nav aria-label="Workspace views" className="viewRail">
        {tabs.map((k) => (
          <button
            key={k}
            disabled={busy}
            aria-pressed={tab === k} className={tab === k ? primary : btn}
            onClick={() => change(k)}
          >
            {k}
          </button>
        ))}
      </nav>
      {err && (
        <p className="rounded-lg bg-red-50 p-3 text-red-800" role="alert">
          {err}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3">
          {notice}
        </p>
      )}
      {!d ? (
        !err && "Loading report…"
      ) : (
        <>
          {d.issues.length > 0 && (
            <details
              open
              className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900"
            >
              <summary className="cursor-pointer font-medium">
                Profit withheld · {d.issues.length} unresolved inputs
              </summary>
              {d.issues.map((x) => (
                <p key={x} className="mt-1">
                  {x}
                </p>
              ))}
            </details>
          )}
          {["Founder", "CFO"].includes(tab) && (
            <>
              <section className="ui-surface-1 space-y-4 p-5">
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-brand-text)" }}>
                  Management report · {month}
                </p>
                <h2 className="ui-font-display text-[18px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>{d.summary}</h2>
                <div className={grid}>
                  {[
                    ["Sales ex GST", money(t?.revenue)],
                    ["Net contribution", money(t?.contribution)],
                    ["Contribution margin", percent(t?.marginPct)],
                    ["Against plan", money(d.gap)],
                  ].map(([k, v]) => (
                    <div key={k} className="ui-surface-2 px-3.5 py-2.5">
                      <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>{k}</p>
                      <strong className="ui-font-mono mt-1 block text-[18px] font-semibold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>{v}</strong>
                    </div>
                  ))}
                </div>
              </section>
              {!t ? (
                <section className={panel}>
                  <h2 className="font-semibold">Prepare the month</h2>
                  <p>
                    Post sales and fees in Finance desk. Split each invoice into products under
                    Sources. Add dated unit costs and shared expenses under Costs &amp; plan.
                  </p>
                  <button className={btn} onClick={() => change("Sources")}>
                    Review sources
                  </button>
                </section>
              ) : (
                <>
                  <div className="grid gap-4 xl:grid-cols-2">
                    <section className={panel}>
                      <h2 className="font-semibold">Contribution waterfall</h2>
                      {stages.map((k) => (
                        <div key={k}>
                          <div className="flex justify-between">
                            <span>{title(k)}</span>
                            <strong>{money(t[k])}</strong>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-lg bg-slate-100">
                            <div
                              className={
                                Number(t[k]) < 0 ? "h-full bg-rose-500" : "h-full bg-emerald-600"
                              }
                              style={{
                                width:
                                  (Math.abs(Number(t[k])) * 100) /
                                    Math.max(1, ...stages.map((x) => Math.abs(Number(t[x])))) +
                                  "%",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </section>
                    <section className={panel}>
                      <h2 className="font-semibold">
                        {tab === "Founder"
                          ? "Marketplace contribution"
                          : "Profit drivers against budget"}
                      </h2>
                      {tab === "Founder"
                        ? table(
                            ["Marketplace", "Revenue", "Contribution"],
                            d.groups.platform.map((x) => [
                              x.label,
                              money(x.revenue),
                              money(x.contribution),
                            ]),
                          )
                        : table(
                            ["Driver", "Profit impact"],
                            d.variance.map((x) => [title(x.field), money(x.impact)]),
                          )}
                      <p>
                        Gross margin {percent(t.grossPct)} · Break-even ACoS{" "}
                        {percent(t.breakEvenAcos)}
                      </p>
                      {trend?.total && (
                        <p>
                          Contribution change since {trend.month} ·{" "}
                          {money(Number(t.contribution) - Number(trend.total.contribution))}
                        </p>
                      )}
                    </section>
                  </div>
                  {tab === "CFO" && (
                    <section className={panel}>
                      <h2 className="font-semibold">Monthly accounts</h2>
                      {table(
                        ["Metric", "Actual", "Budget", "Actual less budget"],
                        [...stages, ...d.costs].map((k) => [
                          title(k),
                          money(t[k]),
                          money(d.budget?.[k]),
                          d.budget ? money(Number(t[k]) - Number(d.budget[k])) : "—",
                        ]),
                      )}
                    </section>
                  )}
                </>
              )}
              <p className="text-xs text-slate-500">
                Realization deducts promotion, returns and commission. Gross margin deducts product
                cost. CM1 deducts packaging and freight, CM2 storage and inventory losses, CM3
                advertising. Contribution deducts overhead. Unentered external costs are excluded.
              </p>
            </>
          )}
          {tab === "Breakdown" && (
            <>
              <section className={panel}>
                <div className="flex flex-wrap gap-2">
                  {d.dimensions.map((k) => (
                    <button
                      key={k}
                      className={dim === k ? primary : btn}
                      onClick={() => {
                        group(k);
                        filter("");
                      }}
                    >
                      {title(k)}
                    </button>
                  ))}
                </div>
                {table(
                  [title(dim), ...stages.map(title), "Margin"],
                  groups.map((x) => [
                    <button
                      className="font-semibold text-emerald-800 underline"
                      key={x.label}
                      onClick={() => filter(x.label)}
                    >
                      {x.label}
                    </button>,
                    ...stages.map((k) => money(x[k])),
                    percent(x.marginPct),
                  ]),
                )}
              </section>
              <section className={panel}>
                <h2 className="font-semibold">
                  Line evidence{" "}
                  {pick && (
                    <button className={btn} onClick={() => filter("")}>
                      {pick} ×
                    </button>
                  )}
                </h2>
                {d.rows
                  .filter((x) => !pick || x.dims[dim] === pick)
                  .map((x, i) => (
                    <details key={i} className="border-t py-2">
                      <summary className="cursor-pointer">
                        {x.dims.sku} · {x.dims.platform} / {x.invoice} · {x.units} units ·{" "}
                        {money(x.figures.revenue)}
                      </summary>
                      {table(
                        ["Input", "Attributed", "Weight", "Base", "Source"],
                        x.trace.map((a) => [
                          title(a.role),
                          money(a.amount),
                          a.weight,
                          a.base,
                          <details key={a.id}>
                            <summary className="cursor-pointer">{a.id}</summary>
                            <pre className="max-w-md whitespace-pre-wrap">
                              {JSON.stringify(
                                d.evidence.find((e) => e.id === a.id),
                                null,
                                2,
                              )}
                            </pre>
                          </details>,
                        ]),
                      )}
                    </details>
                  ))}
              </section>
            </>
          )}
          {tab === "Trends" && (
            <>
              <section className={panel}>
                <h2 className="font-semibold">Monthly performance</h2>
                {table(
                  ["Month", "Revenue", "Contribution", "Margin", "Plan", "Gap", "Status"],
                  d.trends.map((x) => [
                    <button
                      key={x.month}
                      className="underline"
                      onClick={() => {
                        period(x.month);
                        reload();
                        change("CFO");
                      }}
                    >
                      {x.month}
                    </button>,
                    money(x.total?.revenue),
                    money(x.total?.contribution),
                    percent(x.total?.marginPct),
                    money(x.budget?.contribution),
                    money(x.gap),
                    x.exceptions ? "Incomplete" : x.reviewed ? "Reviewed" : "Draft",
                  ]),
                )}
              </section>
              <section className={panel}>
                <h2 className="font-semibold">Calendar quarters · recorded months</h2>
                <label>
                  Quarter breakdown
                  <select
                    className={input}
                    value={dim}
                    onChange={(e) => {
                      group(e.target.value);
                      filter("");
                    }}
                  >
                    {d.dimensions.map((k) => (
                      <option key={k} value={k}>
                        {title(k)}
                      </option>
                    ))}
                  </select>
                </label>
                {table(
                  ["Quarter", "Included", "Revenue", "Contribution", "Margin"],
                  d.quarters.map((x) => [
                    <details key={x.label}>
                      <summary className="cursor-pointer">{x.label}</summary>
                      {table(
                        [title(dim), "Revenue", "Contribution", "Margin"],
                        (x.groups[dim] ?? []).map((v) => [
                          v.label,
                          money(v.revenue),
                          money(v.contribution),
                          percent(v.marginPct),
                        ]),
                      )}
                    </details>,
                    x.months.join(", "),
                    money(x.total?.revenue),
                    money(x.total?.contribution),
                    percent(x.total?.marginPct),
                  ]),
                )}
              </section>
            </>
          )}
          {tab === "Sources" && (
            <section className={panel}>
              <h2 className="font-semibold">Finance desk documents · all periods</h2>
              {table(
                ["Date", "Document", "Platform", "GSTIN", "Reference", "Ex GST", "Action"],
                d.documents.map((x) => [
                  x.date,
                  x.kind,
                  x.platform,
                  x.gstin,
                  x.ref,
                  money(x.amount),
                  x.mapped ? (
                    "Mapped"
                  ) : x.kind === "SALE" || x.kind === "FEE" ? (
                    <button
                      className={btn}
                      key={x.id}
                      onClick={() => {
                        period(x.date.slice(0, 7));
                        change("Costs & plan", x.id);
                      }}
                    >
                      {x.kind === "SALE" ? "Split invoice" : "Classify fee"}
                    </button>
                  ) : (
                    "Follows sale"
                  ),
                ]),
              )}
            </section>
          )}
          {tab === "Costs & plan" && (
            <Editor key={target + month + tick} d={d} doc={doc} save={save} busy={busy} />
          )}
          {tab === "Scenarios" && <Model />}
          {tab === "Audit" && (
            <section className={panel}>
              <h2 className="font-semibold">Cost journal · all periods</h2>
              {table(
                ["Version", "Recorded", "Actor", "Input", "Evidence", "Correction"],
                [...d.history].reverse().map((e) => [
                  e.sequence,
                  e.createdAt.slice(0, 10),
                  e.actor,
                  e.payload.kind,
                  <details key={e.id}>
                    <summary className="cursor-pointer">{e.id}</summary>
                    <pre className="max-w-md whitespace-pre-wrap">
                      {JSON.stringify(e.payload, null, 2)}
                    </pre>
                  </details>,
                  e.payload.kind === "review" ? (
                    <button key={e.id} className={btn} disabled={busy} onClick={() => replay(e.id)}>
                      Signed report JSON
                    </button>
                  ) : voided.has(e.id) ? (
                    "Voided"
                  ) : (
                    !["review", "void"].includes(e.payload.kind) && (
                      <button key={e.id} className={btn} onClick={() => choose(e.id)}>
                        Void
                      </button>
                    )
                  ),
                ]),
              )}
              {target && (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save({
                      kind: "void",
                      target,
                      evidence: new FormData(e.currentTarget).get("evidence"),
                    });
                  }}
                >
                  <p>Void {target} and recalculate affected reports</p>
                  {field("evidence")}
                  <button className={primary} disabled={busy}>
                    Confirm void
                  </button>
                </form>
              )}
              {!d.review && t && !target && (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save({
                      kind: "review",
                      month,
                      digest: d.digest,
                      evidence: new FormData(e.currentTarget).get("evidence"),
                    });
                  }}
                >
                  <p>
                    Independent review · verify all sources and confirm no external costs are
                    missing for {month}.
                  </p>
                  {field("evidence")}
                  <button disabled={busy} className={primary}>
                    Sign off month
                  </button>
                </form>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Editor({
  d,
  doc,
  save,
  busy,
}: {
  d: Report;
  doc?: Report["documents"][number];
  save: (v: unknown) => void;
  busy: boolean;
}) {
  const [kind, mode] = useState(doc?.kind === "SALE" ? "split" : doc ? "fee" : "rate"),
    [n, count] = useState(1),
    [scope, setScope] = useState("all");
  const fields = [
    "sku",
    "units",
    "amount",
    "city",
    "warehouse",
    "store",
    "category",
    "brand",
    "campaign",
  ];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    if (kind === "split")
      return save({
        kind,
        sale: doc?.id,
        evidence: v.evidence,
        items: Array.from({ length: n }, (_, i) =>
          Object.fromEntries(fields.map((k) => [k, k === "units" ? Number(v[k + i]) : v[k + i]])),
        ),
      });
    if (kind === "rate") return save({ kind, ...v });
    if (kind === "budget") return save({ kind, ...v, month: d.month });
    save({
      kind,
      ...v,
      scope,
      value: v.value || "",
      ...(kind === "fee" ? { fee: doc?.id } : { month: d.month }),
    });
  }
  return (
    <form className={panel} onSubmit={submit}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {!doc ? (
          <div className="flex flex-wrap gap-2">
            {["rate", "expense", "budget"].map((k, i) => (
              <button
                key={k}
                type="button"
                className={kind === k ? primary : btn}
                onClick={() => mode(k)}
              >
                {["Unit costs", "Shared expense", "Monthly budget"][i]}
              </button>
            ))}
          </div>
        ) : (
          <h2 className="font-semibold">
            {doc.platform} · {doc.ref} · {money(doc.amount)} excluding GST · {doc.date}
          </h2>
        )}
        <p>
          Use INR excluding GST. Reference the underlying invoice, approved cost sheet or budget.
          Void incorrect entries in Audit before replacing them.
        </p>
        <div key={kind} className="space-y-4">
          {kind === "split" && (
            <>
              <p>
                Allocate the entire sale across lines. Use actual quantities and ex-tax line
                amounts. Use “Unassigned” where the source lacks a dimension.
              </p>
              {Array.from({ length: n }, (_, i) => (
                <div className={grid + " rounded-lg bg-slate-50 p-3"} key={i}>
                  {fields.map((k) =>
                    field(
                      k,
                      k + i,
                      k === "amount" && i === 0 && doc ? (doc.amount / 100).toFixed(2) : "",
                      k === "units" ? "number" : "text",
                    ),
                  )}
                </div>
              ))}
              <button
                type="button"
                className={btn}
                disabled={n >= 100}
                onClick={() => count(n + 1)}
              >
                Add line
              </button>{" "}
              <button type="button" className={btn} disabled={n <= 1} onClick={() => count(n - 1)}>
                Remove last
              </button>
            </>
          )}
          {kind === "rate" && (
            <>
              <p>
                Unit costs apply from the effective date until superseded. Add sales and classify
                posted fees in Sources.
              </p>
              <div className={grid}>
                {field("sku")}
                {field("from", "from", d.month + "-01", "date")}
                {field("product")}
                {field("packaging")}
              </div>
            </>
          )}
          {kind === "budget" && (
            <div className={grid}>{["revenue", ...d.costs].map((k) => field(k, k, "0"))}</div>
          )}
          {["expense", "fee"].includes(kind) && (
            <>
              <p>
                {kind === "fee"
                  ? "A fee is restricted to sales on its marketplace and GSTIN."
                  : "Only enter external costs absent from booked fees, credit notes and product rates."}{" "}
                Allocation uses sale lines in {d.month}.
              </p>
              <div className={grid}>
                {kind === "expense" && field("amount")}
                <label>
                  Cost type
                  <select name="category" className={input}>
                    {d.costs.slice(2).map((k) => (
                      <option key={k} value={k}>
                        {title(k)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Allocation basis
                  <select name="basis" className={input}>
                    <option value="revenue">Revenue</option>
                    <option value="units">Units</option>
                    <option value="equal">Equal per line</option>
                  </select>
                </label>
                <label>
                  Scope
                  <select
                    value={scope}
                    className={input}
                    onChange={(e) => setScope(e.target.value)}
                  >
                    {["all", "invoice", ...d.dimensions.slice(0, 8)].map((k) => (
                      <option key={k} value={k}>
                        {title(k)}
                      </option>
                    ))}
                  </select>
                </label>
                {scope === "invoice" ? (
                  <label>
                    Invoice
                    <select className={input} name="value" required>
                      {d.documents
                        .filter((x) => x.kind === "SALE" && x.date.startsWith(d.month))
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.platform} · {x.ref} · {x.gstin}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : (
                  scope !== "all" && field("value")
                )}
              </div>
            </>
          )}
          {kind !== "fee" && field("evidence")}
        </div>
        <button className={primary}>Save {kind}</button>
      </fieldset>
    </form>
  );
}
function Model() {
  const names = ["base", "best", "worst"];
  const keys = [
    "sku",
    "platform",
    "units",
    "price",
    "discount",
    "trade",
    "product",
    "packaging",
    "fulfilment",
    "advertising",
    "fixed",
  ];
  const [result, set] = useState<Record<string, Metric>>(),
    [err, error] = useState(""),
    [busy, working] = useState(false);
  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = new FormData(e.currentTarget);
    const body = Object.fromEntries(
      names.map((n) => [
        n,
        Object.fromEntries(
          keys.map((k) => [k, k === "units" ? Number(v.get(n + k)) : v.get(n + k)]),
        ),
      ]),
    );
    working(true);
    error("");
    try {
      set(
        await apiFetch<Record<string, Metric>>("/api/margins/scenarios", {
          method: "POST",
          body: JSON.stringify(body),
        }),
      );
    } catch (e) {
      error((e as Error).message);
    } finally {
      working(false);
    }
  }
  return (
    <form className={panel} onSubmit={run} onChange={() => set(undefined)}>
      <h2 className="font-semibold">Launch and marketplace expansion</h2>
      <p>
        Compare three assumptions for a new product or market. Product, packaging and fulfilment are
        per unit. Enter total advertising and fixed costs. Trade margin applies after discount. ACoS
        uses sales before discount. Scenarios never post to the ledger.
      </p>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th>Assumption</th>
                {names.map((n) => (
                  <th key={n}>{title(n)} case</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k}>
                  <td className="whitespace-nowrap pr-3">{title(k)}</td>
                  {names.map((n) => (
                    <td key={n} className="min-w-32 p-1">
                      <input
                        aria-label={n + " " + k}
                        name={n + k}
                        type={k === "units" ? "number" : "text"}
                        min={1}
                        className={input}
                        required
                        defaultValue={
                          [
                            "discount",
                            "trade",
                            "packaging",
                            "fixed",
                            "advertising",
                            "fulfilment",
                          ].includes(k)
                            ? "0"
                            : ""
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className={primary}>Compare scenarios</button>
      </fieldset>
      {err && <p role="alert">{err}</p>}
      {result && (
        <>
          {table(
            ["Result", ...names.map(title)],
            [...stages, "breakEvenPrice", "breakEvenAcos"].map((k) => [
              title(k),
              ...names.map((n) =>
                k === "breakEvenAcos" ? percent(result[n][k]) : money(result[n][k]),
              ),
            ]),
          )}
          <p>— indicates that break-even is unavailable within the model limits.</p>
        </>
      )}
    </form>
  );
}
