"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  Download,
  CalendarDays,
  Printer,
  RefreshCw,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { normalizeRole } from "@/lib/rbac";

type Action = { key: string; title: string; detail: string; priority: string; href: string };
type Change = {
  key: string;
  due: string;
  owner: string;
  by: string;
  at: string;
  note: string;
  status: string;
};
type Channel = {
  platform: string;
  known: number;
  outages: number;
  availability: number | null;
  stores: number;
  storeOutages: number;
  slots: number;
  share: number | null;
  pairs: number;
  undercuts: number;
  days: number;
  spend: number;
  sales: number;
  roas: number | null;
};
type Payload = {
  latest: string;
  weeks: string[];
  text: string;
  metrics: [string, string, string, string | null, string][];
  record: {
    revision: number;
    changes: Change[];
    report: {
      name: string;
      sandbox: boolean;
      capturedAt: string;
      week: { from: string; to: string; actions: Action[]; gaps: string[]; channels: Channel[] };
      previous: { from: string; to: string };
    };
  };
  archive: { from: string; captured: string; total: number; done: number }[];
  delivery: {
    enabled: boolean;
    channel: string;
    target: string;
    configured: boolean;
    logs: { id: string; at: string; status: string; channel: string; attempt: number }[];
  } | null;
};
const root = "/api/notifications/weekly";
const card = "min-w-0 ui-surface-1 p-4 sm:p-5 space-y-4";
const note = "workspace-note text-xs leading-5";
const field = "w-full min-w-0 rounded-lg border workspace-divider bg-transparent px-3 py-2 text-sm";
const primary = "ui-btn-primary px-3 text-xs disabled:opacity-50";
const secondary = "ui-btn-secondary px-3 text-xs disabled:opacity-50";
const instant = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";
const outcome = (s: string) =>
  ({
    SENDING: "Awaiting confirmation",
    SENT_SIMULATED: "Simulated · no message sent",
    FAILED: "Failed",
    SENT_EMAIL: "Accepted by email provider",
    SENT_CLOUD_API: "Accepted by WhatsApp",
  })[s] ?? s;
export default function Weekly() {
  const { me } = useWorkspace();
  const role = normalizeRole(me?.rbac?.effectiveRole ?? me?.user.role);
  return (
    <WorkspacePageFrame title="Weekly growth report">
      {me && role === "agency" ? (
        <p>Weekly internal reports are available to founders, finance and operations.</p>
      ) : me ? (
        <Review
          key={me.activeOrganization.id + me.activeOrganization.workspaceMode + role}
          writable={me.billing?.writable !== false}
        />
      ) : (
        <p>Opening workspace…</p>
      )}
    </WorkspacePageFrame>
  );
}
function Review({ writable }: { writable: boolean }) {
  const [from, setFrom] = useState(() =>
    typeof window === "undefined" ? "" : (new URLSearchParams(location.search).get("from") ?? ""),
  );
  const [cycle, reload] = useState(0),
    [data, setData] = useState<Payload>(),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [message, notify] = useState("");
  const [tab, select] = useState("Report");
  const url = from ? "?from=" + encodeURIComponent(from) : "";
  useEffect(() => {
    let active = true;
    setError("");
    setData(undefined);
    apiFetch<Payload>(root + url, { signal: AbortSignal.timeout(45000) })
      .then((r) => {
        if (active) setData(r);
      })
      .catch((e) => {
        if (active) setError(e.message || "Report unavailable.");
      });
    return () => {
      active = false;
    };
  }, [url, cycle]);
  function choose(day: string) {
    notify("");
    setError("");
    select("Report");
    setFrom(day);
    window.history.replaceState(null, "", "/growth/weekly" + (day ? "?from=" + day : ""));
  }
  async function run(work: () => Promise<string>, refresh = true) {
    setBusy(true);
    notify("");
    setError("");
    try {
      notify(await work());
      if (refresh) reload((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function save(body: object, success: string) {
    return run(async () => {
      await apiFetch(root, {
        method: "POST",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      });
      return success;
    });
  }
  const status = (
    <>
      {error && (
        <div role="alert" className="ui-surface-2 p-3">
          {error}{" "}
          <button className={secondary} onClick={() => reload((v) => v + 1)}>
            Retry
          </button>
          {from && (
            <button className={secondary} onClick={() => choose("")}>
              Latest week
            </button>
          )}
        </div>
      )}
      {message && (
        <p className="ui-surface-2 p-3" role="status">
          {message}
        </p>
      )}
    </>
  );
  if (!data)
    return (
      <>
        {status}
        {!error && <p className={note}>Preparing weekly comparison…</p>}
      </>
    );
  const { delivery, record, archive } = data;
  const { revision, changes, report } = record;
  const { week, previous } = report;
  const saved = revision > 0;
  const current = (key: string) => changes.filter((c) => c.key === key).at(-1);
  const completed = week.actions.filter((a) => current(a.key)?.status === "Done").length;
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const exportCsv = () =>
    run(async () => {
      const token = getStoredToken();
      const res = await fetch(root + ".csv?from=" + week.from, {
        headers: token ? { Authorization: "Bearer " + token } : {},
        signal: AbortSignal.timeout(45000),
      });
      if (!res.ok) throw Error("Export failed. Refresh and try again.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "PulseShelf-Weekly-" + week.from + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      return "CSV ready.";
    }, false);
  async function deliver() {
    if (
      !delivery ||
      !window.confirm(
        "Run this week’s " + delivery.channel + " delivery to " + delivery.target + "?",
      )
    )
      return;
    await run(async () => {
      const r = await apiFetch<{
        failedCount: number;
        simulatedCount: number;
        deliveredCount: number;
        skippedDuplicate: boolean;
      }>("/api/notifications/run-scheduled", {
        method: "POST",
        body: JSON.stringify({ from: week.from }),
        signal: AbortSignal.timeout(45000),
      });
      return r.failedCount
        ? "Delivery failed. Check provider settings and delivery history."
        : r.deliveredCount
          ? "Accepted by the delivery provider."
          : r.simulatedCount
            ? "Simulation recorded. No message was sent."
            : r.skippedDuplicate
              ? "Already processed or awaiting confirmation."
              : "Delivery skipped. Check the schedule and recipient.";
    });
  }
  return (
    <div className="min-w-0 space-y-4 text-[13px]" id="founder-report">
      <style>{`@media print {
        body:has(#founder-report) :is(aside,header,nav,[role="status"],.print-hide) {display:none!important}
        body:has(#founder-report) :is(main,div):has(#founder-report){margin:0!important;padding:0!important;width:100%!important;overflow:visible!important;height:auto!important}
        #founder-report :is(article,.ui-surface-2,.rounded-xl){break-inside:avoid}
        #founder-report :is(a,summary,button){display:none!important}
        #founder-report *{color:#111!important;box-shadow:none!important}
      }`}</style>
      {status}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <label className="flex items-center gap-2">
          <CalendarDays size={16} />
          <select
            className={field}
            aria-label="Week starting Monday"
            value={week.from}
            disabled={busy}
            onChange={(e) => choose(e.target.value)}
          >
            {data.weeks.map((day) => (
              <option key={day} value={day}>
                Week of {day}
                {day === data.latest ? " · Latest" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={busy}
            className={secondary}
            aria-label="Refresh report"
            onClick={() => reload((x) => x + 1)}
          >
            <RefreshCw size={14} />
          </button>
          <button disabled={busy} className={secondary} onClick={exportCsv}>
            <Download size={14} />
            Export week
          </button>
          {tab === "Report" && (
            <button className={secondary} onClick={() => window.print()}>
              <Printer size={14} />
              Print / PDF
            </button>
          )}
          {!saved && writable && (
            <button
              className={primary}
              disabled={busy}
              onClick={() => save({ action: "save", from: week.from }, "Weekly snapshot saved.")}
            >
              Save snapshot
            </button>
          )}
        </div>
      </div>
      <div className="viewRail print:hidden">
        {["Report", "Archive", ...(delivery ? ["Delivery"] : [])].map((label) => (
          <button key={label} aria-pressed={tab === label} onClick={() => select(label)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "Report" && (
        <>
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="workspace-action text-xs font-semibold">
                  {report.name} · {report.sandbox ? "Sandbox" : "Live workspace"}
                </p>
                <h2 className="mt-1 text-lg font-semibold">
                  {week.from} – {week.to}
                </h2>
                <p className={note}>
                  Compared with {previous.from} – {previous.to} · Monday to Sunday, IST
                </p>
              </div>
              <div className="rounded-lg p-3 ui-surface-2">
                <strong className="flex items-center gap-2">
                  {saved ? <CheckCircle2 size={14} /> : <Clock3 size={14} />}
                  {saved ? "Saved snapshot" : "Preview"}
                </strong>
                <p className={note}>{instant(report.capturedAt)}</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.metrics.map(([label, value, before, change, hint]) => (
                <div key={label} className="min-w-0 rounded-xl border workspace-divider p-4">
                  <p className={note}>{label}</p>
                  <div className="my-1 flex flex-wrap items-center gap-2">
                    <strong className="ui-font-mono break-all text-xl">{value}</strong>
                    {change && (
                      <span className="rounded-lg px-2 py-1 ui-surface-2 text-xs">{change}</span>
                    )}
                  </div>
                  <p className={note}>Prior week {before}</p>
                  <p className={note}>{hint}</p>
                </div>
              ))}
            </div>
            <p className={note}>
              Stock and price reflect current readings at week close. Shelf share uses the latest
              observed slots in each market, including stale captures. Ad changes require seven
              reported days on each participating marketplace in both weeks. A dash means
              insufficient data. Changes in coverage can affect comparisons. “pp” means percentage
              points.
            </p>
            {!!week.gaps.length && (
              <div className="ui-surface-2 rounded-xl p-3">
                <strong>Coverage to review</strong>
                <p className={note}>{week.gaps.join(" · ")}</p>
              </div>
            )}
          </section>
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">What to do next</h2>
              <span className={note}>
                {completed} of {week.actions.length} done
              </span>
            </div>
            {!saved && (
              <p className={note}>
                Save this report to freeze the figures and assign follow-ups. Later imports won’t
                change the saved report.
              </p>
            )}
            {!week.actions.length && <p>No priority exceptions detected in the observed data.</p>}
            {week.actions.map((t, i) => {
              const last = current(t.key);
              return (
                <article
                  className="min-w-0 space-y-2 break-words rounded-xl border workspace-divider p-4"
                  key={t.key}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>
                      {i + 1}. {t.title}
                    </strong>
                    <Link
                      className="workspace-action inline-flex items-center gap-1 font-semibold"
                      href={t.href}
                    >
                      Open workspace <ArrowUpRight size={14} />
                    </Link>
                  </div>
                  <p>{t.detail}</p>
                  <p className={note}>
                    {t.priority} priority ·{" "}
                    {last
                      ? last.status +
                        " · " +
                        last.owner +
                        " · Due " +
                        last.due +
                        (last.status !== "Done" && last.due < today ? " · Overdue" : "")
                      : "Unassigned"}
                  </p>
                  {last?.note && <p>{last.note}</p>}
                  {saved && writable && (
                    <details className="print:hidden">
                      <summary className="cursor-pointer font-semibold workspace-action">
                        {last ? "Update action" : "Assign action"}
                      </summary>
                      <form
                        className="mt-3 grid gap-3 md:grid-cols-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fields = Object.fromEntries(new FormData(e.currentTarget));
                          void save(
                            { action: "track", from: week.from, key: t.key, revision, ...fields },
                            "Action saved.",
                          );
                        }}
                      >
                        <label>
                          Owner
                          <input
                            name="owner"
                            className={field}
                            required
                            maxLength={80}
                            defaultValue={last?.owner}
                          />
                        </label>
                        <label>
                          Due date
                          <input
                            type="date"
                            name="due"
                            className={field}
                            required
                            min={week.from}
                            defaultValue={last?.due ?? today}
                          />
                        </label>
                        <label>
                          Status
                          <select name="status" className={field} defaultValue={last?.status}>
                            <option>Open</option>
                            <option>In progress</option>
                            <option>Done</option>
                          </select>
                        </label>
                        <label className="md:col-span-2">
                          Note or outcome
                          <input
                            className={field}
                            name="note"
                            maxLength={300}
                            defaultValue={last?.note}
                            placeholder="Required when marking done"
                          />
                        </label>
                        <button className={primary + " self-end"} disabled={busy}>
                          Save action
                        </button>
                      </form>
                    </details>
                  )}
                  {last && (
                    <details>
                      <summary className="cursor-pointer">Action history</summary>
                      {changes
                        .filter((c) => c.key === t.key)
                        .map((c, j) => (
                          <p className={note} key={j}>
                            {instant(c.at)} · {c.by} · {c.status} · {c.owner} · due {c.due} ·{" "}
                            {c.note}
                          </p>
                        ))}
                    </details>
                  )}
                </article>
              );
            })}
          </section>
          <section className={card}>
            <h2 className="text-base font-semibold">Marketplace breakdown</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {week.channels.map((c) => (
                <div className="rounded-xl p-4 ui-surface-2" key={c.platform}>
                  <strong>{c.platform}</strong>
                  {[
                    ["PIN stockouts", c.known ? c.outages + " of " + c.known : "—"],
                    ["Store stockouts", c.stores ? c.storeOutages + " of " + c.stores : "—"],
                    ["Top 10 share", c.slots ? c.share + "%" : "—"],
                    ["Price undercuts", c.pairs ? c.undercuts + " of " + c.pairs : "—"],
                    ["Ad spend · " + c.days + "/7 days", c.days ? formatPaise(c.spend) : "—"],
                    ["Ad ROAS", c.roas === null ? "—" : c.roas + "×"],
                  ].map(([k, v]) => (
                    <p className="mt-2 flex flex-wrap justify-between gap-1" key={k}>
                      <span className={note}>{k}</span>
                      <strong>{v}</strong>
                    </p>
                  ))}
                </div>
              ))}
            </div>
            <details>
              <summary className="cursor-pointer workspace-action">Plain-text brief</summary>
              <pre className="mt-3 whitespace-pre-wrap break-words text-xs">{data.text}</pre>
            </details>
          </section>
        </>
      )}
      {tab === "Archive" && (
        <section className={card}>
          <h2 className="text-base font-semibold">Saved reports</h2>
          <p className={note}>
            The last 52 completed weeks are available. Saved figures stay fixed while action history
            can grow.
          </p>
          {!archive.length && <p>No saved reports yet.</p>}
          {archive
            .filter((a) => data.weeks.includes(a.from))
            .map((a) => (
              <button
                key={a.from}
                onClick={() => choose(a.from)}
                className="ui-surface-2 flex w-full flex-wrap justify-between gap-2 p-4 text-left"
              >
                <strong>Week of {a.from}</strong>
                <span>
                  {a.done}/{a.total} done
                </span>
                <span>{instant(a.captured)}</span>
              </button>
            ))}
        </section>
      )}
      {tab === "Delivery" && delivery && (
        <section className={card}>
          <h2 className="text-base font-semibold">Monday delivery</h2>
          <p>
            {delivery.enabled ? "Enabled" : "Paused"} · 9 AM IST · {delivery.channel} ·{" "}
            {delivery.target || "No recipient"}
          </p>
          <p className={note}>
            Monday delivery saves the week that ended Sunday. If a snapshot already exists, the
            saved figures are used.{" "}
            {delivery.configured
              ? "Provider credentials are present."
              : "Provider credentials are missing. Development runs are simulated."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link className={secondary} href="/settings?tab=alerts">
              Delivery settings
            </Link>
            {writable && delivery.enabled && week.from === data.latest && (
              <button className={primary} disabled={busy || !delivery.target} onClick={deliver}>
                Run weekly delivery
              </button>
            )}
          </div>
          <h3 className="font-semibold">Delivery history · {week.from}</h3>
          {!delivery.logs.length && <p className={note}>No delivery attempts recorded.</p>}
          {delivery.logs.map((l) => (
            <p key={l.id}>
              {instant(l.at)} · {l.channel} · {outcome(l.status)}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
