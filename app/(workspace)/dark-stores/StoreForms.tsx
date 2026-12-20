"use client";
import { useState } from "react";
import { triggerCsvDownload } from "@/lib/sample-csv";
export const channels = ["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"];
export const field =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";
export const btn =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-500 disabled:opacity-50";
export const green =
  "rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
export const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";
export type Profile = {
  platform: string;
  store: string;
  storeName?: string;
  zone?: string;
  city: string;
  pins: string[];
  capacity: number;
  leadDays: number;
  safetyDays: number;
  active: boolean;
  verified: boolean;
  evidence: string;
};
type Props = { save: (x: object) => Promise<boolean>; busy: boolean };
export function ProfileForm({
  current,
  save,
  busy,
  cancel,
}: { current?: Partial<Profile>; cancel: () => void } & Props) {
  return (
    <form
      className={card + " space-y-4"}
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const get = (name: string) => String(d.get(name) ?? "").trim();
        await save({
          kind: "profile",
          value: {
            platform: get("platform"),
            store: get("store"),
            ...(get("storeName") ? { storeName: get("storeName") } : {}),
            ...(get("zone") ? { zone: get("zone") } : {}),
            city: get("city"),
            pins: get("pins")
              .split(/[\s,;]+/)
              .filter(Boolean),
            capacity: +get("capacity"),
            leadDays: +get("leadDays"),
            safetyDays: +get("safetyDays"),
            active: get("active") === "open",
            verified: d.has("verified"),
            evidence: get("evidence"),
          },
        });
      }}
    >
      <h2 className="font-semibold">{current ? "Edit store" : "Register store"}</h2>
      <div className="grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <label>
          Marketplace
          <select className={field} name="platform" defaultValue={current?.platform}>
            {channels
              .filter((c) => !current || current.platform === c)
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
        </label>
        <label>
          Store code
          <input
            className={field}
            name="store"
            defaultValue={current?.store}
            readOnly={!!current}
            required
            maxLength={80}
          />
        </label>
        <label>
          City
          <input className={field} name="city" defaultValue={current?.city} minLength={2} required />
        </label>
        <label>
          Friendly store name (optional)
          <input
            className={field}
            name="storeName"
            defaultValue={current?.storeName}
            maxLength={100}
            placeholder="e.g. DLF Cyber Hub Pod"
          />
        </label>
        <label>
          Cluster / Zone (optional)
          <input
            className={field}
            name="zone"
            defaultValue={current?.zone}
            maxLength={60}
            placeholder="e.g. North-West NCR"
          />
        </label>
        <label>
          Capacity in units
          <input
            name="capacity"
            className={field}
            type="number"
            min={1}
            required
            defaultValue={current?.capacity}
          />
        </label>
        <label>
          Lead time in days
          <input
            name="leadDays"
            className={field}
            type="number"
            min={0}
            max={60}
            required
            defaultValue={current?.leadDays ?? 2}
          />
        </label>
        <label>
          Safety stock in days
          <input
            name="safetyDays"
            className={field}
            type="number"
            min={1}
            max={60}
            required
            defaultValue={current?.safetyDays ?? 4}
          />
        </label>
        <label>
          Service PINs
          <textarea
            className={field}
            name="pins"
            placeholder="Comma-separated PINs"
            defaultValue={current?.pins?.join(", ")}
          />
        </label>
        <label>
          Operating status
          <select
            name="active"
            className={field}
            defaultValue={current?.active === false ? "closed" : "open"}
          >
            <option value="open">Open</option>
            {current?.capacity && <option value="closed">Closed</option>}
          </select>
        </label>
        <label>
          Evidence reference
          <input
            required
            minLength={3}
            maxLength={180}
            name="evidence"
            className={field}
            placeholder="Store list or platform reference"
          />
        </label>
      </div>
      <label className="block text-sm">
        <input type="checkbox" name="verified" defaultChecked={current?.verified} /> I verified the store
        and these PINs against the referenced records.
      </label>
      <div className="flex gap-2">
        <button className={green} disabled={busy}>
          Save store
        </button>
        <button type="button" className={btn} disabled={busy} onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
export function ReportForm({ template, save, busy }: { template: string } & Props) {
  const [csv, change] = useState(""),
    [err, error] = useState("");
  return (
    <form
      className={card + " space-y-4 text-sm"}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (await save({ kind: "report", csv, evidence: new FormData(form).get("evidence") })) {
          change("");
          form.reset();
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Import store inventory</h2>
        <button
          className={btn}
          type="button"
          onClick={() => triggerCsvDownload("PulseShelf_Store_Stock.csv", template + "\r\n")}
        >
          Download template
        </button>
      </div>
      <p className="text-slate-600">
        Use registered store codes and SKU master codes. One row per store and SKU, up to 500. Use ISO
        timestamps with an offset and YYYY-MM-DD for earliest expiry. Leave expiry blank only if unknown.
      </p>
      <p className="text-slate-600">
        Physical includes reserved and blocked units. Report these separately without overlap. Inbound is
        confirmed stock in transit. Sold, requested and filled are units over the same 1–90 day window.
      </p>
      <input
        type="file"
        accept=".csv"
        className="w-full"
        aria-label="Choose stock CSV"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          error("");
          change("");
          if (f.size > 600000) return error("Choose a CSV under 600 KB");
          try {
            change(await f.text());
          } catch {
            error("Unable to read CSV");
          }
        }}
      />
      {err && <p role="alert">{err}</p>}
      <textarea
        className={field + " font-mono text-xs"}
        rows={6}
        aria-label="Stock report CSV"
        value={csv}
        onChange={(e) => change(e.target.value)}
        placeholder={template}
      />
      <input
        name="evidence"
        required
        className={field}
        placeholder="Source report reference"
        minLength={3}
        maxLength={180}
      />
      <button disabled={!csv.trim() || busy} className={green}>
        Record balances
      </button>
    </form>
  );
}
