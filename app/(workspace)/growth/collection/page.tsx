"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Download, RefreshCw, Settings2 } from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type Kind = "stock" | "rank" | "price" | "ads";
type Policy = Record<Kind, number> & { minimum: number; csv: string };
type Row = {
  kind: Kind;
  subject: string;
  city: string;
  pin: string;
  store: string;
  origin: string;
  observed: number | null;
  status: string;
};
type QualityEvent = {
  key: string;
  stream: string;
  title: string;
  severity: string;
  detail: string;
  advice: string;
  opened: number;
  acknowledged?: { actor: string; at: number; note: string };
  closed?: number;
  outcome?: string;
};
type Market = {
  quality: {
    state: string;
    signature: string;
    pending: number;
    issues: QualityEvent[];
    archive: QualityEvent[];
    measured: number;
    passing: number;
    forecast: { kind: string; count: number; at: number }[];
  };
  platform: string;
  policy: Policy;
  revision: number;
  gaps: number;
  below: boolean;
  review: number;
  rows: Row[];
  byKind: {
    kind: Kind;
    fresh: number;
    expected: number;
    meets: boolean | null;
    latest: number | null;
    stale: boolean;
  }[];
  sources: {
    stream: string;
    connected: boolean;
    credential: string;
    provider: string;
    expiresAt?: number;
    performance: {
      attempts: number;
      successful: number;
      score: number | null;
      p95Ms: number | null;
    };
    enabled: boolean;
    minutes: number;
    running: boolean;
    lastAttempt?: number;
    lastSuccess?: number;
    nextAt: number | null;
    retryAt?: number;
    outcome?: string;
    message?: string;
    failures: number;
  }[];
  checks: {
    at: number;
    expected: number;
    gaps: number;
    below: boolean;
    stale: number;
    failed: number;
  }[];
  history: { stream: string; mode: string; action: string; at: number; message: string }[];
};
type Report = { now: number; scheduler: boolean; canWrite: boolean; markets: Market[] };
const names: Record<string, string> = {
  all: "All data",
  stock: "Stock & orders",
  shelf: "Rank & pricing",
  rank: "Search rank",
  price: "Prices",
  ads: "Advertising",
};
const endpoint = "/api/connectors/marketplace/collection";
const card = "card-corp rounded-2xl p-4 sm:p-6 min-w-0";
const button =
  "inline-flex items-center justify-center gap-2 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50 hover:bg-emerald-50 hover:text-emerald-900";
const input = "min-w-0 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm";
const time = (v?: number | null) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
function download(rows: Row[]) {
  const quote = (s: string) =>
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  const lines = rows.map((r) =>
    [
      r.kind,
      r.subject,
      r.city,
      r.pin,
      r.store,
      r.status,
      r.observed ? new Date(r.observed).toISOString() : "",
      r.origin,
    ]
      .map(quote)
      .join(","),
  );
  const url = URL.createObjectURL(
    new Blob([["kind,subject,city,pin,store,status,observed_utc,origin", ...lines].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "coverage-gaps.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Page() {
  const { me, workspaceEpoch } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Marketplace collection"
      subtitle="Automated feeds, freshness and coverage"
    >
      <Collection key={workspaceEpoch} writable={me?.billing?.writable !== false} />
    </WorkspacePageFrame>
  );
}
function Collection({ writable }: { writable: boolean }) {
  const [data, setData] = useState<Report>(),
    [selected, select] = useState("Blinkit");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const request = useRef(0);
  const load = useCallback(async () => {
    const seq = ++request.current;
    try {
      const report = await apiFetch<Report>(endpoint, { cache: "no-store" });
      if (seq === request.current) {
        setData(report);
        setError("");
      }
    } catch (e) {
      if (seq === request.current)
        setError(e instanceof Error ? e.message : "Could not refresh coverage.");
    }
  }, []);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("market");
    if (requested) select(requested);
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 60000);
    return () => {
      clearInterval(timer);
      request.current++;
    };
  }, [load]);
  const market = data?.markets.find((m) => m.platform === selected) ?? data?.markets[0];
  async function post(command: object) {
    if (!market || busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    let message = "",
      failed = false;
    try {
      const r = await apiFetch<{ message: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ platform: market.platform, revision: market.revision, ...command }),
        signal: AbortSignal.timeout(330000),
      });
      message = r.message;
    } catch (e) {
      failed = true;
      message = e instanceof Error ? e.message : "Unable to update collection.";
    } finally {
      await load();
      if (failed) setError(message);
      else setNotice(message);
      setBusy(false);
    }
  }
  const edit = !!data?.canWrite && writable;
  const gaps = data?.markets.reduce((n, m) => n + m.gaps, 0) ?? 0;
  const expected = data?.markets.reduce((n, m) => n + m.rows.length, 0) ?? 0;
  const sources = data?.markets.flatMap((m) => m.sources) ?? [];
  const key = selected + "-" + market?.revision;
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs opacity-75">
          All times IST · Refreshes every minute {data && "· Checked " + time(data.now)}
        </span>
        <button
          className={button}
          disabled={busy}
          onClick={() => {
            setNotice("");
            void load();
          }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
          {error} {data && "Showing the last available snapshot."}
        </div>
      )}
      {!data && !error && <p role="status">Checking marketplace data…</p>}
      {data && market && (
        <>
          <section
            className="ui-surface-1 grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x md:grid-cols-4"
            style={{ borderColor: "var(--ui-rule)" }}
          >
            {[
              [expected ? String(expected - gaps) + " / " + expected : "—", "Fresh targets"],
              [gaps, "Coverage gaps"],
              [
                sources.filter((s) => s.connected && s.enabled && data.scheduler).length,
                "Scheduled feeds",
              ],
              [sources.filter((s) => s.outcome === "Failed").length, "Failed feeds"],
            ].map(([val, label]) => (
              <div
                key={String(label)}
                className="px-5 py-4"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  {label}
                </p>
                <p
                  className="ui-font-mono mt-1.5 text-[22px] font-semibold tabular-nums"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {val}
                </p>
              </div>
            ))}
          </section>
          {!data.scheduler && (
            <p className="workspace-note">
              Automatic collection is disabled on this server. Saved schedules will run when the
              scheduler is enabled.
            </p>
          )}
          {!edit && (
            <p className="workspace-note">
              Read-only access. A founder or CA with write access can manage collection.
            </p>
          )}
          <nav aria-label="Marketplaces" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {data.markets.map((m) => (
              <button
                key={m.platform}
                disabled={busy}
                aria-pressed={m.platform === market.platform}
                onClick={() => {
                  select(m.platform);
                  setNotice("");
                }}
                className={
                  "rounded-xl border p-3 text-left " +
                  (m.platform === market.platform
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                    : "border-slate-200")
                }
              >
                <strong>{m.platform === "Minutes" ? "Flipkart Minutes" : m.platform}</strong>
                <span className="mt-1 block text-xs">
                  {m.quality.state} ·{" "}
                  {m.rows.length ? m.gaps + (m.gaps === 1 ? " gap" : " gaps") : "No targets"}
                </span>
              </button>
            ))}
          </nav>
          {(busy || notice) && (
            <p role="status" className="workspace-note break-words">
              {busy ? "Updating collection…" : notice}
            </p>
          )}
          <Reliability
            key={market.platform}
            market={market}
            edit={edit}
            busy={busy}
            post={post}
            now={data.now}
          />
          <section className={card}>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Activity size={18} />
              Source schedules
            </h2>
            <p className="mt-1 text-xs opacity-75">
              An administrator connects authorized feeds on the server. Manual imports also count
              toward coverage. Success rates use completed runs in the latest 50 activity entries.
              Reviews count as unsuccessful.
            </p>
            {!!market.review && (
              <Link
                className="mt-3 flex items-center gap-2 text-amber-700 underline"
                href="/settings?tab=connectors"
              >
                {market.review} batches need SKU review <ArrowUpRight size={14} />
              </Link>
            )}
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {market.sources.map((s) => {
                const retry = (s.retryAt ?? 0) > data.now;
                return (
                  <article
                    key={key + s.stream}
                    className="min-w-0 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">
                        {s.stream === "shelf" && market.platform === "Minutes"
                          ? "Pricing"
                          : names[s.stream]}
                      </h3>
                      <span
                        className={
                          "text-xs font-semibold " +
                          (s.outcome === "Failed" ? "text-rose-600" : "opacity-80")
                        }
                      >
                        {s.running
                          ? "Running"
                          : !s.connected
                            ? "Disconnected"
                            : (s.outcome ?? "Ready")}
                      </span>
                    </div>
                    <dl className="my-3 space-y-2 text-xs">
                      {[
                        ["Provider", s.provider],
                        ["Access", s.credential + (s.expiresAt ? " · " + time(s.expiresAt) : "")],
                        [
                          "Recent sync success",
                          s.performance.score === null
                            ? "No runs"
                            : s.performance.score +
                              "% · " +
                              s.performance.successful +
                              "/" +
                              s.performance.attempts,
                        ],
                        [
                          "p95 sync duration",
                          s.performance.p95Ms === null
                            ? "—"
                            : (s.performance.p95Ms / 1000).toFixed(2) + " s",
                        ],
                        ["Last attempt", time(s.lastAttempt)],
                        ["Last success", time(s.lastSuccess)],
                        [
                          retry ? "Retry after" : "Next run",
                          retry
                            ? time(s.retryAt)
                            : !s.connected
                              ? "—"
                              : !s.enabled
                                ? "Manual"
                                : !data.scheduler
                                  ? "Disabled"
                                  : s.running
                                    ? "In progress"
                                    : s.nextAt && s.nextAt < data.now - 120000
                                      ? "Overdue"
                                      : s.nextAt !== null && s.nextAt <= data.now
                                        ? "Due"
                                        : time(s.nextAt),
                        ],
                      ].map(([label, value]) => (
                        <div key={label} className="flex flex-wrap justify-between gap-1">
                          <dt className="opacity-70">{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    {["Expired", "Renew soon"].includes(s.credential) && (
                      <p className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                        Ask your administrator to rotate the server grant and update its expiry.
                        Refresh this page and run Sync now to verify access.
                      </p>
                    )}
                    {s.message && <p className="mb-3 break-words text-xs">{s.message}</p>}
                    {s.connected && edit && (
                      <form
                        className="space-y-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          void post({
                            action: "schedule",
                            stream: s.stream,
                            enabled: f.has("enabled"),
                            minutes: Number(f.get("minutes")),
                          });
                        }}
                      >
                        <label className="flex flex-wrap items-center gap-2 text-xs">
                          <input type="checkbox" defaultChecked={s.enabled} name="enabled" />
                          Auto every{" "}
                          <input
                            name="minutes"
                            aria-label={names[s.stream] + " minutes"}
                            className={input + " w-20"}
                            type="number"
                            min={5}
                            max={1440}
                            defaultValue={s.minutes}
                            required
                          />{" "}
                          min
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button disabled={busy} className={button}>
                            Save schedule
                          </button>
                          <button
                            type="button"
                            className="btn-brand rounded-xl px-3 py-2 text-xs disabled:opacity-50"
                            disabled={busy || s.running || retry}
                            onClick={() => void post({ action: "sync", stream: s.stream })}
                          >
                            Sync now
                          </button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
          {edit && <CompareExport key={market.platform + "compare"} platform={market.platform} />}
          <section className={card}>
            <h2 className="text-lg font-semibold">Coverage by dataset</h2>
            <p className="mt-1 text-xs opacity-75">
              Goal {market.policy.minimum}% per dataset. Freshness uses observation time, including
              midnight IST for daily ads. Stock also respects monitor expiry.
            </p>
            <div className="my-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {market.byKind.map((k) => (
                <div key={k.kind} className="space-y-2 rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap justify-between gap-1">
                    <strong>{names[k.kind]}</strong>
                    <span className="text-xs">
                      {k.expected ? k.fresh + " / " + k.expected + " fresh" : "No targets"}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100">
                    <div
                      className={
                        "h-full rounded-full " + (k.meets ? "bg-emerald-600" : "bg-amber-500")
                      }
                      style={{ width: (k.expected ? (100 * k.fresh) / k.expected : 0) + "%" }}
                    />
                  </div>
                  <p
                    className={
                      "text-xs " + (k.stale || k.meets === false ? "text-amber-700" : "opacity-80")
                    }
                  >
                    {k.meets === false ? "Below goal · " : ""}
                    {k.stale ? "Stale" : k.latest ? "Latest" : "No readings"} {time(k.latest)}
                  </p>
                  <p className="text-xs opacity-70">Max age {market.policy[k.kind]} min</p>
                </div>
              ))}
            </div>
            <details key={key} className="rounded-xl border border-slate-200 p-4">
              <summary className="cursor-pointer font-semibold">
                <Settings2 className="mr-2 inline" size={16} />
                Coverage settings
              </summary>
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const rules = {
                    ...market.policy,
                    ...Object.fromEntries(
                      [...f.entries()].map(([k, v]) => [k, k === "csv" ? v : Number(v)]),
                    ),
                  };
                  void post({ action: "rules", rules });
                }}
              >
                <fieldset disabled={!edit || busy} className="min-w-0 space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    {[...market.byKind.map((k) => k.kind), "minimum" as const].map((k) => (
                      <label key={k} className="text-xs">
                        {k === "minimum" ? "Goal (%)" : names[k] + " (min)"}
                        <input
                          className={input + " mt-1 w-full"}
                          required
                          type="number"
                          name={k}
                          min={k === "minimum" ? 1 : 5}
                          max={k === "minimum" ? 100 : 43200}
                          defaultValue={market.policy[k]}
                        />
                      </label>
                    ))}
                  </div>
                  <p className="text-xs">
                    Active PIN monitors, verified store lines and tracked keyword locations are
                    included automatically. Add up to 1,000 CSV targets below. Use stock with a SKU
                    and PIN or store, rank with a keyword, price with a SKU, or ads with a SKU and
                    no PIN. Blank locations match any location.
                  </p>
                  <label className="block">
                    Additional targets
                    <textarea
                      className={input + " mt-2 w-full font-mono"}
                      name="csv"
                      required
                      rows={5}
                      maxLength={160000}
                      defaultValue={market.policy.csv}
                    />
                  </label>
                  <p className="break-all font-mono text-xs opacity-75">
                    stock,OATS,Delhi,110001,DS01
                    <br />
                    rank,protein bar,Delhi,110001,
                    <br />
                    price,OATS,Delhi,,
                  </p>
                  {edit && <button className={button}>Save coverage</button>}
                </fieldset>
              </form>
            </details>
            <Targets market={market} key={market.platform} />
            <details className="mt-5 border-t border-slate-200 pt-4">
              <summary className="cursor-pointer font-semibold">
                Automatic checks ·{" "}
                {market.checks.length ? time(market.checks[0].at) : "No checks yet"}
              </summary>
              <p className="my-2 text-xs opacity-75">
                The scheduler checks workspaces with configured feeds or saved settings every 15
                minutes and keeps the last 96 readings.
              </p>
              <div className="max-h-64 overflow-auto">
                {market.checks.map((check) => (
                  <div
                    key={check.at}
                    className="flex flex-wrap justify-between gap-2 border-t border-slate-200 py-2 text-xs"
                  >
                    <span>{time(check.at)}</span>
                    <span>
                      {check.expected
                        ? check.expected - check.gaps + " / " + check.expected + " fresh"
                        : "No targets"}
                    </span>
                    <span>
                      {check.stale} stale datasets · {check.failed} feeds need review
                    </span>
                    <span className={check.below ? "text-amber-700" : ""}>
                      {check.below ? "Below goal" : check.expected ? "Goal met" : "Unscored"}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          </section>
          <section className={card}>
            <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
            {!market.history.length && <p>No collection activity recorded.</p>}
            <div className="max-h-80 overflow-auto">
              {market.history.map((h, i) => (
                <div
                  key={i}
                  className="grid gap-1 border-t border-slate-200 py-3 text-xs md:grid-cols-4"
                >
                  <span>
                    {time(h.at)} · {h.mode}
                  </span>
                  <span>
                    {names[h.stream]} · {h.action}
                  </span>
                  <span className="break-words md:col-span-2">{h.message}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
function Targets({ market }: { market: Market }) {
  const [filter, setFilter] = useState("Gaps"),
    [q, search] = useState(""),
    [limit, more] = useState(50);
  const gaps = market.rows.filter((r) => r.status !== "Fresh");
  const rows = (filter === "Gaps" ? gaps : market.rows).filter(
    (r) =>
      (filter === "All" || filter === "Gaps" || r.status === filter) &&
      [r.city, r.pin, r.subject, r.store, r.kind]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-semibold">Target checks ({rows.length})</h3>
        <input
          className={input + " w-full sm:w-52"}
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder="SKU, keyword, PIN, store"
          aria-label="Search targets"
        />
        <select
          className={input}
          aria-label="Filter checks"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["Gaps", "Missing", "Stale", "Unknown", "Fresh", "All"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button className={button} disabled={!gaps.length} onClick={() => download(gaps)}>
          <Download size={14} />
          Export all gaps
        </button>
      </div>
      {!rows.length ? (
        <p className="mt-4 text-xs">
          {market.rows.length
            ? "No matching checks."
            : "No targets yet. Add a monitor, keyword or custom target to measure coverage."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr>
                {["Dataset", "Subject", "Location", "Expected from", "Observed", "Status"].map(
                  (h) => (
                    <th key={h} className="pb-2">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((r, i) => (
                <tr key={i} className="border-t border-slate-200">
                  <td className="py-3">{names[r.kind]}</td>
                  <td className="max-w-48 break-words">{r.subject}</td>
                  <td>{[r.city, r.pin, r.store].filter(Boolean).join(" · ") || "Any"}</td>
                  <td>{r.origin}</td>
                  <td>{time(r.observed)}</td>
                  <td className={r.status === "Fresh" ? "text-emerald-700" : "text-amber-700"}>
                    {r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > limit && (
            <button className={button} onClick={() => more(limit + 50)}>
              Show more
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Reliability({
  market,
  edit,
  busy,
  post,
  now,
}: {
  market: Market;
  edit: boolean;
  busy: boolean;
  post: (cmd: object) => Promise<void>;
  now: number;
}) {
  const q = market.quality;
  const [filter, setFilter] = useState(false);
  const rows = q.issues.filter((i) => !filter || !i.acknowledged);
  return (
    <section className={card + " grid gap-4"} aria-label="Data reliability">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Data reliability · {market.platform}</h2>
          <p className="mt-1 text-xs opacity-80">
            {q.state} ·{" "}
            {q.measured
              ? q.passing + " of " + q.measured + " monitored checks met the target"
              : "No scheduled checks with targets yet"}
          </p>
        </div>
        {edit && (
          <button
            className={button}
            disabled={busy}
            onClick={() => void post({ action: "verify", signature: q.signature })}
          >
            Verify coverage
          </button>
        )}
      </header>
      <p className="text-xs opacity-80">
        Verification checks existing records without starting a feed pull. Acknowledged issues stay
        open until verified.
      </p>
      {q.pending > 0 && (
        <p className="workspace-note">
          {q.pending} previous issues await verification. Removed targets count as scope changes.
        </p>
      )}
      {q.forecast.map((f) => (
        <p key={f.kind} className="workspace-note">
          {names[f.kind]} · {f.count} targets expire soon. First expiry at {time(f.at)} IST.
        </p>
      ))}
      {q.issues.length > 0 ? (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <strong>{q.issues.length} active issues</strong>
            <button className={button} aria-pressed={filter} onClick={() => setFilter(!filter)}>
              {filter ? "Show all" : "Unacknowledged only"}
            </button>
          </div>
          {!rows.length && <p>All active issues have been acknowledged.</p>}
          {rows.map((i) => {
            const src = market.sources.find((s) => s.stream === i.stream);
            const retry = !!src?.retryAt && src.retryAt > now;
            return (
              <article
                key={i.key}
                className="grid gap-2 rounded-xl border p-4 min-w-0"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <div className="flex flex-wrap gap-2 items-center justify-between">
                  <h3 className="font-semibold capitalize">{i.title}</h3>
                  <span
                    className="rounded-full px-2.5 py-1 text-xs font-medium"
                    style={{ background: "var(--ui-amber-wash)", color: "var(--ui-amber-text)" }}
                  >
                    {i.severity}
                  </span>
                </div>
                <p>{i.detail}</p>
                <p className="text-xs opacity-80">
                  {i.advice} {retry ? "Retry after " + time(src?.retryAt) + " IST." : ""}
                </p>
                {i.acknowledged ? (
                  <p className="workspace-note break-words">
                    Acknowledged · {time(i.acknowledged.at)} · {i.acknowledged.note}
                  </p>
                ) : (
                  edit && (
                    <form
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const note = new FormData(e.currentTarget).get("note");
                        void post({
                          action: "acknowledge",
                          signature: q.signature,
                          key: i.key,
                          note,
                        });
                      }}
                    >
                      <input
                        className={input + " flex-1 w-full"}
                        aria-label={"Note for " + i.title}
                        name="note"
                        minLength={3}
                        maxLength={300}
                        required
                        placeholder="What is being checked?"
                      />
                      <button disabled={busy} className={button}>
                        Acknowledge
                      </button>
                    </form>
                  )
                )}
                <div className="flex flex-wrap gap-4 items-center">
                  {src?.connected && edit && (
                    <button
                      className={button}
                      disabled={busy || src.running || retry}
                      onClick={() => void post({ action: "sync", stream: i.stream })}
                    >
                      Retry {names[i.stream]}
                    </button>
                  )}
                  <Link
                    className="text-xs underline"
                    href={
                      i.stream === "ads"
                        ? "/growth/ads"
                        : i.stream === "stock"
                          ? "/availability"
                          : i.key === "coverage-price"
                            ? "/growth/pricing"
                            : "/growth/search-rank"
                    }
                  >
                    Review records ↗
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p>
          {market.rows.length
            ? "No current coverage or source issues."
            : "Set coverage targets to measure reliability."}
        </p>
      )}
      <details>
        <summary className="cursor-pointer font-medium">
          Recovery history ({q.archive.length})
        </summary>
        {!q.archive.length && <p className="mt-2 text-xs">No verified changes recorded yet.</p>}
        {q.archive.map((e, i) => (
          <div className="grid gap-1 border-t py-3 text-xs" key={i}>
            <strong>
              {e.title} · {e.outcome}
            </strong>
            <span>
              {time(e.opened)} → {time(e.closed)} IST
            </span>
            <p>{e.detail}</p>
            {e.acknowledged && <p className="break-words">{e.acknowledged.note}</p>}
          </div>
        ))}
      </details>
    </section>
  );
}

type Comparison = {
  checked: number;
  matched: number;
  rows: {
    listing: string;
    pin: string;
    store: string;
    observed: string;
    outcome: string;
    different: string[];
    version: string;
    correctable: boolean;
    changes: { field: string; before?: number | string; after?: number | string }[];
    run?: string;
  }[];
};
function CompareExport({ platform }: { platform: string }) {
  const [result, set] = useState<Comparison>(),
    [error, fail] = useState(""),
    [busy, block] = useState(false);
  const [csv, keep] = useState("");
  const [selected, review] = useState<number>();
  const [notice, announce] = useState("");
  const candidate = selected === undefined ? undefined : result?.rows[selected];
  async function compare(text: string) {
    set(
      await apiFetch<Comparison>(endpoint + "/compare", {
        method: "POST",
        body: JSON.stringify({ platform, csv: text }),
      }),
    );
  }
  return (
    <details className={card}>
      <summary className="cursor-pointer font-semibold">Compare {platform} seller export</summary>
      <p className="my-3 text-sm">
        Use the marketplace feed CSV template with up to 500 inventory and price rows. Checks the
        same listing, PIN, store and timestamp. This check leaves your records unchanged.
      </p>
      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const file = new FormData(e.currentTarget).get("file");
          set(undefined);
          fail("");
          if (!(file instanceof File) || !file.size || file.size > 1500000)
            return fail("Choose a CSV up to 1.5 MB.");
          block(true);
          try {
            const text = await file.text();
            keep(text);
            review(undefined);
            announce("");
            await compare(text);
          } catch (e) {
            fail(e instanceof Error ? e.message : "Comparison failed.");
          } finally {
            block(false);
          }
        }}
      >
        <input
          aria-label="Seller export"
          name="file"
          required
          type="file"
          accept=".csv"
          className="max-w-full text-sm"
          disabled={busy}
          onChange={() => {
            review(undefined);
            announce("");
            set(undefined);
            fail("");
          }}
        />
        <button className={button} disabled={busy}>
          {busy ? "Checking…" : "Compare export"}
        </button>
      </form>
      {notice && (
        <p role="status" className="my-2">
          {notice}
        </p>
      )}
      {candidate && (
        <form
          key={selected}
          className="my-4 grid gap-3 rounded-xl border p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
            block(true);
            fail("");
            announce("");
            try {
              const response = await apiFetch<{ id: string }>(endpoint + "/correct", {
                method: "POST",
                body: JSON.stringify({
                  platform,
                  csv,
                  row: selected,
                  version: candidate.version,
                  reason,
                }),
              });
              announce("Historical correction recorded · " + response.id);
              review(undefined);
              set(undefined);
              await compare(csv);
            } catch (e) {
              fail(e instanceof Error ? e.message : "Check the comparison and try again.");
            } finally {
              block(false);
            }
          }}
        >
          <strong>
            {candidate.listing} · {candidate.pin} / {candidate.store} ·{" "}
            {time(Date.parse(candidate.observed))}
          </strong>
          <p>
            Only this historical observation will change. The original import, orders and current
            inventory stay intact. Prices are in paise.
          </p>
          {candidate.changes.map((c) => (
            <p key={c.field}>
              {c.field} · {c.before ?? "Unknown"} → {c.after ?? "Unknown"}
            </p>
          ))}
          <label>
            Evidence and reason
            <input
              className="block w-full rounded-lg border p-2"
              required
              minLength={8}
              maxLength={240}
              disabled={busy}
              name="reason"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button className={button} disabled={busy}>
              Confirm historical correction
            </button>
            <button type="button" disabled={busy} onClick={() => review(undefined)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p role="status" className="my-3 font-semibold">
            {result.matched} of {result.checked} matched · {result.checked - result.matched} need
            review
          </p>
          <div className="max-h-72 overflow-auto">
            <table className="w-full whitespace-nowrap text-left text-xs">
              <thead>
                <tr>
                  {["Listing", "PIN / store", "Observation (IST)", "Result", "Import ID"].map(
                    (h) => (
                      <th key={h} className="p-2">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{r.listing}</td>
                    <td className="p-2">
                      {r.pin} / {r.store}
                    </td>
                    <td className="p-2">{time(Date.parse(r.observed))}</td>
                    <td className="p-2">
                      {r.outcome} {r.different.join(", ")}
                      {r.correctable && (
                        <button
                          className={button + " ml-2"}
                          disabled={busy}
                          onClick={() => {
                            review(i);
                            announce("");
                            fail("");
                          }}
                        >
                          Review correction
                        </button>
                      )}
                    </td>
                    <td className="p-2">{r.run ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  );
}
