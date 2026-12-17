"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type Metrics = {
  day: string;
  health: number | null;
  count: number;
  outstanding: number;
  overdue: number;
  preventable: number;
};
type Signal = {
  key: string;
  fingerprint: string;
  platform: string;
  po: string;
  sku: string;
  rule: string;
  reason: string;
  risk: number;
  action: string;
  status: string;
  owner?: string;
  occurrences: number;
  claims: string[];
  docs: {
    date: string;
    kind: string;
    ref: string;
    id: string;
    amount?: number;
    qty?: number;
    batch?: string;
    estimatedDate?: boolean;
  }[];
};
type Report = {
  summary: Metrics;
  revision: number;
  trend: Metrics[];
  cases: Signal[];
  members: { userId: string; name: string }[];
  reviews: {
    at: string;
    actor: string;
    key: string;
    rule: string;
    owner: string;
    status: string;
    note: string;
    platform: string;
    po: string;
    reason: string;
    refs: string[];
  }[];
  markets: { platform: string; risk: number; count: number }[];
  warehouses: {
    warehouse: string;
    platform: string;
    risk: number;
    total: number;
    missing: number;
    count: number;
  }[];
  calendar: {
    id: string;
    invoice: string;
    platform: string;
    gstin: string;
    due: string;
    balance: number;
    late: number;
  }[];
  previews: {
    platform: string;
    po: string;
    sku: string;
    gross: number;
    terms: string[];
    issues: string[];
    fees: number | null;
  }[];
};
const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount / 100);
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 space-y-3";
const btn =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50";
const primary = "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
const muted = "text-xs leading-5 text-slate-500";
const link = "font-semibold text-teal-800 underline underline-offset-4";
const tabs = ["Investigations", "Dispatch", "Payments", "Risk scores", "History"];
function MetricsRow({ m }: { m: Metrics }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl bg-slate-900 p-5 text-white">
        <p>Financial health · {m.day}</p>
        <p className="my-2 text-2xl font-semibold">
          {m.health === null ? "No data" : m.health + " / 100"}
        </p>
        <p className="text-xs text-teal-200">{m.count} active signals</p>
      </div>
      {[
        ["Claims at risk", money(m.outstanding), "Outstanding on linked claims"],
        ["Overdue invoices", money(m.overdue), "Open balances past due"],
        ["Potentially preventable", money(m.preventable), "Estimated excess over priced terms"],
      ].map(([label, value, hint]) => (
        <div key={label} className={panel}>
          <p>{label}</p>
          <p className="text-xl font-semibold tabular-nums">{value}</p>
          <p className={muted}>{hint}</p>
        </div>
      ))}
    </div>
  );
}
export default function Revenue() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Revenue assurance"
      subtitle="Check order terms, follow outstanding payments and investigate unusual activity."
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [d, set] = useState<Report>(),
    [tab, select] = useState(tabs[0]),
    [key, pick] = useState(""),
    [query, search] = useState(""),
    [show, include] = useState(false),
    [error, fail] = useState(""),
    [saving, busy] = useState(false),
    [revision, reload] = useState(0),
    [notice, tell] = useState("");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "Dispatch") select("Dispatch");
  }, []);
  useEffect(() => {
    let live = true;
    fail("");
    apiFetch<Report>("/api/revenue")
      .then((r) => {
        if (live) set(r);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  function refresh() {
    set(undefined);
    reload((i) => i + 1);
  }
  if (!d)
    return error ? (
      <div role="alert">
        {error}{" "}
        <button className={btn} onClick={refresh}>
          Retry
        </button>
      </div>
    ) : (
      <p role="status">Checking financial records…</p>
    );
  const filtered = d.cases.filter(
    (x) =>
      (show || x.status !== "Cleared") &&
      [x.platform, x.po, x.sku, x.rule, x.reason, x.status, ...x.docs.map((y) => y.ref)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const current = filtered.find((x) => x.key === key) ?? filtered[0];
  const name = (id: string) => d.members.find((x) => x.userId === id)?.name || id;
  function history(rows: Report["reviews"]) {
    return (
      <div className="space-y-3">
        {[...rows].reverse().map((r, i) => (
          <details className="rounded-lg bg-slate-50 p-3" key={i}>
            <summary className="cursor-pointer">
              {r.platform} {r.po} · {r.rule} · <strong>{r.status}</strong>
              <span className="block text-xs">
                {new Date(r.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST ·{" "}
                {name(r.actor)}
              </span>
            </summary>
            <p className="my-2">{r.note}</p>
            <p className={muted}>
              Assigned to {name(r.owner)} · {r.reason}
            </p>
            <p className={muted}>{r.refs.join(" · ")}</p>
          </details>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-4 break-words text-sm text-slate-800">
      <MetricsRow m={d.summary} />
      <p className={muted}>
        Amounts can overlap. Review each separately. Signals indicate items to check and do not
        establish fraud or create ledger entries.
      </p>
      <nav className="flex flex-wrap gap-2" aria-label="Assurance sections">
        {tabs.map((x) => (
          <button
            key={x}
            aria-pressed={x === tab}
            onClick={() => select(x)}
            className={x === tab ? primary : btn}
          >
            {x}
          </button>
        ))}
        <button disabled={saving} className={btn + " ml-auto"} onClick={refresh}>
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
      {tab === "Investigations" && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(16rem,2fr)_minmax(0,3fr)]">
          <section className={panel}>
            <h2 className="font-semibold">Review queue · {filtered.length}</h2>
            <input
              className={btn + " w-full"}
              aria-label="Search investigations"
              placeholder="Marketplace, PO, reference or rule"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={show} onChange={(e) => include(e.target.checked)} />{" "}
              Include cleared cases
            </label>
            <div className="max-h-[65vh] space-y-2 overflow-y-auto">
              {filtered.map((x) => (
                <button
                  onClick={() => pick(x.key)}
                  key={x.key}
                  aria-pressed={current === x}
                  className={
                    "block w-full rounded-xl border p-3 text-left " +
                    (x === current
                      ? "border-teal-600 bg-teal-50"
                      : "border-slate-100 hover:bg-slate-50")
                  }
                >
                  <span className="float-right font-bold text-amber-800">{x.risk}/100</span>
                  <strong>{x.rule}</strong>
                  <div>
                    {x.platform} · {x.po || x.docs[0]?.ref} {x.sku}
                  </div>
                  <p className={muted}>
                    {x.status} · {x.owner ? name(x.owner) : "Unassigned"}
                  </p>
                </button>
              ))}
            </div>
          </section>
          {!current ? (
            <section className={panel}>
              {d.summary.health === null ? (
                <p>
                  Start with{" "}
                  <Link href="/imports" className={link}>
                    marketplace data
                  </Link>{" "}
                  or open invoices in the{" "}
                  <Link className={link} href="/finance">
                    Finance desk
                  </Link>
                  .
                </p>
              ) : (
                "No matching signals."
              )}
            </section>
          ) : (
            <section className={panel} key={current.key}>
              <p className={muted}>
                {current.platform} · {current.po} {current.sku} · {current.occurrences} similar
                signal(s) including this one
              </p>
              <h2 className="text-xl font-semibold">{current.rule}</h2>
              <p>{current.reason}</p>
              <p className="rounded-lg bg-teal-50 p-3 text-teal-950">{current.action}</p>
              <h3 className="font-semibold">Connected evidence</h3>
              <div className="border-l-2 border-slate-200 pl-4">
                {current.docs.map((x, i) => (
                  <div key={i} className="relative mb-2 rounded-lg bg-slate-50 p-3">
                    <span
                      aria-hidden
                      className="absolute -left-[22px] top-5 size-2.5 rounded-full bg-teal-700"
                    />
                    <p className={muted}>
                      {x.date}
                      {x.estimatedDate ? " · import date" : ""}
                    </p>
                    <strong>
                      {x.kind} · {x.ref}
                    </strong>
                    {x.amount !== undefined && " · " + money(x.amount)}
                    {x.qty !== undefined && " · " + x.qty + " units"}
                    <p className={muted}>
                      {x.id}
                      {x.batch && " · Batch " + x.batch}
                    </p>
                  </div>
                ))}
              </div>
              {current.claims.length > 0 && <p>Linked claims · {current.claims.join(", ")}</p>}
              <Link href="/reconciliation/investigate" className={link}>
                Open transaction matching
              </Link>
              <form
                className="space-y-3 border-t border-slate-200 pt-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const values = Object.fromEntries(new FormData(e.currentTarget));
                  busy(true);
                  fail("");
                  tell("");
                  try {
                    await apiFetch("/api/revenue", {
                      method: "POST",
                      body: JSON.stringify({
                        ...values,
                        key: current.key,
                        fingerprint: current.fingerprint,
                        revision: d.revision,
                      }),
                    });
                    tell(
                      "Review saved for " + current.rule + " · " + (current.po || current.platform),
                    );
                    refresh();
                  } catch (e) {
                    fail(e instanceof Error ? e.message : "Review failed");
                  } finally {
                    busy(false);
                  }
                }}
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <label>
                    Owner
                    <select
                      required
                      className={btn + " block w-full"}
                      name="owner"
                      defaultValue={current.owner || ""}
                    >
                      <option value="">Select a reviewer</option>
                      {d.members.map((m) => (
                        <option key={m.userId} value={m.userId}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      name="status"
                      className={btn + " block w-full"}
                      defaultValue={current.status === "Open" ? "Investigating" : current.status}
                    >
                      {["Open", "Investigating", "Confirmed", "Cleared"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <textarea
                  aria-label="Review note"
                  required
                  minLength={3}
                  maxLength={600}
                  name="note"
                  className={btn + " w-full"}
                  placeholder="What did you verify? Include the evidence reference."
                />
                <button className={primary} disabled={saving}>
                  {saving ? "Saving…" : "Save review"}
                </button>
              </form>
              {history(d.reviews.filter((r) => r.key === current.key))}
            </section>
          )}
        </div>
      )}
      {tab === "Dispatch" && (
        <section className={panel}>
          <h2 className="font-semibold">Open orders · pre-dispatch checks</h2>
          <p>
            Estimates use today’s priced terms on full PO quantities. Unpriced charges and future
            changes can affect the final payout.
          </p>
          <Link href="/supply" className={link}>
            Open supply desk
          </Link>
          {!d.previews.length && <p>No open orders to check.</p>}
          {d.previews.map((x, i) => (
            <div key={i} className="space-y-1 border-t border-slate-200 pt-3">
              <strong>
                {x.platform} · {x.po} · {x.sku}
              </strong>
              <p>
                Gross {money(x.gross)} · Expected deductions{" "}
                {x.fees === null
                  ? "unavailable"
                  : money(x.fees) + " · After fees " + money(x.gross - x.fees)}
              </p>
              <p className={muted}>{x.terms.join(" / ")}</p>
              <p className="font-medium text-amber-800">{x.issues.join(" · ")}</p>
            </div>
          ))}
        </section>
      )}
      {tab === "Payments" && (
        <section className={panel}>
          <h2 className="font-semibold">Expected payments · earliest due first</h2>
          <Link className={link} href="/finance">
            Open finance desk
          </Link>
          {!d.calendar.length && <p>No open invoices.</p>}
          {d.calendar.map((x) => (
            <div
              className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3"
              key={x.id}
            >
              <div>
                <strong>
                  {x.due} · {x.invoice}
                </strong>
                <p className={muted}>
                  {x.platform} · {x.gstin}
                </p>
              </div>
              <div>
                {money(x.balance)}
                <p className={x.late ? "text-red-800" : muted}>
                  {x.late ? x.late + " days overdue" : "Scheduled"}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}
      {tab === "Risk scores" && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className={panel}>
            <h2 className="font-semibold">Marketplace risk</h2>
            <p className={muted}>
              Review priorities range from 50 to 90, with 10 extra for recurring signals.
              Marketplace risk is the sum of active points divided by five, capped at 100. Health is
              100 minus the highest rounded risk.
            </p>
            {!d.markets.length && <p>Awaiting records.</p>}
            {d.markets.map((x) => (
              <div key={x.platform}>
                {x.platform} · {x.count} active · {x.risk}/100
                <progress
                  className="block w-full accent-teal-700"
                  aria-label={x.platform}
                  value={x.risk}
                  max={100}
                />
              </div>
            ))}
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Warehouse discrepancies</h2>
            <p className={muted}>Percentage of picked units missing on received shipments.</p>
            {!d.warehouses.length && <p>Awaiting received shipments with warehouse picks.</p>}
            {d.warehouses.map((x, i) => (
              <div key={i}>
                <strong>
                  {x.warehouse} · {x.platform} · {x.risk}%
                </strong>
                <p>
                  {x.missing} of {x.total} units missing · {x.count} short shipments
                </p>
              </div>
            ))}
          </section>
        </div>
      )}
      {tab === "History" && (
        <section className={panel}>
          <h2 className="font-semibold">Daily checks</h2>
          {!d.trend.length && (
            <p>No snapshots recorded. Daily checks run when the finance monitor is enabled.</p>
          )}
          {[...d.trend].reverse().map((m) => (
            <MetricsRow key={m.day} m={m} />
          ))}
          <h2 className="font-semibold">Review history</h2>
          {!d.reviews.length && <p>No decisions recorded.</p>}
          {history(d.reviews)}
        </section>
      )}
    </div>
  );
}
