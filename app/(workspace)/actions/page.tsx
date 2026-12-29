"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type Signal = {
  key: string;
  title: string;
  impact: number | null;
  recommendation: string;
  formula: string;
  refs: string[];
  due?: string;
  priority?: number;
  route: string;
  caseId?: string;
};
type Proposal = {
  signal: Signal;
  owner: string;
  due: string;
  action: string;
  message?: string;
  recipient?: string;
};
type Task = Proposal & {
  id: string;
  stage: string;
  maker: string;
  actual?: number;
  note?: string;
  receipt?: string;
};
type Rule = {
  name: string;
  trigger: string;
  above: string;
  within: number;
  platform: string;
  owner: string;
  days: number;
  action: string;
  complete: boolean;
  schedule: string;
};
type Analysis = {
  file: string;
  platform: string;
  source: string;
  hash: string;
  kind: string;
  lines: Record<string, string>[];
  issues: string[];
  agreement: unknown;
  text: string;
  mapping: Record<string, string>;
};
type Entry = {
  id: string;
  actor: string;
  createdAt: string;
  authorId: string;
  payload: {
    kind: string;
    target?: string;
    approved?: boolean;
    note?: string;
    error?: string;
    analysis?: Analysis;
    task?: Task;
    count?: number;
    corrections?: Record<string, string>;
  };
};
type View = {
  revision: number;
  month: string;
  asOf: string;
  members: { userId: string; name: string; email: string }[];
  opportunities: Signal[];
  rules: { id: string; rule: Rule }[];
  tasks: Task[];
  events: Entry[];
  claims: {
    po: string;
    platform: string;
    amount: number;
    probability: number | null;
    peers: string[];
    wins: number;
    hours: number;
  }[];
  cash: {
    invoice: string;
    platform: string;
    amount: number;
    delay: number | null;
    expected: string;
    late: boolean;
    sample: string[];
  }[];
  deductions: {
    po: string;
    amount: number;
    category: string;
    threshold: number | null;
    abnormal: boolean;
  }[];
  demand: {
    sku: string;
    available: number;
    rate: number | null;
    stockout: string | null;
    suggested: number;
  }[];
  expiry: { sku: string; batch: string; atRisk: number; expiry: string; loss: number | null }[];
  margin: {
    previousMonth: string;
    drop: number | null;
    drivers: { name: string; impact: number }[];
    issues: unknown[];
  };
};
type Answer = {
  summary: string;
  formula: string;
  route: string;
  records: unknown[];
  asOf: string;
  month: string;
};
const card = "card-corp min-w-0 space-y-3 p-4",
  row = "flex flex-wrap items-center gap-2",
  btn =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-50",
  primary = "rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-50",
  input = "min-w-0 max-w-full rounded-lg border border-slate-300 bg-white p-2 text-sm";
const money = (n?: number | null) =>
  n == null
    ? "Unpriced"
    : (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const date = (s: string) =>
  s.length === 10 ? s : new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
const markets = ["Blinkit", "Zepto", "Minutes", "Instamart", "BigBasket"];
const questions = [
  "Why did my margin decrease?",
  "Which marketplace owes me the most money?",
  "Which claims require immediate attention?",
  "Which products are losing money?",
  "What caused my deductions this month?",
  "Where should I replenish inventory?",
  "What cash is expected in the next 30 days?",
];
const post = <T,>(path: string, data: unknown) =>
  apiFetch<T>("/api/actions" + path, { method: "POST", body: JSON.stringify(data) });
function Details({
  data,
  label = "Supporting records · amounts in paise",
}: {
  data: unknown;
  label?: string;
}) {
  return (
    <details>
      <summary className="cursor-pointer text-xs font-medium text-emerald-800">{label}</summary>
      <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs">
        {JSON.stringify(data, null, 2)}
      </pre>
    </details>
  );
}
function SignalCard({ s }: { s: Signal }) {
  return (
    <>
      <div className={row + " justify-between"}>
        <strong>{s.title}</strong>
        <b className="text-lg tabular-nums">{money(s.impact)}</b>
      </div>
      <p>{s.recommendation}</p>
      <div className="text-xs text-slate-600">
        {s.due && "Due " + date(s.due) + " · "}
        {s.formula}{" "}
        <Link className="underline" href={s.route}>
          View source
        </Link>
      </div>
      <Details data={s.refs} label={s.refs.length + " source references"} />
    </>
  );
}
function Forecast({
  title,
  help,
  rows,
}: {
  title: string;
  help: string;
  rows: [ReactNode, unknown][];
}) {
  return (
    <section className={card}>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-xs text-slate-500">{help}</p>
      {!rows.length && <p>No matching records</p>}
      {rows.map(([line, data], i) => (
        <div key={i} className="border-t border-slate-100 pt-2">
          {line}
          <Details data={data} />
        </div>
      ))}
    </section>
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Action centre"
      subtitle="Review risks, check forecasts and assign follow-ups."
    >
      <Link className="ui-btn-secondary mb-4" href="/dashboard?tab=actions">Open daily growth actions</Link>
      {me && <Desk key={me.activeOrganization.id} me={me.user.id} />}
    </WorkspacePageFrame>
  );
}
function Desk({ me }: { me: string }) {
  const [view, set] = useState<View>(),
    [tab, show] = useState("Opportunities"),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [message, notify] = useState(""),
    [q, ask] = useState(questions[0]),
    [month, period] = useState(""),
    [answer, result] = useState<Answer>(),
    [preview, see] = useState<Proposal[]>(),
    [rule, build] = useState<Rule>({
      name: "",
      trigger: "claim",
      above: "10000",
      within: 0,
      platform: "Any",
      owner: me,
      action: "claim",
      days: 3,
      complete: true,
      schedule: "manual",
    });
  async function run(f: () => Promise<void>) {
    wait(true);
    fail("");
    notify("");
    try {
      await f();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Request failed");
    } finally {
      wait(false);
    }
  }
  async function reload() {
    set(await apiFetch<View>("/api/actions"));
    see(undefined);
    result(undefined);
  }
  useEffect(() => {
    void run(reload);
  }, []);
  if (!view)
    return (
      <div className={card}>
        {error || "Loading records…"}{" "}
        {error && (
          <button className={btn} onClick={() => run(reload)}>
            Reload
          </button>
        )}
      </div>
    );
  const v = view,
    open = v.tasks.filter((t) => ["Open", "Pending"].includes(t.stage)),
    members = v.members.map((m) => (
      <option key={m.userId} value={m.userId}>
        {m.name} · {m.email}
      </option>
    ));
  const owner = (id: string) => v.members.find((m) => m.userId === id)?.name || id;
  function change(command: unknown) {
    void run(async () => {
      const res = await post<{ count?: number; stage?: string; note?: string }>("", {
        revision: v.revision,
        command,
      });
      await reload();
      notify(
        res.count != null
          ? res.count + " new tasks"
          : res.stage
            ? res.stage + " · " + res.note
            : "Saved",
      );
    });
  }
  function query(question: string) {
    ask(question);
    result(undefined);
    void run(async () => result(await post<Answer>("/ask", { question, month: month || v.month })));
  }
  function update(p: Partial<Rule>) {
    build({ ...rule, ...p });
    see(undefined);
  }
  function assign(s: Signal, t?: Task) {
    return (
      <form
        className={row}
        onSubmit={(e) => {
          e.preventDefault();
          change({
            ...(t ? { kind: "assign", id: t.id } : { kind: "track", key: s.key }),
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <select aria-label="Owner" name="owner" className={input} defaultValue={t?.owner || me}>
          {members}
        </select>
        <input
          aria-label="Follow-up due"
          className={input}
          type="date"
          name="due"
          required
          defaultValue={t?.due || v.asOf}
        />
        <button className={btn}>{t ? "Update assignment" : "Track task"}</button>
      </form>
    );
  }
  return (
    <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm [overflow-wrap:anywhere]">
      <div className={row + " justify-between"}>
        <p>
          {v.asOf} · {v.opportunities.length} opportunities · {open.length} active tasks ·{" "}
          {open.filter((x) => x.stage === "Pending").length} awaiting approval
        </p>
        <button onClick={() => run(reload)} className={btn}>
          Reload
        </button>
      </div>
      <div className="viewRail">
        {[
          "Opportunities",
          "Copilot",
          "Forecasts",
          "Tasks",
          "Workflows",
          "Documents",
          "Activity",
        ].map((x) => (
          <button
            key={x}
            aria-pressed={tab === x}
            className={tab === x ? primary : btn}
            onClick={() => {
              show(x);
              notify("");
              fail("");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {(busy || message) && <p role="status">{busy ? "Working…" : message}</p>}
      {tab === "Opportunities" && (
        <>
          <p>Urgent deadlines first, then largest exposure. Amounts may overlap across signals.</p>
          {!v.opportunities.length && (
            <div className={card}>
              No flagged opportunities.{" "}
              <Link href="/imports" className="underline">
                Check imported data
              </Link>
            </div>
          )}
          {v.opportunities.map((s) => (
            <section className={card} key={s.key}>
              <SignalCard s={s} />
              {open.some((x) => x.signal.key === s.key) ? (
                <button className={btn} onClick={() => show("Tasks")}>
                  View tracked tasks
                </button>
              ) : (
                assign(s)
              )}
            </section>
          ))}
        </>
      )}
      {tab === "Copilot" && (
        <section className={card}>
          <h2 className="text-lg font-semibold">Ask about your records</h2>
          <p>
            Choose a month for deductions and profitability. Other answers use current balances and
            inventory.
          </p>
          <form
            className={row}
            onSubmit={(e) => {
              e.preventDefault();
              query(q);
            }}
          >
            <input
              type="month"
              aria-label="Reporting month"
              className={input}
              value={month || v.month}
              max={v.month}
              onChange={(e) => {
                period(e.target.value);
                result(undefined);
              }}
            />
            <input
              required
              maxLength={250}
              className={input + " flex-1 basis-60"}
              aria-label="Question"
              value={q}
              onChange={(e) => {
                ask(e.target.value);
                result(undefined);
              }}
            />
            <button className={primary}>Ask</button>
          </form>
          {answer && (
            <article className="space-y-3 rounded-xl bg-emerald-50 p-4">
              <h3 className="text-base font-semibold">{answer.summary}</h3>
              <p>{answer.formula}</p>
              <Details data={answer.records} />
              <Link className="underline" href={answer.route}>
                Open source
              </Link>
            </article>
          )}
          <div className={row}>
            {questions.map((x) => (
              <button key={x} className={btn} onClick={() => query(x)}>
                {x}
              </button>
            ))}
          </div>
        </section>
      )}
      {tab === "Forecasts" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Forecast
            title="Recovery likelihood"
            help="Share with verified recovery within 90 days among at least five mature cases of the same category and marketplace."
            rows={v.claims.map((x) => [
              x.platform +
                " · " +
                x.po +
                " · " +
                money(x.amount) +
                " · " +
                (x.probability == null ? "Insufficient history" : x.probability + "%") +
                " (" +
                x.wins +
                "/" +
                x.peers.length +
                ")",
              x,
            ])}
          />
          <Forecast
            title="Cash receipts"
            help="Invoice due date plus median delay across three or more fully cash-settled invoices on this marketplace."
            rows={v.cash.map((x) => [
              x.platform +
                " · " +
                x.invoice +
                " · " +
                money(x.amount) +
                " · " +
                x.expected +
                (x.late ? " past forecast" : "") +
                " · " +
                (x.delay == null ? "Due date only" : x.delay + " days vs due date"),
              x,
            ])}
          />
          <Forecast
            title="Demand and stockout"
            help="Available units divided by adjusted 28-day demand per day. Suggestions include lead time and safety stock."
            rows={v.demand.map((x) => [
              x.sku +
                " · " +
                (x.rate ?? "Unknown") +
                "/day · stockout " +
                (x.stockout || "unknown") +
                " · reorder " +
                (x.suggested ?? "unknown"),
              x,
            ])}
          />
          <Forecast
            title="Expiry risk"
            help="Unsold units at expiry using earliest expiry first, valued at cost when available."
            rows={v.expiry.map((x) => [
              x.sku +
                " · " +
                x.batch +
                " · " +
                x.expiry +
                " · " +
                x.atRisk +
                " units · " +
                money(x.loss),
              x,
            ])}
          />
          <Forecast
            title="Deduction review"
            help="Compared with at least five similar records from the prior 90 days. Review unusually large deductions with Copilot."
            rows={v.deductions.map((x) => [
              x.po +
                " · " +
                x.category +
                " · " +
                money(x.amount) +
                " · " +
                (x.abnormal
                  ? "Flagged"
                  : x.threshold == null
                    ? "Insufficient history"
                    : "Within threshold"),
              x,
            ])}
          />
          <Forecast
            title="Contribution trend"
            help={
              "Change since " +
              v.margin.previousMonth +
              ". Review cost and revenue changes in Copilot."
            }
            rows={[
              [
                v.margin.drop == null ? "Two complete months required" : money(-v.margin.drop),
                v.margin,
              ],
            ]}
          />
        </div>
      )}

      {tab === "Tasks" && (
        <>
          {!v.tasks.length && <p>Track an opportunity or run a workflow to create a task.</p>}
          {[...v.tasks].reverse().map((t) => (
            <section className={card} key={t.id + "-" + t.stage + "-" + t.owner + t.due}>
              <div className={row}>
                <b className="rounded bg-slate-100 p-2">
                  {t.stage} · {t.action}
                </b>
                {owner(t.owner)} · Follow up {t.due}{" "}
                {t.due < v.asOf && open.includes(t) && " · Overdue"}
              </div>
              <SignalCard s={t.signal} />
              {t.message && (
                <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3">
                  To {t.recipient}
                  {"\n"}
                  {t.message}
                </p>
              )}
              {t.receipt && <p>Reference {t.receipt}</p>}
              {t.note && <p>{t.note}</p>}
              {t.actual != null && (
                <p>
                  {t.signal.caseId ? "Change in verified recovery" : "Reported outcome"} ·{" "}
                  {money(t.actual)}
                </p>
              )}
              {t.stage === "Open" && t.action === "task" && assign(t.signal, t)}
              {["Pending", "Open"].includes(t.stage) && (
                <form
                  className={row}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      note = f.get("note"),
                      actual = f.get("actual");
                    change(
                      t.stage === "Open"
                        ? { kind: "finish", id: t.id, note, actual: actual || undefined }
                        : {
                            kind: "decide",
                            approve:
                              (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
                              "approve",
                            id: t.id,
                            note,
                          },
                    );
                  }}
                >
                  <input
                    name="note"
                    required
                    maxLength={250}
                    className={input}
                    placeholder="Decision or outcome note"
                  />
                  {t.stage === "Pending" ? (
                    <>
                      <button value="reject" className={btn}>
                        Reject
                      </button>
                      {me === t.maker ? (
                        <p>Another finance reviewer must approve.</p>
                      ) : (
                        <button value="approve" className={primary}>
                          {t.action === "claim" ? "Approve and create draft" : "Approve and send"}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {!t.signal.caseId && (
                        <input
                          className={input}
                          type="number"
                          min="0"
                          step="0.01"
                          name="actual"
                          placeholder="Outcome ₹ (optional)"
                        />
                      )}
                      <button className={primary}>Complete task</button>
                    </>
                  )}
                </form>
              )}
            </section>
          ))}
        </>
      )}
      {tab === "Workflows" && (
        <>
          <form
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              see(undefined);
              void run(async () => see(await post<Proposal[]>("/preview", rule)));
            }}
          >
            <div className={row}>
              <input
                className={input}
                required
                placeholder="Rule name"
                value={rule.name}
                onChange={(e) => update({ name: e.target.value })}
              />
              <label>
                Schedule{" "}
                <select
                  className={input}
                  value={rule.schedule}
                  onChange={(e) => update({ schedule: e.target.value })}
                >
                  {["manual", "hourly", "daily"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>{" "}
                IST
              </label>
            </div>
            <div className="grid gap-3 lg:grid-cols-3">
              <section className="grid content-start gap-3 rounded-xl bg-slate-50 p-3">
                <strong>1 · When</strong>
                <select
                  aria-label="Trigger"
                  className={input}
                  value={rule.trigger}
                  onChange={(e) =>
                    update({
                      trigger: e.target.value,
                      complete: false,
                      action: "task",
                      platform: "Any",
                      within: 0,
                    })
                  }
                >
                  {Object.entries({
                    claim: "Open discrepancy",
                    deduction: "Abnormal deduction",
                    invoice: "Invoice due or late",
                    stock: "Stock risk",
                    expiry: "Expiry risk",
                    margin: "Margin alert",
                  }).map(([k, x]) => (
                    <option value={k} key={k}>
                      {x}
                    </option>
                  ))}
                </select>
                <label>
                  Marketplace{" "}
                  <select
                    disabled={["stock", "expiry", "margin"].includes(rule.trigger)}
                    className={input}
                    value={rule.platform}
                    onChange={(e) => update({ platform: e.target.value })}
                  >
                    {["Any", ...markets].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </section>
              <section className="grid content-start gap-3 rounded-xl bg-slate-50 p-3">
                <strong>2 · If</strong>
                <label>
                  Exposure above ₹{" "}
                  <input
                    className={input + " w-28"}
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    value={rule.above}
                    onChange={(e) => update({ above: e.target.value })}
                  />
                </label>
                <label>
                  Due within days{" "}
                  <input
                    disabled={["margin", "deduction"].includes(rule.trigger)}
                    type="number"
                    min="0"
                    max="365"
                    className={input + " w-20"}
                    value={rule.within}
                    onChange={(e) => update({ within: +e.target.value })}
                  />
                </label>
                <p className="text-xs">Zero disables each filter.</p>
                {rule.trigger === "claim" && (
                  <label>
                    <input
                      type="checkbox"
                      checked={rule.complete}
                      onChange={(e) => update({ complete: e.target.checked })}
                    />{" "}
                    All required evidence present
                  </label>
                )}
              </section>
              <section className="grid content-start gap-3 rounded-xl bg-emerald-50 p-3">
                <strong>3 · Then</strong>
                <select
                  className={input}
                  aria-label="Action"
                  value={rule.action}
                  onChange={(e) => update({ action: e.target.value })}
                >
                  <option value="task">Assign task</option>
                  {rule.trigger === "claim" && <option value="claim">Request claim draft</option>}
                  <option value="email">Email assignee</option>
                  <option value="whatsapp">WhatsApp workspace</option>
                </select>
                <select
                  aria-label="Assign to"
                  className={input}
                  value={rule.owner}
                  onChange={(e) => update({ owner: e.target.value })}
                >
                  {members}
                </select>
                <label>
                  Follow up in days{" "}
                  <input
                    className={input + " w-20"}
                    min="0"
                    max="90"
                    type="number"
                    value={rule.days}
                    onChange={(e) => update({ days: +e.target.value })}
                  />
                </label>
              </section>
            </div>
            <p>Messages and claim drafts wait for a second reviewer. Submission stays in Claims.</p>
            <div className={row}>
              <button className={btn}>Preview</button>
              {preview && (
                <>
                  <span>{preview.length} current matches</span>
                  <button
                    className={primary}
                    type="button"
                    onClick={() => change({ kind: "save", rule })}
                  >
                    Save workflow
                  </button>
                </>
              )}
            </div>
            {preview?.map((p) => (
              <div className={card} key={p.signal.key}>
                <SignalCard s={p.signal} />
                {p.recipient && (
                  <p className="whitespace-pre-line">
                    {p.recipient}
                    {"\n"}
                    {p.message}
                  </p>
                )}
              </div>
            ))}
          </form>
          {v.rules.map(({ id, rule: r }) => (
            <section className={card} key={id}>
              <strong>{r.name}</strong>
              <p>
                {r.schedule} · {r.trigger} → {r.action} · {owner(r.owner)}
              </p>
              <Details data={r} label="Conditions" />
              <div className={row}>
                <button className={btn} onClick={() => change({ kind: "run", id })}>
                  Run now
                </button>
                <button className={btn} onClick={() => change({ kind: "disable", id })}>
                  Disable workflow
                </button>
              </div>
            </section>
          ))}
        </>
      )}
      {tab === "Documents" && (
        <>
          <form
            className={card}
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form),
                file = f.get("file") as File;
              void run(async () => {
                if (file.size > 1300000) throw Error("Choose a file up to 1.3 MB");
                const data = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result).split(",")[1]);
                  reader.onerror = () => reject(new Error("File read failed"));
                  reader.readAsDataURL(file);
                });
                await post("/documents", {
                  base64: data,
                  file: file.name,
                  ocr: f.has("ocr"),
                  platform: f.get("platform"),
                });
                form.reset();
                await reload();
                notify("Ready for review");
              });
            }}
          >
            <h2 className="font-semibold">Extract and review</h2>
            <p>
              CSV up to 200 rows, text, PDF, PNG or JPEG · 1.3 MB maximum. Extracted text stays in
              the review journal. Approval does not post financial data.
            </p>
            <div className={row}>
              <select name="platform" className={input}>
                {markets.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <input
                required
                type="file"
                name="file"
                accept=".txt,.csv,.pdf,.png,.jpg,.jpeg"
                className={input}
              />
            </div>
            <label className="block">
              <input name="ocr" type="checkbox" /> Allow the configured OCR provider to process this
              file if text is unavailable
            </label>
            <button className={primary}>Analyze document</button>
          </form>
          {[...v.events].reverse().map((e) => {
            const a = e.payload.analysis;
            if (!a) return null;
            const review = v.events.find(
              (x) => x.payload.target === e.id && x.payload.kind === "review",
            )?.payload;
            return (
              <section key={e.id} className={card}>
                <strong>
                  {a.file} · {a.kind}
                </strong>
                <p>
                  {a.platform} · {a.source} · {e.actor}
                </p>
                {a.issues.length > 0 && <p className="text-amber-800">{a.issues.join(" · ")}</p>}
                <details>
                  <summary className="cursor-pointer">Original text</summary>
                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap">{a.text}</pre>
                </details>
                <Details
                  data={{
                    mapping: a.mapping,
                    lines: a.lines,
                    agreement: a.agreement,
                    hash: a.hash,
                  }}
                  label="Extracted fields and SKU matches"
                />
                {review ? (
                  <>
                    <p>
                      {review.approved ? "Approved" : "Rejected"} · {review.note}
                    </p>
                    <Details data={review.corrections} label="Reviewer changes" />
                    {review.approved && (
                      <div className={row}>
                        <a
                          className={btn}
                          download="reviewed.json"
                          href={
                            "data:application/json;charset=utf-8," +
                            encodeURIComponent(
                              JSON.stringify(
                                {
                                  source: a.hash,
                                  platform: a.platform,
                                  kind: review.corrections?.kind || a.kind,
                                  mapping: a.mapping,
                                  lines: a.lines.map((l, i) =>
                                    Object.fromEntries(
                                      Object.entries(l).map(([k, x]) => [
                                        k,
                                        review.corrections?.["lines." + i + "." + k] ?? x,
                                      ]),
                                    ),
                                  ),
                                  agreement: a.agreement,
                                  corrections: review.corrections,
                                },
                                null,
                                2,
                              ),
                            )
                          }
                        >
                          Download review
                        </a>
                        <Link className="underline" href="/imports">
                          Imports
                        </Link>
                      </div>
                    )}
                  </>
                ) : (
                  <form
                    className="space-y-3"
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const f = new FormData(ev.currentTarget),
                        corrections: Record<string, string> = {};
                      for (const el of ev.currentTarget.querySelectorAll<HTMLInputElement>(
                        "input[data-field]",
                      ))
                        if (el.value !== el.defaultValue) corrections[el.name] = el.value;
                      change({
                        kind: "review",
                        id: e.id,
                        approved:
                          (ev.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
                          "approve",
                        note: f.get("note"),
                        corrections,
                      });
                    }}
                  >
                    <details>
                      <summary className="cursor-pointer">Correct extracted fields</summary>
                      <div className="max-h-96 space-y-2 overflow-auto p-2">
                        <label>
                          Document type{" "}
                          <input data-field name="kind" className={input} defaultValue={a.kind} />
                        </label>
                        {a.lines.map((l, i) => (
                          <div className={row} key={i}>
                            Line {i + 1}
                            {Object.entries(l).map(([k, x]) => (
                              <label key={k} className="grid text-xs">
                                {k}
                                <input
                                  data-field
                                  name={"lines." + i + "." + k}
                                  className={input}
                                  defaultValue={x}
                                />
                              </label>
                            ))}
                          </div>
                        ))}
                      </div>
                    </details>
                    <div className={row}>
                      <input
                        name="note"
                        required
                        maxLength={250}
                        placeholder="Review note"
                        className={input}
                      />
                      <button className={btn} value="reject">
                        Reject
                      </button>
                      {me !== e.authorId ? (
                        <button value="approve" className={primary}>
                          Approve extraction
                        </button>
                      ) : (
                        <p>Awaiting independent review</p>
                      )}
                    </div>
                  </form>
                )}
              </section>
            );
          })}
        </>
      )}
      {tab === "Activity" && (
        <section className={card}>
          {!v.events.length && <p>No recorded actions yet.</p>}
          {[...v.events].reverse().map((e) => (
            <div key={e.id} className="border-b border-slate-100 py-2">
              <b>
                {e.payload.kind} {e.payload.task?.stage}{" "}
                {e.payload.count != null && " · " + e.payload.count + " created"}
              </b>{" "}
              · {date(e.createdAt)} · {e.actor}
              {e.payload.error && <p className="text-red-800">{e.payload.error}</p>}
              <Details data={{ id: e.id, ...e.payload }} label="Event details" />
            </div>
          ))}
        </section>
      )}
    </fieldset>
  );
}
