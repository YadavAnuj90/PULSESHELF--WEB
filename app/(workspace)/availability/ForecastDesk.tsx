"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, ClipboardList, RefreshCw, Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { btn, green, input } from "./Directory";

type Site = { platform: string; sku: string; store: string; pin: string; city: string };
type Projection = Site & {
  locationKey: string;
  model: string;
  confidence: string;
  lastSaleDay: string | null;
  observedDays: number;
  normal: number | null;
  week: number | null;
  month: number | null;
  checkpoints: { hours: number; out: boolean | null }[];
  backtest: {
    days: number;
    dailyRange: number[] | null;
    scored: number;
    coverage: number | null;
    trials: {
      date: string;
      expected: number;
      actual: number;
      weekday: boolean;
      samples: number;
      spread: number | null;
      hit: boolean | null;
      error: number;
    }[];
    mae: number | null;
    wape: number | null;
    last: { date: string; expected: number; actual: number } | null;
  };
  uncertainty: { week: number[]; month: number[]; safetyUnits: number } | null;
  empty: number | null;
  cover: number | null;
  orderBy: number | null;
  lead: number;
  horizon: number;
  target: number | null;
  need: number | null;
  inbound: number;
  cap: number | null;
  recommend: number | null;
  qty: number | null;
  status: string;
  reason: string;
  alert?: string;
  taskUnits: number;
  risk: number | null;
  observed: string | null;
  dailyPlan: {
    date: string;
    units: number | null;
    weekend: boolean;
    season: number;
    promo: number;
  }[];
};
type Task = Site & {
  id: string;
  status: string;
  kind: string;
  owner: string;
  units: number;
  due: string;
  level: number;
  opened: string;
  verified: string | null;
  closed: string | null;
  overdue: boolean;
  cycles: number;
};
type Result = {
  now: number;
  finance: boolean;
  rows: Projection[];
  tasks: Task[];
  template: string;
  revision: number;
  interval: number;
  channels: string[];
  lastImport: { at: string; count: number; evidence: string } | null;
  scheduled: (Site & { date: string; season: number; promo: number })[];
};
const endpoint = "/api/operations/stockout-alerts";
const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";
const stamp = (n: number | string | null) =>
  n === null
    ? "—"
    : new Date(n).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      });
const label = (s: string) => s.replaceAll("_", " ").toLowerCase();
const name = (p: string) => (p === "Minutes" ? "Flipkart Minutes" : p);
const site = (r: Site) => [name(r.platform), r.city, r.store, r.pin].filter(Boolean).join(" · ");
const amount = (n: number) => "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const hours = (h: number) =>
  h < 1
    ? Math.ceil(h * 60) + " min"
    : h < 48
      ? +h.toFixed(1) + "h"
      : +(h / 24).toFixed(1) + " days";
const matches = (r: Site, market: string, q: string) =>
  (!market || r.platform === market) &&
  [r.sku, r.store, r.pin, r.city].join(" ").toLowerCase().includes(q.trim().toLowerCase());
type Submit = (path: string, b: object, message: string) => Promise<void>;

export default function ForecastDesk({
  actions,
  openTasks,
}: {
  actions: boolean;
  openTasks: () => void;
}) {
  const { me } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const [data, set] = useState<Result>(),
    [busy, work] = useState(false),
    [error, fail] = useState(""),
    [notice, note] = useState("");
  const [query, search] = useState(""),
    [market, choose] = useState(""),
    [filter, show] = useState("All"),
    [limit, more] = useState(40);
  const seq = useRef(0);
  const load = useCallback(async () => {
    const n = ++seq.current;
    try {
      const d = await apiFetch<Result>(endpoint + "/forecast", { cache: "no-store" });
      if (seq.current === n) {
        set(d);
        fail("");
      }
    } catch (e) {
      if (seq.current === n) fail(e instanceof Error ? e.message : "Unable to load forecasts.");
    }
  }, []);
  useEffect(() => {
    void load();
    return () => {
      seq.current++;
    };
  }, [load]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !busy) void load();
    }, 60000);
    return () => {
      clearInterval(timer);
    };
  }, [load, busy]);
  const submit: Submit = async (path, body, msg) => {
    if (busy) return;
    work(true);
    fail("");
    note("");
    setActionError("");
    try {
      const r = await apiFetch<{ message?: string }>(endpoint + path, {
        method: "POST",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000),
      });
      note(r.message ?? msg);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Action failed. Check the latest status.");
    } finally {
      await load();
      work(false);
    }
  };
  const disabled = busy || me?.billing?.writable === false || !!error;
  const all = (data?.rows ?? []).filter((r) => matches(r, market, query));
  const tasks = (data?.tasks ?? []).filter((r) => matches(r, market, query));
  const closed = tasks.filter((t) => t.closed && t.verified);
  const elapsed = closed.reduce(
    (n, t) => n + Math.max(0, Date.parse(t.verified!) - Date.parse(t.opened)),
    0,
  );
  const active = tasks.filter((t) => !t.closed);
  const risks = all.filter((r) => r.checkpoints.some((c) => c.hours === 72 && c.out === true));
  const taskList = tasks.filter(
    (t) =>
      filter === "All" ||
      (filter === "Open" ? !t.closed : filter === "Overdue" ? t.overdue : !!t.verified),
  );
  const rows = filter.startsWith("Within ")
    ? all.filter((r) =>
        r.checkpoints.some((c) => "Within " + c.hours + "h" === filter && c.out === true),
      )
    : filter === "Missing inputs"
      ? all.filter((r) => r.qty === null || r.normal === null)
      : filter === "High demand, low cover"
        ? risks.filter((r) => r.week !== null && r.week > 0).sort((a, b) => b.week! - a.week!)
        : all;
  const summary = actions
    ? [
        [active.length, "Open tasks"],
        [active.filter((t) => t.overdue).length, "Past deadline"],
        [closed.length, "Verified recoveries"],
        [closed.length ? hours(elapsed / closed.length / 3600000) : "—", "Mean time to restock"],
      ]
    : [
        [all.length, "Locations × SKUs"],
        [risks.length, "Out or due within 72h"],
        [all.filter((r) => r.qty === null || r.normal === null).length, "Missing inputs"],
        [all.reduce((n, r) => n + r.taskUnits, 0), "Suggested task units"],
      ];
  return (
    <div className="space-y-4 text-sm">
      {actionError && (
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
          {actionError}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
          {error}{" "}
          <button onClick={load} className="underline">
            Retry
          </button>
        </p>
      )}
      {!data && !error && <p role="status">Checking stock and demand…</p>}
      {data && (
        <>
          <section className="ui-surface-1 overflow-hidden">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              <h2
                className="flex items-center gap-2 text-[14px] font-semibold"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {actions ? (
                  <ClipboardList size={16} style={{ color: "var(--ui-brand-text)" }} />
                ) : (
                  <CalendarDays size={16} style={{ color: "var(--ui-brand-text)" }} />
                )}
                {actions ? "Replenishment tasks" : "Stockout forecast"}
              </h2>
              <button
                type="button"
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "32px" }}
                onClick={load}
                disabled={busy}
                aria-label="Refresh projection"
              >
                <RefreshCw size={13} className="mr-1 inline" />
                {stamp(data.now)} IST ·{" "}
                {data.interval ? "Checks every " + data.interval + " min" : "Manual checks"}
              </button>
            </div>
            <div
              className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x md:grid-cols-4"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              {summary.map(([v, l]) => (
                <div
                  key={String(l)}
                  className="px-5 py-4"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    {l}
                  </p>
                  <p
                    className="ui-font-mono mt-1.5 text-[22px] font-semibold tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={input + " flex-auto"}
              placeholder="Search SKU, store, city or PIN"
              aria-label="Search locations"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              className={input}
              aria-label="Forecast marketplace"
              value={market}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All marketplaces</option>
              {[...new Set([...data.rows, ...data.tasks].map((r) => r.platform))].map((p) => (
                <option key={p} value={p}>
                  {name(p)}
                </option>
              ))}
            </select>
            <select
              className={input}
              aria-label="Show results"
              value={filter}
              onChange={(e) => show(e.target.value)}
            >
              {(actions
                ? ["All", "Open", "Overdue", "Verified"]
                : [
                    "All",
                    "Within 6h",
                    "Within 12h",
                    "Within 24h",
                    "Within 48h",
                    "Within 72h",
                    "High demand, low cover",
                    "Missing inputs",
                  ]
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {actions ? (
              <button
                disabled={disabled}
                className={green}
                onClick={() =>
                  submit(
                    "/evaluate",
                    { dispatch: false },
                    "All workspace tasks checked. No external messages sent.",
                  )
                }
              >
                <RefreshCw className="mr-2 inline" size={14} />
                Check all tasks
              </button>
            ) : (
              <button className={green} onClick={openTasks}>
                Manage tasks →
              </button>
            )}
          </div>
          {!actions && (
            <section className={card}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Projected stockouts</h3>
                <button
                  className={btn}
                  onClick={() => triggerCsvDownload("demand-validation.csv", validationCsv(rows))}
                >
                  Export evaluation CSV
                </button>
                <button
                  className={btn}
                  disabled={!rows.some((r) => r.backtest.trials.length)}
                  onClick={() =>
                    triggerCsvDownload("forecast-history.csv", validationCsv(rows, true))
                  }
                >
                  Export daily predictions
                </button>
              </div>
              <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[6, 12, 24, 48, 72].map((h) => {
                  const evidence = all.flatMap((r) =>
                    r.checkpoints.filter((c) => c.hours === h && c.out !== null),
                  );
                  return (
                    <button
                      key={h}
                      aria-pressed={filter === "Within " + h + "h"}
                      onClick={() =>
                        show(filter === "Within " + h + "h" ? "All" : "Within " + h + "h")
                      }
                      className="rounded-xl border p-3 text-left aria-pressed:border-violet-600"
                    >
                      <span className="text-xs opacity-70">By {h} hours</span>
                      <strong className="block text-lg">
                        {evidence.length ? evidence.filter((c) => c.out).length : "—"}
                      </strong>
                      <span className="text-xs">{all.length - evidence.length} uncertain</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs opacity-75">
                Cumulative PIN and SKU counts include confirmed outages. Projections assume no
                replenishment. Unknown quantity or low confidence stays unclassified.
              </p>
            </section>
          )}
          {busy || notice ? (
            <p role="status" className="workspace-note break-words">
              {busy ? "Updating…" : notice}
            </p>
          ) : null}
          {actions ? (
            <div className={card + " space-y-2 text-xs"}>
              <strong>
                Alert delivery · {data.channels.map(label).join(", ") || "No enabled channels"}
              </strong>
              <p>
                Scheduled checks use your alert rules for ownership, escalation and delivery. Manual
                checks create or refresh workspace incidents, including listing issues. They never
                send orders to suppliers.
              </p>
              <Link
                href="/alerts"
                className="inline-block font-semibold text-emerald-700 underline"
              >
                Alert rules, WhatsApp, email and delivery history →
              </Link>
            </div>
          ) : (
            <>
              {data.finance && (
                <DemandInputs key={data.revision} data={data} submit={submit} disabled={disabled} />
              )}
              <p className="text-xs leading-5 text-slate-600">
                Projections assume no new receipts. Forecast days follow IST. One task carries the
                recommended units per shared store and SKU. Other PINs still show the local
                shortage. Check inbound stock before dispatch.
              </p>
            </>
          )}
          {actions
            ? taskList
                .slice(0, limit)
                .map((t) => (
                  <TaskCard
                    key={t.id + t.status + t.level}
                    task={t}
                    disabled={disabled}
                    submit={submit}
                  />
                ))
            : rows.slice(0, limit).map((r) => <ForecastCard key={r.locationKey} r={r} />)}
          {!(actions ? taskList : rows).length && (
            <p className={card}>
              {actions
                ? "No matching tasks. Run a check to evaluate the latest evidence."
                : "No matching forecasts. Add a PIN monitor or import a store report to get started."}
            </p>
          )}
          {(actions ? taskList : rows).length > limit && (
            <button className={btn} onClick={() => more(limit + 40)}>
              Show more
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ForecastCard({ r }: { r: Projection }) {
  const highest = Math.max(1, ...r.dailyPlan.map((d) => d.units ?? 0));
  return (
    <details className={card}>
      <summary className="cursor-pointer list-none">
        <div className="grid items-center gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0 break-words">
            <strong>{r.sku}</strong>
            <p className="mt-1 text-xs text-slate-500">{site(r)}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500">On hand · {r.qty ?? "—"} units</span>
            <p className="font-semibold capitalize">
              {label(r.status)}
              {r.cover !== null && r.cover > 0 ? " · " + hours(r.cover) : ""}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Estimated stockout</span>
            <p
              className={
                "font-semibold " + (r.cover !== null && r.cover <= 72 ? "text-rose-700" : "")
              }
            >
              {r.qty === 0
                ? "Already out"
                : r.empty
                  ? stamp(r.empty)
                  : r.normal === null || r.qty === null
                    ? "Insufficient data"
                    : "Beyond 120 days"}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">
              7 days · {r.week ?? "—"} units　30 days · {r.month ?? "—"} units
            </span>
            <p className="font-semibold text-emerald-800">
              {r.alert ? label(r.alert) : "No active alert"} · {r.taskUnits} task units
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <span>
            {r.model} · {r.confidence} confidence · Last reading {stamp(r.observed)}
          </span>
          <strong className="text-emerald-700">Demand & calculation ⌄</strong>
        </div>
      </summary>
      <div className="mt-4 space-y-3 text-xs leading-5">
        {r.reason && <p className="rounded-lg bg-amber-50 p-3 text-amber-950">{r.reason}</p>}
        <div className="rounded-lg border p-3">
          <strong>Historical forecast check</strong>
          <p>
            {r.backtest.days} held-out days · Mean absolute error {r.backtest.mae ?? "—"} units ·
            Weighted absolute percentage error{" "}
            {r.backtest.wape == null ? "—" : r.backtest.wape + "%"}
          </p>
          {r.backtest.dailyRange && (
            <p>
              Today’s full-day demand range · {r.backtest.dailyRange.join("–")} units. Target
              coverage 90%.{" "}
              {r.backtest.scored
                ? "Observed coverage " +
                  r.backtest.coverage +
                  "% across " +
                  r.backtest.scored +
                  " later days."
                : "Waiting for later observations to check coverage."}{" "}
              Changes in demand can reduce coverage.
            </p>
          )}
          {r.backtest.last && (
            <p>
              {r.backtest.last.date} · Expected {r.backtest.last.expected}, observed{" "}
              {r.backtest.last.actual} normalized units
            </p>
          )}
          {r.uncertainty ? (
            <>
              <p>
                7-day range {r.uncertainty.week.join("–")} · 30-day range{" "}
                {r.uncertainty.month.join("–")} units
              </p>
              <p>
                Planning range uses the 90th percentile of past daily errors and scheduled lifts. It
                is a sensitivity estimate. Review a lead-time buffer of {r.uncertainty.safetyUnits}{" "}
                units against existing safety stock before ordering.
              </p>
            </>
          ) : (
            <p>Ranges need at least 10 completed validation days.</p>
          )}
        </div>
        {r.risk !== null && (
          <p>
            Estimated daily sales at risk at MRP · {amount(r.risk)}. The Compare view uses observed
            selling prices and outage durations for historical losses.
          </p>
        )}
        <p>
          {r.observedDays} recent sales days · Last sales date {r.lastSaleDay ?? "—"} · Baseline{" "}
          {r.normal ?? "—"} units/day. Weekday estimates need two observations for each weekday.
          High confidence requires that pattern and 21 days of history. Low confidence indicates
          sparse evidence or a fallback run rate.
        </p>
        {r.normal !== null && (
          <div className="overflow-x-auto">
            <div className="flex min-w-[610px] gap-2">
              {r.dailyPlan.map((d) => (
                <div
                  key={d.date}
                  className="flex flex-1 flex-col items-center justify-end text-[11px]"
                >
                  <span>{d.units}</span>
                  <div
                    className={
                      "w-5 rounded-t " +
                      (d.promo || d.season
                        ? "bg-amber-500"
                        : d.weekend
                          ? "bg-sky-600"
                          : "bg-emerald-600")
                    }
                    style={{ height: Math.max(0, ((d.units ?? 0) * 78) / highest) }}
                  />
                  <span>{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
            <p>
              Daily units · Green weekdays · Blue weekends · Amber seasonal or promotional changes
            </p>
          </div>
        )}
        <p>
          Target {r.target ?? "—"} units over {r.horizon} days, less {r.qty ?? "—"} on hand and{" "}
          {r.inbound} inbound. Net need {r.need ?? "—"} units.{" "}
          {r.cap !== null ? "Store allocation limit " + r.cap + " units. " : ""}Recommended{" "}
          {r.recommend ?? "—"} units before sharing across PINs.
        </p>
        <p>
          Lead time {r.lead} days · Order by {stamp(r.orderBy)} IST. The projection spreads demand
          evenly through each day and combines season and promotion factors by multiplication.
        </p>
      </div>
    </details>
  );
}

function DemandInputs({
  data,
  submit,
  disabled,
}: {
  data: Result;
  submit: Submit;
  disabled: boolean;
}) {
  const [csv, set] = useState(data.template + "\n"),
    [error, fail] = useState("");
  return (
    <details className={card}>
      <summary className="cursor-pointer font-semibold">
        <Upload size={15} className="mr-2 inline" />
        Sales history & promotions
      </summary>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void submit(
            "/forecast",
            { csv, evidence: f.get("source"), revision: data.revision },
            "Inputs saved.",
          );
        }}
      >
        <fieldset disabled={disabled} className="space-y-3 text-xs">
          <p>
            Enter completed daily sales for the last 90 days. For today through the next 120 days,
            leave units blank. Use signed percentage changes from -90 to 300, with 0 for no change.
            A new row replaces that store, SKU and date. One-day store reports supply history where
            no manual entries exist.
          </p>
          <p className="break-all font-mono">
            Blinkit,DL1,OATS,YYYY-MM-DD,24,0,0
            <br />
            Blinkit,DL1,OATS,YYYY-MM-DD,,10,20
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={btn}
              type="button"
              onClick={() => triggerCsvDownload("store-demand.csv", data.template + "\r\n")}
            >
              Download template
            </button>
            <input
              className="max-w-full"
              type="file"
              accept=".csv"
              aria-label="Upload demand CSV"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  if (f.size > 500000) throw Error();
                  set(await f.text());
                  fail("");
                } catch {
                  fail("Select a readable CSV under 500 KB.");
                }
              }}
            />
          </div>
          {error && <p role="alert">{error}</p>}
          <textarea
            className={input + " h-36 w-full font-mono"}
            aria-label="Demand CSV"
            value={csv}
            onChange={(e) => set(e.target.value)}
            required
            rows={5}
          />
          <input
            className={input + " h-11 w-full max-md:text-base"}
            name="source"
            placeholder="Source reference, e.g. April sell-through export"
            aria-label="Demand source"
            required
            minLength={3}
            maxLength={180}
          />
          <button disabled={!!error} className={green}>
            Import demand
          </button>
          {data.lastImport && (
            <p>
              Last import · {data.lastImport.evidence} · {data.lastImport.count} rows ·{" "}
              {stamp(data.lastImport.at)}
            </p>
          )}
          <div className="max-h-40 overflow-auto">
            {data.scheduled.map((d, i) => (
              <p key={i}>
                {d.date} · {d.platform} · {d.store} · {d.sku} · Season {d.season}% · Promotion{" "}
                {d.promo}%
              </p>
            ))}
          </div>
        </fieldset>
      </form>
    </details>
  );
}

function TaskCard({
  task: t,
  submit,
  disabled,
}: {
  task: Task;
  submit: Submit;
  disabled: boolean;
}) {
  const path = "/incidents/" + encodeURIComponent(t.id);
  return (
    <article className={card + " space-y-3 text-xs"}>
      <div className="flex flex-wrap justify-between gap-2">
        <div className="min-w-0 break-words">
          <strong className="text-sm">
            {t.sku} · {t.units} units
          </strong>
          <p>{site(t)}</p>
        </div>
        <strong className={t.overdue ? "text-rose-700" : "text-emerald-700"}>
          {label(t.kind)} · {label(t.status)}
        </strong>
      </div>
      <p>
        {t.owner} · Due {stamp(t.due)} IST · Escalation {t.level}/3 · Reopened {t.cycles} times
      </p>
      {t.closed ? (
        <p>
          Verified {stamp(t.verified)} · Closed {stamp(t.closed)} IST
        </p>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const op = f.get("operation"),
                value = String(f.get("value")).trim();
              if (op === "assign")
                void submit(path + "/assign", { ownerName: value }, "Owner assigned.");
              else if (op === "escalate")
                void submit(path + "/escalate", { reason: value }, "Task escalated.");
              else void submit(path + "/progress", { status: op, note: value }, "Task updated.");
            }}
          >
            <fieldset
              disabled={disabled}
              className="grid min-w-0 grid-cols-1 gap-2 md:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <select
                name="operation"
                aria-label="Task action"
                className={input + " h-11 w-full max-md:text-base"}
              >
                <option value="assign">Assign owner</option>
                <option value="REPLENISHMENT_ORDERED">Record order</option>
                <option value="AWAITING_RESTOCK">Await restock</option>
                <option value="escalate">Escalate</option>
                <option value="CLOSED">Verify and close</option>
              </select>
              <input
                name="value"
                required
                minLength={3}
                maxLength={120}
                placeholder="Owner name or action note"
                className={input + " h-11 w-full max-md:text-base"}
              />
              <button type="submit" className={btn + " h-11"}>
                Update task
              </button>
            </fieldset>
          </form>
          <p className="text-slate-500">
            Closure requires a newer, fresh in-stock observation with positive units and no active
            shortage.
          </p>
        </>
      )}
    </article>
  );
}

function validationCsv(rows: Projection[], daily = false) {
  const quote = (value: string | number | null) => {
    const v = String(value ?? "");
    return '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"';
  };
  if (daily)
    return [
      "platform,store,pin,sku,day_ist,training_days,model,expected_normalized,actual_normalized,absolute_error,prior_error_radius,within_range",
      ...rows.flatMap((r) =>
        r.backtest.trials.map((t) =>
          [
            r.platform,
            r.store,
            r.pin,
            r.sku,
            t.date,
            t.samples,
            t.weekday ? "weekday" : "mean",
            t.expected,
            t.actual,
            t.error,
            t.spread,
            t.hit === null ? null : Number(t.hit),
          ]
            .map(quote)
            .join(","),
        ),
      ),
    ].join("\r\n");
  return [
    "platform,store,pin,sku,stock_observed_at,quantity,model,confidence,history_days,baseline_units,forecast_7d,forecast_30d,validation_days,mae,wape_percent,last_test_day,expected_normalized,actual_normalized",
    ...rows.map((r) =>
      [
        r.platform,
        r.store,
        r.pin,
        r.sku,
        r.observed,
        r.qty,
        r.model,
        r.confidence,
        r.observedDays,
        r.normal,
        r.week,
        r.month,
        r.backtest.days,
        r.backtest.mae,
        r.backtest.wape,
        r.backtest.last?.date ?? null,
        r.backtest.last?.expected ?? null,
        r.backtest.last?.actual ?? null,
      ]
        .map(quote)
        .join(","),
    ),
  ].join("\r\n");
}
