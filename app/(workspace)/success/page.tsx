"use client";
import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type Offer = { id: string; plan: string; cycle: string; total: number; contract?: string };
type Data = {
  cohort: { brands: number; firms: number; converted: number; eligible: number; retained: number };
  owner: boolean;
  revision: number;
  month: string;
  health: number;
  progress: number;
  firstValueMinutes: number | null;
  setup?: { segment: string; pilot: boolean; channels: string[]; history: boolean };
  adoption: Record<string, number>;
  steps: { label: string; done: boolean; href: string }[];
  late: number;
  open: number;
  hours: number;
  report: {
    workspace: string;
    month: string;
    leakage: number;
    recovered: number;
    fees: number;
    saved: number;
    paidMonths: number;
    renewed: boolean;
    paidUntil?: string;
    credits: {
      entry: string;
      platform: string;
      po: string;
      amount: number;
      fee: number;
      bps?: number;
      reference?: string;
    }[];
  };
  members: { userId: string; name: string; role: string }[];
  active: boolean;
  terms?: { specialist: string; bps: number; reference: string };
  cases: {
    id: string;
    stage: string;
    platform: string;
    po: string;
    amount: number;
    assigned: boolean;
  }[];
  feedback: { id: string; payload: { rating: number; note: string } }[];
  escalations: { id: string; payload: { claim: string; reference: string; note: string } }[];
  runs: { id: string; at: string; logged: boolean }[];
  testimonial?: string;
  plans: Offer[];
  recurring?: {
    id: string;
    status: string;
    pending?: string;
    cancelScheduled?: boolean;
    offer: Offer;
    next?: Offer;
  };
};
const tabs = ["Setup", "Value report", "Managed recovery", "Support", "Subscription"];
const box = "card-corp min-w-0 rounded-2xl p-5 space-y-4",
  field = "min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2",
  button = "rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white disabled:opacity-50",
  link = "font-semibold text-emerald-800 underline underline-offset-4";
const inr = (p: number) =>
  (p / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const now = new Date(Date.now() + 19800000).toISOString().slice(0, 7);
const guide = [
  [
    "Choose a marketplace",
    "Choose each marketplace below. For migration, collect old exports in the same format as your current reports.",
    "#setup",
  ],
  [
    "Map products",
    "In SKUs, add your internal SKU identifiers. Keep one identifier per product across every marketplace.",
    "/skus",
  ],
  [
    "Connect a source",
    "In Imports → Data Centre, authorize an inbox or configure a source. For manual migration, select the marketplace and document type, preview the file and confirm mappings. Start with older periods.",
    "/imports",
  ],
  [
    "Match reports",
    "Import the PO, GRN and payout reports for the same period. Check rejected rows before running Run 3-Way Match in Reconciliation.",
    "/reconciliation",
  ],
  [
    "Verify a result",
    "Inspect a discrepancy and its source documents. Prepare a claim in Claims, obtain independent approval and match the eventual bank credit.",
    "/claims",
  ],
];
function download(data: object, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
export default function Page() {
  const { me } = useWorkspace();
  return (
    <WorkspacePageFrame
      title="Customer success"
      subtitle="Connect your first reports, track recoveries and manage your subscription."
    >
      {me && <Desk key={me.activeOrganization.id} />}
    </WorkspacePageFrame>
  );
}
function Desk() {
  const [month, pick] = useState(now),
    [tab, show] = useState(tabs[0]),
    [step, go] = useState(0),
    [d, set] = useState<Data>(),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [busy, work] = useState(false),
    [tick, refresh] = useState(0),
    [url, authorize] = useState("");
  useEffect(() => {
    let live = true;
    set(undefined);
    fail("");
    apiFetch<Data>("/api/success?month=" + month)
      .then((x) => {
        if (live) set(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [tick, month]);
  async function act(command: object, path = "/api/success") {
    if (!d || busy) return;
    work(true);
    fail("");
    tell("");
    authorize("");
    try {
      const result = await apiFetch<{ url?: string }>(path, {
        method: "POST",
        body: JSON.stringify(path === "/api/success" ? { revision: d.revision, command } : command),
      });
      if (result.url) authorize(result.url);
      tell(
        result.url
          ? "Authorize the mandate on Razorpay. Access changes only after a confirmed charge."
          : path === "/api/enterprise"
            ? "Internal ticket created. Review it in Control room."
            : "Saved. Review the updated status below.",
      );
      refresh((x) => x + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      work(false);
    }
  }
  function submit(kind: string, path?: string) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const cmd: Record<string, unknown> = { kind, ...Object.fromEntries(data) };
      for (const k of ["rating", "before", "after", "bps"])
        if (data.has(k)) cmd[k] = Number(data.get(k));
      for (const k of ["pilot", "history", "consent", "confirm"])
        if (data.has(k) || kind === "setup") cmd[k] = data.has(k);
      if (kind === "setup") cmd.channels = data.getAll("channels");
      void act(cmd, path);
    };
  }
  const state = d?.recurring,
    active = state && !["cancelled", "completed", "expired", "declined"].includes(state.status);
  return (
    <div className="space-y-4 text-sm text-slate-800">
      <nav className="viewRail" aria-label="Customer success sections">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            className={tab === t ? button : field}
            onClick={() => {
              show(t);
              tell("");
              fail("");
            }}
          >
            {t}
          </button>
        ))}
        <button className={field} onClick={() => refresh((x) => x + 1)}>
          Refresh
        </button>
      </nav>
      {error && (
        <p role="alert" className="text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-emerald-900">
          {notice}
        </p>
      )}
      {url && (
        <a className={link} href={url} target="_blank" rel="noopener noreferrer">
          Open Razorpay authorization ↗
        </a>
      )}
      {!d && !error && <p>Loading workspace…</p>}
      {d && (
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Setup complete" value={d.progress + "%"} />
            <Metric
              label="First match from signup"
              value={d.firstValueMinutes === null ? "Awaiting run" : d.firstValueMinutes + " min"}
            />
            <Metric label="Adoption score" value={d.health + " / 100"} />
            <Metric label="Open tickets past target" value={d.late + " / " + d.open} />
          </div>
          {tab === "Setup" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className={box}>
                <h2 className="text-lg font-bold">Your setup checklist</h2>
                <progress className="w-full accent-emerald-700" max={100} value={d.progress} />
                {d.steps.map((x) => (
                  <Link
                    key={x.label}
                    href={x.href}
                    className="flex justify-between gap-2 border-b border-slate-100 pb-3"
                  >
                    <span>
                      {x.done ? "✓ " : "○ "}
                      {x.label}
                    </span>
                    <span className="text-emerald-800">{x.done ? "Review" : "Open"} →</span>
                  </Link>
                ))}
                <p className="text-xs">
                  Completed imports count only when they contain rows. For migration, verify
                  historical date coverage separately.
                </p>
              </section>
              <form id="setup" className={box} onSubmit={submit("setup")}>
                <h2 className="text-lg font-bold">Marketplace setup</h2>
                <fieldset disabled={!d.owner} className="space-y-4">
                  <select
                    aria-label="Business type"
                    className={field}
                    name="segment"
                    defaultValue={d.setup?.segment}
                  >
                    <option>Brand</option>
                    <option>Accounting firm</option>
                  </select>
                  <div className="flex flex-wrap gap-4">
                    {["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((x) => (
                      <label key={x}>
                        <input
                          type="checkbox"
                          name="channels"
                          value={x}
                          defaultChecked={d.setup?.channels.includes(x)}
                        />{" "}
                        {x}
                      </label>
                    ))}
                  </div>
                  <label className="block">
                    <input name="history" type="checkbox" defaultChecked={d.setup?.history} />{" "}
                    Include historical migration
                  </label>
                  <label className="block">
                    <input type="checkbox" name="pilot" defaultChecked={d.setup?.pilot} /> Track
                    this workspace as a pilot
                  </label>
                  <button className={button}>Save setup</button>
                </fieldset>
              </form>
              <section className={box + " lg:col-span-2"}>
                <p className="text-xs font-semibold text-emerald-800">
                  WALKTHROUGH · {step + 1} / 5
                </p>
                <h2 className="text-lg font-bold">{guide[step][0]}</h2>
                <p>{guide[step][1]}</p>
                <div className="flex flex-wrap gap-3">
                  <button className={field} disabled={!step} onClick={() => go(step - 1)}>
                    Back
                  </button>
                  <Link className={button} href={guide[step][2]}>
                    Open step →
                  </Link>
                  <button
                    className={field}
                    onClick={() => (step === 4 ? show("Value report") : go(step + 1))}
                  >
                    {step === 4 ? "See value report" : "Next"}
                  </button>
                </div>
              </section>
            </div>
          )}
          {tab === "Value report" && (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  aria-label="Report month"
                  type="month"
                  value={month}
                  max={now}
                  className={field}
                  onChange={(e) => {
                    if (e.target.value) pick(e.target.value);
                  }}
                />
                <button className={field} onClick={() => download(d.report, "outcomes-" + month)}>
                  Download report · paise
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="New discrepancies · gross" value={inr(d.report.leakage)} />
                <Metric label="Verified bank credits" value={inr(d.report.recovered)} />
                <Metric label="Estimated service fee" value={inr(d.report.fees)} />
                <Metric label="Reported minutes saved" value={d.report.saved} />
              </div>
              <section className={box}>
                <h2 className="font-bold">Monthly outcomes · IST</h2>
                <p>
                  Gross discrepancies use opening amounts for active cases created this month. Bank
                  credits use the verification date and exclude reversals. Figures can change after
                  corrections.
                </p>
                {d.report.credits.map((x) => (
                  <p key={x.entry}>
                    {x.platform} · {x.po} · {inr(x.amount)} ·{" "}
                    {x.reference
                      ? x.reference + " · " + x.bps + " bps · " + inr(x.fee)
                      : "No managed fee"}
                  </p>
                ))}
                {d.runs
                  .filter((x) => !x.logged)
                  .map((x) => (
                    <form
                      key={x.id}
                      onSubmit={submit("timing")}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input name="run" type="hidden" value={x.id} />
                      {x.at.slice(0, 10)}
                      <input
                        className={field}
                        required
                        name="before"
                        min={1}
                        type="number"
                        placeholder="Manual minutes"
                      />
                      <input
                        className={field}
                        required
                        name="after"
                        min={0}
                        type="number"
                        placeholder="Actual minutes"
                      />
                      <button disabled={!d.owner} className={button}>
                        Log comparison
                      </button>
                    </form>
                  ))}
                <p>
                  {d.runs.length} eligible runs · {d.report.paidMonths} months with paid invoices
                  across all time ·{" "}
                  {d.report.renewed ? "Repeat billing recorded" : "No repeat billing recorded"}
                </p>
              </section>
              {d.owner && (
                <section className={box}>
                  <h2 className="font-bold">Pilot cohort · workspaces you own</h2>
                  <p>
                    {d.cohort.brands} brand workspaces (goal 5–10) · {d.cohort.firms} accounting
                    workspaces (goal 2–3) · {d.cohort.converted} with a live capture
                  </p>
                  <p>
                    {d.cohort.eligible
                      ? d.cohort.retained +
                        " of " +
                        d.cohort.eligible +
                        " eligible workspaces paid again after their initial term"
                      : "No eligible renewals yet"}
                    . Counts include enrolled workspaces only, not unique businesses. Test and
                    unverified payments are excluded.
                  </p>
                </section>
              )}
              <section className={box}>
                <h2 className="font-bold">Feature adoption · all time</h2>
                <p>
                  {Object.entries(d.adoption)
                    .map(([k, v]) => k + " " + v)
                    .join(" · ")}
                </p>
                <p>
                  40 points for setup, 30 for a match within 30 days, 4 per feature used and 10 for
                  no overdue tickets.
                </p>
              </section>
              {d.owner && d.testimonial && (
                <section className={box}>
                  <h2 className="font-bold">Private case study draft</h2>
                  <p>
                    {d.report.workspace} · {month} · {inr(d.report.recovered)} in verified credits ·{" "}
                    {d.report.saved} minutes saved (self-reported)
                  </p>
                  <p>“{d.testimonial}”</p>
                  <button
                    className={field}
                    disabled={!d.report.credits.length}
                    onClick={() =>
                      download(
                        {
                          draft: true,
                          permission:
                            "Quotation only. Obtain permission for the figures before publication.",
                          workspace: d.report.workspace,
                          month,
                          quote: d.testimonial,
                          verifiedCreditsPaisa: d.report.recovered,
                          reportedMinutesSaved: d.report.saved,
                          evidence: d.report.credits.map((x) => x.entry),
                        },
                        "private-case-study-" + month,
                      )
                    }
                  >
                    Export private draft
                  </button>
                </section>
              )}
              {d.owner && (
                <form key={d.testimonial ?? "new"} onSubmit={submit("testimonial")} className={box}>
                  <h2 className="font-bold">Case study permission</h2>
                  <textarea
                    className={field + " w-full"}
                    name="quote"
                    required
                    maxLength={240}
                    defaultValue={d.testimonial ?? ""}
                    placeholder="Approved quotation"
                  />
                  <label className="block">
                    <input name="consent" type="checkbox" required /> Allow this quote to be used
                    with my workspace name. Financial details require a separate review.
                  </label>
                  <button className={button}>Record permission</button>
                  {d.testimonial && (
                    <>
                      {" "}
                      <button
                        className={field}
                        type="button"
                        onClick={() =>
                          download(
                            { workspace: d.report.workspace, quote: d.testimonial },
                            "approved-quote",
                          )
                        }
                      >
                        Download approved quote
                      </button>{" "}
                      <button
                        className={field}
                        type="button"
                        onClick={() => act({ kind: "withdraw" })}
                      >
                        Withdraw permission
                      </button>
                    </>
                  )}
                </form>
              )}
            </>
          )}

          {tab === "Managed recovery" && (
            <>
              <section className={box}>
                <h2 className="text-lg font-bold">Recovery team</h2>
                <p>
                  {d.terms
                    ? (d.active ? "Authorized" : "Membership review required") +
                      " · " +
                      (d.members.find((m) => m.userId === d.terms?.specialist)?.name ??
                        "Unavailable") +
                      " · " +
                      d.terms.reference +
                      " · " +
                      d.terms.bps +
                      " bps"
                    : "No specialist authorized"}
                </p>
                <p>
                  Choose an existing CA member. Assignment records responsibility only. Claims still
                  requires independent packet approval. Changing or withdrawing service
                  authorization clears assignments. Manage workspace access separately in Settings.
                </p>
                <p>
                  Estimated fee per verified credit = credit × agreed basis points ÷ 10,000, rounded
                  to the nearest paisa. Only assignments in effect at posting count. No automatic
                  debits.
                </p>
                {d.owner && (
                  <>
                    {d.terms ? (
                      <button className={field} onClick={() => act({ kind: "revoke" })}>
                        Revoke service authorization
                      </button>
                    ) : (
                      <form
                        className="flex flex-wrap items-center gap-3"
                        onSubmit={submit("authorize")}
                      >
                        <select
                          className={field}
                          aria-label="Recovery specialist"
                          required
                          name="specialist"
                        >
                          <option value="">Select CA member</option>
                          {d.members
                            .filter((m) => m.role === "ca")
                            .map((m) => (
                              <option value={m.userId} key={m.userId}>
                                {m.name}
                              </option>
                            ))}
                        </select>
                        <input
                          className={field}
                          name="reference"
                          required
                          placeholder="Agreement reference"
                        />
                        <input
                          className={field}
                          name="bps"
                          type="number"
                          min={0}
                          max={10000}
                          placeholder="Basis points"
                          required
                        />
                        <label>
                          <input type="checkbox" name="consent" required /> I authorize these terms
                          for assigned cases.
                        </label>
                        <button className={button}>Authorize</button>
                        <Link href="/settings" className={link}>
                          Invite a CA
                        </Link>
                      </form>
                    )}
                  </>
                )}
              </section>
              <section className={box}>
                <h2 className="font-bold">Open cases · {d.cases.length}</h2>
                {d.cases.map((x) => (
                  <div key={x.id} className="border-t border-slate-200 pt-3">
                    <p>
                      {x.platform} · {x.po} · {inr(x.amount)} · {x.stage}
                    </p>
                    {x.assigned ? (
                      <form className="mt-2 flex flex-wrap gap-2" onSubmit={submit("escalate")}>
                        <input name="claim" type="hidden" value={x.id} />
                        <input
                          className={field}
                          required
                          name="reference"
                          placeholder="Marketplace ticket"
                        />
                        <input
                          className={field}
                          required
                          name="note"
                          placeholder="Follow-up or response"
                        />
                        <button className={field} disabled={!d.active}>
                          Log escalation
                        </button>
                      </form>
                    ) : (
                      d.owner &&
                      d.active && (
                        <button
                          className={field}
                          onClick={() => act({ kind: "assign", claim: x.id })}
                        >
                          Assign to specialist
                        </button>
                      )
                    )}
                  </div>
                ))}
                <Link href="/claims" className={link}>
                  Open Claims for evidence and delivery →
                </Link>
                {d.escalations.map((x) => (
                  <p key={x.id}>
                    {x.payload.reference} · {x.payload.claim} · {x.payload.note}
                  </p>
                ))}
              </section>
            </>
          )}
          {tab === "Support" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className={box}>
                <h2 className="font-bold">Knowledge base</h2>
                {guide.map(([title, body, href]) => (
                  <details key={title}>
                    <summary className="cursor-pointer font-semibold">{title}</summary>
                    <p className="py-2">{body}</p>
                    <Link href={href === "#setup" ? "/success" : href} className={link}>
                      Open workspace
                    </Link>
                  </details>
                ))}
                <details>
                  <summary>How do I handle a failed payment?</summary>
                  <p>
                    Check Subscription for pending charges. Verify mandate status with the provider
                    before repeating a payment. Only captured charges extend access.
                  </p>
                </details>
                <details>
                  <summary>Why is a credit missing?</summary>
                  <p>
                    Verify the bank entry in Claims. Reversed credits and manual estimates do not
                    count. Check the IST month of verification.
                  </p>
                </details>
              </section>
              <form onSubmit={submit("create", "/api/enterprise")} className={box}>
                <h2 className="font-bold">Internal support desk</h2>
                <p>
                  {d.open} open · {d.late} past the {d.hours} hour resolution target
                </p>
                <input
                  required
                  name="subject"
                  className={field + " w-full"}
                  placeholder="Subject"
                />
                <textarea
                  className={field + " w-full"}
                  required
                  name="details"
                  placeholder="Describe the issue without sharing passwords"
                />
                <button className={button}>Create internal ticket</button>{" "}
                <Link href="/enterprise" className={link}>
                  Track tickets
                </Link>
              </form>
              <form className={box} onSubmit={submit("feedback")}>
                <h2 className="font-bold">Workspace feedback</h2>
                <select name="rating" aria-label="Rating" className={field}>
                  {[5, 4, 3, 2, 1].map((x) => (
                    <option key={x} value={x}>
                      {x} / 5
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  maxLength={240}
                  className={field + " w-full"}
                  name="note"
                  placeholder="What would help your team?"
                />
                <button className={button}>Record feedback</button>
                {d.feedback.map((f) => (
                  <p key={f.id}>
                    {f.payload.rating}/5 · {f.payload.note}
                  </p>
                ))}
              </form>
              <section className={box}>
                <h2 className="font-bold">Video guides · silent with on-screen instructions</h2>
                {["imports", "claims"].map((k) => (
                  <details key={k}>
                    <summary className="cursor-pointer">
                      How to {k === "imports" ? "import reports" : "verify a recovery"}
                    </summary>
                    <video
                      preload="none"
                      controls
                      className="mt-2 w-full rounded-xl"
                      src={"/guides/" + k + ".webm"}
                    />
                  </details>
                ))}
              </section>
            </div>
          )}
          {tab === "Subscription" && (
            <section className={box}>
              <h2 className="text-lg font-bold">Recurring billing</h2>
              <p>
                Paid through {d.report.paidUntil?.slice(0, 10) ?? "—"} ·{" "}
                {state?.pending
                  ? "Awaiting provider reconciliation"
                  : (state?.status ?? "No mandate")}
              </p>
              {state && (
                <p>
                  {state.offer.plan} · {state.offer.cycle} · {state.id}{" "}
                  {state.next && " → " + state.next.plan + " next cycle"}{" "}
                  {state.cancelScheduled && " · cancellation requested"}
                </p>
              )}
              {state && ["pending", "halted"].includes(state.status) && (
                <p role="alert">
                  Payment needs attention. Check your mandate with Razorpay. Access extends after a
                  confirmed charge.
                </p>
              )}
              {!d.owner ? (
                <p>Only the owner can manage a mandate.</p>
              ) : (
                <>
                  {state?.status === "created" && !url && (
                    <button
                      className={field}
                      onClick={() =>
                        act({ action: "resume", confirm: true }, "/api/billing/renewal")
                      }
                    >
                      Retrieve authorization link
                    </button>
                  )}
                  {!d.plans.length && <p>No recurring offers configured for this workspace.</p>}
                  {!state?.pending &&
                    !state?.cancelScheduled &&
                    !state?.next &&
                    d.plans
                      .filter((p) => !active || p.id !== state?.offer.id)
                      .map((p) => (
                        <form
                          className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4"
                          key={p.id}
                          onSubmit={submit("billing", "/api/billing/renewal")}
                        >
                          <input type="hidden" name="action" value={active ? "change" : "start"} />
                          <input type="hidden" name="planId" value={p.id} />
                          <strong>
                            {p.plan} · {inr(p.total * 100)} {p.cycle}
                          </strong>
                          {p.contract && <span>Contract {p.contract}</span>}
                          <label>
                            <input name="confirm" required type="checkbox" />{" "}
                            {active
                              ? "Request this plan from the next cycle"
                              : "Authorize recurring billing for up to " +
                                (p.cycle === "annual" ? 5 : 60) +
                                " cycles"}
                          </label>
                          <button className={button}>
                            {active ? "Schedule change" : "Continue to Razorpay"}
                          </button>
                        </form>
                      ))}
                  {active && !state.pending && !state.cancelScheduled && (
                    <form
                      className="space-x-3"
                      onSubmit={submit("billing", "/api/billing/renewal")}
                    >
                      <input type="hidden" name="action" value="cancel" />
                      <label>
                        <input required name="confirm" type="checkbox" /> Stop future charges and
                        keep paid access until expiry
                      </label>
                      <button className={field}>Cancel renewal</button>
                    </form>
                  )}
                </>
              )}
              <Link className={link} href="/settings?tab=billing">
                Usage, one-time checkout and invoices →
              </Link>
            </section>
          )}
        </fieldset>
      )}
    </div>
  );
}
