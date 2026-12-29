"use client";
import { Efficiency, BudgetPlanner, type Analysis, type Planner } from "./AdInsights";
import { useState, useEffect, useRef } from "react";
import { Upload, RefreshCw, Download, Megaphone } from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import {
  DateRangePicker,
  EmptyState,
  FilterBar,
  KpiStrip,
  Select,
  StatusPill,
} from "@/components/ui-v2";
import { apiFetch, getStoredToken } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { normalizeRole } from "@/lib/rbac";

type Performance = {
  spendPaise: number;
  totalSalesPaise: number;
  orders: number;
  roas: number | null;
};
type Config = {
  enabled: boolean;
  feePercentage: number;
  monthlyAdBudgetPaise: number;
  targetRoas: number;
  accountManager: string;
};
type Summary = {
  month: string;
  config: Config;
  totalAuthorizedAdSpendPaise: number;
  calculatedManagementFeePaise: number;
  budgetUtilizationPct: number;
  salesLessSpendAndFeesPaise: number;
};
type Decision = "OPEN" | "APPROVED" | "DISMISSED" | "APPLIED";
type Recommendation = {
  id: string;
  status: Decision;
  headline: string;
  campaignName: string;
  adGroupName: string;
  keyword: string;
  skuCode: string;
  recommendedConsoleStep: string;
  exactFormulaExplanation: string;
  estimatedMonthlyImpactPaise: number;
  decisionNote?: string;
  dataConfidence: string;
  updatedAt: string;
  reportFrom?: string;
  reportTo?: string;
  history?: { status: string; by: string; at: string; note?: string }[];
};
type Result = {
  analysis: Analysis;
  planner: Planner;
  kpis: {
    totalSpendPaise: number;
    totalSalesPaise: number;
    totalOrders: number;
    blendedRoas: number | null;
    targetRoas: number;
    estimatedMarginAfterAdsPaise: number | null;
  };
  channelMix: (Performance & { platform: string; spendSharePct: number; campaignsCount: number })[];
  dailyTrend: (Performance & { date: string })[];
  keywordSkuTable: (Performance & {
    platform: string;
    campaignName: string;
    adGroupName: string;
    keyword: string;
    skuCode: string;
    city: string;
    oosSharePct: number | null;
    clicks: number | null;
    breakevenAcosPct: number | null;
  })[];
  actions: Recommendation[];
  managedConfig: Config | null;
  managedSummary: Summary | null;
  availableFilters: {
    platforms: string[];
    cities: string[];
    skus: string[];
    campaigns: string[];
    groups: string[];
    keywords: string[];
    months: string[];
  };
  recentUploads: { id: string; fileName: string; insertedCount: number; updatedCount: number }[];
};
const root = "/api/growth/ads";
const money = (n: number) => formatPaise(n, { decimals: 2 });
const button =
  "btn-outline inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50";
const primary = button + " btn-brand";
const field = "rounded-lg border workspace-divider px-3 py-2 text-sm w-full min-w-0";
const card = "card-corp rounded-2xl p-4 sm:p-5 space-y-4 min-w-0";
const err = (e: unknown) => (e instanceof Error ? e.message : "Request failed. Please try again.");
function Metrics({ items }: { items: [string, string][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="card-corp min-w-0 rounded-xl p-4">
          <p className="workspace-note text-xs">{label}</p>
          <div className="mt-2 text-xl font-semibold tracking-tight break-words">{value}</div>
        </div>
      ))}
    </div>
  );
}
function Table({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-auto max-h-96">
      <table className="w-full text-left whitespace-nowrap">
        <thead>
          <tr>
            {headers.map((h) => (
              <th className="workspace-note px-3 py-2" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr className="border-t workspace-divider" key={i}>
              {r.map((c, j) => (
                <td key={j} className="px-3 py-3">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="workspace-note p-4">No matching observations.</p>}
    </div>
  );
}

export default function AdConsole() {
  const { me } = useWorkspace();
  const role = normalizeRole(me?.rbac?.effectiveRole ?? me?.user.role);
  const write = me?.billing?.writable !== false && ["founder", "ca", "ops"].includes(role);
  const manage = write && ["ca", "founder"].includes(role);
  const [data, setData] = useState<Result>();
  const [tab, setTab] = useState("performance");
  const [filters, setFilters] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [cycle, refresh] = useState(0);
  const [month, setMonth] = useState("");
  const [statement, setStatement] = useState<Summary>();
  const [state, setState] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState("");
  const tabs = [
    ["performance", "Performance"],
    ["efficiency", "Efficiency"],
    ["planner", "Budget planner"],
    ["targets", "Keywords & SKUs"],
    ["actions", "Recommendations"],
    ...(role === "ops" ? [] : [["managed", "Managed ads"]]),
  ];
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("tab");
    if (q && ["actions", "efficiency", "planner", "targets"].includes(q)) setTab(q);
  }, []);
  useEffect(() => {
    let active = true;
    setError("");
    setData(undefined);
    setStatement(undefined);
    Promise.all([
      apiFetch<Result>(root + "?" + filters),
      month ? apiFetch<{ summary: Summary }>(root + "/managed-summary?month=" + month) : null,
    ])
      .then(([next, report]) => {
        if (active) {
          setData(next);
          setStatement(report?.summary ?? next.managedSummary ?? undefined);
        }
      })
      .catch((e) => {
        if (active) setError(err(e));
      });
    return () => {
      active = false;
    };
  }, [filters, cycle, month, me?.activeOrganization.id, me?.activeOrganization.workspaceMode]);
  async function submit(path: string, body: object, success: string, method = "POST") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await apiFetch<{
        duplicateFile?: boolean;
        insertedCount?: number;
        updatedCount?: number;
      }>(root + path, {
        method,
        body: body instanceof FormData ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(60000),
      });
      setMessage(
        r.duplicateFile
          ? "This report has already been imported."
          : r.insertedCount !== undefined
            ? String(r.insertedCount) +
              (r.insertedCount === 1 ? " row added · " : " rows added · ") +
              r.updatedCount +
              " updated"
            : success,
      );
      refresh((n) => n + 1);
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  async function download(path: string, name: string) {
    setBusy(true);
    setError("");
    try {
      const token = getStoredToken();
      const r = await fetch(root + path, {
        headers: token ? { Authorization: "Bearer " + token } : {},
        signal: AbortSignal.timeout(45000),
      });
      if (!r.ok) throw new Error("Export failed. Check access and try again.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  const k = data?.kpis;
  const roleConfig = data?.managedConfig;
  const exportFilters = new URLSearchParams(filters);
  if (state) exportFilters.set("status", state);
  const actions = data?.actions.filter((a) => !state || a.status === state) ?? [];
  return (
    <WorkspacePageFrame
      title="Ads and ROAS"
      actions={
        write ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              hidden
              aria-label="Ad report"
              ref={upload}
              accept=".csv,.xlsx"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.set("file", file);
                if (hint) body.set("defaultPlatform", hint);
                void submit("/ingest/upload", body, "Report imported");
                e.target.value = "";
              }}
            />
            <a
              className="ui-btn-secondary px-2.5 text-[12px]"
              style={{ minHeight: "34px" }}
              href="/ad-report-template.csv"
              download
            >
              <Download size={13} />
              Template
            </a>
            {me?.activeOrganization.workspaceMode === "SANDBOX" && (
              <button
                type="button"
                className="ui-btn-secondary px-2.5 text-[12px]"
                style={{ minHeight: "34px" }}
                disabled={busy}
                onClick={() => submit("/ingest/demo-seed", {}, "Demo reports added")}
              >
                Sample ads
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              className="ui-btn-primary px-3 text-[12px]"
              style={{ minHeight: "34px" }}
              onClick={() => upload.current?.click()}
            >
              <Upload size={13} />
              Import report
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4 text-sm">
        {error && (
          <div
            role="alert"
            className="ui-surface-1 flex flex-wrap items-center justify-between gap-2 p-4"
            style={{ color: "var(--ui-coral-text)" }}
          >
            <span>{error}</span>
            <button
              type="button"
              className="ui-btn-secondary"
              onClick={() => {
                setMonth("");
                refresh((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
        {message && (
          <p
            role="status"
            className="ui-surface-2 px-3.5 py-2 text-[12.5px] font-medium"
            style={{ color: "var(--ui-mint-text)" }}
          >
            {message}
          </p>
        )}
        {busy && (
          <p role="status" className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
            Processing request…
          </p>
        )}

        {/* Clean underline tab rail */}
        <div className="viewRail" role="tablist" aria-label="Advertising views">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
                if (id !== "managed") setMonth("");
                if (id === "actions") {
                  const q = new URLSearchParams(filters);
                  q.delete("dateFrom");
                  q.delete("dateTo");
                  setFilters(q.toString());
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {!data && !error && (
          <div
            className="ui-surface-1 p-6 text-[13px]"
            style={{ color: "var(--ui-text-muted)" }}
            role="status"
          >
            Loading ad reports…
          </div>
        )}
        {data && k && (
          <>
            {tab !== "managed" && tab !== "planner" && (
              <FilterBar
                activeCount={[...new URLSearchParams(filters).keys()].length}
                onClear={() => setFilters("")}
              >
                {(["platform", "city", "sku", "campaign", "group", "keyword"] as const).map(
                  (key, i) => {
                    const qs = new URLSearchParams(filters);
                    const currentVal = qs.get(key) || "";
                    const opts = [
                      data.availableFilters.platforms,
                      data.availableFilters.cities,
                      data.availableFilters.skus,
                      data.availableFilters.campaigns,
                      data.availableFilters.groups,
                      data.availableFilters.keywords,
                    ][i].map((x) => ({ value: x, label: x }));
                    return (
                      <Select
                        key={key}
                        label={["Platform", "City", "SKU", "Campaign", "Ad group", "Keyword"][i]}
                        value={currentVal}
                        placeholder="All"
                        options={[{ value: "", label: "All" }, ...opts]}
                        className="w-full sm:w-40"
                        onChange={(nextVal) => {
                          const nextQ = new URLSearchParams(filters);
                          if (nextVal) nextQ.set(key, nextVal);
                          else nextQ.delete(key);
                          setFilters(nextQ.toString());
                        }}
                      />
                    );
                  },
                )}
                {tab !== "actions" && (
                  <DateRangePicker
                    label="Report dates (IST)"
                    from={new URLSearchParams(filters).get("dateFrom") || ""}
                    to={new URLSearchParams(filters).get("dateTo") || ""}
                    className="w-full sm:w-60"
                    onChange={(next) => {
                      const nextQ = new URLSearchParams(filters);
                      if (next.from) nextQ.set("dateFrom", next.from);
                      else nextQ.delete("dateFrom");
                      if (next.to) nextQ.set("dateTo", next.to);
                      else nextQ.delete("dateTo");
                      setFilters(nextQ.toString());
                    }}
                  />
                )}
                {write && (
                  <Select
                    label="Fallback platform"
                    value={hint}
                    placeholder="Auto-detect"
                    className="w-full sm:w-40"
                    onChange={setHint}
                    options={[
                      { value: "", label: "Auto-detect" },
                      { value: "Blinkit", label: "Blinkit" },
                      { value: "Zepto", label: "Zepto" },
                      { value: "Instamart", label: "Instamart" },
                      { value: "BigBasket", label: "BigBasket" },
                    ]}
                  />
                )}
              </FilterBar>
            )}
            {tab === "efficiency" && (
              <Efficiency
                data={data.analysis}
                target={k.targetRoas}
                busy={busy}
                download={() =>
                  void download("/performance.csv?" + filters, "PulseShelf-ad-targets.csv")
                }
              />
            )}
            {tab === "planner" && (
              <BudgetPlanner
                data={data.planner}
                write={write}
                busy={busy}
                send={(payload) => void submit("/budget", payload, "Budget plan updated.")}
              />
            )}
            {tab === "performance" &&
              (k.totalSpendPaise === 0 && data.dailyTrend.length === 0 ? (
                <EmptyState
                  icon={Megaphone}
                  title="Track quick-commerce ad spend against payouts and stockouts"
                  description="Upload a Blinkit, Zepto, Instamart, or BigBasket campaign report CSV/XLSX to see blended ROAS, wasted OOS spend, and explainable bid recommendations."
                  primaryAction={
                    write ? (
                      <button
                        type="button"
                        className="ui-btn-primary"
                        onClick={() => upload.current?.click()}
                      >
                        <Upload size={14} />
                        Import ad report
                      </button>
                    ) : undefined
                  }
                  secondaryAction={
                    <a className="ui-btn-secondary" href="/ad-report-template.csv" download>
                      <Download size={14} />
                      Download CSV template
                    </a>
                  }
                  samplePreview={
                    <div className="space-y-2 text-[12px]">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">Blinkit</span>
                        <span className="ui-font-mono">₹4,12,000.00 · 4.2× ROAS</span>
                        <StatusPill tone="mint" label="Healthy" />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">Zepto</span>
                        <span className="ui-font-mono">₹2,68,000.00 · 3.1× ROAS</span>
                        <StatusPill tone="amber" label="OOS bleed" />
                      </div>
                    </div>
                  }
                />
              ) : (
                <>
                  <KpiStrip
                    items={[
                      { label: "Spend", value: money(k.totalSpendPaise) },
                      { label: "Attributed sales", value: money(k.totalSalesPaise) },
                      {
                        label: "Blended ROAS",
                        value: k.totalSpendPaise ? `${k.blendedRoas}×` : "—",
                      },
                      { label: "Orders", value: String(k.totalOrders) },
                    ]}
                  />
                  <section className="ui-surface-1 p-5 space-y-3">
                    <h2
                      className="text-[14px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Spend by marketplace
                    </h2>
                    {data.channelMix.map((c) => (
                      <div
                        key={c.platform}
                        className="grid grid-cols-[6rem_1fr] items-center gap-3 sm:grid-cols-[7rem_1fr_10rem_5rem]"
                      >
                        <strong className="text-[13px]">{c.platform}</strong>
                        <div
                          className="h-2 overflow-hidden rounded-full"
                          style={{ backgroundColor: "var(--ui-surface-3)" }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${c.spendSharePct}%`,
                              backgroundColor: "var(--ui-brand-bg)",
                            }}
                          />
                        </div>
                        <span className="ui-font-mono text-[12.5px] sm:text-right">
                          {money(c.spendPaise)}
                        </span>
                        <span
                          className="ui-font-mono text-right text-[12.5px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {c.spendPaise ? `${c.roas}×` : "—"}
                        </span>
                      </div>
                    ))}
                    <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Target ROAS {k.targetRoas}× · Sales include reports without an attribution
                      split.{" "}
                      {k.estimatedMarginAfterAdsPaise != null &&
                        `Estimated contribution after ads and fees ${money(k.estimatedMarginAfterAdsPaise)}`}
                    </p>
                  </section>
                  <section className={card}>
                    <h2 className="font-semibold">Daily performance</h2>
                    <Table
                      headers={["Date", "Spend", "Sales", "ROAS", "Orders"]}
                      rows={data.dailyTrend
                        .slice()
                        .reverse()
                        .map((r) => [
                          r.date,
                          money(r.spendPaise),
                          money(r.totalSalesPaise),
                          r.spendPaise ? r.roas + "×" : "—",
                          r.orders,
                        ])}
                    />
                  </section>
                  <details className={card}>
                    <summary>Recent uploads</summary>
                    {data.recentUploads.map((r) => (
                      <p key={r.id} className="break-all">
                        {r.fileName} · {r.insertedCount} added · {r.updatedCount} updated
                      </p>
                    ))}
                  </details>
                </>
              ))}
            {tab === "targets" && (
              <section className={card}>
                <h2 className="font-semibold">Ad group and keyword performance</h2>
                <Table
                  headers={[
                    "Platform",
                    "City",
                    "Campaign",
                    "Group",
                    "Keyword",
                    "SKU",
                    "Spend",
                    "Sales",
                    "ROAS",
                    "Clicks",
                    "Orders",
                    "Current OOS",
                  ]}
                  rows={data.keywordSkuTable.map((r) => [
                    r.platform,
                    r.city,
                    r.campaignName,
                    r.adGroupName,
                    r.keyword,
                    r.skuCode,
                    money(r.spendPaise),
                    money(r.totalSalesPaise),
                    r.spendPaise ? r.roas + "×" : "—",
                    r.clicks ?? "—",
                    r.orders,
                    r.oosSharePct == null ? "Unknown" : r.oosSharePct + "%",
                  ])}
                />
              </section>
            )}
            {tab === "actions" && (
              <>
                <section className={card}>
                  <p className="workspace-note">
                    Recommendations use up to 30 days ending on each target’s last report date.
                    Check the dates and refresh before recording a console change.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      className={button}
                      aria-label="Recommendation status"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    >
                      <option value="">All statuses</option>
                      {["OPEN", "APPROVED", "APPLIED", "DISMISSED"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    {write && (
                      <button
                        disabled={busy}
                        className={primary}
                        onClick={() => submit("/optimize", {}, "Recommendations refreshed")}
                      >
                        <RefreshCw size={14} />
                        Recalculate
                      </button>
                    )}
                    <button
                      disabled={busy}
                      className={button}
                      onClick={() =>
                        download("/actions/export?" + exportFilters, "PulseShelf-ad-actions.csv")
                      }
                    >
                      Export action sheet
                    </button>
                  </div>
                  <p className="workspace-note">
                    Recommendations use all imported dates. The action sheet includes every city and
                    SKU for your selected platform and status. Monthly impacts are estimates.
                  </p>
                  {!actions.length && <p>No matching recommendations.</p>}
                </section>
                {actions.map((r) => (
                  <form
                    key={r.id}
                    className={card}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const status = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                        "value",
                      );
                      if (!status) return;
                      void submit(
                        "/actions/" + r.id + "/decision",
                        {
                          status,
                          updatedAt: r.updatedAt,
                          note: String(new FormData(e.currentTarget).get("note") || ""),
                        },
                        status === "APPLIED"
                          ? "Recorded your manual console change."
                          : "Recommendation updated",
                      );
                    }}
                  >
                    <div className="text-xs font-semibold tracking-wide workspace-action">
                      {r.status} · {r.dataConfidence} confidence
                    </div>
                    <h3 className="font-semibold text-lg">{r.headline}</h3>
                    <p className="workspace-note">
                      {[r.campaignName, r.adGroupName, r.keyword, r.skuCode]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p>{r.recommendedConsoleStep}</p>
                    {r.reportFrom && (
                      <p className="workspace-note">
                        Report dates {r.reportFrom} to {r.reportTo}
                      </p>
                    )}
                    {!!r.history?.length && (
                      <details>
                        <summary className="workspace-action cursor-pointer">
                          Decision history
                        </summary>
                        {r.history.map((h) => (
                          <p key={h.at + h.status}>
                            {h.status} ·{" "}
                            {new Date(h.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}{" "}
                            IST · {h.by} {h.note}
                          </p>
                        ))}
                      </details>
                    )}
                    <details>
                      <summary>
                        Estimated monthly impact {money(r.estimatedMonthlyImpactPaise)}
                      </summary>
                      <p className="mt-2 workspace-note">{r.exactFormulaExplanation}</p>
                    </details>
                    {write && r.status !== "APPLIED" ? (
                      <>
                        <input
                          aria-label="Decision note"
                          className={field}
                          name="note"
                          maxLength={300}
                          placeholder="Decision note (optional)"
                          defaultValue={r.decisionNote}
                        />
                        <div className="flex flex-wrap gap-2">
                          {r.status === "OPEN" && (
                            <button className={primary} disabled={busy} value="APPROVED">
                              Approve
                            </button>
                          )}
                          {r.status === "APPROVED" && (
                            <button className={primary} disabled={busy} value="APPLIED">
                              I applied this in the ad console
                            </button>
                          )}
                          {r.status !== "DISMISSED" && (
                            <button className={button} disabled={busy} value="DISMISSED">
                              Dismiss
                            </button>
                          )}
                          {r.status !== "OPEN" && (
                            <button className={button} disabled={busy} value="OPEN">
                              Reopen
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <p>{r.decisionNote}</p>
                    )}
                  </form>
                ))}
              </>
            )}
            {tab === "managed" && roleConfig && statement && (
              <>
                <section className={card}>
                  <div className="flex flex-wrap gap-3 items-center">
                    <h2 className="font-semibold">Monthly statement</h2>
                    <select
                      className={button}
                      aria-label="Statement month"
                      value={month || statement.month}
                      onChange={(e) => setMonth(e.target.value)}
                    >
                      {(data.availableFilters.months.length
                        ? data.availableFilters.months
                        : [statement.month]
                      ).map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    {["csv", "pdf"].map((ext) => (
                      <button
                        key={ext}
                        className={button}
                        disabled={busy}
                        onClick={() =>
                          download(
                            "/managed-report." + ext + "?month=" + statement.month,
                            "PulseShelf-" + statement.month + "." + ext,
                          )
                        }
                      >
                        Download {ext.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <Metrics
                    items={[
                      ["Monthly spend", money(statement.totalAuthorizedAdSpendPaise)],
                      [
                        "Budget used",
                        roleConfig.monthlyAdBudgetPaise
                          ? statement.budgetUtilizationPct + "%"
                          : "—",
                      ],
                      ["Management fee", money(statement.calculatedManagementFeePaise)],
                      ["Sales less spend and fee", money(statement.salesLessSpendAndFeesPaise)],
                    ]}
                  />
                  <p className="workspace-note">
                    All channels · {roleConfig.accountManager} ·{" "}
                    {roleConfig.enabled ? roleConfig.feePercentage + "% fee" : "Fees off"}. This
                    estimate uses current terms and excludes product costs. No invoice or payment is
                    created.
                  </p>
                </section>
                {manage && (
                  <form
                    className={card}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = new FormData(e.currentTarget);
                      void submit(
                        "/managed-config",
                        {
                          enabled: v.has("enabled"),
                          feePercentage: Number(v.get("feePercentage")),
                          monthlyAdBudgetInr: Number(v.get("monthlyAdBudgetInr")),
                          targetRoas: Number(v.get("targetRoas")),
                          accountManager: v.get("accountManager"),
                        },
                        "Terms saved and recommendations refreshed",
                        "PUT",
                      );
                    }}
                  >
                    <h2 className="font-semibold">Campaign targets and fee settings</h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <label>
                        Account manager
                        <input
                          className={field}
                          name="accountManager"
                          minLength={2}
                          maxLength={100}
                          required
                          defaultValue={roleConfig.accountManager}
                        />
                      </label>
                      <label>
                        Monthly budget (₹)
                        <input
                          className={field}
                          type="number"
                          name="monthlyAdBudgetInr"
                          min={0}
                          max={100000000}
                          step=".01"
                          required
                          defaultValue={roleConfig.monthlyAdBudgetPaise / 100}
                        />
                      </label>
                      <label>
                        Target ROAS
                        <input
                          className={field}
                          type="number"
                          name="targetRoas"
                          min={0.5}
                          max={30}
                          step=".01"
                          required
                          defaultValue={roleConfig.targetRoas}
                        />
                      </label>
                      <label>
                        Management fee (%)
                        <input
                          className={field}
                          type="number"
                          name="feePercentage"
                          min={0}
                          max={25}
                          step=".01"
                          required
                          defaultValue={roleConfig.feePercentage}
                        />
                      </label>
                    </div>
                    <label className="flex gap-2">
                      <input type="checkbox" name="enabled" defaultChecked={roleConfig.enabled} />
                      Include management fee
                    </label>
                    <button className={primary} disabled={busy}>
                      Save settings
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
