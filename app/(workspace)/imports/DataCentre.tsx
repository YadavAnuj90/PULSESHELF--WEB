"use client";
import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/api";

const feeds = ["BLINKIT", "ZEPTO", "INSTAMART", "MINUTES", "BIGBASKET"];
const catalogs = ["SHOPIFY", "UNICOMMERCE", "EASYECOM", "ERPNEXT", "ODOO", "SAP"];
const reports = ["PO", "GRN", "PAYOUT", "DEBIT_NOTE", "CREDIT_NOTE", "BANK_UTR", "SOR_STOCK"];
type Source = {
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
  payloadSummary?: {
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
type State = { connections: Source[]; syncLogs: Log[] };
const date = (t?: string) => (t ? new Date(t).toLocaleString("en-IN") : "Never");
const action =
  "btn-ghost rounded-lg border border-slate-200 px-3 py-2 font-semibold text-emerald-800 disabled:opacity-40";
const field = "rounded-lg border border-slate-300 p-2 min-w-0 bg-white text-slate-800";
const problem = (e: unknown) =>
  e instanceof Error ? e.message : "Could not reach the connector service";
export default function DataCentre({
  manage,
  reload,
}: {
  manage: boolean;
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
      {manage && (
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
      {data?.connections
        .filter((c) => !["ZOHO_BOOKS", "TALLY_PRIME"].includes(c.provider))
        .map((c) => {
          const catalog = catalogs.includes(c.provider),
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
              {c.autoSync &&
                c.nextSyncAt &&
                Date.parse(c.nextSyncAt) < Date.now() - 120000 &&
                (!c.lockUntil || Date.parse(c.lockUntil) < Date.now()) && (
                  <p className="text-amber-800">
                    Sync overdue. Check the scheduler or run manually.
                  </p>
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
                      const days = Number(new FormData(e.currentTarget).get("days"));
                      void perform(async () => {
                        const result = await apiFetch<{ ingestedCount: number }>(
                          "/api/connectors/" + c.id + "/run",
                          { method: "POST", body: JSON.stringify(days ? { days } : {}) },
                        );
                        return (
                          c.label +
                          " · " +
                          result.ingestedCount +
                          (catalog ? " variants updated" : " new batches")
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
                    <button className={action}>{c.lastError ? "Retry sync" : "Sync now"}</button>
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
