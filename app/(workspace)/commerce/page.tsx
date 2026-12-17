"use client";
import Link from "next/link";
import { useState, useEffect, type ReactNode } from "react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
import { readCsv, csv, download, match } from "./csv";
type Entry = {
  date: string;
  order: string;
  reference: string;
  amount: number;
  provider: string;
  gstin: string;
  channel: string;
  event: string;
  utr: string;
  sale?: string;
  batch?: string;
};
type Order = {
  key: string;
  id: string;
  channel: string;
  gstin: string;
  invoice?: string;
  mode: string;
  delivery: string;
  gross?: number;
  approved: number;
  refund: number;
  fees: number;
  promo: number;
  tax: number;
  disputed: number;
  collected: number;
  payout: number;
  verified: number;
  due: number | null;
  gap: number | null;
  issues: string[];
  canPost: boolean;
  linked: boolean;
  items: Entry[];
};
type Batch = {
  id: string;
  source: string;
  actor: string;
  hash: string;
  createdAt: string;
  status: string;
  note?: string;
  rows: Entry[];
};
type Data = {
  books: number;
  revision: number;
  posting: boolean;
  channels: Record<string, string[]>;
  providers: string[];
  kinds: string[];
  header: string;
  orders: Order[];
  batches: Batch[];
};
const money = (n?: number | null) =>
  n == null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const panel = "min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-5";
const note = "text-xs leading-5 text-slate-600";
const btn =
  "min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50";
const action = "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
const link = "font-semibold text-teal-800 underline underline-offset-4";
const grid = "grid items-start gap-4 xl:grid-cols-2";
const tabs = ["Orders", "Import", "Review", "Channel guide"];
function table(head: string[], rows: ReactNode[][]) {
  return rows.length ? (
    <div className="max-h-[60vh] overflow-auto">
      <table className="w-full text-left text-sm tabular-nums">
        <thead className="sticky top-0 bg-slate-50">
          <tr>
            {head.map((x) => (
              <th className="whitespace-nowrap p-3 text-xs font-semibold text-slate-600" key={x}>
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-slate-100">
              {row.map((v, j) => (
                <td key={j} className="min-w-24 p-3 align-top">
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={note}>No records for this selection.</p>
  );
}
function evidence(rows: Entry[]) {
  return table(
    [
      "Date",
      "Channel",
      "GSTIN",
      "Order",
      "Event",
      "Reference",
      "Amount",
      "Provider",
      "UTR",
      "Invoice fields",
    ],
    rows.map((r) => [
      r.date,
      r.channel,
      r.gstin,
      r.order,
      r.event,
      r.reference,
      money(r.amount),
      r.provider,
      r.utr || "—",
      r.sale ? (
        <details>
          <summary>Show</summary>
          <pre className="whitespace-pre-wrap text-xs">{r.sale}</pre>
        </details>
      ) : (
        "—"
      ),
    ]),
  );
}
function Importer({
  data,
  save,
  busy,
}: {
  data: Data;
  save: (a: Record<string, unknown>) => Promise<void>;
  busy: boolean;
}) {
  const [source, name] = useState(""),
    [file, load] = useState<ReturnType<typeof readCsv>>(),
    [map, assign] = useState<Record<string, string>>({}),
    [fixed, fill] = useState<Record<string, string>>({}),
    [error, fail] = useState("");
  const fields = data.header.split(",");
  const mapped =
    file?.items.map((row) =>
      fields.map((k) => (map[k] === "fixed" ? fixed[k] || "" : map[k] ? row[Number(map[k])] : "")),
    ) || [];
  const used = Object.values(map).filter((x) => x && x !== "fixed");
  const duplicate = used.length !== new Set(used).size;
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Map an Indian statement</h2>
        <button
          className={btn}
          onClick={() => download("india-commerce.csv", data.header + "\r\n")}
        >
          Download template
        </button>
      </div>
      <p>
        Choose a comma-separated UTF-8 file with up to 500 events. Only mapped fields go to the
        server. Use YYYY-MM-DD dates and positive INR amounts with up to two decimals. Delivery and
        RTO use zero.
      </p>
      <p className={note}>
        Keep the original sales channel, GSTIN and order ID on every row. Put the invoice number in
        the order reference. Use a distinct evidence reference for each subsequent event. Select a
        fixed value for files with a single event type, provider or channel.
      </p>
      <input
        className={btn}
        type="file"
        accept=".csv,text/csv"
        aria-label="Statement CSV"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          load(undefined);
          fail("");
          fill({});
          if (!f) return;
          try {
            if (f.size > 4000000) throw Error("Split this file into smaller batches.");
            const parsed = readCsv(await f.text());
            load(parsed);
            name(f.name);
            assign(match(fields, parsed.names));
          } catch (err) {
            fail(err instanceof Error ? err.message : "Unable to parse CSV");
          }
        }}
      />
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      {file && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ kind: "stage", source, csv: csv([fields, ...mapped]) });
          }}
        >
          <label className="block">
            Source reference
            <input
              required
              maxLength={120}
              className={btn + " ml-2"}
              value={source}
              onChange={(e) => name(e.target.value)}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {fields.map((k, i) => (
              <div className="min-w-0 space-y-1" key={k}>
                <label className="text-xs font-semibold">
                  {k}
                  {i < 7 ? " *" : ""}
                  <select
                    className={btn + " block w-full"}
                    aria-label={"Map " + k}
                    required={i < 7}
                    value={map[k]}
                    onChange={(e) => assign({ ...map, [k]: e.target.value })}
                  >
                    <option value="">Skip</option>
                    {file.names.map((x, j) => (
                      <option key={j} value={j}>
                        {x}
                      </option>
                    ))}
                    {["channel", "gstin", "event", "provider", "amount"].includes(k) && (
                      <option value="fixed">Fixed value</option>
                    )}
                  </select>
                </label>
                {map[k] === "fixed" && (
                  <input
                    className={btn + " w-full"}
                    required
                    list={k + "-values"}
                    aria-label={"Fixed " + k}
                    value={fixed[k] || ""}
                    onChange={(e) => fill({ ...fixed, [k]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
          {Object.entries({
            channel: Object.values(data.channels).flat(),
            event: data.kinds,
            provider: data.providers,
          }).map(([k, list]) => (
            <datalist key={k} id={k + "-values"}>
              {list.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
          ))}
          <p className={note}>
            Preview · first five of {mapped.length} rows. Review mapped columns before sending. Due
            date, IGST, CGST, SGST and HSN are optional as a set on order rows and required to post
            an invoice.
          </p>
          {table(fields, mapped.slice(0, 5))}
          {duplicate && <p role="alert">Choose each source column only once.</p>}
          <button disabled={busy || duplicate} className={action}>
            Stage for review
          </button>
        </form>
      )}
      <details className={note}>
        <summary className="cursor-pointer font-semibold">Event guide</summary>
        <p>
          ORDER or COD_ORDER records gross invoice value. DELIVERED and RTO are alternative shipment
          outcomes. REFUND reduces the order amount. COD_COLLECTION records customer cash collected
          by a carrier.
        </p>
        <p>
          FEE_ALLOWED and PROMO_ALLOWED record contractual amounts. FEE_CHARGED and PROMO_CHARGED
          record actual deductions. TCS and TDS record withheld amounts. PAYOUT requires the bank
          UTR and the amount allocated to this order. Split shared settlements into separate rows
          per order.
        </p>
      </details>
    </section>
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="India commerce"
      subtitle="Reconcile sales, marketplace deductions and remittances across Indian channels."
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
  const [d, set] = useState<Data>(),
    [tick, reload] = useState(0),
    [tab, show] = useState(tabs[0]),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [message, tell] = useState(""),
    [channel, choose] = useState(""),
    [gstin, select] = useState(""),
    [query, find] = useState(""),
    [exceptions, filter] = useState(false),
    [key, pick] = useState("");
  function refresh() {
    reload((n) => n + 1);
  }
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    apiFetch<Data>("/api/commerce")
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
  async function save(a: Record<string, unknown>) {
    if (!d || busy) return;
    wait(true);
    fail("");
    tell("");
    try {
      const r = await apiFetch<{ duplicate?: boolean }>("/api/commerce", {
        method: "POST",
        body: JSON.stringify({ ...a, revision: d.revision }),
      });
      tell(
        r.duplicate
          ? "This batch already exists. No rows added."
          : a.kind === "post"
            ? "Sales invoice posted to Finance."
            : a.kind === "stage"
              ? "Batch staged. Review before accepting."
              : "Review saved.",
      );
      if (a.kind === "stage") show("Review");
      refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Operation failed");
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
      <p role="status">Checking orders against receipts…</p>
    );
  const orders = d.orders.filter(
    (x) =>
      (!channel || x.channel === channel) &&
      (!gstin || x.gstin === gstin) &&
      (!exceptions || x.issues.length) &&
      [
        x.id,
        x.invoice,
        x.channel,
        x.delivery,
        ...x.items.flatMap((y) => [y.utr, y.reference, y.provider]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const current = orders.find((x) => x.key === key) ?? orders[0];
  const sum = (f: (x: Order) => number) => orders.reduce((s, x) => s + f(x), 0);
  const total = (f: (x: Order) => number) => money(sum(f));
  const pending = d.batches.filter((x) => x.status === "pending");
  const options = (f: "gstin" | "channel") =>
    [...new Set(d.orders.map((x) => x[f]))].sort().map((x) => <option key={x}>{x}</option>);
  return (
    <div className="min-w-0 space-y-4 break-words text-sm text-slate-800">
      <nav aria-label="Commerce sections" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            className={tab === t ? action : btn}
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              show(t);
              fail("");
              tell("");
            }}
          >
            {t}
            {t === "Review" ? " · " + pending.length : ""}
          </button>
        ))}
        <button className={btn + " ml-auto"} disabled={busy} onClick={refresh}>
          Refresh
        </button>
      </nav>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-teal-800">
          {message}
        </p>
      )}
      {tab === "Import" && <Importer data={d} save={save} busy={busy} />}
      {tab === "Orders" && (
        <>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Sales channel"
              value={channel}
              onChange={(e) => choose(e.target.value)}
              className={btn}
            >
              <option value="">All channels</option>
              {options("channel")}
            </select>
            <select
              aria-label="GSTIN"
              value={gstin}
              onChange={(e) => select(e.target.value)}
              className={btn}
            >
              <option value="">All GSTINs</option>
              {options("gstin")}
            </select>
            <input
              type="search"
              aria-label="Find order"
              className={btn + " flex-1"}
              placeholder="Order, UTR, invoice, carrier…"
              value={query}
              onChange={(e) => find(e.target.value)}
            />
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={exceptions}
                onChange={(e) => filter(e.target.checked)}
              />{" "}
              Needs review
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Reported payouts", total((x) => x.payout)],
              ["Bank verified", total((x) => x.verified)],
              ["Short settlement", total((x) => Math.max(0, x.gap ?? 0))],
              ["Charges above allowance", total((x) => x.disputed)],
            ].map(([title, value], i) => (
              <div
                className={i === 1 ? "rounded-2xl bg-slate-900 p-5 text-white" : panel}
                key={title}
              >
                <p className="text-xs">{title}</p>
                <p className="mt-3 text-lg font-bold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <p className={note}>
            Totals follow your filters. Short settlements can include unpaid orders before their due
            dates. Excess charges can overlap with short settlements. Bank verification requires an
            exact pooled UTR total and matching Finance invoice allocations.
          </p>
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">
                {orders.length} orders · {orders.filter((x) => x.issues.length).length} need review
              </h2>
              {orders.length > 0 && (
                <button
                  className={btn}
                  onClick={() =>
                    download(
                      "india-commerce-review.csv",
                      csv([
                        [
                          "Channel",
                          "GSTIN",
                          "Order",
                          "Invoice",
                          "Expected INR",
                          "Payout INR",
                          "Verified INR",
                          "Gap INR",
                          "Issues",
                        ],
                        ...orders.map((x) => [
                          x.channel,
                          x.gstin,
                          x.id,
                          x.invoice || "",
                          x.due == null ? "" : (x.due / 100).toFixed(2),
                          (x.payout / 100).toFixed(2),
                          (x.verified / 100).toFixed(2),
                          x.gap == null ? "" : (x.gap / 100).toFixed(2),
                          x.issues.join(" / "),
                        ]),
                      ]),
                    )
                  }
                >
                  Export review
                </button>
              )}
            </div>
            {!d.orders.length ? (
              <p>
                Start with a sales statement.{" "}
                <button className={link} onClick={() => show("Import")}>
                  Import a CSV
                </button>
              </p>
            ) : (
              table(
                [
                  "Order",
                  "Channel",
                  "GSTIN",
                  "Mode",
                  "Delivery",
                  "Expected",
                  "Reported",
                  "Verified",
                  "Gap",
                  "Flags",
                ],
                orders.map((x) => [
                  <button key={x.key} className={link} onClick={() => pick(x.key)}>
                    {x.id}
                  </button>,
                  x.channel,
                  x.gstin,
                  x.mode,
                  x.delivery,
                  money(x.due),
                  money(x.payout),
                  money(x.verified),
                  money(x.gap),
                  x.issues.length,
                ]),
              )
            )}
          </section>
          {current && (
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                {current.channel} · {current.id} · {current.invoice || "No invoice"}
              </h2>
              <p>
                {current.gstin} · {current.mode} · {current.delivery}
              </p>
              <ul className="space-y-1 text-amber-900">
                {current.issues.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p>
                Expected {money(current.due)} · Gross {money(current.gross)} less refunds{" "}
                {money(current.refund)}, allowances {money(current.approved)} and withholding{" "}
                {money(current.tax)}. COD returns exclude the invoice amount.
              </p>
              <p>
                Fees {money(current.fees)} · Promotions {money(current.promo)} · Collected on
                delivery {money(current.collected)}
              </p>
              {evidence(current.items)}
              {current.canPost && d.posting && (
                <button
                  className={action}
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Post gross invoice " +
                          current.invoice +
                          " for " +
                          money(current.gross) +
                          " to the Finance journal? Check the tax fields first.",
                      )
                    )
                      void save({ kind: "post", key: current.key, books: d.books });
                  }}
                >
                  Post invoice to Finance
                </button>
              )}
              <p className={note}>
                {current.linked ? "Sales invoice linked. " : ""}Post bank receipts, remittance
                advice, credit notes and fees separately in the{" "}
                <Link className={link} href="/finance">
                  Finance desk
                </Link>
                .
              </p>
            </section>
          )}
        </>
      )}

      {tab === "Review" && (
        <>
          <p className={note}>
            Staged batches do not affect balances. Accepting a batch adds its events to this desk.
            Invoice posting requires a separate action. Voiding preserves the audit history.
          </p>
          {!d.batches.length && (
            <p className={panel}>
              No statements yet.{" "}
              <button className={link} onClick={() => show("Import")}>
                Import a statement
              </button>
            </p>
          )}
          {d.batches.map((x) => (
            <details key={x.id} open={x.status === "pending"} className={panel}>
              <summary className="cursor-pointer">
                <strong>{x.source}</strong> · {x.rows.length} events ·{" "}
                {
                  (
                    {
                      pending: "Pending",
                      accept: "Accepted",
                      reject: "Rejected",
                      void: "Voided",
                    } as Record<string, string>
                  )[x.status]
                }
              </summary>
              <p className={note}>
                {x.createdAt} · {x.actor}
                <br />
                Batch {x.id} · SHA-256 {x.hash}
              </p>
              {evidence(x.rows)}
              {x.note && <p>{x.note}</p>}
              {(x.status === "pending" || x.status === "accept") && (
                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const kind = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
                      ?.value;
                    if (
                      !kind ||
                      (kind === "void" &&
                        !window.confirm("Void the batch and recalculate its orders?"))
                    )
                      return;
                    void save({
                      kind,
                      target: x.id,
                      note: new FormData(e.currentTarget).get("note"),
                    });
                  }}
                >
                  <input
                    name="note"
                    aria-label="Review note"
                    className={btn + " flex-1"}
                    minLength={3}
                    maxLength={300}
                    required
                    placeholder="Evidence checked or correction reason"
                  />
                  {x.status === "pending" ? (
                    <>
                      <button className={action} value="accept" disabled={busy}>
                        Accept batch
                      </button>
                      <button className={btn} value="reject" disabled={busy}>
                        Reject
                      </button>
                    </>
                  ) : (
                    <button className={btn} value="void" disabled={busy}>
                      Void batch
                    </button>
                  )}
                </form>
              )}
            </details>
          ))}
        </>
      )}
      {tab === "Channel guide" && (
        <>
          <section className={panel}>
            <h2 className="font-semibold">Sales channels</h2>
            <p className={note}>
              This desk accepts mapped CSV files and API submissions. Listing a provider does not
              establish an automatic connection.
            </p>
            {table(
              ["Channel type", "Names in statements"],
              [
                ...Object.entries(d.channels).map(([name, values]) => [name, values.join(" · ")]),
                ["Additional partners", "Quick:Name · Retail:Name · Distributor:Name"],
                ["Payments and logistics", d.providers.join(" · ")],
              ],
            )}
            <p className={note}>
              Instamart and Minutes also accept Swiggy Instamart and Flipkart Minutes. Flipkart is a
              separate channel. Use one order ID per invoice and a new ID if the same number is
              reused in another year. Split deliveries should be consolidated before uploading.
            </p>
          </section>
          <div className={grid}>
            <section className={panel}>
              <h2 className="font-semibold">Commerce API</h2>
              <p>
                Create a credential with commerce:submit in the{" "}
                <Link href="/platform" className={link}>
                  Enterprise hub
                </Link>
                . Send JSON with source and csv strings to <code>POST /api/v1/commerce</code> using
                an API key or OAuth. Sandbox calls validate only. Live batches wait for review.
              </p>
              <p className={note}>CSV header</p>
              <code className="block break-all rounded-lg bg-slate-100 p-3 text-xs">
                {d.header}
              </code>
            </section>
            <section className={panel}>
              <h2 className="font-semibold">Finance and partner tools</h2>
              <p>
                Configure TallyPrime, Zoho Books and the Busy Accounting, ERPNext or SAP bridges in{" "}
                <Link className={link} href="/settings?tab=connectors">
                  ERP settings
                </Link>
                . Commerce review never sends a voucher automatically.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link className={link} href="/imports">
                  Quick-commerce imports
                </Link>
                <Link className={link} href="/tax">
                  Statutory reports
                </Link>
                <Link className={link} href="/finance">
                  GSTIN journals
                </Link>
                <Link className={link} href="/portfolio">
                  CA portfolio
                </Link>
                <Link className={link} href="/platform">
                  Partner workspace
                </Link>
              </div>
            </section>
          </div>
          <section className={panel}>
            <h2 className="font-semibold">How to read a settlement</h2>
            <p>
              For prepaid orders, expected cash equals gross less refunds, agreed fees, approved
              trade promotions, TCS and TDS. COD receivables use the invoiced amount after delivery.
              RTO orders paid by COD have no customer receivable. A prepaid RTO needs refund
              evidence.
            </p>
            <p>
              Order and payout amounts are independent of the Finance journal until you post or
              match invoices. The desk checks active journal entries, allocations and returned
              receipts. An order can have a verified payment and still have a shortfall.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
