"use client";
import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, Upload, RefreshCw, Download } from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";

type Performance = { spendPaise: number; totalSalesPaise: number; orders: number; roas: number };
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
};
type Result = {
  kpis: {
    totalSpendPaise: number;
    totalSalesPaise: number;
    totalOrders: number;
    blendedRoas: number;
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
    clicks: number;
    breakevenAcosPct: number | null;
  })[];
  actions: Recommendation[];
  managedConfig: Config | null;
  managedSummary: Summary | null;
  availableFilters: { platforms: string[]; cities: string[]; skus: string[]; months: string[] };
  recentUploads: { id: string; fileName: string; insertedCount: number; updatedCount: number }[];
};
const root = "/api/growth/ads";
const money = (n: number) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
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
  const role = me?.rbac?.effectiveRole ?? me?.user.role;
  const write = me?.billing?.writable !== false && role !== "agency";
  const manage = write && ["ca", "founder"].includes(role || "");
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
    ["targets", "Keywords & SKUs"],
    ["actions", "Recommendations"],
    ...(role === "ops" ? [] : [["managed", "Managed ads"]]),
  ];
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("tab");
    if (q === "actions") setTab(q);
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
  }, [filters, cycle, month]);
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
  const platform = new URLSearchParams(filters).get("platform") || "";
  const actions = data?.actions.filter((a) => !state || a.status === state) ?? [];
  return (
    <WorkspacePageFrame
      title="Advertising"
      subtitle="Campaign performance and ROAS recommendations"
    >
      <div className="space-y-5 text-sm">
        <div className="band-navy-aurora rounded-2xl p-5 sm:p-7 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-200">
            <ArrowUpRight size={16} />
            Growth intelligence
          </div>
          <h2 className="mt-3 text-2xl font-semibold">Where is ad spend working?</h2>
          <p className="mt-2 text-sm text-emerald-50/80">
            Compare attributed sales across Blinkit, Zepto, Instamart and BigBasket. Review
            suggestions before changing a campaign in its ad console.
          </p>
          {write && (
            <div className="mt-5 flex flex-wrap gap-2">
              <select
                aria-label="Platform if missing in file"
                className="border rounded-lg bg-[#113c34] px-3 py-2 text-xs"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
              >
                <option value="">Detect platform</option>
                {["Blinkit", "Zepto", "Instamart", "BigBasket"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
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
              <button disabled={busy} className={primary} onClick={() => upload.current?.click()}>
                <Upload size={15} />
                Import CSV or XLSX
              </button>
              <a className={button} href="/ad-report-template.csv" download>
                <Download size={14} />
                CSV template
              </a>
              {me?.activeOrganization.workspaceMode === "SANDBOX" && (
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => submit("/ingest/demo-seed", {}, "Demo reports added")}
                >
                  Load sample ads
                </button>
              )}
            </div>
          )}
        </div>
        {error && (
          <div role="alert" className="rounded-xl border border-rose-300 p-4">
            {error}{" "}
            <button
              className={button}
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
          <p role="status" className="workspace-action">
            {message}
          </p>
        )}
        {busy && <p role="status">Processing request…</p>}
        <div className="flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              aria-pressed={tab === id}
              className={tab === id ? primary : button}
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
        {!data && !error && <p role="status">Loading ad reports…</p>}
        {data && k && (
          <>
            {tab !== "managed" && (
              <form
                className="grid grid-cols-2 items-end gap-3 md:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto_auto]"
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = new URLSearchParams();
                  new FormData(e.currentTarget).forEach((v, key) => {
                    if (v) q.set(key, String(v));
                  });
                  setFilters(q.toString());
                }}
              >
                {(["platform", "city", "sku"] as const).map((key, i) => (
                  <label key={key} className="text-xs min-w-0">
                    {["Platform", "City", "SKU"][i]}
                    <select
                      className={field}
                      name={key}
                      aria-label={["Platform", "City", "SKU"][i]}
                      defaultValue={new URLSearchParams(filters).get(key) || ""}
                    >
                      <option value="">All</option>
                      {[
                        data.availableFilters.platforms,
                        data.availableFilters.cities,
                        data.availableFilters.skus,
                      ][i].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                ))}
                {tab !== "actions" &&
                  ["dateFrom", "dateTo"].map((key, i) => (
                    <label key={key} className="text-xs min-w-0">
                      {i ? "To" : "From"}
                      <input
                        type="date"
                        className={field}
                        name={key}
                        defaultValue={new URLSearchParams(filters).get(key) || ""}
                      />
                    </label>
                  ))}
                <button className={button}>Apply filters</button>
                <button
                  type="button"
                  className={button}
                  onClick={(e) => {
                    e.currentTarget.form?.reset();
                    setFilters("");
                  }}
                >
                  Clear
                </button>
              </form>
            )}
            {tab === "performance" && (
              <>
                <Metrics
                  items={[
                    ["Spend", money(k.totalSpendPaise)],
                    ["Attributed sales", money(k.totalSalesPaise)],
                    ["Blended ROAS", k.totalSpendPaise ? k.blendedRoas + "×" : "—"],
                    ["Orders", String(k.totalOrders)],
                  ]}
                />
                <section className={card}>
                  <h2 className="font-semibold text-lg">Spend by marketplace</h2>
                  {data.channelMix.map((c) => (
                    <div
                      key={c.platform}
                      className="grid grid-cols-[6rem_1fr] items-center gap-3 sm:grid-cols-[7rem_1fr_10rem_5rem]"
                    >
                      <strong>{c.platform}</strong>
                      <div className="rounded-full h-2 bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: c.spendSharePct + "%" }}
                        />
                      </div>
                      <span className="sm:text-right">{money(c.spendPaise)}</span>
                      <span className="text-right">{c.spendPaise ? c.roas + "×" : "—"}</span>
                    </div>
                  ))}
                  <p className="workspace-note text-xs">
                    Target ROAS {k.targetRoas}× · Sales include direct and indirect attribution.{" "}
                    {k.estimatedMarginAfterAdsPaise != null &&
                      "Estimated contribution after ads " + money(k.estimatedMarginAfterAdsPaise)}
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
            )}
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
                    r.clicks,
                    r.orders,
                    r.oosSharePct == null ? "Unknown" : r.oosSharePct + "%",
                  ])}
                />
              </section>
            )}
            {tab === "actions" && (
              <>
                <section className={card}>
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
                        download(
                          "/actions/export?" + new URLSearchParams({ platform, status: state }),
                          "PulseShelf-ad-actions.csv",
                        )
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
                        { status, note: String(new FormData(e.currentTarget).get("note") || "") },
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
