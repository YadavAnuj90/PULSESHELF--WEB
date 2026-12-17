"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
type Rule = {
  charge: string;
  basis: string;
  value: number;
  minGross: number;
  priority: number;
  classification: string;
  clause: string;
};
type Terms = {
  fileName: string;
  text: string;
  hash: string;
  creditDays: number;
  dates: string[];
  suggestions: Rule[];
};
type Version = {
  id: string;
  version: number;
  name: string;
  platform: string;
  sku: string;
  category: string;
  start: string;
  end: string;
  author: string;
  mine: boolean;
  decision: string;
  daysLeft: number;
  rules: Rule[];
  creditDays: number;
  matchPriority: number;
  tolerance: number;
};
type Doc = {
  id: string;
  date: string;
  kind: string;
  batch: string;
  ref: string;
  po: string;
  sku: string;
  qty?: number;
  amount?: number;
  gross?: number;
  estimatedDate?: boolean;
  raw?: Record<string, string>;
  fees?: Record<string, number>;
};
type Row = {
  key: string;
  platform: string;
  po: string;
  sku: string;
  confidence: string;
  state: string;
  note?: string;
  changed: boolean;
  fingerprint: string;
  flagged: boolean;
  docs: Doc[];
  warnings: string[];
  checks: {
    expected: number;
    actual: number;
    difference: number;
    label: string;
    unit: string;
    formula: string;
    flag: boolean;
    source: string;
    clause: string;
  }[];
  cases: {
    id: string;
    issue: string;
    recorded: number;
    expected: number;
    actual: number;
    status: string;
    history: { reason: string; actor: string; at: string; outstandingPaisa: number }[];
    batches: string[];
  }[];
};
type Data = {
  revision: number;
  agreements: Version[];
  rows: Row[];
  charges: string[];
  history: {
    id: string;
    actor: string;
    kind: string;
    createdAt: string;
    detail: string;
    targets: string[];
  }[];
};
const providers = ["Blinkit", "Zepto", "Minutes", "Instamart", "BigBasket"];
const base = "/api/investigations";
const field = "rounded-lg border border-slate-300 bg-white p-2 text-slate-800 min-w-0 max-w-full";
const btn =
  "rounded-lg border border-emerald-200 bg-white px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40";
const card = "card-corp rounded-2xl p-5 space-y-3 min-w-0";
const money = (v: number) =>
  (v / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const format = (v: number, unit: string) => (unit === "paise" ? money(v) : v + " " + unit);
const platforms = providers.map((v) => <option key={v}>{v}</option>);
const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
const blank: Rule = {
  charge: "commission",
  basis: "percent",
  value: 0,
  minGross: 0,
  priority: 0,
  classification: "Commission above agreement",
  clause: "",
};
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Investigations"
      subtitle="Compare transactions, test agreements and document exceptions."
      actions={
        <Link href="/reconciliation" className={btn}>
          Back to reconciliation
        </Link>
      }
    >
      {me && (
        <Workbench
          key={me.activeOrganization.id}
          storage={"investigate:" + me.activeOrganization.id + ":" + me.user.id}
          manage={Boolean(me.rbac?.canExportTally)}
        />
      )}
    </WorkspacePageFrame>
  );
}
function Workbench({ storage, manage }: { storage: string; manage: boolean }) {
  const [data, setData] = useState<Data>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(""),
    [filter, setFilter] = useState(""),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [docIds, setDocs] = useState<string[]>([]),
    [current, setCurrent] = useState(""),
    [note, setNote] = useState(""),
    [terms, setTerms] = useState<Terms>(),
    [rules, setRules] = useState<Rule[]>([]),
    [target, setTarget] = useState(""),
    [source, setSource] = useState(""),
    [views, setViews] = useState<{ name: string; filter: string; search: string }[]>([]);
  const work = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Investigation failed");
    } finally {
      setBusy(false);
    }
  };
  async function reload(id = "") {
    const next = await apiFetch<Data>(base + (id ? "/preview/" + id : ""));
    setData(next);
    if (!id && preview) setFilter("");
    setPreview(id);
    setDocs([]);
    setSelected([]);
    setNote("");
    setTarget("");
  }
  useEffect(() => {
    void work(() => reload());
    try {
      setSearch(new URLSearchParams(location.search).get("case") || "");
      setViews(JSON.parse(localStorage.getItem(storage) || "[]"));
    } catch {}
  }, [storage]);
  async function save(path: string, body: FormData | object) {
    await apiFetch(base + "/" + path, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify({ revision: data?.revision, ...body }),
    });
    await reload();
    setMessage("Saved. Posted balances are unchanged.");
  }
  const action = (command: object) =>
    work(() =>
      save("action", {
        command,
        fingerprints: Object.fromEntries(
          (data?.rows || [])
            .filter((r) => selected.includes(r.key))
            .map((r) => [r.key, r.fingerprint]),
        ),
      }),
    );
  const viewClause = (id: string) =>
    work(async () => {
      const p = await apiFetch<Terms>(base + "/agreement/" + id);
      setSource(p.fileName + " · SHA-256 " + p.hash + "\n\n" + p.text);
    });
  const download = (id: string) =>
    work(async () => {
      const res = await fetch("/api/imports/" + encodeURIComponent(id) + "/download", {
        headers: { Authorization: "Bearer " + getStoredToken() },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Archived document unavailable");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] || id;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  const visible = (data?.rows || []).filter(
    (r) =>
      (!filter ||
        (filter === "Flagged" && r.flagged) ||
        filter === r.state ||
        (filter === "Changed" && r.changed)) &&
      [
        r.platform,
        r.po,
        r.sku,
        ...r.warnings,
        ...r.cases.map((c) => c.id),
        ...r.docs.map((d) => d.ref),
        ...r.checks.map((c) => c.label),
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const row = visible.find((r) => r.key === current) || visible[0];
  const dest = data?.rows.find((r) => r.key === target);
  function reset() {
    setDocs([]);
    setSelected([]);
    setNote("");
    setTarget("");
  }
  const patch = (i: number, v: Partial<Rule>) =>
    setRules(rules.map((r, j) => (i === j ? { ...r, ...v } : r)));
  return (
    <div className="space-y-4 text-xs text-slate-700">
      <div role="status" className="flex flex-wrap items-center gap-3">
        <button className={btn} disabled={busy} onClick={() => work(() => reload())}>
          {preview ? "Exit preview" : "Refresh"}
        </button>
        <span className="font-medium">
          Review only · Findings may overlap. Amounts are excluded from posted totals.
        </span>
        {busy ? "Loading…" : null}
        {message}
        {error && (
          <span className="text-red-700" role="alert">
            {error}
          </span>
        )}
      </div>
      {data && (
        <>
          {preview && (
            <div className="rounded-xl bg-amber-50 p-4 font-semibold text-amber-900">
              Draft preview · {data.rows.filter((r) => r.changed).length} groups changed. Exit
              preview to make edits.
            </div>
          )}
          {data.agreements
            .filter((p) => p.decision === "approve" && p.daysLeft >= 0 && p.daysLeft <= 30)
            .map((p) => (
              <div key={p.id} className="rounded-xl bg-amber-50 p-3">
                {p.name} v{p.version} ends {p.end} · {p.daysLeft} days remaining
              </div>
            ))}
          <fieldset disabled={busy || !!preview} className="space-y-4">
            <details className={card}>
              <summary className="cursor-pointer font-bold">
                Add invoices, ERP receipts or itemized charges
              </summary>
              <p>
                Use exact PO and SKU identifiers. Enter invoice value, ERP net receipts or gross
                before charges in INR. Use a different lineId for each split. Charge rows replace
                the settlement fee breakdown for the group.
              </p>
              <a
                className="text-emerald-800 underline"
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent(
                    ["kind,po,sku,ref,date,category,amount,qty,lineId,gstin", ...data.charges].join(",") +
                      "\n",
                  )
                }
                download="investigation.csv"
              >
                Download CSV headers
              </a>
              <p>Use Invoice, ERP or Charges in kind. Include the seller GSTIN when invoice numbers repeat across registrations. Dates use YYYY-MM-DD. Upload up to 1 MB.</p>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  fd.append("revision", String(data.revision));
                  void work(() => save("source", fd));
                }}
              >
                <select className={field} name="platform" aria-label="Marketplace">
                  {platforms}
                </select>
                <input name="file" type="file" required accept=".csv" className={field} />
                <button className={btn}>Add records</button>
              </form>
            </details>
            <details className={card}>
              <summary className="cursor-pointer font-bold">
                Commercial agreements & rules · {data.agreements.length} versions
              </summary>
              {data.agreements.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-2 border-t py-2">
                  <strong>
                    {p.platform} · {p.name} v{p.version}
                  </strong>
                  {p.sku || p.category || "All products"} · {p.start} – {p.end} · {p.author} ·{" "}
                  {p.decision}
                  <button className={btn} onClick={() => viewClause(p.id)}>
                    Source
                  </button>
                  {p.decision === "pending" && (
                    <>
                      <button
                        className={btn}
                        onClick={() =>
                          work(async () => {
                            await reload(p.id);
                            setFilter("Changed");
                            setSearch("");
                          })
                        }
                      >
                        Test rules
                      </button>
                      {manage &&
                        !p.mine &&
                        ["approve", "reject"].map((kind) => (
                          <button
                            key={kind}
                            className={btn}
                            onClick={() => action({ kind, target: p.id })}
                          >
                            {kind}
                          </button>
                        ))}
                    </>
                  )}
                  <details className="w-full">
                    <summary>
                      Terms · match priority {p.matchPriority} · {p.creditDays} credit days · ₹
                      {p.tolerance} tolerance
                    </summary>
                    {p.rules.map((r, i) => (
                      <p key={i} className="py-1">
                        {r.charge} · {r.value} {r.basis} when gross ≥ ₹{r.minGross} · priority{" "}
                        {r.priority} · {r.classification} · “{r.clause}”
                      </p>
                    ))}
                  </details>
                </div>
              ))}
              <p>
                Upload searchable PDF or TXT. Verify suggested terms and effective dates. Each scope
                has its own versions. Another founder or CA must approve.
              </p>
              <input
                className={field}
                type="file"
                accept=".pdf,.txt"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setTerms(undefined);
                  const fd = new FormData();
                  fd.append("file", f);
                  void work(async () => {
                    const t = await apiFetch<Terms>(base + "/extract", {
                      method: "POST",
                      body: fd,
                    });
                    setTerms(t);
                    setRules(t.suggestions.length ? t.suggestions : [blank]);
                  });
                }}
              />
              {terms && (
                <form
                  key={terms.hash}
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fields = Object.fromEntries(new FormData(e.currentTarget));
                    void work(async () => {
                      await save("draft", {
                        policy: {
                          ...terms,
                          ...fields,
                          rules,
                          creditDays: Number(fields.creditDays),
                          matchPriority: Number(fields.matchPriority),
                          tolerance: Number(fields.tolerance),
                        },
                      });
                      setTerms(undefined);
                    });
                  }}
                >
                  <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3">
                    {terms.text}
                  </pre>
                  <div className="flex flex-wrap gap-3">
                    <label>
                      Platform{" "}
                      <select className={field} name="platform">
                        {platforms}
                      </select>
                    </label>
                    <label>
                      Match priority{" "}
                      <input
                        className={field + " w-20"}
                        name="matchPriority"
                        type="number"
                        defaultValue={0}
                        min={0}
                        max={999}
                        required
                      />
                    </label>
                    {["name", "sku", "category", "start", "end", "creditDays", "tolerance"].map(
                      (k, i) => (
                        <label key={k}>
                          {
                            [
                              "Name",
                              "SKU (optional)",
                              "Category (optional)",
                              "Effective from",
                              "Through",
                              "Credit days",
                              "Tolerance INR",
                            ][i]
                          }{" "}
                          <input
                            className={field + " w-36"}
                            name={k}
                            type={i > 4 ? "number" : i > 2 ? "date" : "text"}
                            required={i !== 1 && i !== 2}
                            min={i > 4 ? 0 : undefined}
                            step={i === 6 ? 0.01 : undefined}
                            defaultValue={
                              [
                                terms.fileName,
                                "",
                                "",
                                terms.dates[0],
                                terms.dates[1],
                                terms.creditDays,
                                0,
                              ][i]
                            }
                          />
                        </label>
                      ),
                    )}
                  </div>
                  <p>
                    Set SKU or category, or leave both blank for a marketplace default. Higher
                    priority wins. Use exact clause text.
                  </p>
                  {rules.map((r, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-end gap-2 rounded-xl bg-slate-50 p-3"
                    >
                      <label>
                        Charge{" "}
                        <select
                          className={field}
                          value={r.charge}
                          onChange={(e) =>
                            patch(i, {
                              charge: e.target.value,
                              classification: e.target.value + " above agreement",
                            })
                          }
                        >
                          {data.charges.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Formula{" "}
                        <select
                          className={field}
                          value={r.basis}
                          onChange={(e) => patch(i, { basis: e.target.value })}
                        >
                          <option value="percent">% of gross</option>
                          <option value="perUnit">INR per unit</option>
                          <option value="flat">Flat INR</option>
                        </select>
                      </label>
                      {(["value", "minGross", "priority"] as const).map((k) => (
                        <label key={k}>
                          {k === "minGross" ? "If gross ≥ ₹" : k}{" "}
                          <input
                            className={field + " w-24"}
                            type="number"
                            required
                            min={0}
                            step={k === "priority" ? 1 : 0.01}
                            value={r[k]}
                            onChange={(e) => patch(i, { [k]: Number(e.target.value) })}
                          />
                        </label>
                      ))}
                      <input
                        className={field}
                        aria-label="Classification"
                        required
                        value={r.classification}
                        onChange={(e) => patch(i, { classification: e.target.value })}
                      />
                      <textarea
                        className={field + " w-full"}
                        placeholder="Exact clause from source"
                        required
                        value={r.clause}
                        onChange={(e) => patch(i, { clause: e.target.value })}
                      />
                      <button
                        type="button"
                        className={btn}
                        onClick={() => setRules(rules.filter((_, j) => j !== i))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button type="button" className={btn} onClick={() => setRules([...rules, blank])}>
                    Add rule
                  </button>{" "}
                  <button className={btn} disabled={!rules.length}>
                    Submit version for review
                  </button>
                </form>
              )}
            </details>
          </fieldset>
          {source && (
            <section className={card}>
              <button className={btn} onClick={() => setSource("")}>
                Close source
              </button>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words">{source}</pre>
            </section>
          )}
          <section className={card}>
            <div className="flex flex-wrap items-center gap-2">
              <strong>{visible.length} groups</strong>
              <input
                className={field + " flex-1"}
                placeholder="Search PO, SKU, case, charge or reference"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  reset();
                }}
              />
              <select
                className={field}
                value={filter}
                aria-label="Filter"
                onChange={(e) => {
                  setFilter(e.target.value);
                  reset();
                }}
              >
                <option value="">All</option>
                {["Flagged", "Open", "Reviewed", "Changed"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <button
                className={btn}
                onClick={() => {
                  const name = prompt("Name this local view");
                  if (name) {
                    const v = [
                      { name, search, filter },
                      ...views.filter((t) => t.name !== name),
                    ].slice(0, 12);
                    localStorage.setItem(storage, JSON.stringify(v));
                    setViews(v);
                  }
                }}
              >
                Save view
              </button>
              {views.map((v) => (
                <button
                  className={btn}
                  key={v.name}
                  onClick={() => {
                    setFilter(v.filter);
                    setSearch(v.search);
                    reset();
                  }}
                >
                  {v.name}
                </button>
              ))}
            </div>
            {manage && !preview && (
              <fieldset disabled={busy} className="flex flex-wrap gap-2">
                <input
                  className={field + " flex-1"}
                  placeholder="Reason for review or matching change"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                {["Reviewed", "Open"].map((state) => (
                  <button
                    key={state}
                    className={btn}
                    disabled={!selected.length || note.trim().length < 3}
                    onClick={() => action({ kind: "review", keys: selected, state, note })}
                  >
                    {state} ({selected.length})
                  </button>
                ))}
              </fieldset>
            )}
            <div className="grid gap-4 lg:grid-cols-[minmax(200px,26%)_minmax(0,1fr)]">
              <div className="max-h-[650px] space-y-2 overflow-y-auto">
                {visible.map((g) => (
                  <div
                    key={g.key}
                    className={
                      "flex items-center gap-2 rounded-lg border p-3 " +
                      (g === row ? "border-emerald-500 bg-emerald-50" : "border-slate-200")
                    }
                  >
                    {manage && !preview && (
                      <input
                        type="checkbox"
                        aria-label={"Select " + g.po}
                        checked={selected.includes(g.key)}
                        onChange={() => setSelected(toggle(selected, g.key))}
                      />
                    )}
                    <button
                      className="min-w-0 flex-1 break-words text-left"
                      onClick={() => {
                        setCurrent(g.key);
                        setDocs([]);
                        setTarget("");
                      }}
                    >
                      <strong>
                        {g.platform} · {g.po}
                      </strong>
                      <p>{g.sku || "Bank pool"}</p>
                      <span className={g.flagged ? "text-amber-800" : "text-emerald-800"}>
                        {g.flagged ? "Check" : "Clear"} · {g.state}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
              {row ? (
                <div className="min-w-0 space-y-3">
                  <h2 className="font-bold text-slate-950">
                    {row.platform} · {row.po} · {row.sku} · {row.confidence}
                  </h2>
                  {row.note && <p>Last note · {row.note}</p>}
                  {row.warnings.map((v) => (
                    <p key={v} className="rounded-lg bg-amber-50 p-2 text-amber-900">
                      {v}
                    </p>
                  ))}
                  {row.cases.map((c) => (
                    <details key={c.id}>
                      <summary>
                        {c.issue} · {money(c.recorded)} · {c.status}
                      </summary>
                      <p>
                        {c.id} · Expected {money(c.expected)} · Actual {money(c.actual)}
                      </p>
                      {c.history.map((h, i) => (
                        <p key={i}>
                          {h.at} · {h.actor} · {h.reason} · Open {money(h.outstandingPaisa)}
                        </p>
                      ))}
                      {c.batches
                        .filter((b) => b.startsWith("bch_") && b !== "bch_cross_match")
                        .map((b) => (
                          <button key={b} className={btn} onClick={() => download(b)}>
                            {b}
                          </button>
                        ))}
                    </details>
                  ))}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr>
                          {["Calculation", "Expected", "Actual", "Actual − expected"].map((h) => (
                            <th className="p-2" key={h}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {row.checks.map((c, i) => (
                          <tr key={i} className={"border-t " + (c.flag ? "bg-orange-50" : "")}>
                            <td className="p-2">
                              <strong>{c.label}</strong>
                              <p>{c.formula}</p>
                              {c.clause && <p>{c.clause}</p>}
                              {data.agreements.some((v) => v.id === c.source) ? (
                                <button className="underline" onClick={() => viewClause(c.source)}>
                                  View {c.source}
                                </button>
                              ) : (
                                c.source
                              )}
                            </td>
                            {[c.expected, c.actual, c.difference].map((v, j) => (
                              <td key={j} className="whitespace-nowrap p-2">
                                {format(v, c.unit)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <strong>Document timeline</strong>
                  <div className="grid gap-2 md:grid-cols-2">
                    {row.docs.map((d) => (
                      <article
                        key={d.id}
                        className="space-y-1 break-words rounded-xl border border-slate-200 p-3"
                      >
                        <label>
                          {manage && !preview && (
                            <input
                              type="checkbox"
                              checked={docIds.includes(d.id)}
                              onChange={() => setDocs(toggle(docIds, d.id))}
                            />
                          )}{" "}
                          <strong>
                            {d.kind} · {d.ref}
                          </strong>
                        </label>
                        <p>
                          {d.date} {d.estimatedDate ? "(record date)" : ""} · {d.po} · {d.sku}
                        </p>
                        <p>
                          {d.qty !== undefined && d.qty + " units "}
                          {d.amount !== undefined && money(d.amount)}{" "}
                          {d.gross !== undefined && "Gross " + money(d.gross)}
                        </p>
                        {Object.entries(d.fees || {}).map(([k, v]) => (
                          <p key={k}>
                            {k} · {money(v)}
                          </p>
                        ))}
                        {d.raw && (
                          <details>
                            <summary>Source row</summary>
                            {Object.entries(d.raw).map(([k, v]) => (
                              <p key={k}>
                                {k} · {v}
                              </p>
                            ))}
                          </details>
                        )}
                        {d.batch.startsWith("bch_") && (
                          <button className="underline" onClick={() => download(d.batch)}>
                            Download {d.batch}
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                  {manage && !preview && docIds.length > 0 && (
                    <fieldset disabled={busy} className="flex flex-wrap gap-2">
                      <select
                        className={field}
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                      >
                        <option value="">Choose match destination</option>
                        {data.rows
                          .filter(
                            (g) => g.platform === row.platform && g.sku && g.po !== "Unmatched",
                          )
                          .map((g) => (
                            <option key={g.key} value={g.key}>
                              {g.po} · {g.sku}
                            </option>
                          ))}
                      </select>
                      {["link", "unlink", "reset"].map((mode) => (
                        <button
                          className={btn}
                          key={mode}
                          disabled={note.trim().length < 3 || (mode === "link" && !dest)}
                          onClick={() =>
                            action({
                              kind: "match",
                              mode,
                              ids: docIds,
                              reason: note,
                              po: dest?.po,
                              sku: dest?.sku,
                            })
                          }
                        >
                          {mode}
                        </button>
                      ))}
                    </fieldset>
                  )}
                </div>
              ) : (
                <p>
                  No matching groups. Add records here or upload marketplace reports in Imports.
                </p>
              )}
            </div>
          </section>
          <details className={card}>
            <summary>Investigation history</summary>
            {[...data.history].reverse().map((h) => (
              <p key={h.id}>
                {h.createdAt} · {h.actor} · {h.kind} · {h.detail} · {h.targets.join(", ")}
              </p>
            ))}
          </details>
        </>
      )}
    </div>
  );
}
