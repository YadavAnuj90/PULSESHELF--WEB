"use client";
import { useState } from "react";
import { Calculator, ChartNoAxesCombined, MapPin, Tags, ScanLine } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Capture = {
  at: string;
  mrp: number;
  price: number;
  discount: number;
  pack: string;
  promo: string;
  stock: boolean | null;
  conflict: boolean;
  source: string;
  batch: string;
};
type Listing = {
  scope: string;
  proof: string;
  brand: string;
  sku: string;
  own: boolean;
  title: string;
  platform: string;
  city: string;
  pin: string;
  pack: string;
  unit: string;
  unitPrice: number;
  linkedSku: string;
  manual: boolean;
  choices: string[];
  status: string;
  movement: number | null;
  delta7d: number | null;
  delta30d: number | null;
  promo: string;
  observedDays: number;
  promoDays: number;
  min: number | null;
  max: number | null;
  history: Capture[];
};
type Event = {
  action: string;
  at: string;
  note?: string;
  target?: number;
  baseline?: number;
  price?: number;
  matched?: boolean;
  observedAt?: string;
  pack?: string;
};
type Rival = {
  scope: string;
  brand: string;
  sku: string;
  pack: string;
  price: number;
  equivalent: number;
  unitPrice: number;
  stockKnown: boolean;
  promo: string;
  observedAt: string;
  deltaPct: number;
  flagged: boolean;
};
export type Market = {
  scope: string;
  proof: string;
  platform: string;
  city: string;
  pinCode: string;
  ownSkuCode: string;
  packLabel: string;
  observedAt: string;
  status: string;
  ownSellingPricePaisa: number;
  ownMrpPaisa: number;
  unit: string;
  floor: number;
  cap: number;
  underCutPct: number;
  stockKnown: boolean;
  rule?: { floor: number };
  below: boolean;
  recommendation: string;
  comparisons: Rival[];
  decisions: Event[];
};
export type PriceAnalysis = {
  listings: Listing[];
  parityMatrix: Market[];
  quality: {
    stale: number;
    future: number;
    unavailable: number;
    conflicts: number;
    unmatched: number;
  };
  spreads: {
    type: string;
    from: string;
    to: string;
    sku: string;
    low: number;
    high: number;
    pct: number;
    flagged: boolean;
  }[];
};
type Simulation = {
  fee: number;
  minimum: number;
  previous: number;
  contribution: number;
  margin: number;
  volumeLiftPct: number | null;
  reason: string | null;
};

const tabs = [
  ["Price matches", ScanLine],
  ["Movements", ChartNoAxesCombined],
  ["Promotions", Tags],
  ["Markets", MapPin],
  ["Price tests", Calculator],
] as const;
const money = (v: number | null | undefined) =>
  v == null ? "—" : (v / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const date = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }) + " IST";
const move = (value: number | null) =>
  value === null ? "—" : (value > 0 ? "+" : "") + money(value);
const place = (r: Market) => [r.ownSkuCode, r.platform, r.city, r.pinCode, r.packLabel].join(" · ");
const btn =
  "inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50";
const field =
  "min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-slate-900";
const table =
  "w-full whitespace-nowrap text-left tabular-nums [&_th]:font-medium [&_th]:text-slate-600 [&_th]:bg-slate-50 [&_td]:border-b [&_td]:border-slate-100 [&_td]:p-3 [&_th]:p-3";
const endpoint = "/api/growth/pricing/decisions";
const paise = (n: string) => Math.round(Number(n) * 100);
type Commit = (action: object) => Promise<void>;

function TestForm({ row: r, commit, write }: { row: Market; commit: Commit; write: boolean }) {
  const [price, setPrice] = useState(
    String((r.comparisons[0]?.equivalent ?? r.ownSellingPricePaisa) / 100),
  );
  const [cost, setCost] = useState("");
  const [fee, setFee] = useState("0");
  const [margin, setMargin] = useState("15");
  const [preview, setPreview] = useState<{ input: string; data: Simulation }>();
  const [pending, setPending] = useState(false);
  const [warning, setWarning] = useState("");
  const base = { scope: r.scope, proof: r.proof };
  const model = {
    ...base,
    price: paise(price),
    cap: r.cap,
    cost: paise(cost),
    feePct: Number(fee),
    marginPct: Number(margin),
  };
  const input = JSON.stringify(model);
  const result = preview?.input === input && price && cost && fee && margin ? preview.data : null;
  const active = r.decisions[0]?.action === "plan" ? r.decisions[0] : null;
  async function calculate() {
    setPending(true);
    setWarning("");
    try {
      const res = await apiFetch<{ simulation: Simulation }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ ...model, action: "preview" }),
      });
      setPreview({ input, data: res.simulation });
    } catch (e) {
      setWarning(e instanceof Error ? e.message : "Simulation failed.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-slate-50 p-3 leading-6">
        {r.status === "Conflict" ? (
          <strong>Conflicting quotes</strong>
        ) : (
          <strong>
            {r.status} {money(r.ownSellingPricePaisa)} · MRP {money(r.ownMrpPaisa)} · Floor{" "}
            {money(r.floor)}
          </strong>
        )}
        <p>{r.recommendation}</p>
        <p>Rules apply to this SKU and PIN. A saved rule takes priority over the filters.</p>
      </div>
      {write && !active && r.status !== "Conflict" && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void commit({
              ...base,
              action: "rule",
              cap: Number(form.get("cap")),
              undercut: Number(form.get("gap")),
              floor: paise(String(form.get("floor"))),
            });
          }}
        >
          <label>
            Discount cap %
            <input
              className={field + " mt-1 block w-28"}
              name="cap"
              type="number"
              min="1"
              max="90"
              required
              defaultValue={r.cap}
            />
          </label>
          <label>
            Undercut %
            <input
              className={field + " mt-1 block w-28"}
              name="gap"
              type="number"
              min="1"
              max="90"
              required
              defaultValue={r.underCutPct}
            />
          </label>
          <label>
            Minimum ₹
            <input
              className={field + " mt-1 block w-28"}
              name="floor"
              type="number"
              min="0"
              step=".01"
              required
              defaultValue={(r.rule?.floor ?? 0) / 100}
            />
          </label>
          <button className={btn}>Save rule</button>
        </form>
      )}
      {active && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-amber-900">
          <p className="flex-1 basis-52">
            Pending verification · Target {money(active.target)}. Import a newer quote for the same
            pack to check its displayed price.
          </p>
          {write && (
            <>
              <button
                className={btn}
                disabled={
                  r.status !== "Current" || r.observedAt <= active.at || active.pack !== r.packLabel
                }
                onClick={() => void commit({ ...base, action: "measure" })}
              >
                Verify price
              </button>
              <button className={btn} onClick={() => void commit({ ...base, action: "cancel" })}>
                Cancel test
              </button>
            </>
          )}
        </div>
      )}
      {write && !active && r.status === "Current" && (
        <>
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h4 className="text-sm font-bold">Contribution simulator</h4>
            <p>
              Enter the per-pack costs you bear, including any fixed deductions. The percentage fee
              applies to the selling price. Cost inputs are used for this preview only.
            </p>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void calculate();
              }}
            >
              {(
                [
                  ["Test price ₹", price, setPrice],
                  ["Cost per pack ₹", cost, setCost],
                  ["Fee %", fee, setFee],
                  ["Target margin %", margin, setMargin],
                ] as const
              ).map(([label, value, set], i) => (
                <label key={label}>
                  {label}
                  <input
                    className={field + " mt-1 block w-32"}
                    required
                    type="number"
                    step={i < 2 ? "0.01" : "1"}
                    min={i === 0 ? 0.01 : 0}
                    max={i < 2 ? 500000 : 90}
                    value={value}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
              ))}
              <button disabled={pending} className={btn}>
                Calculate margin
              </button>
            </form>
            {warning && (
              <p role="alert" className="text-rose-700">
                {warning}
              </p>
            )}
            {result && (
              <>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                  {[
                    ["Fee", money(result.fee)],
                    ["Current contribution", money(result.previous)],
                    ["Test contribution", money(result.contribution)],
                    ["Test margin", result.margin + "%"],
                    ["Minimum price", money(result.minimum)],
                  ].map(([k, v]) => (
                    <div className="rounded-lg bg-slate-50 p-3" key={k}>
                      {k}
                      <p className="mt-1 text-sm font-bold">{v}</p>
                    </div>
                  ))}
                </div>
                {result.volumeLiftPct !== null && (
                  <p>
                    To preserve total contribution, unit sales must increase by{" "}
                    {result.volumeLiftPct}% at this price.
                  </p>
                )}
                {result.reason ? (
                  <p className="font-bold text-rose-700">{result.reason}</p>
                ) : (
                  <form
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commit({
                        ...model,
                        action: "plan",
                        note: new FormData(e.currentTarget).get("note"),
                      });
                    }}
                  >
                    <input
                      className={field + " flex-1 basis-52"}
                      aria-label="Price test note"
                      placeholder="Reason for testing this price"
                      name="note"
                      minLength={2}
                      maxLength={240}
                      required
                    />
                    <button className={btn}>Record price test</button>
                  </form>
                )}
              </>
            )}
          </div>
        </>
      )}
      <p>
        Recording a test never changes a marketplace price. A later quote verifies the displayed
        price only. Sales and margin outcomes require separate sales data.
      </p>
      {r.decisions.map((d, i) => (
        <div key={i} className="break-words border-t border-slate-100 pt-3">
          <strong>
            {d.action === "plan"
              ? "Test recorded"
              : d.action === "measure"
                ? d.matched
                  ? "Target observed"
                  : "Different price observed"
                : "Test cancelled"}
          </strong>{" "}
          · {date(d.at)} · Target {money(d.target)}
          {d.baseline != null && " · Baseline " + money(d.baseline)}
          {d.price != null && " · Observed " + money(d.price)} {d.note && <p>{d.note}</p>}
        </div>
      ))}
    </div>
  );
}

export default function PriceLab({
  data,
  canWrite,
  reload,
  loading,
}: {
  data: PriceAnalysis;
  canWrite: boolean;
  reload: () => Promise<void>;
  loading: boolean;
}) {
  const [tab, select] = useState("Price matches");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [key, pick] = useState("");
  const [limit, show] = useState(8);
  const [onlyChanges, filter] = useState(false);
  const { listings, spreads, quality: q, parityMatrix: rows } = data;
  const row = rows.find((r) => r.scope === key) ?? rows[0];
  const visible = onlyChanges
    ? listings.filter((l) =>
        tab === "Promotions" ? ["Started", "Changed", "Ended"].includes(l.promo) : !!l.movement,
      )
    : listings;
  const count =
    tab === "Markets"
      ? spreads.length
      : tab === "Price matches"
        ? rows.length
        : tab === "Price tests"
          ? Math.min(1, rows.length)
          : visible.length;
  async function commit(payload: object) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch(endpoint, { method: "POST", body: JSON.stringify(payload) });
      await reload();
      setNotice("Pricing record saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  function change(name: string) {
    select(name);
    show(8);
    filter(false);
    setError("");
    setNotice("");
  }
  return (
    <section
      className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 sm:p-5"
      aria-label="Pricing intelligence"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-950">Pricing intelligence</h2>
          <p className="mt-1">Latest quotes by marketplace, SKU and PIN</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map(([name, Icon]) => (
            <button
              key={name}
              onClick={() => change(name)}
              aria-pressed={tab === name}
              className={
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 font-semibold " +
                (tab === name ? "bg-white text-emerald-800 shadow-sm" : "hover:text-slate-950")
              }
            >
              <Icon size={14} />
              {name}
            </button>
          ))}
        </div>
      </div>
      {!!(q.stale + q.unmatched + q.future + q.conflicts + q.unavailable) && (
        <p className="rounded-lg bg-amber-50 p-3 leading-5 text-amber-900">
          {q.stale} stale · {q.conflicts} conflicting · {q.unavailable} out of stock · {q.unmatched}{" "}
          unlinked · {q.future} future rows ignored. Review captures and link competitors in
          Movements.
        </p>
      )}
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-emerald-700">
          {notice}
        </p>
      )}
      <fieldset disabled={busy || loading} className="min-w-0 space-y-3">
        {tab === "Price matches" && (
          <>
            <p>
              Each comparison uses the latest fresh quotes in the same PIN. Equivalent price scales
              the rival pack to your quantity. Unknown stock means the price was observed but
              availability is unverified.
            </p>
            {rows.slice(0, limit).map((r) => (
              <article key={r.scope} className="space-y-3 rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1 basis-52 break-words">
                    <h3 className="font-bold text-slate-950">{place(r)}</h3>
                    <p>
                      {date(r.observedAt)} · {r.status}
                      {r.status === "Current" && !r.stockKnown ? " · Stock unverified" : ""}
                    </p>
                  </div>
                  <div>
                    Price
                    <p className="font-bold">
                      {r.status === "Conflict" ? "—" : money(r.ownSellingPricePaisa)}
                    </p>
                  </div>
                  <div>
                    Floor
                    <p className="font-bold">{r.status === "Conflict" ? "—" : money(r.floor)}</p>
                  </div>
                  <button
                    className={btn}
                    onClick={() => {
                      pick(r.scope);
                      change("Price tests");
                    }}
                  >
                    {canWrite ? "Model price" : "View tests"}
                  </button>
                </div>
                <p
                  className={
                    "rounded-lg p-2 " + (r.below ? "bg-rose-50 text-rose-900" : "bg-slate-50")
                  }
                >
                  {r.recommendation}
                </p>
                {!!r.comparisons.length && (
                  <div className="overflow-auto">
                    <table className={table}>
                      <thead>
                        <tr>
                          {[
                            "Competitor",
                            "Pack price",
                            "Per " + r.unit,
                            "Equivalent price",
                            "Price gap",
                            "Promotion",
                            "Captured",
                          ].map((t) => (
                            <th key={t}>{t}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {r.comparisons.map((c) => (
                          <tr key={c.scope}>
                            <td>
                              <strong>{c.brand}</strong> · {c.sku}
                              {!c.stockKnown && <p>Stock unverified</p>}
                            </td>
                            <td>
                              {money(c.price)} · {c.pack}
                            </td>
                            <td>{money(c.unitPrice)}</td>
                            <td>{money(c.equivalent)}</td>
                            <td className={c.flagged ? "font-bold text-rose-700" : ""}>
                              {Math.abs(c.deltaPct)}%{" "}
                              {c.deltaPct > 0 ? "cheaper" : c.deltaPct < 0 ? "higher" : "equal"}
                            </td>
                            <td>{c.promo || "—"}</td>
                            <td>{date(c.observedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </>
        )}
        {(tab === "Movements" || tab === "Promotions") && (
          <>
            <div className="flex flex-wrap justify-between gap-2">
              <p className="max-w-2xl leading-5">
                {tab === "Promotions"
                  ? "Promo days count a markdown or a promotion tag on the last comparable capture of each observed day in the 30 days ending with this quote. Missing days are excluded."
                  : "Changes compare the same pack and PIN with the prior quote and the final quote on the exact reference day in IST. Link rival SKUs to compare them."}
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={onlyChanges}
                  onChange={(e) => filter(e.target.checked)}
                />{" "}
                Changes only
              </label>
            </div>
            {visible.slice(0, limit).map((l) => (
              <article key={l.scope} className="space-y-3 rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1 basis-52 break-words">
                    <strong>
                      {l.brand} · {l.sku} · {l.pack}
                    </strong>
                    <p>
                      {l.platform} · {l.city} · {l.pin} · {l.status}
                    </p>
                    <p>{date(l.history[0].at)}</p>
                  </div>
                  {tab === "Movements" ? (
                    <>
                      {[
                        ["Price", l.status === "Conflict" ? "—" : money(l.history[0].price)],
                        ["Previous Δ", move(l.movement)],
                        ["7d Δ", move(l.delta7d)],
                        ["30d Δ", move(l.delta30d)],
                      ].map(([label, v]) => (
                        <div key={label}>
                          {label}
                          <p className="font-bold">{v}</p>
                        </div>
                      ))}
                      {!l.own &&
                        (canWrite ? (
                          <label>
                            Compare with
                            <select
                              className={field + " ml-1"}
                              aria-label={"Link " + l.sku}
                              value={l.choices.includes(l.linkedSku) ? l.linkedSku : ""}
                              onChange={(e) =>
                                void commit({
                                  action: "map",
                                  scope: l.scope,
                                  proof: l.proof,
                                  sku: e.target.value,
                                })
                              }
                            >
                              <option value="">Unlinked</option>
                              {l.choices.map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <span>{l.linkedSku || "Unlinked"}</span>
                        ))}
                    </>
                  ) : (
                    <>
                      <div>
                        Promotion<p className="font-bold">{l.promo}</p>
                      </div>
                      <div>
                        Offer
                        <p className="font-bold">
                          {l.status === "Conflict"
                            ? "—"
                            : l.history[0].promo || l.history[0].discount + "% off"}
                        </p>
                      </div>
                      <div>
                        Promo days
                        <p className="font-bold">
                          {l.promoDays} / {l.observedDays}
                        </p>
                      </div>
                      <div>
                        30d range
                        <p className="font-bold">
                          {money(l.min)} – {money(l.max)}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                <details>
                  <summary className="cursor-pointer font-semibold text-emerald-800">
                    Quote history ({l.history.length})
                  </summary>
                  <div className="mt-2 max-h-64 overflow-auto">
                    <table className={table}>
                      <thead>
                        <tr>
                          {[
                            "Captured",
                            "Pack",
                            "MRP",
                            "Price",
                            "Discount",
                            "Promotion",
                            "Stock",
                            "Source batch",
                          ].map((t) => (
                            <th key={t}>{t}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {l.history.map((h) => (
                          <tr key={h.at}>
                            <td>{date(h.at)}</td>
                            {h.conflict ? (
                              <td colSpan={7}>Conflicting source quotes</td>
                            ) : (
                              <>
                                <td>{h.pack}</td>
                                <td>{money(h.mrp)}</td>
                                <td>{money(h.price)}</td>
                                <td>{h.discount}%</td>
                                <td>{h.promo || "—"}</td>
                                <td>
                                  {h.stock === null
                                    ? "Unknown"
                                    : h.stock
                                      ? "Available"
                                      : "Out of stock"}
                                </td>
                                <td>
                                  {h.source} · {h.batch}
                                </td>
                              </>
                            )}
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
        {tab === "Markets" && (
          <>
            <p>
              Same SKU and pack only. Cities compare the lowest observed price in each city.
              Marketplace comparisons use the same PIN. Spread is measured against the lower price.
            </p>
            <div className="overflow-auto">
              <table className={table}>
                <thead>
                  <tr>
                    {["Compare", "SKU", "Low market", "Low", "High market", "High", "Spread"].map(
                      (t) => (
                        <th key={t}>{t}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {spreads.slice(0, limit).map((s, i) => (
                    <tr key={i}>
                      <td>{s.type}</td>
                      <td>{s.sku}</td>
                      <td>{s.from}</td>
                      <td>{money(s.low)}</td>
                      <td>{s.to}</td>
                      <td>{money(s.high)}</td>
                      <td className={s.flagged ? "font-bold text-rose-700" : ""}>{s.pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tab === "Price tests" && row && (
          <>
            <select
              className={field}
              aria-label="Price test listing"
              value={row.scope}
              onChange={(e) => pick(e.target.value)}
            >
              {rows.map((r) => (
                <option key={r.scope} value={r.scope}>
                  {place(r)}
                  {r.decisions[0]?.action === "plan" ? " · Pending" : ""}
                </option>
              ))}
            </select>
            <TestForm
              key={[row.proof, row.cap, row.underCutPct, row.comparisons[0]?.equivalent].join(":")}
              row={row}
              commit={commit}
              write={canWrite}
            />
          </>
        )}
        {!count && (
          <p className="rounded-lg bg-slate-50 p-4">
            No matching data for this view. Check the filters and source captures.
          </p>
        )}
        {tab !== "Price tests" && count > limit && (
          <button className={btn} onClick={() => show(limit + 15)}>
            Show more ({count - limit})
          </button>
        )}
      </fieldset>
    </section>
  );
}
