"use client";
import Link from "next/link";
import type { OmsOrder, MarketplaceRule, Backorder } from "./page";
type Props = {
  busy: boolean;
  act: (path: string, body: Record<string, unknown>, message: string) => Promise<boolean>;
};
const field =
  "mt-1 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900";
const btn = "rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white disabled:opacity-50";
const box = "rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 space-y-3";
const value = (d: FormData, name: string) => String(d.get(name) ?? "").trim();
const next: Record<string, [string, string]> = {
  Reserved: ["pick", "Confirm pick"],
  Picked: ["pack", "Confirm packing"],
  Packed: ["inspect", "Submit inspection"],
  Inspected: ["approve", "Approve QC"],
  Approved: ["dispatch", "Dispatch"],
  Dispatched: ["deliver", "Record delivery"],
  Delivered: ["receive", "Link GRN"],
};
export function Execution({
  o,
  revision,
  today,
  act,
  busy,
}: Props & { o: OmsOrder; revision: string; today: string }) {
  const endpoint = "/api/operations/oms/orders/" + encodeURIComponent(o.key);
  const supply = (action: Record<string, unknown>) =>
    act("/api/supply", { revision, action }, "Order and stock records updated.");
  const active = !["Fulfilled", "Cancelled", "Rejected"].includes(o.state);
  return (
    <section className={box}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-950">
          {o.state} · {o.remaining} unallocated · {o.source}
        </h3>
        <Link
          className="font-semibold text-emerald-800 underline"
          href={"/supply?order=" + encodeURIComponent(o.po)}
        >
          Supply desk
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {o.financeStatus && (
          <>
            <span>Finance · {o.financeStatus}</span>
            <Link className="font-semibold text-emerald-800 underline" href={"/operations?order=" + encodeURIComponent(o.po)}>
              Invoices &amp; settlement
            </Link>
          </>
        )}
        <Link className="font-semibold text-emerald-800 underline" href="/operations?tab=returns">
          Returns &amp; credits
        </Link>
      </div>
      {o.appointment && (
        <p>
          Dock · {o.appointment.hubName} / {o.appointment.dockBay} ·{" "}
          {new Date(o.appointment.slotStart).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST ·{" "}
          {o.appointment.confirmationRef}
        </p>
      )}
      {o.warnings.map((w) => (
        <p className="text-amber-800" key={w}>
          {w}
        </p>
      ))}
      {o.cancelled && (
        <p>
          Cancelled by {o.cancelled.cancelledBy} · {o.cancelled.reason}
        </p>
      )}
      {active && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void act(
              endpoint + "/priority",
              { priority: d.get("priority"), reason: value(d, "reason") },
              "Priority updated.",
            );
          }}
        >
          <label>
            Priority
            <select className={field} name="priority" defaultValue={o.priority}>
              {["P1_CRITICAL", "P2_HIGH", "P3_STANDARD", "P4_LOW"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="grow">
            Reason
            <input className={field} required minLength={2} name="reason" />
          </label>
          <button className={btn} disabled={busy}>
            Update priority
          </button>
        </form>
      )}
      {active && o.state === "Received" && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const kind = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") || "accept";
            void supply({ kind, po: o.id, due: d.get("due"), evidence: value(d, "ref") });
          }}
        >
          <label>
            Due date
            <input type="date" name="due" className={field} required defaultValue={today} />
          </label>
          <label className="grow">
            Decision reference
            <input name="ref" required className={field} />
          </label>
          <button className={btn} disabled={busy} value="accept">
            Accept order
          </button>
          <button className="p-2 font-semibold text-rose-700" disabled={busy} value="reject">
            Reject order
          </button>
        </form>
      )}
      {active && o.state !== "Received" && o.remaining > 0 && (
        <form
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void supply({
              kind: "reserve",
              po: o.id,
              qty: Number(d.get("qty")),
              warehouse: value(d, "wh"),
              appointment: d.get("arrival"),
              dispatch: d.get("dispatch"),
              evidence: value(d, "ref"),
            });
          }}
        >
          <label>
            Warehouse
            <input name="wh" className={field} required />
          </label>
          <label>
            Reserve units
            <input type="number" name="qty" min="1" max={o.remaining} className={field} required />
          </label>
          <label>
            Dispatch date
            <input
              type="date"
              name="dispatch"
              min={today}
              defaultValue={today}
              className={field}
              required
            />
          </label>
          <label>
            Hub arrival
            <input
              type="date"
              name="arrival"
              min={today}
              defaultValue={
                o.appointment
                  ? new Date(Date.parse(o.appointment.slotStart) + 19800000).toISOString().slice(0, 10)
                  : o.due || today
              }
              className={field}
              required
            />
          </label>
          <label>
            Allocation reference
            <input name="ref" required className={field} />
          </label>
          <button className={btn + " self-end"} disabled={busy}>
            Reserve shipment
          </button>
        </form>
      )}
      {o.shipments.map((s) => {
        const step = next[s.state];
        return (
          <form
            key={s.asn + s.state}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const kind = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") || step[0];
              void supply({
                kind,
                asn: s.asn,
                evidence: value(d, "ref"),
                ...(kind === "inspect"
                  ? {
                      scans: s.picks.map((p, i) => ({
                        lot: p.lot,
                        batch: value(d, "batch" + i),
                        ean: value(d, "ean" + i),
                        mrp: value(d, "mrp" + i),
                        label: d.has("label" + i),
                      })),
                    }
                  : {}),
                ...(kind === "receive"
                  ? { grn: d.get("grn"), accepted: s.picks.map((_, i) => Number(d.get("accepted" + i))) }
                  : {}),
              });
            }}
          >
            <strong>
              {s.asn} · {s.state} · {s.qty} units
            </strong>
            <p>
              Dispatch {s.dispatch} · Arrival {s.appointment}
            </p>
            {s.picks.map((p, i) => (
              <div key={p.lot}>
                <p>
                  {p.warehouse} · Batch {p.batch} · {p.qty} units
                </p>
                {s.state === "Packed" && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input className={field} name={"batch" + i} placeholder="Printed batch" required />
                    <input className={field} name={"ean" + i} placeholder="Scan EAN-13" required />
                    <input className={field} name={"mrp" + i} placeholder="Printed MRP" required />
                    <label>
                      <input type="checkbox" name={"label" + i} required /> Label verified
                    </label>
                  </div>
                )}
                {s.state === "Delivered" && (
                  <label>
                    Accepted units
                    <input
                      className={field}
                      type="number"
                      min={0}
                      max={p.qty}
                      name={"accepted" + i}
                      required
                    />
                  </label>
                )}
              </div>
            ))}
            {s.state === "Delivered" && (
              <label>
                Receipt
                <select className={field} name="grn" required>
                  <option value="">Choose a GRN</option>
                  {o.grns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.id} · {g.qty} accepted
                    </option>
                  ))}
                </select>
              </label>
            )}
            {step && (
              <div className="flex flex-wrap items-end gap-2">
                <label className="grow">
                  Shipment reference
                  <input className={field} name="ref" required />
                </label>
                <button disabled={busy} className={btn} value={step[0]}>
                  {step[1]}
                </button>
                {!["Dispatched", "Delivered"].includes(s.state) && (
                  <button
                    disabled={busy}
                    className="p-2 text-rose-700"
                    type="button"
                    onClick={(e) => {
                      const ref = e.currentTarget.form!.elements.namedItem("ref") as HTMLInputElement;
                      if (ref.reportValidity())
                        void supply({ kind: "cancel", asn: s.asn, evidence: ref.value });
                    }}
                  >
                    Cancel shipment
                  </button>
                )}
              </div>
            )}
          </form>
        );
      })}
      <details>
        <summary className="cursor-pointer font-semibold">Scans, evidence and change history</summary>
        {o.barcodeScans.map((s, i) => (
          <p key={i}>
            {s.at} · {s.asn || "SKU check"} · Batch {s.batchNumber} · {s.qty} units · {s.matched ? "Matched" : "Mismatch"}
          </p>
        ))}
        {o.pods.map((p) => (
          <p key={p.id}>
            {p.asn} · {p.label} · {p.refOrUrl} · Reference digest {p.sha256}
          </p>
        ))}
        {o.shortSupply.map((r) => (
          <p key={r.id}>
            {r.recordedAt} · {r.shortUnits} short · {r.reason}
          </p>
        ))}
        {o.revisions.map((r, i) => (
          <p key={i}>
            {r.at} · {r.by} · {r.field} {r.from} → {r.to} · {r.reason}
          </p>
        ))}
      </details>
    </section>
  );
}
export function BackorderForm({ b, act, busy }: Props & { b: Backorder }) {
  if (!["ALLOCATED", "OPEN"].includes(b.status)) return null;
  return (
    <form
      className="mt-2 grid gap-2 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        void act(
          "/api/operations/oms/backorders/" + b.id,
          {
            status: d.get("status"),
            expectedRestockDate: d.get("eta") || undefined,
            note: value(d, "note"),
          },
          "Backorder updated.",
        );
      }}
    >
      <label>
        Backorder status
        <select className={field} name="status" defaultValue={b.status}>
          {["OPEN", "ALLOCATED", "FULFILLED", "CANCELLED"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Restock ETA
        <input className={field} type="date" name="eta" defaultValue={b.expectedRestockDate} />
      </label>
      <input className={field} placeholder="Backorder update note" name="note" minLength={2} required />
      <button className={btn} disabled={busy}>
        Save backorder
      </button>
    </form>
  );
}
export function RuleForm({ r, act, busy }: Props & { r: MarketplaceRule }) {
  return (
    <form
      className="mt-3 grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        void act(
          "/api/operations/oms/rules",
          {
            platform: r.platform,
            customerTier: d.get("tier"),
            minShelfLifePct: Number(d.get("life")),
            fillRatePenaltyPct: Number(d.get("penalty")),
            maxSplitShipments: Number(d.get("limit")),
            autoPriorityMinValueInr: Number(d.get("value")),
            allowSubstitutions: d.has("subs"),
            requireBarcodeQc: d.has("barcode"),
          },
          "Marketplace rules updated.",
        );
      }}
    >
      <label>
        Customer tier
        <input required name="tier" className={field} defaultValue={r.customerTier} />
      </label>
      <label>
        Minimum shelf life (%)
        <input
          required
          type="number"
          min={0}
          max={100}
          name="life"
          className={field}
          defaultValue={r.minShelfLifePct}
        />
      </label>
      <label>
        New order penalty (%)
        <input
          required
          type="number"
          step="0.01"
          min={0}
          max={100}
          name="penalty"
          className={field}
          defaultValue={r.fillRatePenaltyPct}
        />
      </label>
      <label>
        Maximum shipments
        <input
          required
          type="number"
          min={1}
          max={20}
          name="limit"
          className={field}
          defaultValue={r.maxSplitShipments}
        />
      </label>
      <label>
        Priority threshold (INR)
        <input
          required
          type="number"
          min={0}
          step="0.01"
          name="value"
          className={field}
          defaultValue={r.autoPriorityMinValueInr}
        />
      </label>
      <label>
        <input type="checkbox" name="barcode" defaultChecked={r.requireBarcodeQc} /> Verify batch
        quantities before packing
      </label>
      <label>
        <input type="checkbox" name="subs" defaultChecked={r.allowSubstitutions} /> Allow substitution
        requests
      </label>
      <button className={btn} disabled={busy}>
        Save {r.platform} rules
      </button>
    </form>
  );
}
