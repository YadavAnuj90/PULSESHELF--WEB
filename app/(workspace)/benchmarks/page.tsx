"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useWorkspace, WorkspacePageFrame } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
import {
  Methodology,
  BenchTable,
  labels,
  measure,
  type Observation,
  type Measures,
} from "@/components/BenchmarkGuide";
type Market = {
  platform: string;
  history: { period: string; gross: number; rate?: number; deductions?: number; count: number }[];
  values: Measures;
  months: number[];
  locations: { city: string; availability: number; observations: number }[];
  contracts: {
    scope: string;
    from: string;
    until?: string;
    commission: number;
    creditDays: number;
  }[];
  coverage: Record<string, number>;
  contribution?: number;
  margin?: number;
  peer?: Measures;
  gap: number | null;
  scenario: number | null;
};
type Data = {
  revision: number;
  quarter: string;
  category: string;
  categories: string[];
  quarters: string[];
  owner: boolean;
  sandbox: boolean;
  eligible: boolean;
  version: string;
  asOf: string;
  markets: Market[];
  finance?: number;
  operations?: number;
  brand?: number;
  opportunity?: number;
  dependency?: number;
  peers: Observation[];
  scores: { platform: string; financial?: number; operations?: number; share?: number }[];
  snapshot: { digest: string; points: Observation[] };
  log: {
    id: string;
    action: string;
    at: string;
    target?: string;
    quarter?: string;
    category?: string;
    digest?: string;
    active?: boolean;
  }[];
};
const money = (n?: number | null) =>
  n == null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const panel = "min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-5";
const note = "text-xs leading-5 text-slate-600";
const btn =
  "min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50";
const primary = "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
const link = "font-semibold text-teal-800 underline underline-offset-4";
const score = (v?: number) => (v == null ? "—" : Math.round(v) + " / 100");
const tabs = ["Performance", "Peer comparison", "Negotiation", "Trends", "Data permissions"];
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Benchmarks"
      subtitle="Measure financial and operating performance against available historical data."
      actions={
        <Link className={btn} href="/research">
          Public research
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
    [quarter, period] = useState(""),
    [category, sector] = useState(""),
    [target, simulate] = useState(""),
    [tick, reload] = useState(0),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, tell] = useState("");
  const refresh = () => reload((i) => i + 1);
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    const q = new URLSearchParams();
    if (quarter) q.set("quarter", quarter);
    if (category) q.set("category", category);
    if (target) q.set("target", target);
    apiFetch<Data>("/api/benchmarks?" + q.toString())
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [quarter, category, target, tick]);
  async function write(command: Record<string, unknown>) {
    if (!d) return;
    wait(true);
    fail("");
    tell("");
    try {
      await apiFetch("/api/benchmarks", {
        method: "POST",
        body: JSON.stringify({ ...command, revision: d.revision }),
      });
      tell(
        command.kind === "withdraw"
          ? "Authorization withdrawn."
          : "Authorization recorded for this snapshot. Publication requires review.",
      );
      refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not update authorization");
    } finally {
      wait(false);
    }
  }
  if (!d)
    return error ? (
      <p role="alert">
        {error}{" "}
        <button className={btn} onClick={refresh}>
          Retry
        </button>
      </p>
    ) : (
      <p role="status">Calculating workspace metrics…</p>
    );
  const active = d.log.find((x) => x.active && x.quarter === d.quarter);
  const metrics = Object.keys(labels).filter(
    (k) => !["firstMonth", "secondMonth", "thirdMonth", "availability"].includes(k),
  );
  const rates = d.markets.flatMap((x) => x.contracts.map((c) => ({ ...c, platform: x.platform })));
  return (
    <div className="min-w-0 space-y-4 break-words text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <select
          className={btn}
          aria-label="Quarter"
          value={d.quarter}
          onChange={(e) => period(e.target.value)}
        >
          {d.quarters.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className={btn}
          aria-label="Peer category"
          value={d.category}
          onChange={(e) => sector(e.target.value)}
        >
          {d.categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button className={btn} onClick={refresh}>
          Refresh
        </button>
        <button className={btn + " ml-auto"} onClick={() => select("Data permissions")}>
          {active ? "Snapshot authorized" : "Private · sharing off"}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {(
          [
            ["Brand performance", d.brand],
            ["Financial efficiency", d.finance],
            ["Operational efficiency", d.operations],
            ["Marketplace dependency", d.dependency],
            ["Room to improve", d.opportunity],
          ] as const
        ).map(([name, value], i) => (
          <div className={i === 0 ? "rounded-2xl bg-slate-900 p-5 text-white" : panel} key={name}>
            <p className="text-xs">{name}</p>
            <p className="mt-3 text-lg font-bold tabular-nums">
              {i === 3 ? measure("share", value) : score(value)}
            </p>
            {value != null && (
              <progress
                className="w-full accent-teal-600"
                value={Math.max(0, value)}
                max={100}
                aria-label={name}
              />
            )}
          </div>
        ))}
      </div>
      <nav className="flex flex-wrap gap-2 print:hidden" aria-label="Benchmark sections">
        {tabs.map((x) => (
          <button
            className={x === tab ? primary : btn}
            key={x}
            aria-pressed={tab === x}
            onClick={() => {
              select(x);
              tell("");
            }}
          >
            {x}
          </button>
        ))}
      </nav>
      {error && (
        <p role="alert" className="text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-teal-800">
          {notice}
        </p>
      )}
      {!d.markets.length && (
        <p className={panel}>
          No marketplace data for this period.{" "}
          <Link href="/imports" className={link}>
            Import reports
          </Link>
        </p>
      )}
      {tab === "Performance" && (
        <>
          <section className={panel}>
            <h2 className="font-semibold">Marketplace breakdown · {d.quarter}</h2>
            <BenchTable
              head={[
                "Marketplace",
                "Gross sales",
                "Sales share",
                "Finance",
                "Operations",
                "Contribution",
                "Margin",
              ]}
              rows={d.markets.map((x, i) => [
                x.platform,
                x.history[0].count ? money(x.history[0].gross) : "—",
                measure("share", d.scores[i].share),
                score(d.scores[i].financial),
                score(d.scores[i].operations),
                money(x.contribution),
                measure("margin", x.margin),
              ])}
            />
            <p className={note}>
              Gross sales come from payouts. Contribution and margin use complete periods in the
              margin ledger.{" "}
              <Link href="/margins" className={link}>
                Check margin inputs
              </Link>
            </p>
            <details className={note}>
              <summary className="cursor-pointer font-semibold">How scores work</summary>Financial
              efficiency averages recovery, 100 minus deductions and 100 minus leakage. Operations
              averages on-time delivery, 100 minus rejection and 100 minus returns. Components are
              limited to 0–100. We average available components and then marketplaces equally. Brand
              performance requires both scores. Room to improve is 100 minus brand performance.
              Dependency is the largest share of payout sales. Compare coverage before interpreting
              a score.
            </details>
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Source coverage · records</h2>
            <BenchTable
              head={[
                "Marketplace",
                "Payouts",
                "Cleared invoices",
                "Claims",
                "GRNs",
                "Shipments",
                "SOR snapshots",
              ]}
              rows={d.markets.map((x) => [
                x.platform,
                ...["payouts", "settlements", "claims", "receipts", "shipments", "returns"].map(
                  (k) => x.coverage[k],
                ),
              ])}
            />
          </section>
        </>
      )}
      {tab === "Peer comparison" && (
        <>
          <p className={note}>
            The category selects a peer group for the whole workspace. It does not filter individual
            SKUs.
          </p>
          {!d.peers.length && (
            <p className={panel}>
              No approved peer medians for {d.category} in {d.quarter}. Your private observations
              remain available.
            </p>
          )}
          {d.markets.map((x) => (
            <section key={x.platform} className={panel}>
              <h2 className="font-semibold">
                {x.platform} · {d.category}
              </h2>
              <BenchTable
                head={["Measure", "Workspace", "Published median"]}
                rows={metrics.map((k) => [
                  labels[k],
                  measure(k, x.values[k]),
                  measure(k, x.peer?.[k]),
                ])}
              />
            </section>
          ))}
        </>
      )}
      {tab === "Negotiation" && (
        <>
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">
                Renewal brief · {d.quarter} · {d.category}
              </h2>
              <button className={btn + " print:hidden"} onClick={() => window.print()}>
                Print brief
              </button>
            </div>
            <form
              className="flex flex-wrap items-end gap-3 print:hidden"
              onSubmit={(e) => {
                e.preventDefault();
                simulate(String(new FormData(e.currentTarget).get("target")));
              }}
            >
              <label>
                Proposed commission in basis points
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="1"
                  name="target"
                  required
                  className={btn + " mt-1 block w-full"}
                  defaultValue={target}
                />
              </label>
              <button className={primary}>Simulate</button>
            </form>
            <p className={note}>
              100 basis points = 1%. The scenario replaces recorded commission at the same gross
              sales. A negative change indicates higher fees. This is an estimate for your own
              negotiations.
            </p>
            <BenchTable
              head={[
                "Marketplace",
                "Effective rate",
                "Peer median",
                "Gap (points)",
                target ? "Savings at " + Number(target) / 100 + "%" : "Scenario",
                "Review",
              ]}
              rows={d.markets.map((x) => [
                x.platform,
                measure("commission", x.values.commission),
                measure("commission", x.peer?.commission),
                x.gap,
                money(x.scenario),
                x.gap != null && x.gap > 0
                  ? "Check fees above the historical median"
                  : x.history[1].rate != null &&
                      x.values.commission != null &&
                      x.values.commission > x.history[1].rate
                    ? "Review increase since last quarter"
                    : "Verify applicable clauses",
              ])}
            />
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Private rate cards · all effective dates</h2>
            <BenchTable
              head={["Marketplace", "Scope", "From", "Through", "Rate", "Credit days", "Status"]}
              rows={rates.map((x) => [
                x.platform,
                x.scope,
                x.from,
                x.until || "Open",
                measure("commission", x.commission),
                x.creditDays,
                x.from > d.asOf
                  ? "Upcoming"
                  : x.until && x.until < d.asOf
                    ? "Expired"
                    : x.until && Date.parse(x.until) - Date.parse(d.asOf) <= 90 * 86400000
                      ? "Renewal within 90 days"
                      : "Active",
              ])}
            />
            <p className={note}>
              Compare the correct SKU, period, fee basis and credit terms before renegotiating.{" "}
              <Link className={link} href="/reconciliation/investigate">
                Review agreements
              </Link>
            </p>
          </section>
        </>
      )}
      {tab === "Trends" && (
        <>
          <section className={panel}>
            <h2 className="font-semibold">Historical rates and growth</h2>
            <BenchTable
              head={["Market", "Quarter", "Gross", "Commission", "Deductions"]}
              rows={d.markets.flatMap((x) =>
                x.history
                  .filter((y) => y.count)
                  .map((y) => [
                    x.platform,
                    y.period,
                    money(y.gross),
                    measure("commission", y.rate),
                    measure("deductions", y.deductions),
                  ]),
              )}
            />
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Sales mix · {d.quarter}</h2>
            <BenchTable
              head={[
                "Marketplace",
                "Quarterly growth",
                "Category median",
                "Month 1",
                "Month 2",
                "Month 3",
              ]}
              rows={d.markets.map((x) => [
                x.platform,
                measure("growth", x.values.growth),
                measure("growth", x.peer?.growth),
                ...x.months.map((v) => (x.history[0].count ? money(v) : "—")),
              ])}
            />
          </section>
          <section className={panel}>
            <h2 className="font-semibold">City availability</h2>
            <BenchTable
              head={["Market", "City", "Observations", "In stock", "Peer median"]}
              rows={d.markets.flatMap((x) =>
                x.locations.map((y) => [
                  x.platform,
                  y.city,
                  y.observations,
                  measure("availability", y.availability),
                  measure(
                    "availability",
                    d.peers.find((p) => p.platform === x.platform && p.city === y.city)?.values
                      .availability,
                  ),
                ]),
              )}
            />
          </section>
        </>
      )}
      {tab === "Data permissions" && (
        <>
          <section className={panel}>
            <h2 className="font-semibold">
              Authorization · {d.quarter} · {d.category}
            </h2>
            <p>
              Participation is optional. An owner can authorize one frozen set of ratios for pooled
              public research. This excludes names, raw documents, amounts and rate cards. It
              includes changes from the preceding quarter and observed cities. No future quarters
              are included. Withdraw to suppress the affected release. Copies already obtained by
              others cannot be recalled.
            </p>
            <p className={note}>
              Method {d.version} · Snapshot fingerprint {d.snapshot.digest}
            </p>
            <BenchTable
              head={["Marketplace", "City", "Values included"]}
              rows={d.snapshot.points.map((x) => [
                x.platform,
                x.city || "All",
                Object.entries(x.values)
                  .map(([k, v]) => labels[k] + " " + measure(k, v))
                  .join(" · "),
              ])}
            />
            {!d.owner ? (
              <p>Only the workspace owner can change permissions.</p>
            ) : active ? (
              <p>
                Authorized for {active.category}. The preview above uses current records and may
                differ from the frozen snapshot.
              </p>
            ) : d.sandbox || !d.eligible || !d.snapshot.points.length ? (
              <p className={note}>
                Authorization requires a live workspace, observed data and 90 days after quarter
                end.
              </p>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void write({
                    kind: "authorize",
                    confirm: true,
                    version: d.version,
                    digest: d.snapshot.digest,
                    quarter: d.quarter,
                    category: d.category,
                  });
                }}
              >
                <label className="block">
                  <input type="checkbox" required /> I am authorized to share these measurements,
                  confirm this workspace belongs to {d.category}, and authorize their use in
                  aggregated public research for {d.quarter}.
                </label>
                <button disabled={busy} className={primary}>
                  Authorize this snapshot
                </button>
              </form>
            )}
          </section>
          <section className={panel}>
            <h2 className="font-semibold">Permission history</h2>
            <BenchTable
              head={["Date", "Event", "Quarter", "Category", "Reference", "Control"]}
              rows={[...d.log].reverse().map((x) => [
                x.at.slice(0, 10),
                x.action,
                x.quarter,
                x.category,
                <details key={x.id}>
                  <summary>Details</summary>
                  {x.id} {x.target || x.digest}
                </details>,
                x.active && d.owner ? (
                  <button
                    className={btn}
                    disabled={busy}
                    onClick={() => void write({ kind: "withdraw", target: x.id })}
                  >
                    Withdraw
                  </button>
                ) : (
                  "—"
                ),
              ])}
            />
          </section>
        </>
      )}
      <Methodology />
    </div>
  );
}
