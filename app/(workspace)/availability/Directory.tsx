"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { triggerCsvDownload } from "@/lib/sample-csv";
import type { Location } from "./PinMap";
export type Territory = { id: string; name: string; pins: string[] };
export const input =
  "min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800";
export const btn = input + " font-semibold hover:border-emerald-600 disabled:opacity-50";
export const green =
  "rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
export const endpoint = "/api/operations/pins";
type Found = { districts: string[]; count: number; rows: Location[] };
export default function Directory({
  states,
  territories,
  revision,
  template,
  save,
  busy,
  finance,
  locate,
}: {
  states: string[];
  territories: Territory[];
  revision: number;
  template: string;
  save: (action: object) => Promise<boolean>;
  busy: boolean;
  finance: boolean;
  locate: (l: Location) => void;
}) {
  const [q, search] = useState(""),
    [state, region] = useState(""),
    [district, area] = useState(""),
    [offset, page] = useState(0),
    [data, results] = useState<Found>(),
    [err, error] = useState("");
  const [id, edit] = useState(""),
    [name, rename] = useState(""),
    [list, select] = useState(""),
    [csv, upload] = useState("");
  const pins = [
    ...new Set(
      list
        .trim()
        .split(/[\s,;]+/)
        .filter(Boolean),
    ),
  ];
  useEffect(() => {
    const ac = new AbortController();
    const timer = setTimeout(() => {
      error("");
      apiFetch<Found>(
        endpoint + "/directory?" + new URLSearchParams({ q, state, district, offset: String(offset) }),
        { signal: AbortSignal.any([ac.signal, AbortSignal.timeout(30000)]) },
      )
        .then((d) => {
          if (!ac.signal.aborted) results(d);
        })
        .catch((e) => {
          if (!ac.signal.aborted) error(e.message);
        });
    }, 220);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [q, state, district, offset]);
  function choose(value: string) {
    const t = territories.find((t) => t.id === value);
    edit(value);
    rename(t?.name || "");
    select(t?.pins.join(", ") || "");
  }
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[1.6fr_1fr]">
      <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-bold">Postal directory</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="search"
            className={input}
            aria-label="Search postal directory"
            placeholder="PIN or locality"
            value={q}
            maxLength={90}
            onChange={(e) => {
              search(e.target.value);
              page(0);
            }}
          />
          <select
            className={input}
            aria-label="State"
            value={state}
            onChange={(e) => {
              region(e.target.value);
              area("");
              page(0);
            }}
          >
            <option value="">All states and UTs</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className={input}
            aria-label="District"
            value={district}
            onChange={(e) => {
              area(e.target.value);
              page(0);
            }}
          >
            <option value="">All districts</option>
            {data?.districts.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {err && <p role="alert">{err}</p>}
        {data ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="mr-auto">
                {data.count.toLocaleString("en-IN")} {data.count === 1 ? "PIN" : "PINs"} · page{" "}
                {1 + offset / 30}
              </span>
              <button className={btn} disabled={!offset} onClick={() => page(offset - 30)}>
                Previous
              </button>
              <button
                className={btn}
                disabled={offset + 30 >= data.count}
                onClick={() => page(offset + 30)}
              >
                Next
              </button>
            </div>
            <div className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
              {data.rows.map((l) => (
                <div key={l.pin} className="flex flex-wrap items-center gap-2 py-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <strong className="text-sm">
                      {l.pin} · {l.area}
                    </strong>
                    <p>
                      {l.district}, {l.state}
                    </p>
                    <details>
                      <summary className="cursor-pointer text-slate-500">
                        {l.offices.length} {l.offices.length === 1 ? "office" : "offices"} ·{" "}
                        {l.lat ? l.lat + ", " + l.lng : "No boundary point"}
                      </summary>
                      {l.offices.join(" · ")}
                    </details>
                  </div>
                  <button className={btn} onClick={() => locate(l)}>
                    Check PIN
                  </button>
                  {finance && (
                    <button
                      disabled={pins.includes(l.pin)}
                      className={btn}
                      onClick={() => select([...pins, l.pin].join(", "))}
                    >
                      {pins.includes(l.pin) ? "Added" : "+ Territory"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          !err && <p>Looking up localities…</p>
        )}
      </section>
      {finance ? (
        <div className="min-w-0 space-y-4">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold">Custom territories</h2>
            <select
              className={input + " w-full"}
              aria-label="Edit territory"
              value={id}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">New territory</option>
              {territories.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              className={input + " w-full"}
              placeholder="Territory name"
              value={name}
              onChange={(e) => rename(e.target.value)}
              maxLength={60}
            />
            <textarea
              className={input + " w-full"}
              rows={3}
              placeholder="PINs separated by commas or spaces"
              value={list}
              onChange={(e) => select(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button
                className={green}
                disabled={busy || !pins.length || name.trim().length < 2}
                onClick={async () => {
                  if (await save({ kind: "territory", id: id || undefined, name, pins, revision }))
                    choose("");
                }}
              >
                Save territory ({pins.length})
              </button>
              {id && (
                <button
                  className={btn}
                  disabled={busy}
                  onClick={async () => {
                    if (
                      confirm("Remove this territory? Monitors will stay active.") &&
                      (await save({ kind: "remove", id, revision }))
                    )
                      choose("");
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </section>
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold">Bulk PIN monitors</h2>
            <p className="text-xs leading-5 text-slate-600">
              Enter one row per PIN, platform and SKU. Use the actual store code and daily demand for
              this PIN. Supported platforms include Blinkit, Zepto, Instamart, Minutes and BigBasket. Up
              to 500 rows within your plan limit.
            </p>
            <button
              className={btn}
              onClick={() => triggerCsvDownload("PulseShelf_PINs.csv", template + "\r\n")}
            >
              Download PIN template
            </button>
            <input
              type="file"
              aria-label="Upload PIN monitors"
              className="block w-full text-xs"
              accept=".csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                upload("");
                if (f.size > 300000) {
                  error("File exceeds 300 KB");
                  return;
                }
                try {
                  upload(await f.text());
                } catch {
                  error("Unable to read CSV");
                }
              }}
            />
            <textarea
              className={input + " w-full font-mono"}
              aria-label="PIN CSV"
              placeholder={template}
              rows={4}
              value={csv}
              onChange={(e) => upload(e.target.value)}
            />
            <button
              className={green}
              disabled={busy || !csv.trim()}
              onClick={async () => {
                if (await save({ kind: "bulk", csv })) upload("");
              }}
            >
              Add monitors
            </button>
          </section>
        </div>
      ) : (
        <p>Ask a founder or CA to change territories or add monitors.</p>
      )}
    </div>
  );
}
