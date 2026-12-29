"use client";
import { useState } from "react";
import { ArrowRight, Download } from "lucide-react";
import { formatPaise } from "@/lib/money";

type Metrics = {
  spend: number;
  sales: number;
  orders: number;
  direct: number;
  indirect: number;
  unsplit: number;
  roas: number | null;
  acos: number | null;
  cpo: number | null;
  cpc: number | null;
  clicks: number | null;
  impressions: number | null;
  cvr: number | null;
  ctr: number | null;
  days: number;
};
type Segment = Metrics & { platform: string; name: string; priorRoas: number | null };
type Target = {
  id: string;
  campaign: string;
  group: string;
  sku: string;
  keyword: string;
  city: string;
  platform: string;
  metrics: Metrics;
  confidence: string;
  flags: string[];
  reason: string;
  stockPct: number | null;
  locations: number;
  unavailable: number;
  organic: number | null;
  sponsored: number | null;
  rivals: number | null;
  risk: number | null;
  breakeven: number | null;
  contribution: number | null;
};
export type Analysis = {
  total: Metrics;
  prior: Metrics;
  comparable: boolean;
  span: number;
  from: string | null;
  to: string | null;
  priorFrom: string | null;
  priorTo: string | null;
  campaigns: Segment[];
  cities: Segment[];
  skus: Segment[];
  keywords: Segment[];
  groups: Segment[];
  targets: Target[];
  exposure: number;
  unknownStockSpend: number;
  noSalesSpend: number;
  underTargetSpend: number;
  staleSpend: number;
  contribution: number | null;
};
type Leg = { id: string; label: string; daily: number; metrics: Metrics };
type Plan = {
  id: string;
  revision: number;
  source: Leg;
  destination: Leg;
  amount: number;
  estimatedDailySalesDelta: number;
  state: string;
  changed: boolean;
  ready: boolean;
  start?: string;
  finish?: string;
  sourceDays: number;
  destinationDays: number;
  note: string;
  history: { action: string; at: string; by: string }[];
  outcome?: {
    salesChange: number;
    spendChange: number;
    roasChange: number | null;
    source: Metrics;
    destination: Metrics;
  };
};
export type Planner = {
  usingDefaults: boolean;
  targetRoas: number;
  from: string;
  to: string;
  today: string;
  proof: string;
  sources: Leg[];
  destinations: Leg[];
  items: Plan[];
  month: {
    from: string;
    to: string;
    days: number;
    budget: number;
    spend: number;
    remaining: number;
    dailyLimit: number;
    projected: number | null;
    coverage: number;
  };
};
const money = (n: number | null) => (n === null ? "—" : formatPaise(n, { decimals: 2 }));
const value = (n: number | null, suffix: string) => (n === null ? "—" : n + suffix);
const pct = (n: number | null) => value(n, "%");
const x = (n: number | null) => value(n, "×");
const body = "ui-surface-1 min-w-0 space-y-4 p-4 text-[13px] sm:p-5";
const muted = "workspace-note text-xs leading-5";
const input =
  "min-w-0 w-full rounded-lg border workspace-divider bg-transparent px-3 py-2 text-[13px]";
const secondary = "ui-btn-secondary px-3 text-xs disabled:opacity-50";
const primary = "ui-btn-primary px-3 text-xs disabled:opacity-50";
const table = "w-full text-xs text-left whitespace-nowrap tabular-nums [&_td]:p-3 [&_th]:p-3";
function Strip({ items }: { items: [string, string][] }) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
      {items.map(([name, v]) => (
        <div key={name} className="ui-surface-2 min-w-0 p-3">
          <p className={muted}>{name}</p>
          <p className="ui-font-mono mt-1 break-words text-base font-semibold">{v}</p>
        </div>
      ))}
    </div>
  );
}
const dimensions = [
  ["campaigns", "Campaigns"],
  ["groups", "Ad groups"],
  ["keywords", "Keywords"],
  ["skus", "SKUs"],
  ["cities", "Cities"],
] as const;
export function Efficiency({
  data: d,
  download,
  busy,
  target,
}: {
  data: Analysis;
  download: () => void;
  busy: boolean;
  target: number;
}) {
  const [view, setView] = useState<(typeof dimensions)[number][0]>("campaigns");
  const [flag, pick] = useState("");
  const [limit, more] = useState(10);
  const m = d.total;
  const targets = d.targets.filter((t) => !flag || t.flags.includes(flag));
  if (!m.days)
    return (
      <section className={body}>
        No matching ad reports. Check the filters or import an ad report.
      </section>
    );
  return (
    <>
      <section className={body}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Advertising efficiency</h2>
            <p className={muted}>
              {d.from} – {d.to} · {m.days} of {d.span} days reported · IST
            </p>
          </div>
          <button className={secondary} onClick={download} disabled={busy}>
            <Download size={14} />
            Export targets
          </button>
        </div>
        <Strip
          items={[
            ["Spend", money(m.spend)],
            ["Attributed sales", money(m.sales)],
            ["ROAS", x(m.roas)],
            ["ACOS", pct(m.acos)],
            ["Click-through rate", pct(m.ctr)],
            ["Cost per click", money(m.cpc)],
            ["Orders per click", pct(m.cvr)],
            ["Cost per order", money(m.cpo)],
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border workspace-divider p-4">
            <h3 className="font-semibold">Sales attribution</h3>
            <div className="my-3 flex h-2 overflow-hidden rounded-full bg-slate-100">
              {[m.direct, m.indirect, m.unsplit].map((v, i) => (
                <div
                  key={i}
                  style={{
                    width: (m.sales ? (v / m.sales) * 100 : 0) + "%",
                    background: ["var(--ui-mint-text)", "#0d9488", "#94a3b8"][i],
                  }}
                />
              ))}
            </div>
            {[
              ["Direct", m.direct],
              ["Indirect", m.indirect],
              ["Split unavailable", m.unsplit],
            ].map(([name, v], i) => (
              <div key={name} className="flex items-center gap-2 py-1">
                <span
                  className="size-2 rounded-full"
                  style={{ background: ["var(--ui-mint-text)", "#0d9488", "#94a3b8"][i] }}
                />
                {name}
                <strong className="ml-auto ui-font-mono">{money(Number(v))}</strong>
              </div>
            ))}
            <p className={muted}>
              The same sale may be attributed by multiple marketplaces. Totals reflect your reports.
            </p>
          </div>
          <div className="rounded-xl border workspace-divider p-4">
            <h3 className="font-semibold">Previous period</h3>
            <p className={muted}>
              {d.priorFrom} – {d.priorTo} · {d.prior.days} days reported
            </p>
            {d.comparable ? (
              <Strip
                items={[
                  ["Previous ROAS", x(d.prior.roas)],
                  ["Previous ACOS", pct(d.prior.acos)],
                  ["Spend change", money(m.spend - d.prior.spend)],
                  ["Sales change", money(m.sales - d.prior.sales)],
                ]}
              />
            ) : (
              <p className="mt-4">
                Comparison needs a report for each day in both periods. Missing days stay unknown.
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {dimensions.map(([key, label]) => (
            <button
              className={key === view ? primary : secondary}
              key={key}
              aria-pressed={key === view}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="max-h-96 overflow-auto">
          <table className={table}>
            <thead className="ui-surface-2">
              <tr>
                {[
                  "Marketplace",
                  "Segment",
                  "Days",
                  "Spend",
                  "Sales",
                  "ROAS",
                  "Prior ROAS",
                  "ACOS",
                  "Impressions",
                  "Clicks",
                  "CTR",
                  "CPC",
                  "Orders",
                  "CVR",
                  "Cost / order",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d[view].map((r, i) => (
                <tr key={i} className="border-b workspace-divider">
                  {[
                    r.platform,
                    r.name,
                    r.days,
                    money(r.spend),
                    money(r.sales),
                    x(r.roas),
                    x(r.priorRoas),
                    pct(r.acos),
                    r.impressions ?? "—",
                    r.clicks ?? "—",
                    pct(r.ctr),
                    money(r.cpc),
                    r.orders,
                    pct(r.cvr),
                    money(r.cpo),
                  ].map((v, k) => (
                    <td key={k}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={muted}>
          A dash means the input or denominator is missing. Segment comparisons require complete
          dates for the same segment.
        </p>
      </section>
      <section className={body}>
        <h2 className="text-base font-semibold">Spend to review</h2>
        <Strip
          items={[
            ["No orders or sales", money(d.noSalesSpend)],
            ["Below " + target + "× target", money(d.underTargetSpend)],
            ["Current stock exposure", money(d.exposure)],
            ["Unknown stock", money(d.unknownStockSpend)],
            ["Stale reports", money(d.staleSpend)],
            ...(d.contribution === null
              ? []
              : [["Est. after ads & fee", money(d.contribution)] as [string, string]]),
          ]}
        />
        <p className={muted}>
          These groups overlap. Stock exposure applies today’s share of monitored locations out of
          stock to the selected spend. Exposure is an estimate. Contribution uses estimated SKU
          margins and the current management fee.
        </p>
        <select
          className={input + " sm:max-w-xs"}
          aria-label="Risk signal"
          value={flag}
          onChange={(e) => {
            pick(e.target.value);
            more(10);
          }}
        >
          <option value="">All targets</option>
          {[...new Set(d.targets.flatMap((t) => t.flags))].sort().map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        {targets.slice(0, limit).map((t) => (
          <article key={t.id} className="rounded-xl border workspace-divider p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 basis-60 break-words">
                <strong>
                  {t.keyword || "Product targeting"} · {t.sku}
                </strong>
                <p className={muted}>{[t.platform, t.city, t.campaign, t.group].join(" · ")}</p>
              </div>
              <span>
                Spend <strong>{money(t.metrics.spend)}</strong>
              </span>
              <span>
                ROAS <strong>{x(t.metrics.roas)}</strong>
              </span>
              <span>
                OOS <strong>{pct(t.stockPct)}</strong>
              </span>
            </div>
            <div className="my-2 flex flex-wrap gap-1">
              {t.flags.map((v) => (
                <span
                  key={v}
                  className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900"
                >
                  {v}
                </span>
              ))}
            </div>
            <p className="font-medium">{t.reason}</p>
            <p className={muted}>
              {t.confidence.replaceAll("_", " ")} ·{" "}
              {t.locations
                ? t.unavailable +
                  " of " +
                  t.locations +
                  " locations out of stock · " +
                  money(t.risk) +
                  " exposed"
                : "No verified stock locations"}{" "}
              · Organic {t.organic ?? "—"} · Sponsored {t.sponsored ?? "—"} · Sponsored rivals{" "}
              {t.rivals ?? "—"}
              {t.breakeven !== null ? " · Break-even ACOS " + pct(t.breakeven) : ""}
            </p>
          </article>
        ))}
        {!targets.length && <p>No matching targets in this selection.</p>}
        {targets.length > limit && (
          <button className={secondary} onClick={() => more(limit + 20)}>
            Show more targets
          </button>
        )}
      </section>
    </>
  );
}
export function BudgetPlanner({
  data: d,
  write,
  busy,
  send,
}: {
  data: Planner;
  write: boolean;
  busy: boolean;
  send: (body: object) => void;
}) {
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [amount, setAmount] = useState("");
  const source = d.sources.find((t) => t.id === from),
    destination = d.destinations.find((t) => t.id === to);
  const max = source && destination ? Math.floor(Math.min(source.daily, destination.daily) / 5) : 0;
  const transfer = Math.round(Number(amount) * 100);
  const gain =
    source && destination
      ? Math.round(
          transfer *
            ((0.82 * destination.metrics.sales) / destination.metrics.spend -
              source.metrics.sales / source.metrics.spend),
        )
      : 0;
  const month = d.month;
  return (
    <>
      <section className={body}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Monthly budget pacing</h2>
          <span className={muted}>
            Workspace · {month.from} – {month.to} · IST
          </span>
        </div>
        <p className={muted}>
          ROAS goal {d.targetRoas}× ·{" "}
          {d.usingDefaults
            ? "Using the default budget and goal. A founder or CA can set both in Managed ads."
            : "Budget and goal from Managed ads."}
        </p>
        <Strip
          items={[
            ["Monthly budget", money(month.budget)],
            ["Reported spend", money(month.spend)],
            ["Remaining", money(month.remaining)],
            ["Daily headroom", money(month.dailyLimit)],
          ]}
        />
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full"
            style={{
              width: (month.budget ? Math.min(100, (month.spend * 100) / month.budget) : 0) + "%",
              background: month.remaining < 0 ? "#e11d48" : "var(--ui-mint-text)",
            }}
          />
        </div>
        <p className={muted}>
          {month.days} days reported · Projected month-end spend {money(month.projected)} at the
          observed daily average. Daily headroom divides the remaining budget across today and the
          rest of the month. Missing reports can overstate it.
        </p>
      </section>
      <section className={body}>
        <h2 className="text-base font-semibold">Reallocate daily spend</h2>
        <p>
          {d.from} – {d.to} · {month.coverage} of 7 completed days reported
        </p>
        <p className={muted}>
          Both targets need seven recent days. Reduce spend on targets below goal or affected by
          stockouts. Receivers need ten orders, local availability without stock warnings and ROAS
          above goal after an 18% reduction in returns. Transfers are capped at 20% of the smaller
          daily average. No marketplace changes are sent.
        </p>
        {!d.sources.length || !d.destinations.length ? (
          <p className="ui-surface-2 p-3">
            {d.sources.length} sources · {d.destinations.length} recipients. No eligible pair yet.
            Check reporting coverage, available stock and remaining budget.
          </p>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              send({
                action: "propose",
                source: from,
                destination: to,
                amount: transfer,
                note: new FormData(e.currentTarget).get("note"),
                proof: d.proof,
              });
            }}
          >
            <div className="grid min-w-0 gap-3 md:grid-cols-2">
              {(
                [
                  ["Reduce spend", d.sources, from, setFrom, source, -1],
                  ["Add spend", d.destinations, to, setTo, destination, 1],
                ] as const
              ).map(([title, options, choice, set, item, direction]) => (
                <div className="min-w-0 rounded-xl border workspace-divider p-3" key={title}>
                  <label className="font-semibold">
                    {title}
                    <select
                      className={input + " my-2"}
                      value={choice}
                      onChange={(e) => set(e.target.value)}
                    >
                      <option value="">Choose target</option>
                      {options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  {item && (
                    <>
                      <p className="break-words">{item.label}</p>
                      <p className={muted}>ROAS {x(item.metrics.roas)}</p>
                      <div className="flex flex-wrap items-center gap-2 text-base font-semibold">
                        {money(item.daily)} <ArrowRight size={15} />{" "}
                        {money(item.daily + transfer * direction)}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            {source && destination && (
              <>
                <label>
                  Daily transfer ₹ · Max {money(max)}
                  <input
                    className={input + " mt-1 block sm:max-w-xs"}
                    type="number"
                    step=".01"
                    min=".01"
                    max={max / 100}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </label>
                <p>Estimated daily sales change {money(gain)} · Change in total spend ₹0</p>
                <p className={muted}>
                  This scenario multiplies the transfer by 82% of recipient ROAS minus source ROAS.
                  Actual results may differ.
                </p>
                {write && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      className={input + " flex-1 basis-60"}
                      aria-label="Proposal note"
                      name="note"
                      required
                      minLength={2}
                      maxLength={240}
                      placeholder="Reason for moving spend"
                    />
                    <button className={primary} disabled={busy || gain <= 0 || transfer > max}>
                      Propose transfer
                    </button>
                  </div>
                )}
              </>
            )}
          </form>
        )}
      </section>
      <section className={body}>
        <h2 className="text-base font-semibold">Transfers and results</h2>
        {!d.items.length && <p className={muted}>No recorded transfers yet.</p>}
        {d.items.map((p) => {
          const act = (action: string) => send({ id: p.id, revision: p.revision, action });
          const next = p.state === "Proposed" || p.state === "Approved";
          return (
            <article
              key={p.id}
              className="space-y-2 break-words rounded-xl border workspace-divider p-4"
            >
              <strong>
                {p.state} · {money(p.amount)} per day
              </strong>
              <p>From {p.source.label}</p>
              <p>To {p.destination.label}</p>
              <p className={muted}>
                {p.note} · Estimated daily sales change {money(p.estimatedDailySalesDelta)}
              </p>
              {next && p.changed && (
                <p>Evidence changed. Cancel and propose again using the latest reports.</p>
              )}
              {p.state === "Applied" && (
                <p>
                  {p.start} – {p.finish} · Source {p.sourceDays}/7 days · Recipient{" "}
                  {p.destinationDays}/7 days
                </p>
              )}
              {p.outcome && (
                <>
                  <p>
                    {p.start} – {p.finish} · Seven days after the recorded change compared with the
                    proposal baseline. Other factors may affect these results.
                  </p>
                  <Strip
                    items={[
                      ["Sales change", money(p.outcome.salesChange)],
                      ["Spend change", money(p.outcome.spendChange)],
                      ["ROAS change", x(p.outcome.roasChange)],
                    ]}
                  />
                </>
              )}
              {write && (
                <div className="flex flex-wrap gap-2">
                  {next && (
                    <button
                      className={primary}
                      disabled={busy || p.changed}
                      onClick={() => act(p.state === "Proposed" ? "approve" : "apply")}
                    >
                      {p.state === "Proposed"
                        ? "Approve transfer"
                        : "I applied both changes in the console"}
                    </button>
                  )}
                  {p.state === "Applied" && (
                    <button
                      className={primary}
                      disabled={busy || !p.ready}
                      onClick={() => act("measure")}
                    >
                      Measure results
                    </button>
                  )}
                  {(next || p.state === "Applied") && (
                    <button className={secondary} disabled={busy} onClick={() => act("cancel")}>
                      Cancel transfer
                    </button>
                  )}
                </div>
              )}
              <details>
                <summary className="workspace-action cursor-pointer">Decision history</summary>
                {p.history.map((h) => (
                  <p key={h.at + h.action}>
                    {h.action} ·{" "}
                    {new Date(h.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST ·{" "}
                    {h.by}
                  </p>
                ))}
              </details>
            </article>
          );
        })}
      </section>
    </>
  );
}
