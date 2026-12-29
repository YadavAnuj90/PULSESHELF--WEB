"use client";
import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import ExecutiveDashboard from "./ExecutiveDashboard";
import { Select, SingleDatePicker } from "@/components/ui-v2";
import { RefreshCw, CircleCheck, Circle, ListChecks } from "lucide-react";
import { WorkspacePageFrame, type WorkspaceMeResponse } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import s from "./command.module.css";

const markets = ["Blinkit", "Zepto", "Instamart", "BigBasket", "Minutes"];
type Channel = {
  platform: string;
  availability: number | null;
  known: number;
  outages: number;
  unknown: number;
  stores: number;
  storeOut: number;
  slots: number;
  share: number | null;
  drops: number;
  stale: number;
  pairs: number;
  undercuts: number;
  spend: number;
  sales: number;
  roas: number | null;
  days: number;
  staleAds: boolean;
  stockAt: string | null;
  rankAt: string | null;
  priceAt: string | null;
  adAt: string | null;
  storeAt: string | null;
};
type View = { id: string; label: string; from?: string; to?: string; platform?: string };
type Change = {
  action: string;
  actor: string;
  at: string;
  owner?: string;
  due?: string;
  until?: string;
  note: string;
  evidence: string;
  baseline: number | null;
  after?: number;
  delta: number | null;
};
type Task = {
  key: string;
  title: string;
  detail: string;
  area: string;
  platform: string;
  asOf: string;
  impact: number | null;
  basis: string;
  href: string;
  priority: number;
  status: string;
  observed: boolean;
  owner?: string;
  due?: string;
  until?: string;
  changes: Change[];
  revision: number;
};
type Setup = {
  revision: number;
  config: {
    category: string;
    platforms: string[];
    pin: string;
    city: string;
    sku: string;
    keywords: string[];
    competitors: string[];
  } | null;
  catalog: string[];
  monitors: number;
  keywords: number;
  ads: number;
  shelf: number;
  prices: number;
};
export type Desk = {
  access: {
    role: "founder" | "ca" | "ops" | "agency";
    live: boolean;
    stock: boolean;
    finance: boolean;
    manage: boolean;
    ads: boolean;
    saveViews: boolean;
    importSku: boolean;
    setup: boolean;
    coverage: boolean;
  };
  today: string;
  from: string;
  to: string;
  platform?: string;
  days: number;
  target: number;
  views: View[];
  total: Channel;
  channels: Channel[];
  health: { score: number | null; factors: { name: string; value: number | null }[] };
  review: null | {
    decisions: number;
    accepted: number;
    measured: number;
    improved: number;
    history: {
      key: string;
      at: string;
      platform: string;
      area: string;
      basis: string;
      baseline: number;
      after: number;
      probability: number | null;
      prior: number;
      improved: boolean;
    }[];
    recommendations: {
      key: string;
      area: string;
      platform: string;
      title: string;
      detail: string;
      guidance: string;
      href: string;
      asOf: string;
      basis: string;
      impact: number | null;
      measured: number;
      improved: number;
      probability: number | null;
      tested: number;
      brier: number | null;
    }[];
  };
  opportunity: {
    asOf: number;
    cities: {
      platform: string;
      city: string;
      matched: number;
      cheaper: number;
      promos: number;
      openings: number;
      firstSeen: number;
    }[];
    openings: {
      platform: string;
      city: string;
      pin: string;
      sku: string;
      brand: string;
      competitor: string;
      at: string;
      source: string;
    }[];
    gaps: { platform: string; city: string; pin: string; sku: string; brand: string }[];
    search: {
      platform: string;
      city: string;
      pin: string;
      sku: string;
      keyword: string;
      organic: number;
      sponsored: number | null;
      score: number;
      at: string;
    }[];
    spend: {
      platform: string;
      city: string;
      sku: string;
      campaign: string;
      exposed: number;
      latest: string;
    }[];
  };
  pinLoss: { platform: string; pin: string; value: number }[];
  lossRows: {
    basis: string;
    samples: number;
    factor: number;
    radiusPaisa: number | null;
    allocation: Record<string, number>;
    platform: string;
    sku: string;
    store: string;
    city: string;
    pins: string[];
    date: string;
    durationMs: number;
    value: number;
    restoredDaily: number | null;
  }[];
  loss: { value: number | null; priced: number; missing: number } | null;
  changes: {
    brand: string;
    sku: string;
    city: string;
    pin: string;
    platform: string;
    from: number;
    to: number;
    at: string;
  }[];
  tasks: Task[];
  members: { id: string; name: string; role: string }[];
  profileSaved: boolean;
  setup: Setup | null;
  dataHealth: {
    expected: number;
    gaps: number;
    reliability: { platform: string; state: string; issues: number; expiring: number }[];
  } | null;
};
type Save = (payload: object, message: string, importing?: boolean) => Promise<void>;
const endpoint = "/api/growth/command";
const money = (value: number | null | undefined) => (value == null ? "—" : formatPaise(value));
const stamp = (date: string | null) =>
  !date
    ? "No readings"
    : date.length === 10
      ? date
      : new Date(date).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        });
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Could not load the workspace.";
const closed = (t: Task) => ["Resolved", "Dismissed"].includes(t.status);
const active = (t: Task) => !closed(t) && t.status !== "Snoozed";
const name = (d: Desk, id?: string) =>
  d.members.find((m) => m.id === id)?.name || (id ? "Former member" : "Unassigned");
const get = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const tabs = ["overview", "actions", "setup"] as const;
type Tab = (typeof tabs)[number];

export default function CommandHome({
  me,
  finance,
}: {
  me: WorkspaceMeResponse;
  finance: (preview?: boolean) => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [filter, filterBy] = useState("");
  const [cycle, reload] = useState(0);
  const [data, set] = useState<Desk>();
  const [loading, load] = useState(true),
    [busy, block] = useState(false);
  const [error, fail] = useState(""),
    [message, note] = useState("");
  useEffect(() => {
    function sync() {
      const value = new URLSearchParams(location.search).get("tab");
      setTab(tabs.find((t) => t === value) ?? "overview");
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => note(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);
  const applied = tab === "overview" ? filter : "";
  const requestParams = tab === "setup" ? "" : "view=overview" + (applied ? "&" + applied : "");
  useEffect(() => {
    let valid = true;
    load(true);
    fail("");
    apiFetch<Desk>(endpoint + (requestParams ? "?" + requestParams : ""))
      .then((d) => {
        if (valid) set(d);
      })
      .catch((e) => {
        if (valid) {
          set(undefined);
          fail(errorText(e));
        }
      })
      .finally(() => {
        if (valid) load(false);
      });
    return () => {
      valid = false;
    };
  }, [cycle, requestParams]);
  function select(key: Tab) {
    history.pushState(null, "", "/dashboard?tab=" + key);
    setTab(key);
    note("");
    fail("");
  }
  const save: Save = async (body, msg, importing) => {
    if (busy || loading) return;
    block(true);
    fail("");
    note("");
    try {
      const result = await apiFetch<{
        createdCount?: number;
        updatedCount?: number;
        skippedCount?: number;
        deduplicated?: boolean;
      }>(importing ? "/api/skus/import" : endpoint, {
        method: "POST",
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      });
      note(
        importing
          ? result.deduplicated
            ? "This catalogue was already imported."
            : (result.createdCount ?? 0) +
              " created · " +
              (result.updatedCount ?? 0) +
              " updated · " +
              (result.skippedCount ?? 0) +
              " skipped"
          : msg,
      );
      reload((n) => n + 1);
    } catch (e) {
      fail(errorText(e));
    } finally {
      block(false);
    }
  };
  const d = data;
  const role = d?.access.role;
  const titles = {
    founder: "Brand performance",
    ops: "Stock & order priorities",
    ca: "Growth & financial exposure",
    agency: "Shelf & campaign performance",
  };
  const historical = Boolean(
    applied && (new URLSearchParams(applied).has("from") || new URLSearchParams(applied).has("to")),
  );
  const tasks = d?.tasks.filter(active) ?? [];
  const focus =
    role === "ops"
      ? ["Orders", "Inventory"]
      : role === "ca"
        ? ["Finance"]
        : role === "agency"
          ? ["Ads", "Shelf"]
          : [];
  if (focus.length)
    tasks.sort(
      (a, b) =>
        b.priority - a.priority || Number(focus.includes(b.area)) - Number(focus.includes(a.area)),
    );
  const disabled = busy || loading;
  if (tab === "overview" && d)
    return (
      <WorkspacePageFrame title="Growth overview" hidePageHeader>
        <ExecutiveDashboard
          d={d}
          firstName={me.user.name.trim().split(/\s+/)[0]}
          subtitle={titles[d.access.role]}
          finance={finance}
          select={select}
          tasks={
            historical
              ? tasks.filter((t) => t.observed && !["Finance", "Orders"].includes(t.area))
              : tasks
          }
          busy={disabled}
          filter={filter}
          apply={filterBy}
          save={save}
          refresh={() => {
            note("");
            reload((n) => n + 1);
          }}
          message={message}
          error={error}
          historical={historical}
        />
      </WorkspacePageFrame>
    );

  return (
    <WorkspacePageFrame title="Growth overview" hidePageHeader>
      <div className={s.home} aria-busy={disabled}>
        <header className={s.bar + " justify-between"}>
          <div>
            <small>
              {me.activeOrganization.name} · {role ? titles[role] : "Growth workspace"}
            </small>
            <h1>
              {tab === "actions"
                ? "Daily actions"
                : tab === "setup"
                  ? "Brand setup"
                  : "Growth overview"}
            </h1>
          </div>
          <nav aria-label="Growth workspace" className={s.bar}>
            {tabs.map((key, i) =>
              key === "setup" && !d?.access.setup ? null : (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  onClick={() => select(key)}
                  disabled={disabled}
                >
                  {["Overview", "Daily actions", "Brand setup"][i]}
                </button>
              ),
            )}
            <button
              aria-label="Refresh overview"
              disabled={disabled}
              onClick={() => reload((n) => n + 1)}
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </nav>
        </header>
        {error && (
          <div role="alert" className={s.notice}>
            {error}{" "}
            <button
              onClick={() => {
                filterBy("");
                reload((n) => n + 1);
              }}
            >
              Reload latest
            </button>
          </div>
        )}
        {message && (
          <div role="status" className={s.notice}>
            {message}
          </div>
        )}
        {loading && (
          <div role="status" className="grid gap-4">
            <small>Updating workspace…</small>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className={s.panel + " h-28 animate-pulse"} />
              ))}
            </div>
            <div className={s.panel + " h-64 animate-pulse"} />
          </div>
        )}
        {d && (
          <>
            {!d.access.live && (
              <div className={s.notice}>
                Sandbox · Sample observations and actions are separate from your live brand.
              </div>
            )}
            {tab === "setup" ? (
              d.setup ? (
                <BrandSetup
                  d={d}
                  setup={d.setup}
                  busy={disabled}
                  save={save}
                  brand={me.activeOrganization.name}
                />
              ) : d.access.setup ? null : (
                <p>Brand setup requires a live workspace and catalogue and monitor access.</p>
              )
            ) : tab === "actions" ? (
              <Queue d={d} busy={disabled} save={save} user={me.user.id} />
            ) : null}
          </>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
const options = (items: string[], all?: string) => [
  ...(all ? [{ label: all, value: "" }] : []),
  ...items.map((value) => ({ value, label: value })),
];
function TaskHeading({ t, d }: { t: Task; d: Desk }) {
  return (
    <>
      <div className={s.bar + " justify-between"}>
        <span className={s.bar}>
          <span className={s.tag + " " + (t.priority >= 2 && !closed(t) ? s.warn : "")}>
            {t.priority === 2 && active(t) ? "Urgent · " : ""}
            {t.area}
          </span>
          <span>{t.platform}</span>
        </span>
        <small>
          {stamp(t.asOf)}
          {!t.observed ? " · Previous signal" : ""}
        </small>
      </div>
      <div className={s.bar + " justify-between"}>
        <Link href={t.href}>{t.title} ↗</Link>
        {t.impact !== null && <strong>{money(t.impact)}</strong>}
      </div>
      <small>
        {t.detail}
        {t.impact !== null ? " · " + t.basis : ""}
      </small>
      {d.access.manage && (
        <small>
          {t.status} · {name(d, t.owner)}
          {t.due ? " · Due " + t.due : ""}
          {t.status === "Snoozed" ? " · Until " + t.until : ""}
        </small>
      )}
    </>
  );
}
function Queue({ d, busy, save, user }: { d: Desk; busy: boolean; save: Save; user: string }) {
  const [state, show] = useState("Active"),
    [area, choose] = useState(""),
    [mine, only] = useState(false),
    [market, select] = useState("");
  const tasks = d.tasks.filter(
    (t) =>
      (!mine || t.owner === user) &&
      (!area || area === t.area) &&
      (!market || market === t.platform),
  );
  const open = tasks.filter(active);
  const rows = tasks.filter(
    (t) => state === "All" || (state === "Active" ? active(t) : t.status === state),
  );
  return (
    <section className={s.panel}>
      <h2 className={s.bar}>
        <ListChecks size={19} />
        Daily summary · {d.today} IST
      </h2>
      <p className="my-2">
        {open.length} active · {open.filter((t) => t.priority >= 2).length} urgent or escalated ·{" "}
        {open.filter((t) => t.due === d.today).length} due today ·{" "}
        {tasks.filter((t) => t.status === "Resolved").length} resolved
      </p>
      <small>
        Latest seven days and current open orders and claims. Overdue work moves to the top
        automatically, then urgent signals and highest amounts. Amounts have different bases and are
        never added together.
      </small>
      <div className={s.bar + " my-4"}>
        <Select
          label="Area"
          value={area}
          options={options([...new Set(d.tasks.map((t) => t.area))], "All areas")}
          onChange={choose}
        />
        <Select
          label="Marketplace"
          value={market}
          options={options(markets, "All marketplaces")}
          onChange={select}
        />
        {d.access.manage ? (
          <>
            <Select
              label="Status"
              value={state}
              options={options(["Active", "Escalated", "Snoozed", "Resolved", "Dismissed", "All"])}
              onChange={show}
            />
            <button aria-pressed={mine} onClick={() => only(!mine)}>
              Assigned to me
            </button>
          </>
        ) : (
          <span className={s.tag}>Read only</span>
        )}
      </div>
      {!rows.length && <p className={s.notice}>No actions match these filters.</p>}
      {rows.map((t) => (
        <article className={s.row} key={t.key + ":" + t.revision}>
          <TaskHeading t={t} d={d} />
          {d.access.manage && <TaskEditor t={t} d={d} busy={busy} save={save} />}
        </article>
      ))}
    </section>
  );
}
function TaskEditor({ t, d, busy, save }: { t: Task; d: Desk; busy: boolean; save: Save }) {
  const [owner, setOwner] = useState(t.owner ?? "");
  const [action, choose] = useState(closed(t) ? "Reopen" : "Assign");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      after = get(f, "after");
    void save(
      {
        kind: "task",
        key: t.key,
        revision: t.revision,
        action,
        owner: get(f, "owner") || undefined,
        due: get(f, "due") || undefined,
        until: get(f, "until") || undefined,
        note: get(f, "note"),
        evidence: get(f, "evidence"),
        after: after ? Math.round(Number(after) * 100) : undefined,
      },
      "Action updated.",
    );
  }
  return (
    <details>
      <summary>Manage action · {t.changes.length} updates</summary>
      <form className="grid gap-3 my-3" onSubmit={submit}>
        <div className={s.bar}>
          <Select
            label="Action"
            options={options(closed(t) ? ["Reopen"] : ["Assign", "Snooze", "Resolve", "Dismiss"])}
            value={action}
            onChange={choose}
          />
          {action === "Assign" && (
            <>
              <Select
                name="owner"
                label="Owner"
                value={owner}
                onChange={setOwner}
                placeholder="Choose owner"
                options={d.members
                  .filter((m) => t.area !== "Finance" || m.role !== "ops")
                  .map((m) => ({ value: m.id, label: m.name + " · " + m.role }))}
              />
              <div>
                Due date
                <SingleDatePicker
                  className={s.calendar}
                  ariaLabel="Due date"
                  name="due"
                  defaultValue={t.due && t.due >= d.today ? t.due : d.today}
                />
              </div>
            </>
          )}
          {action === "Snooze" && (
            <div>
              Resume on
              <SingleDatePicker
                className={s.calendar}
                ariaLabel="Resume on"
                name="until"
                defaultValue={new Date(Date.parse(d.today) + 86400000).toISOString().slice(0, 10)}
              />
            </div>
          )}
        </div>
        <label>
          Reason or progress note
          <input maxLength={500} required={["Resolve", "Dismiss"].includes(action)} name="note" />
        </label>
        {action === "Resolve" && (
          <>
            <label>
              Evidence reference
              <input
                required
                maxLength={300}
                placeholder="Stock receipt, campaign report or case reference"
                name="evidence"
              />
            </label>
            {t.impact !== null && (
              <label>
                Remaining amount in INR · {t.basis} (optional)
                <input type="number" min="0" step=".01" name="after" />
              </label>
            )}
          </>
        )}
        <small>
          Changes only update this queue. A resolution needs evidence. Amounts entered here are
          self-reported and do not post to the ledger.
        </small>
        <button
          type="submit"
          className="justify-self-start"
          disabled={busy || (action === "Assign" && !owner)}
        >
          Save update
        </button>
      </form>
      {t.changes
        .slice()
        .reverse()
        .map((c, i) => (
          <div className={s.row} key={i}>
            <strong>
              {c.action} · {name(d, c.actor)} · {stamp(c.at)}
            </strong>
            <small>
              {name(d, c.owner)} {c.due} {c.until ? " · Resume " + c.until : ""}
            </small>
            {c.note}
            {c.evidence && <small>Evidence · {c.evidence}</small>}
            {c.after != null && (
              <span>
                Before {money(c.baseline)} → after {money(c.after)} · Reduction {money(c.delta)}
              </span>
            )}
          </div>
        ))}
    </details>
  );
}

const template =
  "internalSku,title,mrp,baseCogs,hsnCode,gstSlab,shelfLifeDays,supplyModel,blinkitId,zeptoId,instamartId\n";
function BrandSetup({
  d,
  setup,
  brand,
  save,
  busy,
}: {
  d: Desk;
  setup: Setup;
  brand: string;
  save: Save;
  busy: boolean;
}) {
  const c = setup.config;
  const [category, setCategory] = useState(c?.category ?? "general");
  const [sku, setSku] = useState(c?.sku ?? "");
  const [error, fail] = useState("");
  const steps = [
    ["Brand registered", true],
    ["Catalogue", setup.catalog.length > 0],
    ["PIN & watchlist", !!c && !!setup.monitors && !!setup.keywords],
    ["First growth data", !!(setup.shelf || setup.prices || setup.ads || d.total.known)],
  ] as const;
  const upload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    fail("");
    const file = new FormData(e.currentTarget).get("file");
    if (!(file instanceof File) || !file.name.endsWith(".csv") || file.size > 5000000)
      return fail("Choose a CSV up to 5 MB.");
    try {
      const csvText = await file.text();
      if (csvText.trim().split(/\r?\n/).length < 2)
        return fail("Include at least one product row.");
      await save({ fileName: file.name, csvText }, "", true);
    } catch {
      fail("Unable to read this catalogue.");
    }
  };
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    fail("");
    const f = new FormData(e.currentTarget),
      platforms = f.getAll("market");
    const list = (key: string) => [
      ...new Set(
        get(f, key)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ];
    if (!platforms.length || !list("keywords").length)
      return fail("Select a marketplace and add at least one keyword.");
    void save(
      {
        kind: "profile",
        revision: setup.revision,
        category: get(f, "category"),
        platforms,
        city: get(f, "city"),
        pin: get(f, "pin"),
        sku: get(f, "sku"),
        keywords: list("keywords"),
        competitors: list("competitors"),
      },
      "Brand setup saved. Review your sources and open the first growth report.",
    );
  }
  return (
    <>
      <section className={s.panel + " grid gap-3"}>
        <div className={s.bar + " justify-between"}>
          <h2>{brand} · Setup checklist</h2>
          <Link href="/settings">Brand settings ↗</Link>
        </div>
        <div className={s.bar}>
          {steps.map(([title, done]) => (
            <span className={s.tag} key={title}>
              {done ? (
                <CircleCheck size={15} aria-label="Complete" />
              ) : (
                <Circle size={15} aria-label="Pending" />
              )}
              {title}
            </span>
          ))}
        </div>
        <p>
          Start with one product and one delivery PIN. Compare what shoppers see, then assign an
          action to the person who can fix it.
        </p>
      </section>
      {error && (
        <div role="alert" className={s.notice}>
          {error}
        </div>
      )}
      <section className={s.panel + " grid gap-3"}>
        <div className={s.bar + " justify-between"}>
          <h2>1 · Add products</h2>
          <Link href="/skus">{setup.catalog.length} catalogue SKUs ↗</Link>
        </div>
        {d.access.importSku ? (
          <>
            <small>
              Use your exact internal SKU codes. Importing existing codes can update prices, costs
              and marketplace mappings.
            </small>
            <form onSubmit={upload} className={s.bar}>
              <a
                download="PulseShelf-catalogue.csv"
                href={"data:text/csv;charset=utf-8," + encodeURIComponent(template)}
              >
                Download CSV template
              </a>
              <input aria-label="Catalogue CSV" required type="file" accept=".csv" name="file" />
              <button type="submit" disabled={busy}>
                Import catalogue
              </button>
            </form>
          </>
        ) : (
          <small>
            Ask a founder or finance member to import the CSV. You can select existing products
            below.
          </small>
        )}
      </section>
      <section className={s.panel}>
        <form onSubmit={submit} className="grid gap-4">
          <h2>2 · Choose the markets to monitor</h2>
          <div className={s.bar}>
            <Select
              name="category"
              label="Brand category"
              value={category}
              onChange={setCategory}
              options={options(["general", "snacks", "beauty", "supplements"])}
            />
            <Select
              label="Hero SKU"
              name="sku"
              value={sku}
              onChange={setSku}
              placeholder="Select a product"
              options={options(setup.catalog)}
            />
            <label>
              City
              <input
                required
                name="city"
                defaultValue={c?.city}
                minLength={2}
                maxLength={60}
                placeholder="Delhi"
              />
            </label>
            <label>
              Delivery PIN
              <input
                name="pin"
                required
                defaultValue={c?.pin}
                pattern="[1-9][0-9]{5}"
                inputMode="numeric"
                placeholder="110001"
              />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2">Marketplaces</legend>
            <div className={s.bar}>
              {markets.map((k) => (
                <label key={k}>
                  <span className={s.bar}>
                    <input
                      name="market"
                      type="checkbox"
                      value={k}
                      defaultChecked={c?.platforms.includes(k) ?? false}
                    />
                    {k}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <h2>3 · Track search visibility</h2>
          <label>
            Keywords · comma separated, up to 10
            <input
              required
              name="keywords"
              defaultValue={c?.keywords.join(", ")}
              placeholder="protein bar, oat bar"
            />
          </label>
          <label>
            Competitors · comma separated, up to 15
            <input
              name="competitors"
              defaultValue={c?.competitors.join(", ")}
              placeholder="Competing brands"
            />
          </label>
          <small>
            Adds monitors and merges keyword targets. Previous targets stay active. Confirm store
            mappings and daily sales rates in <Link href="/availability">PIN availability</Link> for
            loss estimates.
          </small>
          <button
            type="submit"
            disabled={busy || !setup.catalog.includes(sku)}
            className="justify-self-start"
          >
            Save brand setup
          </button>
        </form>
      </section>
      <section className={s.panel + " grid gap-3"}>
        <h2>4 · Connect authorised data</h2>
        <p>
          Use a seller export, an approved email feed or a licensed partner. Check the latest
          reading for each market before acting on a gap.
        </p>
        <div className={s.bar}>
          {d.access.coverage && <Link href="/growth/collection">Configure sources ↗</Link>}
          <Link href="/growth/search-rank">Shelf · {setup.shelf} records</Link>
          <Link href="/growth/pricing">Pricing · {setup.prices} records</Link>
          {d.access.ads && <Link href="/growth/ads">Ads · {setup.ads} records</Link>}
        </div>
        <h2>5 · Review the first report</h2>
        <p>
          Review coverage for the last completed week, save the report, then assign a follow-up. For
          today’s readings, open Daily actions.
        </p>
        <Link href="/growth/weekly">Open weekly growth report ↗</Link>
      </section>
    </>
  );
}
