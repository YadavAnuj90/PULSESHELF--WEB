"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { Select } from "@/components/ui-v2";
import { apiFetch, getStoredToken } from "@/lib/api";
type Row = {
  id: string;
  ticket?: string;
  po: string;
  sku: string;
  reason: string;
  platform: string;
  stage?: string;
  taskOwner?: string;
  owner?: string;
  priority?: string;
  deadline: string;
  next?: string;
  amountPaisa: number;
  outstandingPaisa: number;
  recoveredPaisa: number;
  verified: number;
};
type Summary = {
  label: string;
  count: number;
  recoveryPct: number;
  verifiedPaisa: number;
  accepted: number;
  submitted: number;
  expired: number;
  closed: number;
  outstanding: number;
  recovered: number;
  averageHours: number | null;
  acceptancePct: number;
};
type Data = {
  members: { id: string; name: string }[];
  rows: Row[];
  metrics: Summary & { team: Summary[]; reasons: Summary[]; marketplaces: Summary[] };
};
type Detail = {
  revision: number;
  route: { email?: string; ticket?: string };
  evidence: {
    included: string[];
    missing: string[];
    score: number;
    manifest: {
      required: string[];
      docs: { kind: string; ref: string; date: string }[];
      attachments: { id: string; label: string }[];
      clauses: { clause: string }[];
    };
  };
  workflow?: {
    stage: string;
    owner: string;
    escalateTo: string;
    priority: string;
    days: number[];
    reminded: number[];
    taskOwner?: string;
    nextReminder?: string;
    timeline: { at: string; actor: string; detail: string }[];
    verified: { entryId: string; utr: string; amount: number }[];
    packages: {
      version: number;
      channel: string;
      destination: string;
      note: string;
      sha256: string;
      amount: number;
      maker: string;
      approver?: string;
    }[];
    sends: {
      version: number;
      receipt?: string;
      state: string;
      attempts: number;
      error?: string;
      next: string;
    }[];
  };
  entries: {
    id: string;
    entryType: string;
    amountPaisa: number;
    referenceNumber: string;
    reverses?: string;
  }[];
  credits: { id: string; date: string; amount: number; utr: string }[];
};
const cash = (n: number) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const when = (s?: string) =>
  s
    ? new Date(s).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      })
    : "—";
const card = "card-corp min-w-0 space-y-3 rounded-2xl p-5";
const field = "max-w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2";
const btn =
  "rounded-lg border border-emerald-200 bg-white px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40";
const primary =
  "rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900 disabled:opacity-40";
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Claims desk"
      subtitle="Review evidence, follow submissions and verify recoveries."
      actions={
        <Link className={btn} href="/reconciliation">
          Reconciliation
        </Link>
      }
    >
      {me && (
        <Desk
          key={me.activeOrganization.id}
          user={me.user.id}
          finance={Boolean(me.rbac?.canExportTally)}
        />
      )}
    </WorkspacePageFrame>
  );
}
function Desk({ user, finance }: { user: string; finance: boolean }) {
  const [data, setData] = useState<Data>(),
    [detail, setDetail] = useState<Detail>(),
    [id, setId] = useState(""),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [note, setNote] = useState(""),
    [channel, setChannel] = useState<"email" | "ticket">("email"),
    [group, setGroup] = useState<"team" | "marketplaces" | "reasons">("marketplaces");
  const row = data?.rows.find((r) => r.id === id),
    m = data?.metrics,
    w = detail?.workflow,
    stage = w?.stage,
    p = w?.packages.at(-1);
  const name = (key?: string) =>
    data?.members.find((t) => t.id === key)?.name || key || "Unassigned";
  const work = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  };
  async function load(target: string) {
    const d = await apiFetch<Data>("/api/claims");
    setData(d);
    const key = d.rows.find((r) => r.id === target)?.id || d.rows[0]?.id || "";
    setDetail(undefined);
    setId(key);
    if (target !== id) setNote("");
    if (key) setDetail(await apiFetch<Detail>("/api/claims/" + key));
  }
  useEffect(() => {
    void work(() => load(new URLSearchParams(location.search).get("case") || ""));
  }, []);
  function act(kind: string, fields: Record<string, unknown> = {}) {
    if (!detail) return;
    void work(async () => {
      try {
        const response = await apiFetch<{ receipt?: string }>("/api/claims/" + id, {
          method: "POST",
          body: JSON.stringify({ revision: detail.revision, action: { kind, note, ...fields } }),
        });
        setMessage(
          response.receipt
            ? "Provider receipt " + response.receipt + ". Delivery pending."
            : "Claim updated.",
        );
        setNote("");
      } finally {
        await load(id);
      }
    });
  }
  function download(version: number) {
    void work(async () => {
      const token = getStoredToken();
      const res = await fetch("/api/claims/" + id + "/package/" + version, {
        credentials: "include",
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      if (!res.ok) throw new Error("Package unavailable or hash mismatch");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "Claim-" + row?.ticket + "-v" + version + ".zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    });
  }
  const visible =
    data?.rows.filter(
      (r) =>
        [r.po, r.reason, r.sku, r.ticket, r.platform, name(r.owner)]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Unclaimed" && !r.stage) ||
          (filter === "Follow-ups" && !!r.taskOwner) ||
          (filter === "Mine" && (r.owner === user || r.taskOwner === user)) ||
          (filter === "Due soon" &&
            r.outstandingPaisa > 0 &&
            Date.parse(r.deadline) <= Date.now() + 86400000) ||
          filter === r.stage),
    ) || [];
  const ok = note.trim().length >= 3;
  return (
    <div className="space-y-4 text-xs text-slate-700">
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={btn} onClick={() => work(() => load(id))}>
          Refresh
        </button>
        <span role="status">{busy ? "Loading…" : message}</span>
        {error && (
          <span role="alert" className="text-red-700">
            {error}
          </span>
        )}
      </div>
      {data && m && (
        <>
          <div className="deskMetrics grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Managed claims", m.count, m.expired + " expired · " + m.closed + " closed"],
              ["Bank verified", cash(m.verifiedPaisa), cash(m.recovered) + " recorded"],
              ["Outstanding", cash(m.outstanding), m.recoveryPct + "% recovered"],
              [
                "Accepted",
                m.accepted + " / " + m.submitted,
                m.acceptancePct +
                  "% · " +
                  (m.averageHours === null
                    ? "No verified closures"
                    : m.averageHours + "h average closure"),
              ],
            ].map(([label, value, caption]) => (
              <div key={label} className={card}>
                <p>{label}</p>
                <strong className="block break-words text-xl text-emerald-900">{value}</strong>
                <p>{caption}</p>
              </div>
            ))}
          </div>
          <details className={card}>
            <summary className="cursor-pointer font-semibold">Recovery analytics</summary>
            <Select
              ariaLabel="Group results"
              size="sm"
              value={group}
              onChange={(v) => setGroup(v as typeof group)}
              className="w-48"
              options={[
                { value: "marketplaces", label: "Marketplace" },
                { value: "reasons", label: "Deduction reason" },
                { value: "team", label: "Current owner" },
              ]}
            />
            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    {[
                      "Group",
                      "Cases",
                      "Recovered",
                      "Bank verified",
                      "Acceptance",
                      "Expired",
                      "Avg. hours",
                    ].map((k) => (
                      <th key={k} className="p-2">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {m[group].map((g) => (
                    <tr key={g.label} className="border-t">
                      {[
                        group === "team" ? name(g.label) : g.label,
                        g.count,
                        g.recoveryPct + "%",
                        cash(g.verifiedPaisa),
                        g.acceptancePct + "%",
                        g.expired,
                        g.averageHours ?? "—",
                      ].map((v, i) => (
                        <td key={i} className="p-2">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(245px,30%)_minmax(0,1fr)]">
            <section className={card}>
              <div className="flex flex-wrap gap-2">
                <input
                  className={field + " flex-1"}
                  placeholder="PO, claim, SKU or owner"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Select
                  ariaLabel="Claim filter"
                  size="sm"
                  value={filter}
                  onChange={setFilter}
                  className="w-44"
                  options={[
                    "All",
                    "Unclaimed",
                    "Mine",
                    "Follow-ups",
                    "Due soon",
                    "Draft",
                    "Pending",
                    "Approved",
                    "Sending",
                    "Submitted",
                    "Acknowledged",
                    "Accepted",
                    "Rejected",
                    "Failed",
                    "Closed",
                  ].map((t) => ({ value: t, label: t }))}
                />
              </div>
              <p>{visible.length} discrepancies · deadlines in IST</p>
              <div className="max-h-[720px] space-y-2 overflow-y-auto">
                {visible.map((r) => (
                  <button
                    key={r.id}
                    disabled={busy}
                    onClick={() => work(() => load(r.id))}
                    className={
                      "block w-full space-y-1 break-words rounded-xl border p-3 text-left " +
                      (id === r.id ? "border-emerald-600 bg-emerald-50" : "border-slate-200")
                    }
                  >
                    <strong>
                      {r.platform} · {r.po}
                    </strong>
                    <p>{r.reason}</p>
                    <p>
                      {r.stage || "Unclaimed"} · {cash(r.outstandingPaisa)}
                    </p>
                    <p>
                      {name(r.owner)} · {r.priority}
                      {r.taskOwner && (
                        <strong className="block text-amber-800">
                          Follow-up due · {name(r.taskOwner)}
                        </strong>
                      )}
                    </p>
                    {!!r.outstandingPaisa && (
                      <p
                        className={
                          Date.parse(r.deadline) < Date.now() + 86400000 ? "text-red-700" : ""
                        }
                      >
                        {Date.parse(r.deadline) < Date.now() ? "Expired" : "Due"} {when(r.deadline)}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </section>
            {row && detail ? (
              <fieldset disabled={busy} className="min-w-0 space-y-4">
                <section className={card}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-950">
                      {row.po} · {row.sku} · {stage || "Create a claim"}
                    </h2>
                    <Link
                      className={btn}
                      href={"/reconciliation/investigate?case=" + encodeURIComponent(id)}
                    >
                      Investigate
                    </Link>
                  </div>
                  <p>
                    {row.ticket} · {row.platform} · {row.reason}
                  </p>
                  <p>
                    Claim {cash(row.amountPaisa)} · Open {cash(row.outstandingPaisa)} · Bank
                    verified {cash(row.verified)}
                  </p>
                  {(!w || finance) && (
                    <form
                      key={id + "-" + detail.revision}
                      className="flex flex-wrap items-end gap-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = Object.fromEntries(new FormData(e.currentTarget));
                        act(w ? "assign" : "create", {
                          ...f,
                          days: String(f.days)
                            .split(",")
                            .filter((v) => v.trim())
                            .map(Number),
                        });
                      }}
                    >
                      {["owner", "escalateTo"].map((k) => (
                        <label key={k}>
                          {k === "owner" ? "Owner" : "Escalate to"}{" "}
                          <select
                            required
                            name={k}
                            className={field}
                            defaultValue={(k === "owner" ? w?.owner : w?.escalateTo) || user}
                          >
                            {data.members.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                      <label>
                        Priority{" "}
                        <select
                          name="priority"
                          defaultValue={w?.priority || "Normal"}
                          className={field}
                        >
                          {["Normal", "High", "Urgent"].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Follow-up days{" "}
                        <input
                          className={field + " w-24"}
                          name="days"
                          defaultValue={w?.days.join(",") ?? "3,7"}
                        />
                      </label>
                      <button className={primary}>{w ? "Save assignment" : "Create claim"}</button>
                    </form>
                  )}
                  {w?.taskOwner && (
                    <p>
                      Follow-up assigned to {name(w.taskOwner)}. Enter a note below after contacting
                      the marketplace.{" "}
                      <button className={btn} disabled={!ok} onClick={() => act("followedUp")}>
                        Complete follow-up
                      </button>
                    </p>
                  )}
                  {w && (
                    <p>
                      Next internal reminder {when(w.nextReminder)} · escalation{" "}
                      {name(w.escalateTo)}
                    </p>
                  )}
                </section>
                {w && (
                  <>
                    <section className={card}>
                      <h3 className="font-bold">Evidence · {detail.evidence.score}% complete</h3>
                      <p>
                        Required for {row.platform} · {detail.evidence.manifest.required.join(", ")}
                      </p>
                      {!!detail.evidence.missing.length && (
                        <p className="text-amber-800">
                          Still needed · {detail.evidence.missing.join(", ")}
                        </p>
                      )}
                      <details>
                        <summary>Linked records and clauses</summary>
                        {detail.evidence.manifest.docs.map((d, i) => (
                          <p key={i}>
                            {d.kind} · {d.ref} · {d.date}
                          </p>
                        ))}
                        {detail.evidence.manifest.clauses.map((c, i) => (
                          <p key={i}>{c.clause}</p>
                        ))}
                      </details>
                      {detail.evidence.manifest.attachments.map((a) => (
                        <div key={a.id}>
                          {a.label}{" "}
                          <button
                            className={btn}
                            onClick={() => {
                              if (confirm("Remove this file from future packages?"))
                                void work(async () => {
                                  await apiFetch(
                                    "/api/reconciliation/" + id + "/evidence-files/" + a.id,
                                    { method: "DELETE" },
                                  );
                                  await load(id);
                                });
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.currentTarget);
                          void work(async () => {
                            await apiFetch("/api/reconciliation/" + id + "/evidence-files", {
                              method: "POST",
                              body: fd,
                            });
                            await load(id);
                          });
                        }}
                      >
                        <select aria-label="Proof type" name="kind" className={field}>
                          <option value="POD_SCAN">Delivery proof</option>
                          <option value="QC_PHOTO">QC image</option>
                          <option value="PACKING_VIDEO">Packing video</option>
                        </select>
                        <input
                          required
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf,.mp4"
                          name="file"
                          className={field}
                        />
                        <button className={btn}>Attach proof</button>
                      </form>
                      {w.packages.map((v) => (
                        <div key={v.version} className="space-y-1 break-words border-t pt-2">
                          <button className={btn} onClick={() => download(v.version)}>
                            Download ZIP v{v.version}
                          </button>{" "}
                          {cash(v.amount)} · {v.channel} · {v.destination} ·{" "}
                          {v.approver
                            ? "Approved by " + name(v.approver)
                            : "Prepared by " + name(v.maker)}
                          <p>{v.note}</p>
                          <p className="break-all font-mono text-[10px]">{v.sha256}</p>
                        </div>
                      ))}
                    </section>
                    <section className={card}>
                      <h3 className="font-bold">Discussion and submission</h3>
                      <textarea
                        className={field + " w-full"}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={1500}
                        placeholder="Enter an internal comment, decision reason or the customer-facing message for a new package."
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button className={btn} disabled={!ok} onClick={() => act("comment")}>
                          Add internal comment
                        </button>
                        {stage === "Draft" && !!row.outstandingPaisa && (
                          <>
                            <select
                              className={field}
                              aria-label="Channel"
                              value={channel}
                              onChange={(e) => setChannel(e.target.value as typeof channel)}
                            >
                              <option value="email">Email</option>
                              <option value="ticket">Ticket</option>
                            </select>
                            <button
                              className={btn}
                              disabled={
                                !ok || !!detail.evidence.missing.length || !detail.route[channel]
                              }
                              onClick={() => act("prepare", { channel })}
                            >
                              Prepare message and ZIP
                            </button>
                            <p>
                              {detail.route[channel] ||
                                "Administrator must configure a delivery route."}
                            </p>
                          </>
                        )}
                        {finance && (
                          <>
                            {stage === "Pending" &&
                              (p?.maker === user ? (
                                <span>Another founder or CA must approve.</span>
                              ) : (
                                <button className={btn} onClick={() => act("approve")}>
                                  Approve version {p?.version}
                                </button>
                              ))}
                            {stage === "Approved" && (
                              <button
                                className={primary}
                                onClick={() => {
                                  if (
                                    confirm(
                                      "Send the approved message and ZIP v" +
                                        p?.version +
                                        " to " +
                                        p?.destination +
                                        " now? Temporary failures will retry automatically.",
                                    )
                                  )
                                    act("submit", { confirm: true });
                                }}
                              >
                                Send approved claim
                              </button>
                            )}
                            {["Submitted", "Acknowledged"].includes(w.stage) && (
                              <>
                                <button
                                  className={btn}
                                  disabled={!ok}
                                  onClick={() => act("acknowledge")}
                                >
                                  Record acknowledgment
                                </button>
                                <button
                                  className={btn}
                                  disabled={!ok}
                                  onClick={() => act("accept")}
                                >
                                  Record acceptance
                                </button>
                              </>
                            )}
                            {["Submitted", "Acknowledged", "Pending", "Approved"].includes(
                              w.stage,
                            ) && (
                              <button className={btn} disabled={!ok} onClick={() => act("reject")}>
                                Record rejection
                              </button>
                            )}
                            {!["Closed", "Sending", "Draft"].includes(w.stage) &&
                              !!row.outstandingPaisa && (
                                <button
                                  disabled={!ok}
                                  className={btn}
                                  onClick={() => act("reopen")}
                                >
                                  Return to draft
                                </button>
                              )}
                          </>
                        )}
                      </div>
                      {w.sends.map((s) => (
                        <p key={s.version}>
                          v{s.version} · {s.state} · {s.attempts} attempts · {s.receipt || s.error}{" "}
                          {s.state === "Retry" ? "Next " + when(s.next) : ""}
                        </p>
                      ))}
                    </section>
                    <section className={card}>
                      <h3 className="font-bold">Bank verification</h3>
                      <p>
                        Match only a dedicated recovery credit. Verify the remittance advice and
                        enter the reason above.{" "}
                        <Link className="underline" href="/reconciliation?tab=bank-utr">
                          Import bank statement
                        </Link>
                      </p>
                      {detail.entries.map((e) => (
                        <p key={e.id}>
                          {e.entryType} · {e.referenceNumber} · {cash(e.amountPaisa)}
                        </p>
                      ))}
                      {finance &&
                        detail.credits.map((b) => {
                          const entry = detail.entries.find(
                            (e) =>
                              e.referenceNumber.toUpperCase() === b.utr.toUpperCase() &&
                              e.amountPaisa === b.amount &&
                              !detail.entries.some((a) => a.reverses === e.id),
                          );
                          return (
                            <button
                              key={b.id}
                              className={btn}
                              disabled={!ok}
                              onClick={() => {
                                if (
                                  confirm(
                                    "Confirm " +
                                      b.utr +
                                      " for " +
                                      cash(b.amount) +
                                      " belongs entirely to this claim?",
                                  )
                                )
                                  act("verify", {
                                    bankId: b.id,
                                    entryId: entry?.id,
                                    confirm: true,
                                  });
                              }}
                            >
                              {entry ? "Verify existing" : "Post and verify"} · {b.date} · {b.utr} ·{" "}
                              {cash(b.amount)}
                            </button>
                          );
                        })}
                      {finance &&
                        w.verified
                          .filter((v) => !detail.entries.some((e) => e.reverses === v.entryId))
                          .map((v) => (
                            <button
                              className={btn}
                              key={v.entryId}
                              disabled={!ok}
                              onClick={() => {
                                if (confirm("Reverse this recovery and release its bank credit?"))
                                  act("reverse", { entryId: v.entryId });
                              }}
                            >
                              Reverse {v.utr} · {cash(v.amount)}
                            </button>
                          ))}
                    </section>
                    <section className={card}>
                      <h3 className="font-bold">Claim timeline</h3>
                      {[...w.timeline].reverse().map((t, i) => (
                        <article className="whitespace-pre-wrap break-words border-t pt-2" key={i}>
                          <p className="text-slate-500">
                            {when(t.at)} · {t.actor}
                          </p>
                          {t.detail}
                        </article>
                      ))}
                    </section>
                  </>
                )}
              </fieldset>
            ) : (
              <p className={card}>Select a discrepancy or import source records to begin.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
