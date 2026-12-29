"use client";
import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/api";

const feeds = ["BLINKIT", "ZEPTO", "INSTAMART", "MINUTES", "BIGBASKET"];
const catalogs = ["SHOPIFY", "UNICOMMERCE", "EASYECOM", "ERPNEXT", "ODOO", "SAP"];
const reports = ["PO", "GRN", "PAYOUT", "DEBIT_NOTE", "CREDIT_NOTE", "BANK_UTR", "SOR_STOCK"];
type Layout = { digest: string; key: string; headers: string[]; mapping: Record<string, string> };
type Source = {
  pendingLayout?: Layout;
  layouts?: Layout[];
  lastReportAt?: string;
  receiptCheckAt?: string;
  notifyFailures?: boolean;
  retryFrom?: string;

  id: string;
  provider: string;
  label: string;
  lastSyncedAt?: string;
  lastError?: string;
  nextSyncAt?: string;
  autoSync?: boolean;
  syncIntervalMinutes?: number;
  expectedReports?: string[];
  lockUntil?: string;
};
type Log = {
  id: string;
  connectionId: string;
  provider: string;
  createdAt: string;
  recordsAffected: number;
  status: string;
  verification?: { reference: string; state: string; checkedAt?: string; reason?: string };
  payloadSummary?: {
    quality?: { key: string; score: number; missing: string[] }[];
    missing?: string[];
    error?: string;
    duplicates?: number;
    received?: number;
    matched?: number;
    unmapped?: number;
    rows?: number;
    skippedRows?: number;
    from?: string;
    to?: string;
    scheduled?: boolean;
  };
};
type State = { receipts?: Log[]; connections: Source[]; syncLogs: Log[] };
const date = (t?: string) => (t ? new Date(t).toLocaleString("en-IN") : "Never");
const action =
  "btn-ghost rounded-lg border border-slate-200 px-3 py-2 font-semibold text-emerald-800 disabled:opacity-40";
const field = "rounded-lg border border-slate-300 p-2 min-w-0 bg-white text-slate-800";
const problem = (e: unknown) =>
  e instanceof Error ? e.message : "Could not reach the connector service";
export default function DataCentre({
  manage,
  canConnect = false,
  reload,
}: {
  manage: boolean;
  canConnect?: boolean;
  reload: () => Promise<void>;
}) {
  const [data, setData] = useState<State>(),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    setData(await apiFetch<State>("/api/connectors"));
  }, []);
  const perform = useCallback(
    async (task: () => Promise<string>) => {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        setNotice(await task());
      } catch (e) {
        setError(problem(e));
      }
      try {
        await load();
        await reload();
      } catch (e) {
        setError(problem(e));
      } finally {
        setBusy(false);
      }
    },
    [load, reload],
  );
  const post = (url: string, body: unknown) =>
    apiFetch("/api/connectors/" + url, { method: "POST", body: JSON.stringify(body) });
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("state") && (q.has("code") || q.has("error"))) {
      history.replaceState(history.state, "", location.pathname);
      void perform(async () => {
        if (q.has("error")) throw new Error("Mailbox consent cancelled or denied");
        await post("oauth/exchange", { code: q.get("code"), state: q.get("state") });
        return "Mailbox connected. Run a first sync or enable a schedule.";
      });
    } else void load().catch((e) => setError(problem(e)));
  }, [load, perform]);
  function authorize(provider: string) {
    void perform(async () => {
      const info = await apiFetch<{ configured: boolean; oauthUrl: string; redirectUri: string }>(
        "/api/connectors/oauth/url?provider=" + provider,
      );
      if (!info.configured)
        throw new Error(
          "An administrator must configure this OAuth client and register " + info.redirectUri,
        );
      location.assign(info.oauthUrl);
      return "Opening consent…";
    });
  }
  return (
    <section className="card-corp space-y-4 rounded-2xl p-6 text-xs text-slate-600">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-950">Data Centre</h2>
          <p className="mt-1">
            Sync reports and reconcile imported batches. Schedules are off until you enable them.
          </p>
        </div>
        <button
          type="button"
          className={action}
          disabled={busy}
          onClick={() => perform(async () => "Sources refreshed")}
        >
          Refresh
        </button>
      </div>
      {canConnect && (
        <fieldset disabled={busy} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {["Gmail", "Outlook"].map((name) => (
              <button
                key={name}
                className={action}
                onClick={() => authorize(name.toUpperCase() + "_INBOX")}
              >
                Connect {name}
              </button>
            ))}
          </div>
          <p>
            Read access includes your mailbox. Only supported attachments from authenticated
            marketplace senders are imported.
          </p>
          <details>
            <summary className="cursor-pointer font-semibold text-emerald-800">
              Connect a marketplace feed or catalog
            </summary>
            <p className="my-2">
              Use an approved partner feed URL or a Shopify store URL. Shopify requires INR and
              compare-at prices that represent MRP. Existing SKU costs and tax settings are
              preserved. Reconnecting replaces the source and pauses its schedule.
            </p>
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  body = Object.fromEntries(new FormData(form));
                void perform(async () => {
                  await apiFetch("/api/connectors", { method: "POST", body: JSON.stringify(body) });
                  form.reset();
                  return "Source saved. Run a sync to verify access.";
                });
              }}
            >
              <select className={field} name="provider" aria-label="Provider">
                {[...feeds, ...catalogs].map((p) => (
                  <option key={p} value={p}>
                    {p === "MINUTES" ? "FLIPKART MINUTES" : p}
                  </option>
                ))}
              </select>
              <input
                name="label"
                required
                minLength={2}
                maxLength={80}
                placeholder="Source name"
                aria-label="Source name"
                className={field}
              />
              <input
                name="endpointUrl"
                type="url"
                required
                placeholder="https://…"
                aria-label="Feed URL"
                className={field + " flex-1"}
              />
              <input
                name="secretToken"
                type="password"
                required
                minLength={4}
                autoComplete="new-password"
                placeholder="Access token"
                aria-label="Access token"
                className={field}
              />
              <button className={action}>Save source</button>
            </form>
          </details>
        </fieldset>
      )}
      <div role="status" className={error ? "text-red-700" : "text-emerald-800"}>
        {busy ? "Working…" : error || notice}
      </div>
      {data?.connections.map((c) => {
        const accounting = [
          "ZOHO_BOOKS",
          "TALLY_PRIME",
          "BUSY",
          "ERP_NEXT_JOURNAL",
          "SAP_JOURNAL",
        ].includes(c.provider);
        const catalog = catalogs.includes(c.provider) || accounting,
          held = c.pendingLayout,
          previous = c.layouts?.find((x) => x.key === held?.key),
          receipts = data.receipts?.filter((x) => x.connectionId === c.id) ?? [],
          latest = data.syncLogs.find((l) => l.connectionId === c.id);
        return (
          <article key={c.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="text-slate-900">
                {c.label} · {c.provider}
              </strong>
              <span>
                {c.autoSync ? "Next attempt " + date(c.nextSyncAt) : "Manual"} · Last success{" "}
                {date(c.lastSyncedAt)}
              </span>
            </div>
            {accounting ? (
              <div className="space-y-2">
                <p>
                  {c.provider === "TALLY_PRIME"
                    ? "TallyPrime runs locally and cannot receive direct cloud pushes. Use Export Tally XML under Settings → Connectors or Reconciliation → Tally XML, then import via Alt+O → Import → Vouchers."
                    : `Read-only checks compare the latest 10 confirmed posts with the external books. Last check ${date(c.receiptCheckAt)}. Push reviewed journals in Settings.`}
                </p>
                {!receipts.length && <p>No verifiable voucher receipts yet.</p>}
                {receipts.map((r) => (
                  <div className="rounded-lg border p-3 break-words" key={r.id}>
                    <strong>{r.verification?.reference}</strong> · {r.status} ·{" "}
                    {r.verification?.state}
                    <p>
                      {r.verification?.reason}{" "}
                      {r.verification?.checkedAt && date(r.verification.checkedAt)}
                    </p>
                    {manage && (
                      <button
                        disabled={busy}
                        className={action}
                        onClick={() =>
                          perform(async () => {
                            const result = await apiFetch<{
                              ok: boolean;
                              verification: { reason: string };
                            }>("/api/connectors/" + c.id + "/verify/" + r.id, {
                              method: "POST",
                              body: "{}",
                            });
                            if (!result.ok) throw new Error(result.verification.reason);
                            return result.verification.reason;
                          })
                        }
                      >
                        Verify voucher
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              !catalog && (
                <div className="space-y-1">
                  <p>
                    Last new import · {date(c.lastReportAt)}{" "}
                    {c.retryFrom && " · Retry from " + date(c.retryFrom)}
                  </p>
                  {!!latest?.payloadSummary?.quality?.length && (
                    <details>
                      <summary className="cursor-pointer">
                        Column coverage · {latest.payloadSummary.quality.length} reports
                      </summary>
                      {latest.payloadSummary.quality.map((x, i) => (
                        <p key={i}>
                          {x.key} · {x.score}%{" "}
                          {x.missing.length ? " · Check " + x.missing.join(", ") : ""}
                        </p>
                      ))}
                      <p>Coverage measures expected fields only. Verify amounts separately.</p>
                    </details>
                  )}
                  {held && (
                    <div className="space-y-2 rounded-lg border border-amber-300 p-3 [overflow-wrap:anywhere]">
                      <strong>Layout change · {held.key}</strong>
                      <p>Previous columns · {previous?.headers.join(", ")}</p>
                      <p>New columns · {held.headers.join(", ")}</p>
                      <p>
                        Proposed mapping ·{" "}
                        {Object.entries(held.mapping)
                          .map(([k, v]) => v + " → " + k)
                          .join(" · ") || "None"}
                      </p>
                      {manage && (
                        <button
                          className={action}
                          disabled={busy}
                          onClick={() => {
                            if (
                              confirm(
                                "Accept these columns for future imports? Scheduled imports will resume.",
                              )
                            )
                              void perform(async () => {
                                await post(c.id + "/layout/" + held.digest, {});
                                return "Layout approved. Run sync or wait for the schedule.";
                              });
                          }}
                        >
                          Approve layout
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
            {c.autoSync &&
              c.nextSyncAt &&
              Date.parse(c.nextSyncAt) < Date.now() - 120000 &&
              (!c.lockUntil || Date.parse(c.lockUntil) < Date.now()) && (
                <p className="text-amber-800">Sync overdue. Check the scheduler or run manually.</p>
              )}
            {c.lastError && <p className="text-red-700">{c.lastError}</p>}
            {!!latest?.payloadSummary?.missing?.length && (
              <p className="text-amber-800">
                Absent in last sync window · {latest.payloadSummary.missing.join(", ")}
              </p>
            )}
            {manage && (
              <fieldset disabled={busy} className="space-y-3">
                <form
                  className="flex flex-wrap items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const range = new FormData(e.currentTarget);
                    const days = Number(range.get("days")),
                      windowDays = Number(range.get("windowDays"));
                    void perform(async () => {
                      const result = await apiFetch<{
                        ingestedCount: number;
                        partial?: boolean;
                        to: string;
                      }>("/api/connectors/" + c.id + "/run", {
                        method: "POST",
                        body: JSON.stringify({
                          days: days || undefined,
                          windowDays: windowDays || undefined,
                        }),
                      });
                      return (
                        c.label +
                        " · " +
                        result.ingestedCount +
                        (accounting
                          ? " receipts checked"
                          : catalog
                            ? " variants updated"
                            : " new batches") +
                        (result.partial
                          ? " · Imported through " +
                            date(result.to) +
                            ". Clear backfill days to continue."
                          : "")
                      );
                    });
                  }}
                >
                  {!catalog && (
                    <label>
                      Backfill days{" "}
                      <input
                        type="number"
                        name="days"
                        min="1"
                        max="365"
                        placeholder="Auto"
                        className={field + " w-24"}
                      />
                    </label>
                  )}
                  {!catalog && (
                    <label>
                      Max days per run{" "}
                      <input
                        name="windowDays"
                        type="number"
                        min="1"
                        max="365"
                        className={field + " w-20"}
                        placeholder="All"
                      />
                    </label>
                  )}
                  <button className={action}>
                    {accounting ? "Check receipts" : c.lastError ? "Retry sync" : "Sync now"}
                  </button>
                  {canConnect && (
                    <button
                      className={action + " ml-auto"}
                      type="button"
                      onClick={() => {
                        if (confirm("Disconnect " + c.label + " and stop scheduled imports?"))
                          void perform(async () => {
                            await apiFetch("/api/connectors/" + c.id, { method: "DELETE" });
                            return "Disconnected";
                          });
                      }}
                    >
                      Disconnect
                    </button>
                  )}
                </form>
                <details>
                  <summary className="cursor-pointer font-semibold">
                    {c.autoSync ? "Every " + c.syncIntervalMinutes + " minutes" : "Set schedule"}
                  </summary>
                  <form
                    className="mt-3 flex flex-wrap items-center gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void perform(async () => {
                        await post(c.id + "/schedule", {
                          enabled: f.has("enabled"),
                          verifyOnly: accounting,
                          notifyFailures: f.has("notify"),
                          minutes: Number(f.get("minutes")),
                          expectedReports: f.getAll("reports"),
                        });
                        return "Schedule saved";
                      });
                    }}
                  >
                    <label>
                      <input type="checkbox" name="enabled" defaultChecked={c.autoSync} /> Enabled
                    </label>
                    <label>
                      <input type="checkbox" name="notify" defaultChecked={c.notifyFailures} />{" "}
                      Email me when a scheduled issue first appears
                    </label>
                    <label>
                      Minutes{" "}
                      <input
                        className={field + " w-20"}
                        type="number"
                        required
                        name="minutes"
                        min={15}
                        max={1440}
                        defaultValue={c.syncIntervalMinutes || 60}
                      />
                    </label>
                    {!catalog && (
                      <fieldset className="flex flex-wrap gap-2">
                        <legend>Expected per sync window</legend>
                        {reports.map((t) => (
                          <label key={t}>
                            <input
                              type="checkbox"
                              name="reports"
                              value={t}
                              defaultChecked={c.expectedReports?.includes(t)}
                            />{" "}
                            {t}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    <button className={action}>Save schedule</button>
                  </form>
                </details>
              </fieldset>
            )}
          </article>
        );
      })}
      <details>
        <summary className="cursor-pointer font-semibold">Recent sync history</summary>
        {data?.syncLogs.map((l) => (
          <div key={l.id} className="mt-2 border-t border-slate-100 py-2">
            {date(l.createdAt)} · {l.provider} · {l.status} · {l.recordsAffected} records{" "}
            {l.payloadSummary?.received != null && (
              <>
                · {l.payloadSummary.received} received · {l.payloadSummary.duplicates} duplicates ·{" "}
                {l.payloadSummary.matched} matches
                {l.payloadSummary.from && (
                  <>
                    {" "}
                    · {l.payloadSummary.scheduled ? "Scheduled" : "Manual"} ·{" "}
                    {date(l.payloadSummary.from)} to {date(l.payloadSummary.to)}
                  </>
                )}
                {l.payloadSummary.rows != null && !catalogs.includes(l.provider) && (
                  <>
                    {" "}
                    · {l.payloadSummary.rows} rows · {l.payloadSummary.skippedRows} repeated rows ·{" "}
                    {l.payloadSummary.unmapped} new unmapped SKUs
                  </>
                )}
              </>
            )}{" "}
            {l.payloadSummary?.error}
          </div>
        ))}
      </details>
    </section>
  );
}
