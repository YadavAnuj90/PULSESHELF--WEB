"use client";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useWorkspace, WorkspacePageFrame } from "@/components/WorkspaceProvider";

type Values = Record<string, number>;
type Unit = { brand: string; region: string; department: string; gstin: string; values: Values };
type Rule = {
  name: string;
  left: string;
  op: string;
  right: string;
  compare: string;
  threshold: number;
  approvers: string[];
  enabled: boolean;
};
type Report = {
  id: string;
  user: string;
  owner: boolean;
  sandbox: boolean;
  revision: number;
  asOf: string;
  values: Values;
  metrics: string[];
  brands: (Unit & { name: string; id: string })[];
  units: Unit[];
  members: { userId: string; name: string }[];
  candidates: { id: string; name: string }[];
  consolidated: {
    sales: number;
    fees: number;
    receivables: number;
    cash: number;
    trial: { code: string; name: string; debit: number; credit: number }[];
  };
  reports: {
    name: string;
    group: string;
    columns: string[];
    pinned: boolean;
    rows: { name: string; values: Values }[];
  }[];
  flows: {
    id: string;
    version: string;
    status: string;
    next?: string;
    result: number | null;
    rule: Rule;
    trail: { actor: string; note: string; approve: boolean; at: string }[];
  }[];
  transfers: {
    id: string;
    from: string;
    to: string;
    ref: string;
    amount: number;
    settled: boolean;
    settlement?: string;
  }[];
  clients?: {
    id: string;
    name: string;
    calls: number;
    last?: string;
    mode: string;
    scope: string;
    sandbox: boolean;
  }[];
  destinations?: string[];
  hooks?: {
    id: string;
    name: string;
    scope: string;
    last?: boolean;
    attempts: number;
    destination: string;
  }[];
  partner?: { name: string; color: string; service: string; contact: string };
  catalog: { name: string; href: string; setup?: { stage: string; reference: string } }[];
  questions: string[][];
  attempts: number;
  certificate?: { id: string; date: string };
  service?: { tier: string; region: string; availability: string; rpo: number; rto: number };
  environment: { tier: string; region: string; worker: boolean };
  activity: { actor: string; kind: string; id: string; at: string; note?: string }[];
};
const money = (n: number) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const amount = (n: number | null, op: string) =>
  n === null ? "Undefined" : op === "%" ? n / 100 + "%" : money(n);
const card = "min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-5";
const subtle = "text-xs leading-5 text-slate-600";
const grid = "grid items-start gap-4 xl:grid-cols-2";
const btn = "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50";
const primary = "rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50";
const field = btn + " mt-1 block w-full min-w-0";
const link = "font-semibold text-teal-800 underline underline-offset-4";
function input(name: string, label: string, value?: string | number, type = "text") {
  return (
    <label className="block min-w-0 text-xs font-medium">
      {label}
      <input
        className={field}
        maxLength={120}
        name={name}
        defaultValue={value}
        type={type}
        min={0}
        step={type === "number" ? 1 : undefined}
        required
      />
    </label>
  );
}
function select(
  name: string,
  label: string,
  options: (string | [string, string])[],
  value?: string,
) {
  return (
    <label className="block min-w-0 text-xs font-medium">
      {label}
      <select className={field} name={name} defaultValue={value} required>
        {options.map((x) => {
          const [v, t] = typeof x === "string" ? [x, x] : x;
          return (
            <option key={v} value={v}>
              {t}
            </option>
          );
        })}
      </select>
    </label>
  );
}
function check(name: string, label: string, initial = false) {
  return (
    <label className="block">
      <input type="checkbox" name={name} defaultChecked={initial} /> {label}
    </label>
  );
}
function table(headers: string[], rows: ReactNode[][]) {
  return rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} className="whitespace-nowrap bg-slate-50 p-3 text-xs text-slate-600">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-slate-100">
              {row.map((v, j) => (
                <td className="min-w-24 p-3" key={j}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className={subtle}>No entries yet.</p>
  );
}
const tabs = ["Group", "Reports", "Workflows", "Developers", "Partners", "Operations"];
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Enterprise hub"
      subtitle="Group accounts, approval rules and partner access."
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [d, set] = useState<Report>(),
    [tab, show] = useState(tabs[0]),
    [rev, reload] = useState(0),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [message, tell] = useState(""),
    [secret, reveal] = useState(""),
    [chain, order] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    apiFetch<Report>("/api/enterprise/group")
      .then((r) => {
        if (live) set(r);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [rev]);
  const refresh = () => reload((i) => i + 1);
  if (!d)
    return error ? (
      <div role="alert">
        {error}{" "}
        <button className={btn} onClick={refresh}>
          Retry
        </button>
      </div>
    ) : (
      <p role="status">Checking workspace access and journal balances…</p>
    );
  const data = d,
    trial = d.consolidated,
    member = (id: string) => d.members.find((x) => x.userId === id)?.name || id,
    brand = (id: string) => d.brands.find((x) => x.id === id)?.name || id;
  const entities = d.brands.map((x) => [x.id, x.name] as [string, string]);
  async function save(command: Record<string, unknown>) {
    wait(true);
    fail("");
    tell("");
    reveal("");
    try {
      const r = await apiFetch<{ id: string; secret?: string }>("/api/enterprise/group", {
        method: "POST",
        body: JSON.stringify({ revision: data.revision, command }),
      });
      if (r.secret)
        reveal(
          command.mode === "key" ? r.id + "." + r.secret : "ID " + r.id + " · Secret " + r.secret,
        );
      tell("Saved to this workspace.");
      order([]);
      refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to save");
    } finally {
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>, kind: string, extra: Record<string, unknown>) {
    e.preventDefault();
    const form = e.currentTarget,
      fields = new FormData(form);
    const action: Record<string, unknown> = { kind, ...Object.fromEntries(fields), ...extra };
    for (const el of form.querySelectorAll("input")) {
      if (el.type === "checkbox" && el.name !== "columns") action[el.name] = el.checked;
      if (el.type === "number") action[el.name] = Number(el.value);
    }
    if (kind === "report") action.columns = fields.getAll("columns");
    if (kind === "assessment")
      action.answers = data.questions.map((_, i) => Number(fields.get("q" + i)));
    if (kind === "rule") action.approvers = chain;
    void save(action);
  }
  function form(
    title: string,
    kind: string,
    fields: ReactNode,
    extra: Record<string, unknown> = {},
    label = "Save",
  ) {
    return (
      <form className={card} onSubmit={(e) => submit(e, kind, extra)}>
        <h2 className="font-semibold">{title}</h2>
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          {fields}
          <button className={primary}>{label}</button>
        </fieldset>
      </form>
    );
  }
  const tags = (
    <div className="grid gap-3 sm:grid-cols-3">
      {input("brand", "Brand")}
      {input("region", "Region")}
      {input("department", "Department")}
    </div>
  );
  function reports(pinned: boolean) {
    return data.reports
      .filter((x) => !pinned || x.pinned)
      .map((x) => (
        <section className={card} key={x.name}>
          <h2 className="font-semibold">
            {x.name} {x.pinned && "· Pinned"}
          </h2>
          {table(
            [x.group, ...x.columns],
            x.rows.map((r) => [r.name, ...x.columns.map((k) => money(r.values[k]))]),
          )}
        </section>
      ));
  }
  function revoke(target: string) {
    return (
      <button
        className={btn}
        disabled={busy}
        onClick={() => {
          if (window.confirm("Revoke this credential and stop its access immediately?"))
            void save({ kind: "revoke", target });
        }}
      >
        Revoke
      </button>
    );
  }
  return (
    <div className="min-w-0 space-y-4 break-words text-sm text-slate-800">
      <div
        className="rounded-2xl bg-slate-900 p-5 text-white"
        style={{ borderLeft: "6px solid " + (d.partner?.color || "#2dd4bf") }}
      >
        <div className="flex flex-wrap justify-between gap-2">
          <strong>
            {d.partner?.name || brand(d.id)} · {d.sandbox ? "Sandbox" : "Group overview"}
          </strong>
          <span>
            {d.brands.length} accessible entities · Through {d.asOf}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Sales", trial.sales],
            ["Fees", trial.fees],
            ["Trade receivables", trial.receivables],
            ["Bank balance", trial.cash],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-teal-100">{k}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{money(Number(v))}</p>
            </div>
          ))}
        </div>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Enterprise sections">
        {tabs.map((t) => (
          <button
            className={tab === t ? primary : btn}
            aria-pressed={tab === t}
            key={t}
            onClick={() => {
              show(t);
              tell("");
              reveal("");
              fail("");
            }}
          >
            {t}
            {t === "Workflows" && " · " + d.flows.filter((x) => x.status === "Pending").length}
          </button>
        ))}
        <button className={btn + " ml-auto"} disabled={busy} onClick={refresh}>
          Refresh
        </button>
      </nav>
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-teal-800">
          {message}
        </p>
      )}
      {secret && (
        <div className={card}>
          <strong>Store this credential now. It is displayed only once.</strong>
          <code className="block break-all">{secret}</code>
          <button className={btn} onClick={() => reveal("")}>
            Dismiss
          </button>
        </div>
      )}
      {tab === "Group" && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Company hierarchy</h2>
            <p className={subtle}>
              The active workspace is the parent. Only accessible workspaces with the same owner and
              environment can be included. Figures combine recorded journals before any intercompany
              eliminations.
            </p>
            {table(
              ["Entity", "Brand", "Region", "Department", "Primary GSTIN", "Sales", "Open claims"],
              d.brands.map((x) => [
                x.id === d.id ? "Parent · " + x.name : "↳ " + x.name,
                x.brand,
                x.region,
                x.department,
                x.gstin,
                money(x.values.sales),
                money(x.values.outstanding),
              ]),
            )}
          </section>
          {reports(true)}
          {d.owner && (
            <div className={grid}>
              {form(
                "Group membership",
                "entity",
                <>
                  {select(
                    "id",
                    "Workspace",
                    d.candidates.map((x) => [x.id, x.name]),
                  )}
                  {tags}
                  {check("enabled", "Include in this group", true)}
                </>,
              )}
              {form(
                "GSTIN reporting assignment",
                "registration",
                <>
                  {select("entity", "Entity", entities)}
                  {input("gstin", "GSTIN")}
                  {tags}
                </>,
              )}
            </div>
          )}
          <section className={card}>
            <h2 className="font-semibold">Intercompany register</h2>
            <p className={subtle}>Tracking only. Entries do not post to the ledger.</p>
            {table(
              ["Reference", "From", "To", "Amount", "Settlement"],
              d.transfers.map((x) => [
                x.ref,
                brand(x.from),
                brand(x.to),
                money(x.amount),
                x.settled
                  ? x.settlement
                  : d.owner
                    ? form(
                        "Close transfer",
                        "settle",
                        input("ref", "Bank reference"),
                        { target: x.id },
                        "Settle",
                      )
                    : "Open",
              ]),
            )}
          </section>
          {d.owner &&
            entities.length > 1 &&
            form(
              "Record transfer",
              "transfer",
              <div className={grid}>
                {select("from", "From", entities)}
                {select("to", "To", entities)}
                {input("ref", "Unique reference")}
                {input("amount", "Amount in paise", undefined, "number")}
              </div>,
            )}
        </>
      )}
      {tab === "Reports" && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Consolidated trial balance</h2>
            {table(
              ["Account", "Debits", "Credits"],
              trial.trial.map((x) => [x.name, money(x.debit), money(x.credit)]),
            )}
          </section>
          <section className={card}>
            <h2 className="font-semibold">Business units</h2>
            <p className={subtle}>
              Untagged journal lines and workspace-level claims use the primary registration.
              Grouping changes apply across history.
            </p>
            {table(
              ["Brand", "GSTIN", "Department", "Region", "Sales", "Fees"],
              d.units.map((x) => [
                x.brand,
                x.gstin,
                x.department,
                x.region,
                money(x.values.sales),
                money(x.values.fees),
              ]),
            )}
          </section>
          {d.owner &&
            form(
              "Build a report",
              "report",
              <>
                {input("name", "Report name · reuse to replace")}
                {select("group", "Group by", ["brand", "department", "region", "gstin", "entity"])}
                <div className="flex flex-wrap gap-3">
                  {d.metrics.map((k) => (
                    <label key={k}>
                      <input
                        name="columns"
                        value={k}
                        type="checkbox"
                        defaultChecked={k === "sales"}
                      />{" "}
                      {k}
                    </label>
                  ))}
                </div>
                {check("pinned", "Pin to group dashboard", true)}
              </>,
            )}
          {reports(false)}
        </>
      )}
      {tab === "Workflows" && (
        <>
          <p className={subtle}>
            Rules evaluate the active workspace on each read. Approvals apply to that financial
            snapshot. Changed inputs start a fresh review. Decisions do not post money.
          </p>
          {d.flows.map((x) => (
            <section className={card} key={x.id}>
              <h2 className="font-semibold">
                {x.rule.name} · {x.status}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  x.rule.left +
                    " " +
                    x.rule.op +
                    " " +
                    x.rule.right +
                    " = " +
                    amount(x.result, x.rule.op),
                  x.rule.compare + " " + amount(x.rule.threshold, x.rule.op),
                  ...x.rule.approvers.map(member),
                ].map((label, i) => (
                  <span key={i}>
                    {i > 0 && " → "}
                    <span className="inline-block rounded-lg bg-teal-50 p-3 text-teal-950">
                      {label}
                    </span>
                  </span>
                ))}
              </div>
              {x.trail.map((y) => (
                <p key={y.actor}>
                  {member(y.actor)} · {y.approve ? "Approved" : "Rejected"} · {y.note}
                </p>
              ))}
              {x.next === d.user
                ? form(
                    "Your decision",
                    "decision",
                    <>
                      {input("note", "Review note")}
                      {check("approve", "Approve this step (leave unchecked to reject)")}
                    </>,
                    { target: x.id, version: x.version },
                    "Record decision",
                  )
                : x.next && <p>Awaiting {member(x.next)}</p>}
            </section>
          ))}
          {!d.flows.length && <p>No rules configured.</p>}
          {d.owner &&
            form(
              "Build an approval rule",
              "rule",
              <>
                {input("name", "Rule name · reuse to replace or pause")}
                <div className="grid gap-3 sm:grid-cols-3">
                  {select("left", "First metric", d.metrics)}
                  {select("op", "Operation", ["-", "+", "%"])}
                  {select("right", "Second metric", d.metrics, "fees")}
                </div>
                <div className={grid}>
                  {select("compare", "Alert when", [">", "<", ">="])}
                  {input("threshold", "Threshold in paise or basis points", 0, "number")}
                </div>
                <p className={subtle}>
                  % divides the first metric by the second. 100 basis points equals 1%. Select
                  approvers in order.
                </p>
                <div className="flex flex-wrap gap-2">
                  {d.members.map((x) => (
                    <button
                      type="button"
                      key={x.userId}
                      className={btn}
                      disabled={chain.includes(x.userId) || chain.length >= 6}
                      onClick={() => order([...chain, x.userId])}
                    >
                      + {x.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <strong>Alert</strong>
                  {chain.map((v, i) => (
                    <button
                      type="button"
                      key={v}
                      className={btn}
                      onClick={() => order(chain.filter((a) => a !== v))}
                    >
                      → {i + 1}. {member(v)} ×
                    </button>
                  ))}
                </div>
                {check("enabled", "Enable this rule", true)}
              </>,
            )}
        </>
      )}

      {tab === "Developers" && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Developer guide · v1</h2>
            <p>
              Use the workspace API origin over HTTPS. Keep credentials on your server. Each
              credential has one scope in the issuing workspace. The commerce:submit scope accepts
              POST /api/v1/commerce with a JSON object containing source and csv strings. Use the
              India commerce template. Sandbox clients only validate files. Live submissions require
              human review before reconciliation.
            </p>
            <code className="block break-all rounded-xl bg-slate-950 p-4 text-teal-100">
              GET /api/v1/summary
              <br />
              X-API-Key: &lt;id.secret&gt;
            </code>
            <p>
              Summary returns balances in integer paise and pending alerts. Sandbox clients receive
              fixed sample values. Audit returns up to 100 recent entries. Continue with the
              returned cursor as GET /api/v1/audit?before=&lt;cursor&gt;.
            </p>
            <p>
              For OAuth, POST to /api/v1/oauth/token with HTTP Basic credentials using the client ID
              and secret. Send grant_type=client_credentials as form data. Use Authorization: Bearer
              &lt;access_token&gt; for one hour. Revocation also disables issued tokens.
            </p>
            <p>
              Signed webhooks send changed snapshots to approved HTTPS endpoints. Verify the
              hexadecimal HMAC-SHA256 of X-PS-Time, a dot and the raw body using the signing secret.
              Reject stale timestamps in milliseconds and deduplicate by event ID. Return 2xx on
              success. Failed deliveries retry the latest snapshot.
            </p>
            <div className="flex flex-wrap gap-4">
              <a className={link} href="/sdk/pulseshelf.mjs" download>
                Node SDK
              </a>
              <a className={link} href="/sdk/pulseshelf.py" download>
                Python SDK
              </a>
            </div>
          </section>
          {d.owner ? (
            <>
              <section className={card}>
                <h2 className="font-semibold">Developer usage</h2>
                {table(
                  [
                    "Client",
                    "Mode",
                    "Scope",
                    "Environment",
                    "Successful calls",
                    "Last used",
                    "Access",
                  ],
                  (d.clients || []).map((x) => [
                    x.name,
                    x.mode,
                    x.scope,
                    x.sandbox ? "Sandbox" : "Live",
                    x.calls,
                    x.last || "Unused",
                    revoke(x.id),
                  ]),
                )}
              </section>
              <div className={grid}>
                {form(
                  "Create credential",
                  "client",
                  <>
                    {input("name", "Application")}
                    {select("mode", "Authorization", ["key", "oauth"])}
                    {select("scope", "Permission", ["summary", "audit", "commerce:submit"])}
                    {check("sandbox", "Sandbox data", true)}
                  </>,
                  {},
                  "Issue credential",
                )}
                {d.destinations?.length && !d.sandbox ? (
                  form(
                    "Webhook subscription",
                    "hook",
                    <>
                      {input("name", "Subscription name")}
                      {select("destination", "Approved destination", d.destinations)}
                      {select("scope", "Event feed", ["summary", "audit"])}
                    </>,
                    {},
                    "Subscribe",
                  )
                ) : (
                  <section className={card}>
                    Webhook subscriptions require a live workspace and approved destinations
                    configured by the deployment administrator.
                  </section>
                )}
              </div>
              <section className={card}>
                <h2 className="font-semibold">
                  Subscriptions · worker {d.environment.worker ? "enabled" : "off"}
                </h2>
                {table(
                  ["Name", "Destination", "Scope", "Attempts", "Latest", "Access"],
                  (d.hooks || []).map((x) => [
                    x.name,
                    x.destination,
                    x.scope,
                    x.attempts,
                    x.last == null ? "Waiting" : x.last ? "Delivered" : "Failed",
                    revoke(x.id),
                  ]),
                )}
              </section>
            </>
          ) : (
            <p>Only the workspace owner can manage developer access.</p>
          )}
        </>
      )}
      {tab === "Partners" && (
        <>
          <section className={card}>
            <h2 style={{ color: d.partner?.color }} className="text-lg font-semibold">
              {d.partner?.name || "Accounting and implementation partners"}
            </h2>
            <p>
              {d.partner?.service} {d.partner?.contact}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link className={link} href="/portfolio">
                CA portfolio
              </Link>
              <Link className={link} href="/finance">
                Finance desk
              </Link>
              <Link className={link} href="/enterprise">
                Support and access
              </Link>
              <button className={link} onClick={() => show("Developers")}>
                Integration tools
              </button>
            </div>
            {table(
              ["Client", "Region", "Receivables", "Recovered", "Open claims"],
              d.brands.map((x) => [
                x.name,
                x.region,
                money(x.values.receivables),
                money(x.values.recovered),
                money(x.values.outstanding),
              ]),
            )}
          </section>
          {d.owner &&
            form(
              "Partner branding",
              "partner",
              <div className={grid}>
                {input("name", "Display name", d.partner?.name)}
                {input("contact", "Contact email", d.partner?.contact, "email")}
                {select(
                  "service",
                  "Partner type",
                  ["Accounting", "Implementation", "Integration"],
                  d.partner?.service,
                )}
                {input("color", "Accent", d.partner?.color || "#0f766e", "color")}
              </div>,
            )}
          <section className={card}>
            <h2 className="font-semibold">Integration marketplace</h2>
            <p className={subtle}>
              Open the setup page to connect a service. Implementation stages are self-reported and
              do not activate a connection.
            </p>
            {table(
              ["Integration", "Stage", "Evidence", "Setup"],
              d.catalog.map((x) => [
                x.name,
                x.setup?.stage || "Available",
                x.setup?.reference || "—",
                <Link className={link} key={x.name} href={x.href}>
                  Open
                </Link>,
              ]),
            )}
          </section>
          {d.owner &&
            form(
              "Implementation tracker",
              "install",
              <div className={grid}>
                {select(
                  "provider",
                  "Integration",
                  d.catalog.map((x) => x.name),
                )}
                {select("stage", "Stage", ["Requested", "Configuring", "Verified", "Disabled"])}
                {input("reference", "Evidence or ticket reference")}
              </div>,
            )}
          {d.certificate ? (
            <section className={card}>
              <h2 className="font-semibold">PulseShelf partner basics · Passed</h2>
              <p>
                {member(d.user)} · {d.certificate.date.slice(0, 10)}
              </p>
              <code>{d.certificate.id}</code>
              <p className={subtle}>Internal training record only.</p>
            </section>
          ) : (
            form(
              "Partner basics · internal assessment",
              "assessment",
              <>
                <p>All four answers must be correct. Attempts recorded · {d.attempts}</p>
                {d.questions.map(([question, ...options], i) => (
                  <fieldset key={question} className="space-y-2">
                    <legend className="font-medium">{question}</legend>
                    {options.map((option, j) => (
                      <label key={option} className="block">
                        <input required type="radio" name={"q" + i} value={j} /> {option}
                      </label>
                    ))}
                  </fieldset>
                ))}
              </>,
              {},
              "Check answers",
            )
          )}
        </>
      )}
      {tab === "Operations" && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Deployment and recovery</h2>
            <p>
              Runtime configuration · {d.environment.tier} · {d.environment.region}
            </p>
            <p>
              {d.service
                ? d.service.tier +
                  " requested in " +
                  d.service.region +
                  " · " +
                  d.service.availability +
                  "% uptime target · " +
                  d.service.rpo +
                  " min recovery point · " +
                  d.service.rto +
                  " min recovery time"
                : "No service targets recorded."}
            </p>
            <p className={subtle}>
              Saving requirements does not provision resources, move data or change service
              agreements. Verify infrastructure and recovery drills with the deployment
              administrator.
            </p>
          </section>
          {d.owner &&
            form(
              "Service requirements",
              "service",
              <div className={grid}>
                {select("tier", "Deployment", ["Shared", "Dedicated"], d.service?.tier)}
                {select("region", "Indian region", ["ap-south-1", "ap-south-2"], d.service?.region)}
                {select(
                  "availability",
                  "Uptime target (%)",
                  ["99.5", "99.9", "99.95"],
                  d.service?.availability,
                )}
                {input("rpo", "Recovery point (minutes)", d.service?.rpo || 60, "number")}
                {input("rto", "Recovery time (minutes)", d.service?.rto || 120, "number")}
              </div>,
            )}
          <section className={card}>
            <h2 className="font-semibold">Recent platform activity</h2>
            {table(
              ["Time", "Actor", "Event", "Reference", "Note"],
              d.activity.map((x) => [x.at, member(x.actor), x.kind, x.id, x.note]),
            )}
          </section>
        </>
      )}
    </div>
  );
}
