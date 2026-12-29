"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  FilePlus2,
  FolderOpen,
  Landmark,
  Lock,
  ReceiptText,
  RefreshCw,
  Scale,
  Search,
  Unlock,
  Upload,
  Wallet,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyState,
  MonthPicker,
  PlatformBadge,
  Select,
  SingleDatePicker,
  StatusPill,
} from "@/components/ui-v2";
import { apiFetch } from "@/lib/api";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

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

type TabId = "Receivables" | "Bank" | "Journal" | "Tax" | "Close" | "Sources" | "Post entries";

const TABS: { id: TabId; label: string; icon: typeof ReceiptText }[] = [
  { id: "Receivables", label: "Receivables", icon: ReceiptText },
  { id: "Bank", label: "Bank", icon: Landmark },
  { id: "Journal", label: "Journal", icon: BookOpen },
  { id: "Tax", label: "Tax", icon: Scale },
  { id: "Close", label: "Close", icon: Lock },
  { id: "Sources", label: "Sources", icon: FolderOpen },
  { id: "Post entries", label: "Post entries", icon: FilePlus2 },
];

const money = (n?: number) => (n == null ? "—" : formatPaise(n, { decimals: 2 }));

function paiseToDecimalInput(paiseVal: number): string {
  const bi = BigInt(Math.round(paiseVal));
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}${whole.toString()}.${frac}`;
}

const current = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);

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

function LedgerTable({
  title,
  headers,
  rows,
  emptyState,
}: {
  title: string;
  headers: string;
  rows: ReactNode[][];
  emptyState?: ReactNode;
}) {
  return (
    <section className="ui-surface-1 flex min-w-0 flex-col overflow-hidden rounded-xl">
      <div
        className="flex items-center justify-between gap-2 border-b px-5 py-3.5"
        style={{ borderColor: "var(--ui-rule)" }}
      >
        <h2
          className="ui-font-display text-[15px] font-semibold"
          style={{ color: "var(--ui-text-primary)" }}
        >
          {title}
        </h2>
        <StatusPill tone={rows.length ? "brand" : "neutral"} label={`${rows.length}`} size="sm" />
      </div>

      {!rows.length ? (
        <div className="p-4">
          {emptyState ?? (
            <div
              className="rounded-lg border border-dashed px-4 py-7 text-center text-[12.5px]"
              style={{
                borderColor: "var(--ui-rule-strong)",
                backgroundColor: "var(--ui-surface-2)",
                color: "var(--ui-text-muted)",
              }}
            >
              No records for this view yet.
            </div>
          )}
        </div>
      ) : (
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full whitespace-nowrap text-left text-[12.5px] tabular-nums">
            <thead
              className="sticky top-0 border-b text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--ui-surface-2)",
                borderColor: "var(--ui-rule)",
                color: "var(--ui-text-muted)",
              }}
            >
              <tr>
                {headers.split("|").map((h) => (
                  <th key={h} className="px-4 py-2.5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
              {rows.map((row, i) => (
                <tr key={i} className="transition-colors hover:opacity-95">
                  {row.map((v, j) => (
                    <td
                      key={j}
                      className="px-4 py-2.5"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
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

export default function Page() {
  const { me } = useWorkspace();
  const [month, setMonth] = useState(current().slice(0, 7));
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<TabId>("Receivables");
  const [data, setData] = useState<Data>();

  function download(name: string, content: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function reload() {
    setData(undefined);
    setTick((t) => t + 1);
  }

  return (
    <WorkspacePageFrame
      title="Finance desk"
      subtitle="Trace collections, allocate bank UTR credits, review tax differences, and close the books."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker
            ariaLabel="Reporting month"
            value={month}
            max={current().slice(0, 7)}
            onChange={(ym) => {
              setMonth(ym);
              reload();
            }}
          />
          <button type="button" className="ui-btn-secondary text-[12.5px]" onClick={reload}>
            <RefreshCw size={13.5} />
            Reload
          </button>
          {data && (
            <button
              type="button"
              className="ui-btn-secondary text-[12.5px]"
              onClick={() => download(`finance-${month}.json`, JSON.stringify(data, null, 2))}
            >
              <Download size={13.5} />
              Export audit JSON
            </button>
          )}
          <button
            type="button"
            className="ui-btn-primary text-[12.5px]"
            onClick={() => setTab("Post entries")}
          >
            <FilePlus2 size={14} />
            Post entry
          </button>
        </div>
      }
    >
      {me && (
        <Desk
          key={me.activeOrganization.id}
          month={month}
          tick={tick}
          tab={tab}
          setTab={setTab}
          data={data}
          setData={setData}
          reload={reload}
          download={download}
        />
      )}
    </WorkspacePageFrame>
  );
}

function Desk({
  month,
  tick,
  tab,
  setTab,
  data,
  setData,
  reload,
  download,
}: {
  month: string;
  tick: number;
  tab: TabId;
  setTab: (t: TabId) => void;
  data: Data | undefined;
  setData: (d: Data | undefined) => void;
  reload: () => void;
  download: (name: string, content: string) => void;
}) {
  const [kind, setKind] = useState("SALE");
  const [csv, setCsv] = useState("");
  const [err, error] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [ids, select] = useState<string[]>([]);
  const [q, query] = useState("");

  useEffect(() => {
    let active = true;
    error("");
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
  }, [month, tick, setData]);

  function change(t: TabId) {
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
      setNotice(`Posted ${result.posted} ${kind} entries.`);
      setCsv("");
      select([]);
      reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const d = data;
  const search = (v: unknown) => JSON.stringify(v).toLowerCase().includes(q.trim().toLowerCase());

  function trace(keys: string[]) {
    const linked = new Set(keys);
    const edges = new Map<string, string[]>();
    for (const group of d?.traceGroups ?? []) {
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
    }
    for (const id of linked) for (const other of edges.get(id) ?? []) linked.add(other);
    change("Journal");
    select([...linked]);
  }

  const trail = (keys: string[]) => (
    <button
      type="button"
      className="font-semibold underline underline-offset-2"
      style={{ color: "var(--ui-brand-text)" }}
      onClick={() => trace(keys)}
    >
      Trace
    </button>
  );

  const figs = (v?: Money) =>
    v ? (
      <details>
        <summary className="ui-font-mono cursor-pointer">{money(v.amount)}</summary>
        <span className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
          IGST {money(v.igst)} · CGST {money(v.cgst)} · SGST {money(v.sgst)} {v.hsn}
        </span>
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
    if (x.claimed) return <StatusPill tone="mint" label="Claimed" size="sm" />;
    const remaining = (x.amount ?? 0) - linked.reduce((n, e) => n + e.payload.amount, 0);
    if (linked.length && (name !== "payouts" || remaining <= 0)) return trail([x.id]);
    const amount = x.amount == null ? "" : paiseToDecimalInput(remaining);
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
      .map((v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v))
      .join(",");
    return (
      <div className="flex items-center gap-2">
        {linked.length > 0 && trail([x.id])}
        <button
          type="button"
          className="ui-btn-secondary px-2.5 text-[11.5px]"
          style={{ minHeight: "30px" }}
          onClick={() => start(k, row)}
        >
          Prepare {k}
          {linked.length > 0 && ` · ${money(remaining)}`}
        </button>
      </div>
    );
  }

  const outstandingDet = d ? formatPaiseDetailed(d.outstanding, { compact: true }) : null;
  const overdueDet = d ? formatPaiseDetailed(d.overdue, { compact: true }) : null;
  const unappliedDet = d ? formatPaiseDetailed(d.unapplied, { compact: true }) : null;

  return (
    <div className="min-w-0 space-y-5 text-[13px]">
      {err && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-coral-wash)",
            borderColor: "var(--ui-coral-border)",
            color: "var(--ui-coral-text)",
          }}
        >
          {err}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-xl border px-4 py-2.5 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-mint-wash)",
            borderColor: "var(--ui-mint-border)",
            color: "var(--ui-mint-text)",
          }}
        >
          {notice}
        </div>
      )}

      {!d ? (
        !err && (
          <div className="ui-surface-1 rounded-xl p-6 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
            Loading finance ledger books…
          </div>
        )
      ) : (
        <>
          {/* 4 Tinted Executive KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="ui-kpi-tint-brand flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Outstanding receivables
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-brand-icon-bg)", color: "var(--ui-brand-text)" }}
                >
                  <ReceiptText size={15} />
                </span>
              </div>
              <strong
                title={outstandingDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {outstandingDet?.text}
              </strong>
              <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                {d.invoices.length} invoice{d.invoices.length === 1 ? "" : "s"} in period
              </p>
            </div>

            <div className="ui-kpi-tint-coral flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Overdue past due
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-coral-icon-bg)", color: "var(--ui-coral-text)" }}
                >
                  <AlertTriangle size={15} />
                </span>
              </div>
              <strong
                title={overdueDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: d.overdue > 0 ? "var(--ui-coral-text)" : "var(--ui-text-primary)" }}
              >
                {overdueDet?.text}
              </strong>
              <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Past contractual due date
              </p>
            </div>

            <div className="ui-kpi-tint-sky flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Unapplied bank cash
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-sky-icon-bg)", color: "var(--ui-sky-text)" }}
                >
                  <Wallet size={15} />
                </span>
              </div>
              <strong
                title={unappliedDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {unappliedDet?.text}
              </strong>
              <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                {d.receipts.length} bank credit{d.receipts.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="ui-kpi-tint-mint flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Books &amp; period close
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-mint-icon-bg)", color: "var(--ui-mint-text)" }}
                >
                  {d.closedThrough ? <Lock size={15} /> : <Unlock size={15} />}
                </span>
              </div>
              <strong
                className="ui-font-display mt-3 text-[22px] font-bold leading-none"
                style={{ color: d.closedThrough ? "var(--ui-mint-text)" : "var(--ui-text-primary)" }}
              >
                {d.closedThrough ? "Closed" : "Open"}
              </strong>
              <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Through {d.asOf} · Rev {d.revision}
                {d.closedThrough ? ` · Locked ${d.closedThrough}` : ""}
              </p>
            </div>
          </div>

          {/* Inline 7-tab studio rail */}
          <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 rounded-xl p-2">
            <nav
              aria-label="Finance desk views"
              className="flex flex-wrap items-center gap-1 rounded-lg p-1"
              style={{ backgroundColor: "var(--ui-surface-2)" }}
            >
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    onClick={() => change(id)}
                    className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-all"
                    style={{
                      backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                      color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                      boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                    }}
                  >
                    <Icon size={13.5} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            {!["Close", "Post entries"].includes(tab) && (
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search
                  size={13.5}
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
                  style={{ color: "var(--ui-text-subtle)" }}
                />
                <input
                  type="search"
                  aria-label="Search records"
                  className="ui-control w-full py-1.5 pr-3 pl-8 text-[12.5px]"
                  placeholder="Search references, GSTINs, marketplace…"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
              </div>
            )}
          </div>

          {tab === "Receivables" && (
            <div className="space-y-4">
              <LedgerTable
                title="Invoices"
                headers="Marketplace|Invoice|GSTIN|PO|Gross|Outstanding|Due|Days overdue|Reminder|Confirmed|History"
                rows={d.invoices.filter(search).map((x) => [
                  <PlatformBadge key={`${x.id}-p`} platform={x.platform} size="sm" />,
                  <span key={`${x.id}-inv`} className="ui-font-mono font-semibold">{x.invoice}</span>,
                  <span key={`${x.id}-g`} className="ui-font-mono">{x.gstin}</span>,
                  <span key={`${x.id}-po`} className="ui-font-mono">{x.po}</span>,
                  <span key={`${x.id}-amt`} className="ui-font-mono">{money(x.amount)}</span>,
                  <span key={`${x.id}-bal`} className="ui-font-mono font-semibold">{money(x.balance)}</span>,
                  x.due,
                  <StatusPill
                    key={`${x.id}-b`}
                    tone={x.bucket && x.bucket !== "0" && x.bucket !== "Current" ? "coral" : "mint"}
                    label={x.bucket}
                    size="sm"
                  />,
                  x.reminder,
                  x.confirmation && `${money(x.confirmation.amount)} on ${x.confirmation.date}`,
                  trail(x.ids),
                ])}
                emptyState={
                  <EmptyState
                    icon={ReceiptText}
                    title="No invoices posted for this period"
                    description="Post sales invoices or prepare them directly from imported marketplace sources."
                    primaryAction={
                      <div className="flex flex-wrap justify-center gap-2">
                        <button type="button" className="ui-btn-primary text-[12.5px]" onClick={() => start("SALE")}>
                          + Post SALE invoice
                        </button>
                        <button type="button" className="ui-btn-secondary text-[12.5px]" onClick={() => change("Sources")}>
                          Open Sources →
                        </button>
                      </div>
                    }
                  />
                }
              />
              <div className="grid gap-4 lg:grid-cols-2">
                <LedgerTable
                  title="Marketplace ledger"
                  headers="Platform|Opening|Movement|Closing"
                  rows={d.ledger.filter(search).map((x) => [
                    <PlatformBadge key={`${x.platform}-l`} platform={x.platform} size="sm" />,
                    <span key={`${x.platform}-o`} className="ui-font-mono">{money(x.opening)}</span>,
                    <span key={`${x.platform}-m`} className="ui-font-mono">{money(x.movement)}</span>,
                    <span key={`${x.platform}-c`} className="ui-font-mono font-semibold">{money(x.closing)}</span>,
                  ])}
                />
                <LedgerTable
                  title="Collections forecast · all open invoices"
                  headers="Expected date|Outstanding|Timing"
                  rows={d.calendar.map((x) => [
                    x.date,
                    <span key={`${x.date}-a`} className="ui-font-mono font-semibold">{money(x.amount)}</span>,
                    <StatusPill
                      key={`${x.date}-t`}
                      tone={x.date < date ? "coral" : "sky"}
                      label={x.date < date ? "Overdue" : "Scheduled"}
                      size="sm"
                    />,
                  ])}
                />
              </div>
            </div>
          )}

          {tab === "Bank" && (
            <div className="space-y-4">
              <LedgerTable
                title="Statement credits"
                headers="Bank|UTR|Date|Credit|Unapplied|Status|Candidates|History"
                rows={d.receipts.filter(search).map((x) => [
                  <span key={`${x.id}-bk`} className="inline-flex items-center gap-1.5 font-medium">
                    <Building2 size={13} style={{ color: "var(--ui-text-subtle)" }} />
                    {x.bank}
                  </span>,
                  <span key={`${x.id}-utr`} className="ui-font-mono font-semibold">{x.utr}</span>,
                  x.date,
                  <span key={`${x.id}-amt`} className="ui-font-mono">{money(x.amount)}</span>,
                  <span key={`${x.id}-lft`} className="ui-font-mono font-semibold">{money(x.left)}</span>,
                  <StatusPill
                    key={`${x.id}-st`}
                    tone={x.left === 0 ? "mint" : "amber"}
                    label={x.status}
                    size="sm"
                  />,
                  <div key={`${x.id}-cand`} className="flex flex-wrap gap-1.5">
                    {x.candidates.map((id) => {
                      const i = d.invoices.find((v) => v.id === id);
                      if (!i) return null;
                      return (
                        <button
                          type="button"
                          className="ui-btn-secondary px-2 text-[11.5px]"
                          style={{ minHeight: "28px" }}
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
                                paiseToDecimalInput(x.left),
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
                    })}
                  </div>,
                  trail([x.id]),
                ])}
                emptyState={
                  <EmptyState
                    icon={Landmark}
                    title="No bank statement credits recorded"
                    description="Record NEFT/RTGS bank credits to allocate incoming cash against open invoices."
                    primaryAction={
                      <button type="button" className="ui-btn-primary text-[12.5px]" onClick={() => start("BANK")}>
                        + Record BANK credit
                      </button>
                    }
                  />
                }
              />
              <div>
                <button type="button" className="ui-btn-secondary text-[12.5px]" onClick={() => start("ADVICE")}>
                  Allocate split or consolidated payment
                </button>
              </div>
            </div>
          )}

          {tab === "Journal" && (
            <div className="space-y-4">
              {ids.length > 0 && (
                <div className="flex items-center gap-2">
                  <StatusPill tone="brand" label={`Tracing ${ids.length} linked entries`} size="sm" />
                  <button type="button" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "30px" }} onClick={() => select([])}>
                    Clear trace
                  </button>
                </div>
              )}
              <LedgerTable
                title="Journal and activity"
                headers="Sequence|Date|Type|Reference|Voucher and evidence|History|Action"
                rows={d.events
                  .filter((e) => (!ids.length || ids.includes(e.id)) && search(e))
                  .reverse()
                  .map((e) => {
                    const r = e.payload;
                    return [
                      <span key={`${e.id}-seq`} className="ui-font-mono">{e.sequence}</span>,
                      r.date,
                      <StatusPill key={`${e.id}-k`} tone="neutral" label={r.kind} size="sm" />,
                      <span key={`${e.id}-ref`} className="ui-font-mono">{r.ref || r.utr || r.invoice}</span>,
                      <details key={e.id}>
                        <summary className="ui-font-mono cursor-pointer text-[12px]" style={{ color: "var(--ui-brand-text)" }}>
                          {e.id}
                        </summary>
                        <div className="mt-1 space-y-1 text-[11.5px]" style={{ color: "var(--ui-text-secondary)" }}>
                          {r.lines.map((l) => (
                            <div key={l.ledger}>
                              {l.ledger} · {l.debit ? "Dr " : "Cr "}
                              <span className="ui-font-mono">{money(l.debit || l.credit)}</span>
                            </div>
                          ))}
                        </div>
                        <pre
                          className="ui-font-mono mt-2 max-w-lg overflow-auto whitespace-pre-wrap rounded-lg border p-2 text-[11px]"
                          style={{
                            backgroundColor: "var(--ui-surface-2)",
                            borderColor: "var(--ui-rule)",
                          }}
                        >
                          {JSON.stringify(e, null, 2)}
                        </pre>
                      </details>,
                      trail([e.id]),
                      r.lines.length > 0 ? (
                        <button
                          key={`${e.id}-erp`}
                          type="button"
                          className="ui-btn-secondary px-2.5 text-[11.5px]"
                          style={{ minHeight: "28px" }}
                          onClick={() => start("ERP", `${date},${e.id},`)}
                        >
                          Record ERP ref
                        </button>
                      ) : null,
                    ];
                  })}
              />
              <LedgerTable
                title="Account mapping · current"
                headers="Code|Ledger"
                rows={Object.entries(d.accounts)}
              />
            </div>
          )}

          {tab === "Tax" && (
            <div className="space-y-4">
              <div
                className="rounded-xl border px-4 py-3 text-[12.5px]"
                style={{
                  backgroundColor: "var(--ui-amber-wash)",
                  borderColor: "var(--ui-amber-border)",
                  color: "var(--ui-amber-text)",
                }}
              >
                Working papers only. A CA must verify the documents, HSN classification and credit eligibility before filing.
              </div>
              <LedgerTable
                title="GSTR-3B working paper"
                headers="GSTIN|Outward taxable|Output GST|Fee base|Input GST|Matched input"
                rows={d.gstr3b.filter(search).map((x) => [
                  <span key={`${x.gstin}-g`} className="ui-font-mono font-semibold">{x.gstin}</span>,
                  <span key={`${x.gstin}-ot`} className="ui-font-mono">{money(x.outwardTaxable)}</span>,
                  <span key={`${x.gstin}-og`} className="ui-font-mono">{money(x.output)}</span>,
                  <span key={`${x.gstin}-fb`} className="ui-font-mono">{money(x.inputTaxable)}</span>,
                  <span key={`${x.gstin}-ig`} className="ui-font-mono">{money(x.input)}</span>,
                  <span key={`${x.gstin}-mi`} className="ui-font-mono font-semibold">{money(x.matchedInput)}</span>,
                ])}
              />
              <LedgerTable
                title="Document comparisons"
                headers="Return|GSTIN|Platform|Reference|Books|Filed|Result|History"
                rows={d.comparisons.filter(search).map((x) => [
                  <StatusPill key={`${x.ref}-f`} tone="brand" label={x.form} size="sm" />,
                  <span key={`${x.ref}-g`} className="ui-font-mono">{x.gstin}</span>,
                  <PlatformBadge key={`${x.ref}-p`} platform={x.platform} size="sm" />,
                  <span key={`${x.ref}-r`} className="ui-font-mono">{x.ref}</span>,
                  figs(x.books),
                  figs(x.filed),
                  <StatusPill
                    key={`${x.ref}-s`}
                    tone={x.status.toLowerCase().includes("match") ? "mint" : "amber"}
                    label={x.status}
                    size="sm"
                  />,
                  trail(x.ids),
                ])}
              />
            </div>
          )}

          {tab === "Close" && (
            <section className="ui-surface-1 space-y-4 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    className="ui-font-display text-[16px] font-semibold"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    Month-end close checklist
                  </h2>
                  <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    Complete all verification checks before closing through {month}.
                  </p>
                </div>
                <StatusPill
                  tone={d.closedThrough ? "mint" : "amber"}
                  label={d.closedThrough ? `Closed through ${d.closedThrough}` : "Open period"}
                  size="sm"
                />
              </div>

              <div className="divide-y rounded-xl border" style={{ borderColor: "var(--ui-rule)" }}>
                {d.checklist.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                  >
                    <span style={{ color: "var(--ui-text-primary)" }}>{c.label}</span>
                    <StatusPill
                      tone={c.ok ? "mint" : "amber"}
                      label={c.ok ? "Complete" : "Pending"}
                      size="sm"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {["REVIEW", "LOCK", "REOPEN"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={k === "LOCK" ? "ui-btn-primary text-[12.5px]" : "ui-btn-secondary text-[12.5px]"}
                    onClick={() => start(k, `${date},`)}
                  >
                    {k === "LOCK" && <Lock size={13.5} />}
                    {k === "REOPEN" && <Unlock size={13.5} />}
                    {k === "REVIEW" && <CheckCircle2 size={13.5} />}
                    {k}
                  </button>
                ))}
              </div>
            </section>
          )}

          {tab === "Sources" && (
            <div className="space-y-4">
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                Current workspace sources across all periods. Verify and post each document to include it in these books.
              </p>
              {Object.entries(d.sources).map(([name, docs]) => (
                <LedgerTable
                  key={name}
                  title={name}
                  headers="Date|Marketplace|PO|Invoice / UTR|Amount|Source ID|Journal link or action"
                  rows={docs.filter(search).map((x) => [
                    x.date,
                    <PlatformBadge key={`${x.id}-p`} platform={x.platform} size="sm" />,
                    <span key={`${x.id}-po`} className="ui-font-mono">{x.po}</span>,
                    <span key={`${x.id}-ref`} className="ui-font-mono">{x.invoice || x.utr}</span>,
                    <span key={`${x.id}-amt`} className="ui-font-mono font-semibold">{money(x.amount)}</span>,
                    <span key={`${x.id}-id`} className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>{x.id}</span>,
                    sourceAction(name, x),
                  ])}
                />
              ))}
            </div>
          )}

          {tab === "Post entries" && (
            <fieldset disabled={busy} className="ui-surface-1 space-y-4 rounded-xl p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-48">
                  <Select
                    ariaLabel="Entry type"
                    value={kind}
                    onChange={(val) => start(val)}
                    options={Object.keys(d.templates).map((k) => ({ value: k, label: k }))}
                  />
                </div>
                <button
                  type="button"
                  className="ui-btn-secondary text-[12.5px]"
                  onClick={() => download(`${kind}.csv`, `${d.templates[kind]}\n`)}
                >
                  <Download size={13.5} />
                  Download CSV template
                </button>
                <label className="ui-btn-secondary cursor-pointer text-[12.5px]">
                  <Upload size={13.5} />
                  Import CSV
                  <input
                    aria-label="Import CSV"
                    type="file"
                    accept=".csv"
                    className="sr-only"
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
                </label>
              </div>

              <div
                className="rounded-xl border px-4 py-3 text-[12.5px]"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  borderColor: "var(--ui-rule)",
                  color: "var(--ui-text-secondary)",
                }}
              >
                <p className="font-medium" style={{ color: "var(--ui-text-primary)" }}>
                  {help[kind] || "Use positive gross values and explicit GST heads."}
                </p>
                <p className="mt-1 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Use YYYY-MM-DD and INR. Enter 0 for unused tax amounts. Paste up to 500 rows below the header. Posting dates determine the accounting period.
                </p>
              </div>

              {!/[\n"]/.test(csv) && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {d.templates[kind].split(",").map((field, index) => {
                    const currentVal = csv.split(",")[index] ?? "";
                    const setField = (val: string) => {
                      if (/[",]/.test(val)) {
                        error("Use the CSV box for quoted values or commas.");
                        return;
                      }
                      const parts = csv.split(",");
                      parts[index] = val;
                      setCsv(
                        d.templates[kind]
                          .split(",")
                          .map((_, i) => parts[i] ?? "")
                          .join(","),
                      );
                    };

                    if (["date", "due"].includes(field)) {
                      return (
                        <div key={field} className="grid gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                          <span>{field}</span>
                          <SingleDatePicker
                            ariaLabel={field}
                            value={currentVal || (field === "date" ? date : "")}
                            onChange={setField}
                          />
                        </div>
                      );
                    }

                    return (
                      <label key={field} className="grid gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                        {field}
                        <input
                          className="ui-control px-3 py-1.5 text-[12.5px]"
                          type="text"
                          placeholder={field === "date" ? date : undefined}
                          value={currentVal}
                          onChange={(e) => setField(e.target.value)}
                        />
                      </label>
                    );
                  })}
                </div>
              )}

              <code
                className="ui-font-mono block overflow-auto rounded-lg border p-3 text-[12px]"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  borderColor: "var(--ui-rule)",
                  color: "var(--ui-brand-text)",
                }}
              >
                {d.templates[kind]}
              </code>

              <textarea
                className="ui-control ui-font-mono min-h-32 w-full p-3 text-[12.5px]"
                aria-label="CSV rows"
                placeholder="Paste data rows without the header"
                value={csv}
                onChange={(e) => setCsv(e.target.value)}
              />

              <div>
                <button
                  type="button"
                  className="ui-btn-primary text-[12.5px]"
                  disabled={busy || !csv.trim()}
                  onClick={post}
                >
                  <FilePlus2 size={14} />
                  Post {kind} entries
                </button>
              </div>
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
