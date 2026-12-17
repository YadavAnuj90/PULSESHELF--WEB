"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, clearToken, getStoredToken } from "@/lib/api";
import { reportPath } from "@/components/ReportDates";
import { useWorkspace, WorkspacePageFrame } from "@/components/WorkspaceProvider";

type Row = {
  id: string;
  po: string;
  sku: string;
  issue: string;
  date: string;
  platform: string;
  status: string;
  hours: number;
  amountPaisa: number;
  outstandingPaisa: number;
  recoveredPaisa: number;
  writtenOffPaisa: number;
};
type Desk = {
  omitted?: number;
  owner: string;
  members: { userId: string; name: string; role: string }[];
  areas: string[];
  days: number;
  eligible: number;
  policies: {
    userId: string;
    department: string;
    profile: string;
    read: string[];
    write: string[];
    approve: boolean;
  }[];
  rows: Row[];
  count: number;
  summary: Record<string, number>;
  tickets: {
    id: string;
    owner: string;
    updatedAt: string;
    status: string;
    subject: string;
    details: string;
    author: string;
    comments: { author: string; note: string; at: string }[];
  }[];
  invoices: { id: string; at: string; amount: number; status: string }[];
};
type Sec = { enabled: boolean; version: number; lastLogin: string; recovery: number };
type Account = {
  owner: boolean;
  plan: string;
  limits: { maxBrands: number; maxSkus: number; label: string };
  paidUntil?: string;
  access?: { read: string[]; department: string; profile: string };
};
const input = "min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2",
  btn = input + " font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50",
  card = "card-corp min-w-0 space-y-4 p-4",
  row = "flex flex-wrap items-center gap-3";
const rupees = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
const post = <T,>(path: string, x: unknown) =>
  apiFetch<T>("/api/" + path, { method: "POST", body: JSON.stringify(x) });
const defaults = { asOf: "", platform: "", status: "", q: "", sort: "amount", page: "1" };
const labels = {
  gross: "Gross claims",
  outstanding: "Outstanding",
  recovered: "Recovered",
  writtenOff: "Written off",
  rate: "Recovery rate",
};
const tour = [
  ["Add products", "Create SKUs and map marketplace identifiers.", "/skus"],
  ["Connect data", "Upload PO, receipt and settlement records.", "/imports"],
  ["Check balances", "Inspect a mismatch and its supporting evidence.", "/reconciliation"],
  ["Recover revenue", "Assign claims and follow up on deadlines.", "/actions"],
  ["Check performance", "Review contribution after costs.", "/margins"],
];
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame title="Control room" subtitle="Reports, access, security and support">
      {me && (
        <Room
          key={me.activeOrganization.id}
          id={me.user.id}
          scope={me.user.id + "/" + me.activeOrganization.id}
          finance={me.activeOrganization.workspaceMode !== "SANDBOX" && ["founder", "ca"].includes(me.rbac?.effectiveRole || "")}
        />
      )}
    </WorkspacePageFrame>
  );
}
function Room({ id, scope, finance }: { id: string; scope: string; finance: boolean }) {
  const [view, set] = useState<Desk>(),
    [account, acct] = useState<Account>(),
    [security, sec] = useState<Sec>(),
    [tab, show] = useState("Getting started"),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [secret, enroll] = useState(""),
    [codes, saveCodes] = useState<string[]>(),
    [filters, filter] = useState(defaults),
    [prefs, save] = useState<{
      views: Record<string, typeof defaults>;
      hidden: string[];
      done: string[];
    }>({ views: {}, hidden: [], done: [] });
  const key = "ps:control:" + scope;
  function persist(p: Partial<typeof prefs>) {
    const next = { ...prefs, ...p };
    localStorage.setItem(key, JSON.stringify(next));
    save(next);
  }
  async function run(f: () => Promise<void>) {
    wait(true);
    fail("");
    say("");
    try {
      await f();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Operation failed");
    } finally {
      wait(false);
    }
  }
  async function load(f = filters) {
    const q = new URLSearchParams(reportPath("").slice(1));
    Object.entries(f).forEach(([k, x]) => {
      if (x) q.set(k, x);
    });
    const v = await apiFetch<Desk>("/api/enterprise?" + q);
    set(v);
    filter(f);
  }
  async function init() {
    const [a, s] = await Promise.all([
      apiFetch<Account>("/api/enterprise/account"),
      apiFetch<Sec>("/api/auth/security"),
    ]);
    acct(a);
    sec(s);
    if (finance && (!a.access || a.access.read.includes("enterprise"))) await load();
  }
  useEffect(() => {
    void run(async () => {
      try {
        save(JSON.parse(localStorage.getItem(key) || "null") || prefs);
      } catch {
        localStorage.removeItem(key);
      }
      await init();
    });
  }, []);
  function change(x: unknown, form: HTMLFormElement) {
    void run(async () => {
      await post("enterprise", x);
      form.reset();
      await load();
      say("Saved");
    });
  }
  const name = (uid: string) => view?.members.find((m) => m.userId === uid)?.name || uid;
  if (codes)
    return (
      <section className={card}>
        <b>All sessions revoked</b>
        {codes.length > 0 && (
          <>
            <p>Store these single-use recovery codes privately. They appear once.</p>
            <pre className="select-all whitespace-pre-wrap">{codes.join("\n")}</pre>
          </>
        )}
        <a className={btn} href="/login">
          Sign in again
        </a>
      </section>
    );
  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm [overflow-wrap:anywhere]">
      <div className="viewRail">
        {[
          "Getting started",
          "Security",
          ...(view
            ? [
                "Reports",
                "Financial checks",
                "Support",
                "Subscription",
                ...(view.owner === id ? ["Access"] : []),
              ]
            : []),
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? primary : btn}
            aria-pressed={tab === t}
            onClick={() => {
              show(t);
              say("");
              fail("");
              enroll("");
            }}
          >
            {t}
          </button>
        ))}
        <Link className="ml-auto underline" href="/help">
          Help centre
        </Link>
      </div>
      {busy && <p role="status">Loading workspace…</p>}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
          {error}{" "}
          <button onClick={() => run(init)} className="underline">
            Refresh
          </button>
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {tab === "Getting started" && (
        <section className={card}>
          <h2 className="text-lg font-semibold">
            Workspace tour · {prefs.done.length} of {tour.length}
          </h2>
          <progress
            className="w-full accent-emerald-700"
            max={tour.length}
            value={prefs.done.length}
            aria-label="Tour progress"
          />
          {tour.map(([title, desc, url], i) => (
            <div key={url} className={row + " border-t border-slate-100 pt-3"}>
              <input
                type="checkbox"
                aria-label={"Complete " + title}
                checked={prefs.done.includes(url)}
                onChange={(e) =>
                  persist({
                    done: e.target.checked
                      ? [...prefs.done, url]
                      : prefs.done.filter((x) => x !== url),
                  })
                }
              />
              <div>
                <b>
                  {i + 1} · {title}
                </b>
                <p className="text-slate-500">{desc}</p>
              </div>
              <Link className={btn + " ml-auto"} href={url}>
                Open {title.toLowerCase()}
              </Link>
            </div>
          ))}
          <p>
            Progress and saved reports stay in this browser for this account and workspace. Your
            role determines available modules.
          </p>
        </section>
      )}
      {tab === "Security" && security && (
        <section className={card}>
          <h2 className="text-lg font-semibold">
            Authenticator · {security.enabled ? "Enabled" : "Off"}
          </h2>
          <p>
            Last sign-in {security.lastLogin} · {security.recovery} recovery codes remaining
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                kind = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
              if (!kind) return;
              void run(async () => {
                const r = await post<{ secret?: string; recovery: string[] }>("auth/security", {
                  ...Object.fromEntries(f),
                  kind,
                });
                if (r.secret) enroll(r.secret);
                else {
                  clearToken();
                  saveCodes(r.recovery);
                }
              });
            }}
          >
            <label className="grid max-w-sm gap-1">
              Current password
              <input
                className={input}
                type="password"
                autoComplete="current-password"
                name="password"
                required
              />
            </label>
            {secret && (
              <p className="rounded-lg bg-amber-50 p-3">
                Enter this private setup key in your authenticator within five minutes. Use
                time-based codes. <code className="block select-all">{secret}</code>
              </p>
            )}
            {(security.enabled || secret) && (
              <label className="grid max-w-sm gap-1">
                Fresh code
                <input name="code" className={input} autoComplete="one-time-code" />
              </label>
            )}
            <div className={row}>
              {security.enabled ? (
                <button value="disable" className={btn}>
                  Disable two-factor authentication
                </button>
              ) : (
                <button className={primary} value={secret ? "enable" : "start"}>
                  {secret ? "Verify and enable" : "Set up authenticator"}
                </button>
              )}
              <button className={btn} value="revoke">
                Sign out all devices
              </button>
            </div>
            <p>Enabling or disabling two-factor authentication also ends every session.</p>
          </form>
        </section>
      )}
      {tab === "Financial checks" && view && (
        <FinancialChecks
          userId={id}
          reviewer={view.members.some((x) => x.userId === id && x.role === "ca")}
        />
      )}
      {tab === "Reports" && view && (
        <>
          <section className={card}>
            <form
              key={JSON.stringify(filters)}
              className={row}
              onSubmit={(e) => {
                e.preventDefault();
                const f = { ...defaults, ...Object.fromEntries(new FormData(e.currentTarget)) };
                void run(() => load(f));
              }}
            >
              <input
                className={input}
                aria-label="Find case"
                placeholder="PO, SKU, case or issue"
                name="q"
                defaultValue={filters.q}
              />
              <select
                className={input}
                name="platform"
                defaultValue={filters.platform}
                aria-label="Marketplace"
              >
                <option value="">All marketplaces</option>
                {["Minutes", "Blinkit", "Instamart", "Zepto", "BigBasket"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <input
                aria-label="Exact status"
                name="status"
                className={input}
                placeholder="Exact status"
                defaultValue={filters.status}
              />
              <select name="sort" className={input} defaultValue={filters.sort} aria-label="Order">
                <option value="amount">Largest balance</option>
                <option value="due">Most urgent</option>
                <option value="date">Newest first</option>
              </select>
              <label>
                Balances at day end (IST){" "}
                <input className={input} type="date" name="asOf" defaultValue={filters.asOf} />
              </label>
              <button className={primary}>Apply filters</button>
            </form>
            {filters.asOf && (
              <p role="status">
                Showing the last saved balance and status by {filters.asOf} IST. Document filters
                and deadlines use current metadata. {view.omitted || 0} cases in this date and
                platform scope lack an earlier snapshot and are excluded.
              </p>
            )}
            <form
              className={row}
              onSubmit={(e) => {
                e.preventDefault();
                const n = String(new FormData(e.currentTarget).get("name")).trim();
                if (n) persist({ views: { ...prefs.views, [n]: { ...filters, page: "1" } } });
                e.currentTarget.reset();
              }}
            >
              <input
                name="name"
                className={input}
                placeholder="Name applied filters"
                maxLength={60}
                required
              />
              <button className={btn}>Save view</button>
              {Object.entries(prefs.views).map(([n, v]) => (
                <span key={n}>
                  <button
                    type="button"
                    className="text-emerald-800 underline"
                    onClick={() => run(() => load(v))}
                  >
                    {n}
                  </button>{" "}
                  <button
                    type="button"
                    aria-label={"Remove " + n}
                    onClick={() =>
                      persist({
                        views: Object.fromEntries(
                          Object.entries(prefs.views).filter(([x]) => x !== n),
                        ),
                      })
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </form>
            <details>
              <summary className="cursor-pointer">Customize metrics</summary>
              <div className={row}>
                {Object.entries(labels).map(([k, n]) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={!prefs.hidden.includes(k)}
                      onChange={(e) =>
                        persist({
                          hidden: e.target.checked
                            ? prefs.hidden.filter((x) => x !== k)
                            : [...prefs.hidden, k],
                        })
                      }
                    />{" "}
                    {n}
                  </label>
                ))}
              </div>
            </details>
          </section>
          <div className="deskMetrics grid grid-cols-2 gap-3 xl:grid-cols-5">
            {Object.entries(labels)
              .filter(([k]) => !prefs.hidden.includes(k))
              .map(([k, n]) => (
                <div className={card} key={k}>
                  {n}
                  <strong className="block text-lg tabular-nums">
                    {k === "rate" ? view.summary[k] + "%" : rupees(view.summary[k])}
                  </strong>
                </div>
              ))}
          </div>
          <section className={card}>
            <h2 className="font-semibold">{view.count} matching cases</h2>
            <div className="overflow-auto" tabIndex={0}>
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Claim balances with case details</caption>
                <thead className="bg-slate-50">
                  <tr>
                    {["Date", "Platform", "PO / SKU", "Status", "Hours left", "Balance"].map(
                      (k) => (
                        <th key={k} className="p-3" scope="col">
                          {k}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-slate-100 align-top hover:bg-emerald-50"
                    >
                      <td className="whitespace-nowrap p-3">{r.date}</td>
                      <td className="p-3">{r.platform}</td>
                      <td className="min-w-52 p-3">
                        <details>
                          <summary className="cursor-pointer font-medium text-emerald-800">
                            {r.po} / {r.sku}
                          </summary>
                          <p>{r.issue}</p>
                          <p>
                            {rupees(r.amountPaisa / 100)} less {rupees(r.recoveredPaisa / 100)}{" "}
                            recovered and {rupees(r.writtenOffPaisa / 100)} written off
                          </p>
                          <Link
                            href={"/reconciliation/investigate?case=" + encodeURIComponent(r.id)}
                            className="underline"
                          >
                            Investigate case
                          </Link>
                        </details>
                      </td>
                      <td className="p-3">{r.status}</td>
                      <td className="p-3">{r.hours}</td>
                      <td className="p-3 font-medium tabular-nums">
                        {rupees(r.outstandingPaisa / 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={row}>
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  className={btn}
                  disabled={n < 0 ? filters.page === "1" : +filters.page * 25 >= view.count}
                  onClick={() => run(() => load({ ...filters, page: String(+filters.page + n) }))}
                >
                  {n < 0 ? "Previous" : "Next"}
                </button>
              ))}
              Page {filters.page}
            </div>
          </section>
        </>
      )}

      {tab === "Subscription" && account && view && (
        <section className={card}>
          <h2 className="font-semibold">{account.limits.label}</h2>
          <p>
            {account.limits.maxSkus} SKUs · {account.limits.maxBrands} brands ·{" "}
            {account.paidUntil
              ? "Paid term ends " + account.paidUntil.slice(0, 10)
              : "No paid end date recorded"}
          </p>
          {view.invoices.map((i) => (
            <div key={i.id} className={row}>
              <b>{i.id}</b>
              {i.at.slice(0, 10)} · {rupees(i.amount)} · {i.status}
              {i.status === "FAILED" &&
                " · Check your payment method before starting a new checkout."}
            </div>
          ))}
          <Link className={btn + " inline-block"} href="/settings?tab=billing">
            Manage billing
          </Link>
        </section>
      )}
      {tab === "Support" && view && (
        <>
          <form
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              change(
                { kind: "create", ...Object.fromEntries(new FormData(e.currentTarget)) },
                e.currentTarget,
              );
            }}
          >
            <h2 className="font-semibold">Internal support desk</h2>
            <p>
              Visible to authorized finance members. For PulseShelf assistance use{" "}
              <Link href="/contact" className="underline">
                Contact us
              </Link>
              .
            </p>
            <input
              className={input + " w-full"}
              name="subject"
              placeholder="Subject"
              maxLength={140}
              required
            />
            <textarea
              className={input + " w-full"}
              name="details"
              placeholder="Describe the problem without passwords or personal data"
              required
              maxLength={3000}
            />
            <button className={primary}>Create ticket</button>
          </form>
          <form
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              change(
                { ...Object.fromEntries(f), kind: "change", ids: f.getAll("ids") },
                e.currentTarget,
              );
            }}
          >
            {!view.tickets.length && <p>No tickets yet.</p>}
            {view.tickets.map((t) => (
              <div key={t.id} className="border-b border-slate-100 pb-3">
                <label>
                  <input type="checkbox" name="ids" value={t.id} /> <b>{t.subject}</b> · {t.status}{" "}
                  · {name(t.owner)}
                </label>
                <details>
                  <summary>History</summary>
                  {t.author} · {t.details}
                  {t.comments.map((c, i) => (
                    <p key={i}>
                      {c.at} · {c.author} · {c.note}
                    </p>
                  ))}
                </details>
              </div>
            ))}
            {!!view.tickets.length && (
              <div className={row}>
                <select aria-label="Assign to" className={input} name="owner">
                  {view.members
                    .filter((m) => ["ca", "founder"].includes(m.role))
                    .map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name}
                      </option>
                    ))}
                </select>
                <select aria-label="Ticket status" className={input} name="status">
                  <option>Open</option>
                  <option>Investigating</option>
                  <option>Closed</option>
                </select>
                <input
                  className={input}
                  name="note"
                  placeholder="Resolution or update"
                  maxLength={1000}
                  required
                />
                <button className={btn}>Update selected</button>
              </div>
            )}
          </form>
        </>
      )}
      {tab === "Access" && view && (
        <>
          <section className={card}>
            <h2 className="font-semibold">Department profiles</h2>
            <p>
              Profiles restrict the underlying team role. Select members and choose every allowed
              module. Other modules will be blocked. Reviewer access is required to edit approval
              workflows. Identity management and workspace switching remain available.
            </p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const reset =
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "reset";
                change(
                  {
                    kind: "policy",
                    reset,
                    users: f.getAll("users"),
                    department: reset ? "Default" : f.get("department"),
                    profile: reset ? "Default" : f.get("profile"),
                    read: f.getAll("read"),
                    write: f.getAll("write"),
                    approve: f.has("approve"),
                  },
                  e.currentTarget,
                );
              }}
            >
              {view.members
                .filter((m) => m.userId !== id)
                .map((m) => {
                  const a = view.policies.find((x) => x.userId === m.userId);
                  return (
                    <div key={m.userId}>
                      <label>
                        <input type="checkbox" name="users" value={m.userId} /> {m.name} · {m.role}{" "}
                        · {a ? a.department + " / " + a.profile : "Standard role"}
                      </label>
                      {a && (
                        <p>
                          Read {a.read.join(", ")} · Edit {a.write.join(", ")} · Reviewer{" "}
                          {a.approve ? "yes" : "no"}
                        </p>
                      )}
                    </div>
                  );
                })}
              {view.members.length <= 1 ? (
                <Link className="underline" href="/settings?tab=team">
                  Invite a member
                </Link>
              ) : (
                <>
                  <div className={row}>
                    <input name="department" placeholder="Department" required className={input} />
                    <input name="profile" placeholder="Role name" required className={input} />
                    <label>
                      <input type="checkbox" name="approve" /> Reviewer
                    </label>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {view.areas.map((k) => (
                      <div className={row + " rounded-lg bg-slate-50 p-2"} key={k}>
                        <b className="mr-auto">{k}</b>
                        {["read", "write"].map((x) => (
                          <label key={x}>
                            <input type="checkbox" name={x} value={k} /> {x}
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className={row}>
                    <button className={primary} value="apply">
                      Apply profile
                    </button>
                    <button className={btn} value="reset" formNoValidate>
                      Restore standard role
                    </button>
                  </div>
                </>
              )}
            </form>
          </section>
          <section className={card}>
            <h2 className="font-semibold">Retention and audit</h2>
            <form
              className={row}
              onSubmit={(e) => {
                e.preventDefault();
                change(
                  { kind: "retention", days: Number(new FormData(e.currentTarget).get("days")) },
                  e.currentTarget,
                );
              }}
            >
              <label>
                Closed ticket retention in days{" "}
                <input
                  type="number"
                  min="30"
                  max="3650"
                  required
                  name="days"
                  defaultValue={view.days}
                  className={input}
                />
              </label>
              <button className={btn}>Save retention</button>
            </form>
            {!!view.eligible && (
              <form
                className={row}
                onSubmit={(e) => {
                  e.preventDefault();
                  change(
                    { kind: "purge", confirm: new FormData(e.currentTarget).get("confirm") },
                    e.currentTarget,
                  );
                }}
              >
                <input
                  required
                  className={input}
                  placeholder="DELETE CLOSED TICKETS"
                  name="confirm"
                />
                <button className={btn}>Permanently delete {view.eligible} eligible tickets</button>
              </form>
            )}
            <p>
              Retention applies only to closed support tickets. Financial history and audit entries
              are preserved.
            </p>
            <button
              className={btn}
              onClick={() =>
                run(async () => {
                  const token = getStoredToken();
                  const res = await fetch("/api/audit-logs/export", {
                    headers: token ? { Authorization: "Bearer " + token } : {},
                  });
                  if (!res.ok) throw Error("Audit export failed");
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(await res.blob());
                  a.download = "audit.csv";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                })
              }
            >
              Export complete audit CSV
            </button>
          </section>
        </>
      )}
    </fieldset>
  );
}

type Check = {
  id: string;
  start: string;
  requestedBy: string;
  status: string;
  review?: { reference: string; at: string };
  output?: {
    claims: number;
    journals: number;
    issues: number;
    missingHistory: number;
    gross: number;
    open: number;
    recovered: number;
    writtenOff: number;
    debit: number;
    credit: number;
    fingerprint: string;
    examples: { id: string; reason: string }[];
  };
};
function FinancialChecks({ userId, reviewer }: { userId: string; reviewer: boolean }) {
  const [checks, setChecks] = useState<Check[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load(path = "", body?: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      setChecks(
        await apiFetch<Check[]>(
          "/api/enterprise/checks" + path,
          body ? { method: "POST", body: JSON.stringify(body) } : {},
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load checks");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const first = checks[0];
  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <section className={card}>
        <div className={row}>
          <h2 className="mr-auto text-lg font-bold">Financial checks</h2>
          <button className={btn} onClick={() => load()}>
            Refresh
          </button>
          <button className={primary} onClick={() => load("", {})}>
            Run checks
          </button>
        </div>
        <p>
          Check all case histories and journal balances across this workspace. Reviews apply only to
          the recorded run.
        </p>
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
        {busy && <p role="status">Checking records…</p>}
        {!busy && !error && !first && (
          <p>No checks yet. Run the first check to inspect the ledger.</p>
        )}
      </section>
      {checks.map((r, i) => {
        const o = r.output;
        return (
          <details key={r.id} open={i === 0} className={card}>
            <summary className="cursor-pointer">
              <strong>{r.status}</strong> · {new Date(r.start).toLocaleString("en-IN")} ·{" "}
              {o?.claims ?? 0} cases · {o?.journals ?? 0} journal events {r.review && "· Reviewed"}
            </summary>
            {o && r.status !== "Failed" && (
              <>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {Object.entries({
                    Gross: o.gross,
                    Outstanding: o.open,
                    Recovered: o.recovered,
                    "Written off": o.writtenOff,
                    Debit: o.debit,
                    Credit: o.credit,
                  }).map(([name, n]) => (
                    <div key={name} className="rounded-xl border p-3">
                      {name}
                      <strong className="block tabular-nums">
                        {(n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" })}
                      </strong>
                    </div>
                  ))}
                </div>
                <p>
                  {o.issues} exceptions · {o.missingHistory} cases without history
                </p>
                {r.status === "Changed" && (
                  <p>Records changed during this run. Run checks again.</p>
                )}
                {o.examples.map((x, j) => (
                  <p key={j}>
                    {x.id} · {x.reason}
                  </p>
                ))}
                <p className="font-mono text-xs">SHA-256 · {o.fingerprint}</p>
                <button type="button" className={btn} onClick={()=>{
                  const link=document.createElement("a");
                  link.href=URL.createObjectURL(new Blob([JSON.stringify({amountUnit:"paise",currency:"INR",run:r},null,2)],{type:"application/json"}));
                  link.download="financial-check-"+r.id+".json";
                  link.click();
                  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
                }}>Download check results</button>
                {r.review ? (
                  <p>
                    Reviewed · {r.review.reference} ·{" "}
                    {new Date(r.review.at).toLocaleString("en-IN")}
                  </p>
                ) : (
                  r.status === "Clear" &&
                  reviewer &&
                  r.requestedBy !== userId && (
                    <form
                      className={row}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const ref = String(new FormData(e.currentTarget).get("ref"));
                        void load("/review", {
                          id: r.id,
                          fingerprint: o.fingerprint,
                          reference: ref,
                        });
                      }}
                    >
                      <label>
                        Independent review reference{" "}
                        <input name="ref" maxLength={140} required className={input} />
                      </label>
                      <button className={btn}>Record review</button>
                    </form>
                  )
                )}
              </>
            )}
          </details>
        );
      })}
    </fieldset>
  );
}
