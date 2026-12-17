"use client";
import { useEffect, useState, type ReactNode } from "react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
type Money = { amount: number; igst: number; cgst: number; sgst: number; hsn?: string };
type Entry = {
  id: string;
  sequence: number;
  actor: string;
  payload: Money & {
    kind: string;
    date: string;
    target?: string;
    invoice?: string;
    ref?: string;
    utr?: string;
    platform?: string;
    gstin?: string;
    links: string[];
    lines: { ledger: string; debit: number; credit: number }[];
  };
};
type Doc = {
  id: string;
  platform: string;
  amount?: number;
  date: string;
  invoice?: string;
  po?: string;
  utr?: string;
  claimed?: boolean;
};
type Data = {
  traceGroups: string[][];
  month: string;
  asOf: string;
  revision: number;
  outstanding: number;
  unapplied: number;
  overdue: number;
  closedThrough: string | null;
  templates: Record<string, string>;
  accounts: Record<string, string>;
  events: Entry[];
  ledger: { platform: string; opening: number; movement: number; closing: number }[];
  invoices: {
    id: string;
    invoice: string;
    po: string;
    gstin: string;
    platform: string;
    due: string;
    balance: number;
    amount: number;
    bucket: string;
    reminder?: string;
    confirmation?: { amount: number; date: string };
    ids: string[];
  }[];
  receipts: {
    id: string;
    bank: string;
    utr: string;
    amount: number;
    left: number;
    date: string;
    status: string;
    candidates: string[];
  }[];
  calendar: { date: string; amount: number }[];
  checklist: { label: string; ok: boolean }[];
  sources: Record<string, Doc[]>;
  comparisons: {
    form: string;
    platform: string;
    ref: string;
    gstin: string;
    status: string;
    books?: Money;
    filed?: Money;
    ids: string[];
  }[];
  gstr3b: {
    gstin: string;
    outwardTaxable: number;
    output: number;
    inputTaxable: number;
    input: number;
    matchedInput: number;
  }[];
};
const card = "card-corp min-w-0 space-y-3 p-4",
  btn =
    "rounded-lg border bg-white px-3 py-2 font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50";
const money = (n?: number) =>
  n == null ? "—" : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const current = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
function table(title: string, headers: string, rows: ReactNode[][]) {
  return (
    <section className={card}>
      <h2 className="font-semibold">
        {title} <span className="text-slate-500">· {rows.length}</span>
      </h2>
      {!rows.length ? (
        <p className="deskEmpty">No records for this view</p>
      ) : (
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
              <tr>
                {headers.split("|").map((h) => (
                  <th key={h} className="p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-100 hover:bg-slate-50">
                  {row.map((v, j) => (
                    <td key={j} className="p-2">
                      {v ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
const tabs = ["Receivables", "Bank", "Journal", "Tax", "Close", "Sources", "Post entries"];
const help: Record<string, string> = {
  SALE_SPLIT:
    "Enter one line per PO with its gross and tax share. Repeat the invoice, GSTIN, date, due date and HSN. Use a matching payout ID when allocating receipts.",
  SALE: "Use invoice gross including GST, one HSN per document. Enter the expected collection date under due.",
  BANK: "Use a bank account alias and unique UTR for each credit. Leave platform blank for unidentified receipts.",
  RETURN:
    "Enter the original UTR and a unique bank debit reference for a full return. This restores cash due and keeps tax withheld.",
  OFFSET: "Use the fee voucher reference to apply a withheld marketplace fee against an invoice.",
  ADVICE:
    "Use one row per invoice and UTR. Amount is cash only. Add TCS and TDS separately. Use a common ref for consolidated advice. Leave payoutId blank when unavailable.",
  GSTR1: "Use the sales invoice or note reference. Enter credit notes as positive amounts.",
  GSTR2B: "Match the fee voucher reference. Use gross including GST.",
  GSTR8: "Use the advice reference and reported TCS amount.",
  FORM26AS: "Use the advice reference and reported TDS amount.",
  ERP: "Record the external voucher reference after checking the posting in your ERP. This does not send a voucher.",
  RECOVERY: "Enter the verified recovery entry ID shown under Sources.",
  REMINDER: "Record an internal follow-up date. No message will be sent.",
  CONFIRM: "Enter the counterparty’s confirmed outstanding and evidence reference.",
  REVERSE: "Use the journal ID as target. Void allocations first. Post in the original month.",
  MAP: "Choose a code from Journal and provide the ledger name for future postings.",
  LOCK: "Founders can close through the selected month after all checks pass.",
  REOPEN: "Founder only. Give the reason for reopening the latest closed month.",
  REVIEW:
    "An independent CA can record a review. Include the review reference and any observations.",
};
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Finance desk"
      subtitle="Trace collections, review tax differences and close the books."
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [month, setMonth] = useState(current().slice(0, 7)),
    [tick, refresh] = useState(0),
    [tab, setTab] = useState(tabs[0]),
    [data, setData] = useState<Data>(),
    [kind, setKind] = useState("SALE"),
    [csv, setCsv] = useState(""),
    [err, error] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [ids, select] = useState<string[]>([]),
    [q, query] = useState("");
  useEffect(() => {
    let active = true;
    apiFetch<Data>("/api/finance?period=" + month)
      .then((x) => {
        if (active) setData(x);
      })
      .catch((e) => {
        if (active) error(e.message);
      });
    return () => {
      active = false;
    };
  }, [month, tick]);
  function reload() {
    setData(undefined);
    error("");
    select([]);
    refresh((t) => t + 1);
  }
  function change(t: string) {
    setTab(t);
    select([]);
    query("");
    setNotice("");
  }
  function start(k: string, row = "") {
    change("Post entries");
    setKind(k);
    setCsv(row);
  }
  async function post() {
    if (!data) return;
    setBusy(true);
    error("");
    setNotice("");
    try {
      const result = await apiFetch<{ posted: number }>("/api/finance", {
        method: "POST",
        body: JSON.stringify({
          revision: data.revision,
          kind,
          csv: data.templates[kind] + "\n" + csv,
        }),
      });
      setNotice("Posted " + result.posted + " " + kind + " entries.");
      setCsv("");
      reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function download(name: string, content: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const d = data;
  const search = (v: unknown) => JSON.stringify(v).toLowerCase().includes(q.trim().toLowerCase());
  function trace(keys: string[]) {
    const linked = new Set(keys);
    const edges = new Map<string, string[]>();
    for (const group of d?.traceGroups ?? [])
      for (const id of group) {
        if (id === group[0]) continue;
        for (const [a, b] of [
          [id, group[0]],
          [group[0], id],
        ]) {
          const next = edges.get(a) ?? [];
          next.push(b);
          edges.set(a, next);
        }
      }
    for (const id of linked) for (const other of edges.get(id) ?? []) linked.add(other);
    change("Journal");
    select([...linked]);
  }
  const trail = (keys: string[]) => (
    <button className="font-medium text-emerald-800 underline" onClick={() => trace(keys)}>
      Trace
    </button>
  );
  const figs = (v?: Money) =>
    v ? (
      <details>
        <summary className="cursor-pointer">{money(v.amount)}</summary>IGST {money(v.igst)} · CGST{" "}
        {money(v.cgst)} · SGST {money(v.sgst)} {v.hsn}
      </details>
    ) : (
      "—"
    );
  const date = d?.asOf ?? current();
  const voided = new Set(
    d?.events.filter((e) => e.payload.kind === "REVERSE").map((e) => e.payload.target),
  );
  const linkedSources = new Map<string, Entry[]>();
  for (const e of d?.events ?? []) {
    if (voided.has(e.id)) continue;
    for (const id of e.payload.links) {
      const group = linkedSources.get(id) ?? [];
      group.push(e);
      linkedSources.set(id, group);
    }
  }
  function sourceAction(name: string, x: Doc) {
    if (!d) return null;
    const linked = linkedSources.get(x.id) ?? [];
    if (x.claimed) return "Claimed";
    const remaining = (x.amount ?? 0) - linked.reduce((n, e) => n + e.payload.amount, 0);
    if (linked.length && (name !== "payouts" || remaining <= 0)) return trail([x.id]);
    const amount = x.amount == null ? "" : (remaining / 100).toFixed(2);
    const entries: Record<string, [string, string[]]> = {
      invoices: [
        "SALE",
        [x.date, x.platform, "", x.invoice ?? "", x.po ?? "", "", amount, "", "", "", ""],
      ],
      credits: ["BANK", [x.date, "", x.utr ?? "", amount, x.platform]],
      payouts: ["ADVICE", [date, x.platform, "", "", "", "", amount, "0", "0", x.id]],
      recoveries: ["RECOVERY", [date, x.id]],
    };
    const [k, fields] = entries[name];
    const row = fields
      .map((v) => (/[",\n]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v))
      .join(",");
    return (
      <div className="flex gap-2">
        {linked.length > 0 && trail([x.id])}
        <button className={btn} onClick={() => start(k, row)}>
          Prepare {k}
          {linked.length > 0 && " · " + money(remaining)}
        </button>
      </div>
    );
  }
  return (
    <div className="min-w-0 space-y-4 text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="Reporting month"
          className={btn}
          type="month"
          min="2000-01"
          max={current().slice(0, 7)}
          value={month}
          disabled={busy}
          onChange={(e) => {
            if (e.target.value) {
              setMonth(e.target.value);
              reload();
            }
          }}
        />
        <button className={btn} onClick={reload} disabled={busy}>
          Reload
        </button>
        {d && (
          <>
            <span className="mr-auto text-slate-500">
              Through {d.asOf} · Revision {d.revision}{" "}
              {d.closedThrough && "· Closed through " + d.closedThrough}
            </span>
            <button
              className={btn}
              onClick={() => download("finance-" + month + ".json", JSON.stringify(d, null, 2))}
            >
              Export audit JSON
            </button>
          </>
        )}
      </div>
      {err && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {err}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3">
          {notice}
        </p>
      )}
      {!d ? (
        !err && "Loading books…"
      ) : (
        <>
          <div className="deskMetrics grid gap-3 sm:grid-cols-3">
            {[
              ["Outstanding", d.outstanding],
              ["Overdue", d.overdue],
              ["Unapplied cash", d.unapplied],
            ].map(([label, n]) => (
              <div className={card} key={label}>
                <div className="text-slate-500">{label}</div>
                <strong className="text-xl tabular-nums">{money(+n)}</strong>
              </div>
            ))}
          </div>
          <nav aria-label="Workspace views" className="viewRail">
            {tabs.map((t) => (
              <button
                key={t}
                disabled={busy}
                aria-pressed={t === tab}
                className={t === tab ? primary : btn}
                onClick={() => change(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          {!["Close", "Post entries"].includes(tab) && (
            <input
              type="search"
              aria-label="Search records"
              className={btn + " w-full"}
              placeholder="Search references, GSTINs or marketplace"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          )}
          {tab === "Receivables" && (
            <>
              {table(
                "Invoices",
                "Marketplace|Invoice|GSTIN|PO|Gross|Outstanding|Due|Days overdue|Reminder|Confirmed|History",
                d.invoices
                  .filter(search)
                  .map((x) => [
                    x.platform,
                    x.invoice,
                    x.gstin,
                    x.po,
                    money(x.amount),
                    money(x.balance),
                    x.due,
                    x.bucket,
                    x.reminder,
                    x.confirmation && money(x.confirmation.amount) + " on " + x.confirmation.date,
                    trail(x.ids),
                  ]),
              )}
              <div className="grid gap-4 lg:grid-cols-2">
                {table(
                  "Marketplace ledger",
                  "Platform|Opening|Movement|Closing",
                  d.ledger
                    .filter(search)
                    .map((x) => [
                      x.platform,
                      money(x.opening),
                      money(x.movement),
                      money(x.closing),
                    ]),
                )}
                {table(
                  "Collections forecast · all open invoices",
                  "Expected date|Outstanding|Timing",
                  d.calendar.map((x) => [
                    x.date,
                    money(x.amount),
                    x.date < date ? "Overdue" : "Scheduled",
                  ]),
                )}
              </div>
            </>
          )}
          {tab === "Bank" && (
            <>
              {table(
                "Statement credits",
                "Bank|UTR|Date|Credit|Unapplied|Status|Candidates|History",
                d.receipts.filter(search).map((x) => [
                  x.bank,
                  x.utr,
                  x.date,
                  money(x.amount),
                  money(x.left),
                  x.status,
                  x.candidates.map((id) => {
                    const i = d.invoices.find((v) => v.id === id)!;
                    return (
                      <button
                        className={btn}
                        key={id}
                        onClick={() =>
                          start(
                            "ADVICE",
                            [
                              date,
                              i.platform,
                              i.gstin,
                              i.invoice,
                              x.utr,
                              "",
                              (x.left / 100).toFixed(2),
                              0,
                              0,
                              "",
                            ].join(","),
                          )
                        }
                      >
                        {i.platform} · {i.invoice}
                      </button>
                    );
                  }),
                  trail([x.id]),
                ]),
              )}
              <button className={btn} onClick={() => start("ADVICE")}>
                Allocate split or consolidated payment
              </button>
            </>
          )}
          {tab === "Journal" && (
            <>
              {ids.length > 0 && (
                <button className={btn} onClick={() => select([])}>
                  Clear trace
                </button>
              )}
              {table(
                "Journal and activity",
                "Sequence|Date|Type|Reference|Voucher and evidence|History|Action",
                d.events
                  .filter((e) => (!ids.length || ids.includes(e.id)) && search(e))
                  .reverse()
                  .map((e) => {
                    const r = e.payload;
                    return [
                      e.sequence,
                      r.date,
                      r.kind,
                      r.ref || r.utr || r.invoice,
                      <details key={e.id}>
                        <summary className="cursor-pointer">{e.id}</summary>
                        {r.lines.map((l) => (
                          <div key={l.ledger}>
                            {l.ledger} · {l.debit ? "Dr " : "Cr "}
                            {money(l.debit || l.credit)}
                          </div>
                        ))}
                        <pre className="max-w-lg whitespace-pre-wrap">
                          {JSON.stringify(e, null, 2)}
                        </pre>
                      </details>,
                      trail([e.id]),
                      r.lines.length > 0 ? (
                        <button
                          className={btn}
                          onClick={() => start("ERP", date + "," + e.id + ",")}
                        >
                          Record ERP ref
                        </button>
                      ) : null,
                    ];
                  }),
              )}
              {table("Account mapping · current", "Code|Ledger", Object.entries(d.accounts))}
            </>
          )}
          {tab === "Tax" && (
            <>
              <p>
                Working papers only. A CA must verify the documents, HSN classification and credit
                eligibility before filing.
              </p>
              {table(
                "GSTR-3B working paper",
                "GSTIN|Outward taxable|Output GST|Fee base|Input GST|Matched input",
                d.gstr3b
                  .filter(search)
                  .map((x) => [
                    x.gstin,
                    money(x.outwardTaxable),
                    money(x.output),
                    money(x.inputTaxable),
                    money(x.input),
                    money(x.matchedInput),
                  ]),
              )}
              {table(
                "Document comparisons",
                "Return|GSTIN|Platform|Reference|Books|Filed|Result|History",
                d.comparisons
                  .filter(search)
                  .map((x) => [
                    x.form,
                    x.gstin,
                    x.platform,
                    x.ref,
                    figs(x.books),
                    figs(x.filed),
                    x.status,
                    trail(x.ids),
                  ]),
              )}
            </>
          )}
          {tab === "Close" && (
            <section className={card}>
              <h2 className="font-semibold">Month-end checklist</h2>
              {d.checklist.map((c) => (
                <p key={c.label} className={c.ok ? "text-emerald-800" : "text-amber-800"}>
                  {c.ok ? "✓ Complete" : "Pending"} · {c.label}
                </p>
              ))}
              <div className="flex gap-2">
                {["REVIEW", "LOCK", "REOPEN"].map((k) => (
                  <button key={k} className={btn} onClick={() => start(k, date + ",")}>
                    {k}
                  </button>
                ))}
              </div>
            </section>
          )}
          {tab === "Sources" && (
            <>
              <p>
                Current workspace sources across all periods. Verify and post each document to
                include it in these books.
              </p>
              {Object.entries(d.sources).map(([name, docs]) => (
                <div key={name}>
                  {table(
                    name,
                    "Date|Marketplace|PO|Invoice / UTR|Amount|Source ID|Journal link or action",
                    docs
                      .filter(search)
                      .map((x) => [
                        x.date,
                        x.platform,
                        x.po,
                        x.invoice || x.utr,
                        money(x.amount),
                        x.id,
                        sourceAction(name, x),
                      ]),
                  )}
                </div>
              ))}
            </>
          )}
          {tab === "Post entries" && (
            <fieldset disabled={busy} className={card}>
              <div className="flex flex-wrap gap-2">
                <select
                  className={btn}
                  aria-label="Entry type"
                  value={kind}
                  onChange={(e) => start(e.target.value)}
                >
                  {Object.keys(d.templates).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <button
                  className={btn}
                  onClick={() => download(kind + ".csv", d.templates[kind] + "\n")}
                >
                  Download CSV template
                </button>
                <input
                  aria-label="Import CSV"
                  type="file"
                  accept=".csv"
                  key={kind}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const [head, ...rows] = (await f.text()).split(/\r?\n/);
                    if (head !== d.templates[kind]) {
                      setCsv("");
                      error("Header must match the selected template");
                      return;
                    }
                    error("");
                    setCsv(rows.join("\n"));
                  }}
                />
              </div>
              <p>{help[kind] || "Use positive gross values and explicit GST heads."}</p>
              <p className="text-slate-500">
                Use YYYY-MM-DD and INR. Enter 0 for unused tax amounts. Paste up to 500 rows below
                the header. Posting dates determine the accounting period.
              </p>
              {!/[\n"]/.test(csv) && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {d.templates[kind].split(",").map((field, index) => (
                    <label className="grid gap-1 text-xs font-medium text-slate-600" key={field}>
                      {field}
                      <input
                        className="min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm"
                        type={["date", "due"].includes(field) ? "date" : "text"}
                        placeholder={field === "date" ? date : undefined}
                        value={csv.split(",")[index] ?? ""}
                        onChange={(e) => {
                          if (/[",]/.test(e.target.value)) {
                            error("Use the CSV box for quoted values or commas.");
                            return;
                          }
                          const parts = csv.split(",");
                          parts[index] = e.target.value;
                          setCsv(
                            d.templates[kind]
                              .split(",")
                              .map((_, i) => parts[i] ?? "")
                              .join(","),
                          );
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
              <code className="block overflow-auto rounded-lg bg-slate-100 p-3">
                {d.templates[kind]}
              </code>
              <textarea
                className="min-h-32 w-full rounded-lg border p-3 font-mono"
                aria-label="CSV rows"
                placeholder="Paste data rows without the header"
                value={csv}
                onChange={(e) => setCsv(e.target.value)}
              />
              <button className={primary} disabled={busy || !csv.trim()} onClick={post}>
                Post {kind} entries
              </button>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
