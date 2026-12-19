"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";

export type ShipmentUpdate = {
  carrier: string;
  tracking: string;
  status?: string;
  at?: string;
  location?: string;
  proof?: string;
};
type Shipment = {
  asn: string;
  seller: string;
  sellerAddress: string;
  sellerGstin: string;
  buyer: string;
  buyerAddress: string;
  place: string;
  sku: string;
  title: string;
  units: number;
  unitPrice: number;
};
export type BillingOption = {
  asn: string;
  po: string;
  platform: string;
  sku: string;
  title: string;
  hsn?: string;
  available: number;
  earliest: string;
  unitPrice: number;
  snapshot?: string;
  batch?: string;
  sold?: number;
};
type Sale = {
  items: (Pick<BillingOption, "po" | "asn" | "sku" | "title" | "unitPrice" | "batch"> & {
    units: number;
  })[];
  parts?: { po: string; amount: number; igst: number; cgst: number; sgst: number }[];
  allocatable: number;
  share?: number;
  id: string;
  kind: string;
  invoice: string;
  gstin: string;
  date: string;
  due: string;
  amount: number;
  balance: number;
  hsn: string;
  igst: number;
  cgst: number;
  sgst: number;
  split: boolean;
  shipment?: Shipment;
};
export type Books = {
  invoices: Sale[];
  payouts: {
    id: string;
    date: string;
    expected: number;
    net: number;
    remaining: number;
    refs: { utr: string; amount: number; invoice: string }[];
  }[];
};
type Props = {
  today: string;
  form: (base: Record<string, unknown>, label: string, children?: ReactNode) => ReactNode;
};
const control =
  "w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 bg-transparent text-sm";
const panel = "rounded-xl border border-slate-200 p-4 space-y-3 text-sm";
const toggle = "cursor-pointer font-semibold text-emerald-700 dark:text-emerald-300";
const money = (n: number) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
function field(name: string, label: string, value?: string, type = "text") {
  return (
    <label className="grid gap-1 min-w-36 flex-1">
      {label}
      <input
        required
        name={name}
        type={type}
        defaultValue={value}
        step={type === "number" ? "0.01" : undefined}
        min={type === "number" ? 0 : undefined}
        className={control}
      />
    </label>
  );
}
function choose(name: string, label: string, options: [string, string][]) {
  return (
    <label className="grid gap-1 min-w-36 flex-1">
      {label}
      <select required name={name} className={control} defaultValue="">
        <option value="" disabled>
          Select
        </option>
        {options.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
export function ShipmentTools({
  ship,
  billing,
  books,
  carriers,
  today,
  form,
}: Props & {
  ship: {
    asn: string;
    model: string;
    state: string;
    tracking: ShipmentUpdate[];
    value: number | null;
  };
  billing: BillingOption[];
  books?: Books;
  carriers: string[];
}) {
  const [reg, ...updates] = ship.tracking;
  return (
    <>
      {reg ? (
        <div className={panel}>
          <strong>
            {reg.carrier} / {reg.tracking}
          </strong>
          {updates.length === 0 && <p>Waiting for the first carrier update</p>}
          {updates.reverse().map((t) => (
            <p key={t.at}>
              {t.status} · {t.location} ·{" "}
              {new Date(t.at!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST{" "}
              {t.proof && " · Proof " + t.proof}
            </p>
          ))}
        </div>
      ) : (
        ["Approved", "Dispatched"].includes(ship.state) &&
        (carriers.length ? (
          <details className={panel}>
            <summary className={toggle}>Link carrier tracking</summary>
            {form(
              { kind: "registerCarrier", asn: ship.asn },
              "Link shipment",
              <>
                {choose(
                  "carrier",
                  "Carrier",
                  carriers.map((c) => [c, c]),
                )}
                {field("tracking", "Tracking number")}
              </>,
            )}
          </details>
        ) : (
          <p>Manual tracking · No carrier feed connected</p>
        ))
      )}
      {books && ["Dispatched", "Delivered", "Received"].includes(ship.state) && (
        <>
          {billing
            .filter((b) => b.asn === ship.asn)
            .map((b) => (
              <Composer
                key={JSON.stringify(b)}
                first={b}
                billing={billing}
                form={form}
                today={today}
              />
            ))}
          {!billing.some((b) => b.asn === ship.asn) &&
            (books.invoices.some((i) => !i.shipment) ? (
              <p>Imported invoice on this PO. Check existing coverage before billing again.</p>
            ) : (
              ship.model === "SOR" && (
                <p className="text-sm">
                  No unbilled sales available. Confirm the GRN and{" "}
                  <Link href="/imports" className={toggle}>
                    import a sale-or-return stock report
                  </Link>{" "}
                  for this PO and SKU.
                </p>
              )
            ))}
        </>
      )}
    </>
  );
}
function Composer({
  first,
  billing,
  today,
  form,
}: Props & { first: BillingOption; billing: BillingOption[] }) {
  const [extra, setExtra] = useState<string[]>([]);
  const [qty, setQty] = useState<Record<string, string>>({});
  const key = (b: BillingOption) => JSON.stringify([b.asn, b.snapshot]);
  const lines = [first, ...billing.filter((b) => extra.includes(key(b)))];
  const hsn = lines.find((b) => b.hsn)?.hsn;
  const options = billing.filter(
    (b) =>
      b.platform === first.platform &&
      (!hsn || !b.hsn || hsn === b.hsn) &&
      !lines.some((l) => l.po === b.po),
  );
  const count = (b: BillingOption) => qty[key(b)] ?? String(b.available);
  const gross = (b: BillingOption) => Number(count(b)) * b.unitPrice;
  return (
    <details className={panel}>
      <summary className={toggle}>
        {first.snapshot ? "Post sale-or-return invoice" : "Post shipment invoice"} · {first.po} ·{" "}
        {money(first.available * first.unitPrice)} {first.batch && " / " + first.batch}
      </summary>
      <p>
        Use one buyer, platform and HSN per invoice. Enter tax amounts in INR for each PO. Confirm
        the PO prices include tax.
      </p>
      {form(
        { kind: "invoice" },
        "Post invoice",
        <>
          {field("invoice", "Invoice number")}
          {field("date", "Invoice date", today, "date")}
          {field("due", "Due date", undefined, "date")}
          {field("seller", "Seller name")}
          {field("sellerGstin", "Seller GSTIN")}
          {field("sellerAddress", "Seller address")}
          {field("buyer", "Buyer name")}
          {field("gstin", "Buyer GSTIN")}
          {field("buyerAddress", "Buyer address")}
          {field("place", "Place of supply")}

          {field("hsn", "HSN", hsn)}
          {lines.map((b, index) => (
            <fieldset
              key={key(b)}
              className="w-full rounded-lg border border-slate-200 p-3 grid gap-2 min-w-0"
            >
              <legend className="font-semibold px-1">
                {b.po} / {b.sku}
              </legend>
              <p>
                {b.title} · {b.asn} · {money(b.unitPrice)} per unit
              </p>
              <input type="hidden" name="asn" value={b.asn} />
              <input type="hidden" name="snapshot" value={b.snapshot || ""} />
              {b.snapshot ? (
                <>
                  <p>
                    Report {b.batch} · {b.sold} sold · {b.available} billable on this shipment ·
                    Earliest invoice {b.earliest}
                  </p>
                  <label>
                    Units to invoice
                    <input
                      className={control}
                      name="units"
                      required
                      type="number"
                      min={1}
                      max={b.available}
                      step={1}
                      value={count(b)}
                      onChange={(e) => setQty({ ...qty, [key(b)]: e.target.value })}
                    />
                  </label>
                </>
              ) : (
                <>
                  <p>{b.available} dispatched units</p>
                  <input type="hidden" name="units" value={b.available} />
                </>
              )}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <label>
                  Gross INR
                  <input
                    readOnly
                    className={control}
                    name="gross"
                    value={(gross(b) / 100).toFixed(2)}
                  />
                </label>
                {["igst", "cgst", "sgst"].map((k) => (
                  <label key={k}>
                    {k.toUpperCase()}
                    <input
                      className={control}
                      type="number"
                      name={k}
                      required
                      min="0"
                      step="0.01"
                      defaultValue="0"
                    />
                  </label>
                ))}
              </div>
              {index > 0 && (
                <button
                  className={toggle}
                  type="button"
                  onClick={() => setExtra(extra.filter((id) => id !== key(b)))}
                >
                  Remove PO
                </button>
              )}
            </fieldset>
          ))}
          {!!options.length && lines.length < 50 && (
            <label className="w-full">
              Add another PO to split this invoice
              <select
                className={control}
                value=""
                onChange={(e) => setExtra([...extra, e.target.value])}
              >
                <option disabled value="">
                  Choose an eligible shipment
                </option>
                {options.map((b) => (
                  <option key={key(b)} value={key(b)}>
                    {b.po} / {b.sku} / {b.asn} / {b.available} units {b.batch}
                  </option>
                ))}
              </select>
            </label>
          )}
          <strong className="w-full text-base">
            {lines.length} {lines.length === 1 ? "PO" : "POs"} · Invoice total{" "}
            {money(lines.reduce((n, l) => n + gross(l), 0))}
          </strong>
        </>,
      )}
    </details>
  );
}
function printInvoice(i: Sale, po: string) {
  const s = i.shipment!;
  const win = window.open("", "_blank");
  if (!win) return window.alert("Allow pop-ups to print this invoice.");
  win.opener = null;
  const doc = win.document;
  doc.title = "Invoice " + i.invoice;
  doc.body.style.cssText =
    "max-width:800px;margin:48px auto;color:#123d34;font:15px/1.6 system-ui;overflow-wrap:anywhere";
  function line(tag: string, text: string) {
    const el = doc.createElement(tag);
    el.textContent = text;
    doc.body.append(el);
  }
  line("h1", "Invoice " + i.invoice);
  line("p", "Issued " + i.date + " / Due " + i.due);
  line("h2", "From " + s.seller);
  line("p", s.sellerAddress + " · GSTIN " + s.sellerGstin);
  line("h2", "Bill to " + s.buyer);
  line("p", s.buyerAddress + " · GSTIN " + i.gstin + " · Place of supply " + s.place);
  line("hr", "");
  for (const item of i.items) {
    line("h2", item.title + " / " + item.sku + " / HSN " + i.hsn);
    line(
      "p",
      "PO " +
        (item.po || po) +
        " / Shipment " +
        item.asn +
        (item.batch ? " / Sales report " + item.batch : ""),
    );
    line(
      "p",
      item.units +
        " units at " +
        money(item.unitPrice) +
        " including taxes = " +
        money(item.units * item.unitPrice),
    );
    const part = i.parts?.find((p) => p.po === item.po);
    if (part)
      line(
        "p",
        "IGST " + money(part.igst) + " / CGST " + money(part.cgst) + " / SGST " + money(part.sgst),
      );
  }
  line("p", "Taxable value " + money(i.amount - i.igst - i.cgst - i.sgst));
  line("p", "IGST " + money(i.igst) + " · CGST " + money(i.cgst) + " · SGST " + money(i.sgst));
  line("hr", "");
  line("h2", "Total " + money(i.amount));
  win.print();
}
export function OrderFinance({ books, po, form, today }: Props & { books: Books; po: string }) {
  const [existing, setExisting] = useState(false);
  const open = books.invoices.filter((i) => i.allocatable > 0 && i.kind === "SALE");
  const available = books.payouts.filter((p) => p.remaining > 0);
  return (
    <section className={panel}>
      <div className="flex justify-between flex-wrap">
        <strong>Invoices & receipts</strong>
        <Link href="/finance" className={toggle}>
          Open Finance
        </Link>
      </div>
      {!books.invoices.length && <p>No posted invoice</p>}
      {books.invoices.map((i) => (
        <div key={i.id} className="border-t pt-2 border-slate-200">
          <strong>
            {i.invoice} · {money(i.amount)}
          </strong>{" "}
          · Due {i.due}
          <p>
            Invoice balance {money(i.balance)} {i.split && "across split orders"}
          </p>
          {i.split && (
            <p>
              This PO share {money(i.share!)} · Available to allocate {money(i.allocatable)}
            </p>
          )}
          {i.items
            .filter((l) => l.batch)
            .map((l) => (
              <p key={l.asn}>
                {l.po} / {l.units} units billed from report {l.batch}
              </p>
            ))}
          {i.shipment && (
            <button type="button" className={toggle} onClick={() => printInvoice(i, po)}>
              Print posted invoice
            </button>
          )}
        </div>
      ))}
      {!books.payouts.length && <p>No payout recorded</p>}
      {books.payouts.map((p) => (
        <div key={p.id} className="border-t pt-2 border-slate-200">
          <strong>
            Payout · {p.date} · {money(p.net)}
          </strong>
          <p>
            Expected {money(p.expected)} · Unallocated {money(p.remaining)}
          </p>
          {p.refs.map((r, j) => (
            <p key={j}>
              UTR {r.utr} · {r.invoice} · {money(r.amount)}
            </p>
          ))}
        </div>
      ))}
      {!!open.length && !!available.length && (
        <details className="space-y-3">
          <summary className={toggle}>Allocate bank receipt</summary>
          <label>
            <input
              type="checkbox"
              checked={existing}
              onChange={(e) => setExisting(e.target.checked)}
            />{" "}
            Use a receipt already in Finance
          </label>
          {form(
            { kind: "settle", mode: existing ? "existing" : "new" },
            "Record allocation",
            <>
              {choose(
                "saleId",
                "Invoice",
                open.map((i) => [i.id, i.invoice + " / " + money(i.allocatable)]),
              )}
              {choose(
                "payout",
                "Payout",
                available.map((p) => [p.id, p.date + " / " + money(p.remaining) + " / " + p.id]),
              )}
              {!existing && (
                <>
                  {field("bank", "Bank")}
                  <label className="grid gap-1 flex-1 min-w-36">
                    Full receipt INR (optional)
                    <input
                      name="receipt"
                      className={control}
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Defaults to cash"
                    />
                  </label>
                  <p className="w-full">
                    For a shared UTR, enter the full receipt once. Allocate this PO’s cash below and
                    use the existing receipt for the next PO.
                  </p>
                </>
              )}
              {field("utr", "Bank UTR")}
              {field("reference", "Advice reference")}
              {field("date", "Allocation date", today, "date")}
              {field("amount", "Cash INR", undefined, "number")}
              {field("tcs", "TCS INR", "0", "number")}
              {field("tds", "TDS INR", "0", "number")}
            </>,
          )}
        </details>
      )}
    </section>
  );
}
