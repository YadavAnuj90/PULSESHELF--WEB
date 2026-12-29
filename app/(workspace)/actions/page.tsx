"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyState,
  MonthPicker,
  PlatformBadge,
  Select,
  SingleDatePicker,
  StatusPill,
} from "@/components/ui-v2";
import { apiFetch } from "@/lib/api";
import { formatPaise, formatPaiseDetailed } from "@/lib/money";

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

type TabId =
  | "Opportunities"
  | "Copilot"
  | "Forecasts"
  | "Tasks"
  | "Workflows"
  | "Documents"
  | "Activity";

const TABS: { id: TabId; label: string; icon: typeof AlertTriangle }[] = [
  { id: "Opportunities", label: "Opportunities", icon: AlertTriangle },
  { id: "Copilot", label: "Copilot", icon: Bot },
  { id: "Forecasts", label: "Forecasts", icon: TrendingUp },
  { id: "Tasks", label: "Tasks", icon: ClipboardList },
  { id: "Workflows", label: "Workflows", icon: GitBranch },
  { id: "Documents", label: "Documents", icon: FileSearch },
  { id: "Activity", label: "Activity", icon: Activity },
];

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

const formatMoney = (n?: number | null) =>
  n == null ? "Unpriced" : formatPaise(n, { decimals: 2 });

const formatDate = (s: string) =>
  s.length === 10
    ? s
    : new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";

const detectPlatform = (title: string): string | null => {
  const lower = title.toLowerCase();
  for (const m of markets) {
    if (lower.includes(m.toLowerCase())) return m;
  }
  return null;
};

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
    <details className="group">
      <summary
        className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium"
        style={{ color: "var(--ui-brand-text)" }}
      >
        <span>{label}</span>
      </summary>
      <pre
        className="ui-font-mono mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border p-3 text-[11.5px]"
        style={{
          backgroundColor: "var(--ui-surface-2)",
          borderColor: "var(--ui-rule)",
          color: "var(--ui-text-secondary)",
        }}
      >
        {JSON.stringify(data, null, 2)}
      </pre>
    </details>
  );
}

function SignalCard({ s }: { s: Signal }) {
  const plat = detectPlatform(s.title);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {plat && <PlatformBadge platform={plat} size="sm" />}
            {s.priority != null && (
              <StatusPill
                tone={s.priority >= 80 ? "coral" : s.priority >= 50 ? "amber" : "sky"}
                label={`P${s.priority}`}
                size="sm"
              />
            )}
            {s.due && (
              <span
                className="inline-flex items-center gap-1 text-[11.5px] font-medium"
                style={{ color: "var(--ui-text-muted)" }}
              >
                <CalendarClock size={12} />
                Due {formatDate(s.due)}
              </span>
            )}
          </div>
          <h3
            className="text-[14.5px] font-semibold leading-snug"
            style={{ color: "var(--ui-text-primary)" }}
          >
            {s.title}
          </h3>
        </div>
        <div className="shrink-0 text-right">
          <span
            className="ui-font-mono text-[18px] font-bold tabular-nums"
            style={{ color: s.impact != null ? "var(--ui-text-primary)" : "var(--ui-text-muted)" }}
          >
            {formatMoney(s.impact)}
          </span>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed" style={{ color: "var(--ui-text-secondary)" }}>
        {s.recommendation}
      </p>

      <div
        className="flex flex-wrap items-center gap-2 text-[12px]"
        style={{ color: "var(--ui-text-muted)" }}
      >
        <span>{s.formula}</span>
        <Link
          className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
          style={{ color: "var(--ui-brand-text)" }}
          href={s.route}
        >
          View source
          <ArrowUpRight size={12} />
        </Link>
      </div>

      <Details data={s.refs} label={`${s.refs.length} source reference${s.refs.length === 1 ? "" : "s"}`} />
    </div>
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
    <section className="ui-surface-1 flex min-w-0 flex-col space-y-3 rounded-xl p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2
            className="ui-font-display text-[15px] font-semibold"
            style={{ color: "var(--ui-text-primary)" }}
          >
            {title}
          </h2>
          <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
            {help}
          </p>
        </div>
        <StatusPill tone={rows.length ? "brand" : "neutral"} label={`${rows.length}`} size="sm" />
      </div>

      {!rows.length ? (
        <div
          className="rounded-lg border border-dashed px-3 py-5 text-center text-[12.5px]"
          style={{
            borderColor: "var(--ui-rule-strong)",
            backgroundColor: "var(--ui-surface-2)",
            color: "var(--ui-text-muted)",
          }}
        >
          No matching records for this forecast window.
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
          {rows.map(([line, data], i) => (
            <div key={i} className="space-y-1.5 py-2.5 first:pt-1 last:pb-0">
              <div className="text-[12.5px] leading-relaxed" style={{ color: "var(--ui-text-primary)" }}>
                {line}
              </div>
              <Details data={data} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AssignForm({
  s,
  t,
  me,
  members,
  asOf,
  onSubmitCommand,
}: {
  s: Signal;
  t?: Task;
  me: string;
  members: View["members"];
  asOf: string;
  onSubmitCommand: (command: unknown) => void;
}) {
  const [ownerId, setOwnerId] = useState(t?.owner || me);
  const [dueDate, setDueDate] = useState(t?.due || asOf);

  const memberOptions = members.map((m) => ({
    value: m.userId,
    label: m.name,
    hint: m.email,
  }));

  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t pt-3"
      style={{ borderColor: "var(--ui-rule)" }}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmitCommand({
          ...(t ? { kind: "assign", id: t.id } : { kind: "track", key: s.key }),
          owner: ownerId,
          due: dueDate,
        });
      }}
    >
      <div className="min-w-[180px]">
        <Select
          ariaLabel="Owner"
          name="owner"
          size="sm"
          value={ownerId}
          onChange={setOwnerId}
          options={memberOptions}
          placeholder="Select owner"
        />
      </div>
      <SingleDatePicker
        ariaLabel="Follow-up due"
        name="due"
        value={dueDate}
        onChange={setDueDate}
      />
      <button type="submit" className="ui-btn-secondary px-3 text-[12px]" style={{ minHeight: "32px" }}>
        {t ? "Update assignment" : "Track task"}
      </button>
    </form>
  );
}

export default function Page() {
  const { me } = useWorkspace();
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <WorkspacePageFrame
      title="Action centre"
      subtitle="Human-approved recovery drafts, follow-ups, forecasts, and escalations."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link className="ui-btn-secondary text-[12.5px]" href="/dashboard?tab=actions">
            Daily growth actions
            <ArrowUpRight size={13} />
          </Link>
          <button
            type="button"
            className="ui-btn-secondary text-[12.5px]"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            <RefreshCw size={13.5} />
            Reload
          </button>
        </div>
      }
    >
      {me && <Desk key={`${me.activeOrganization.id}-${refreshKey}`} me={me.user.id} />}
    </WorkspacePageFrame>
  );
}

function Desk({ me }: { me: string }) {
  const [view, set] = useState<View>();
  const [tab, show] = useState<TabId>("Opportunities");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [message, notify] = useState("");
  const [q, ask] = useState(questions[0]);
  const [month, period] = useState("");
  const [answer, result] = useState<Answer>();
  const [preview, see] = useState<Proposal[]>();
  const [docPlatform, setDocPlatform] = useState(markets[0]);
  const [rule, build] = useState<Rule>({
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

  if (!view) {
    return (
      <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 rounded-xl p-6 text-[13px]">
        <span style={{ color: error ? "var(--ui-coral-text)" : "var(--ui-text-muted)" }}>
          {error || "Loading action centre records…"}
        </span>
        {error && (
          <button type="button" className="ui-btn-secondary text-[12.5px]" onClick={() => run(reload)}>
            <RefreshCw size={13.5} />
            Reload
          </button>
        )}
      </div>
    );
  }

  const v = view;
  const open = v.tasks.filter((t) => ["Open", "Pending"].includes(t.stage));
  const pendingCount = open.filter((x) => x.stage === "Pending").length;
  const exposurePaise = v.opportunities.reduce(
    (sum, item) => (item.impact != null ? sum + BigInt(Math.round(item.impact)) : sum),
    0n,
  );
  const exposureFormatted = formatPaiseDetailed(exposurePaise, { compact: true });

  const memberOptions = v.members.map((m) => ({
    value: m.userId,
    label: m.name,
    hint: m.email,
  }));

  const ownerName = (id: string) => v.members.find((m) => m.userId === id)?.name || id;

  function change(command: unknown) {
    void run(async () => {
      const res = await post<{ count?: number; stage?: string; note?: string }>("", {
        revision: v.revision,
        command,
      });
      await reload();
      notify(
        res.count != null
          ? `${res.count} new tasks`
          : res.stage
            ? `${res.stage} · ${res.note}`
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

  const tabCounts: Partial<Record<TabId, number>> = {
    Opportunities: v.opportunities.length,
    Tasks: v.tasks.length,
    Workflows: v.rules.length,
    Activity: v.events.length,
  };

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-5 text-[13px] [overflow-wrap:anywhere]">
      {/* 4 Tinted Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="ui-kpi-tint-brand flex flex-col justify-between rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
              Flagged opportunities
            </span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--ui-kpi-brand-icon-bg)", color: "var(--ui-brand-text)" }}
            >
              <Sparkles size={15} />
            </span>
          </div>
          <div
            className="ui-font-mono mt-3 text-[26px] font-bold leading-none tabular-nums"
            style={{ color: "var(--ui-text-primary)" }}
          >
            {v.opportunities.length}
          </div>
          <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
            As of {v.asOf} · Rev {v.revision}
          </p>
        </div>

        <div className="ui-kpi-tint-coral flex flex-col justify-between rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
              Total signal exposure
            </span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--ui-kpi-coral-icon-bg)", color: "var(--ui-coral-text)" }}
            >
              <AlertTriangle size={15} />
            </span>
          </div>
          <div
            title={exposureFormatted.fullText}
            className="ui-font-mono mt-3 text-[26px] font-bold leading-none tabular-nums"
            style={{ color: "var(--ui-coral-text)" }}
          >
            {exposureFormatted.text}
          </div>
          <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
            Amounts may overlap across signals
          </p>
        </div>

        <div className="ui-kpi-tint-sky flex flex-col justify-between rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
              Active tracked tasks
            </span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--ui-kpi-sky-icon-bg)", color: "var(--ui-sky-text)" }}
            >
              <ClipboardList size={15} />
            </span>
          </div>
          <div
            className="ui-font-mono mt-3 text-[26px] font-bold leading-none tabular-nums"
            style={{ color: "var(--ui-text-primary)" }}
          >
            {open.length}
          </div>
          <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
            {v.tasks.length} total logged tasks
          </p>
        </div>

        <div className="ui-kpi-tint-mint flex flex-col justify-between rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
              Awaiting sign-off
            </span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--ui-kpi-mint-icon-bg)", color: "var(--ui-mint-text)" }}
            >
              <ShieldCheck size={15} />
            </span>
          </div>
          <div
            className="ui-font-mono mt-3 text-[26px] font-bold leading-none tabular-nums"
            style={{ color: pendingCount > 0 ? "var(--ui-amber-text)" : "var(--ui-mint-text)" }}
          >
            {pendingCount}
          </div>
          <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
            Maker-checker approvals pending
          </p>
        </div>
      </div>

      {/* Inline 7-tab studio rail */}
      <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 rounded-xl p-2">
        <nav
          aria-label="Action centre views"
          className="flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{ backgroundColor: "var(--ui-surface-2)" }}
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            const count = tabCounts[id];
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  show(id);
                  notify("");
                  fail("");
                }}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-all"
                style={{
                  backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                  color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                  boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                }}
              >
                <Icon size={13.5} />
                <span>{label}</span>
                {count != null && (
                  <span
                    className="ui-font-mono rounded px-1.5 py-0.5 text-[10.5px] font-bold"
                    style={{
                      backgroundColor: active ? "var(--ui-rail-surface-hover)" : "var(--ui-surface-1)",
                      color: active ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <span className="hidden px-2 text-[11.5px] sm:inline" style={{ color: "var(--ui-text-muted)" }}>
          {v.asOf} · {v.rules.length} workflow{v.rules.length === 1 ? "" : "s"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-coral-wash)",
            borderColor: "var(--ui-coral-border)",
            color: "var(--ui-coral-text)",
          }}
        >
          {error}
        </div>
      )}

      {(busy || message) && (
        <div
          role="status"
          className="rounded-xl border px-4 py-2.5 text-[12.5px] font-medium"
          style={{
            backgroundColor: "var(--ui-mint-wash)",
            borderColor: "var(--ui-mint-border)",
            color: "var(--ui-mint-text)",
          }}
        >
          {busy ? "Working…" : message}
        </div>
      )}

      {/* TAB 1: Opportunities */}
      {tab === "Opportunities" && (
        <div className="space-y-3">
          <p className="text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
            Urgent deadlines first, then largest exposure. Amounts may overlap across signals.
          </p>
          {!v.opportunities.length ? (
            <EmptyState
              icon={CheckCircle2}
              title="No flagged opportunities"
              description="All detected claims, deductions, and inventory signals are clear or already tracked."
              primaryAction={
                <Link href="/imports" className="ui-btn-secondary text-[12.5px]">
                  Check imported data
                </Link>
              }
            />
          ) : (
            v.opportunities.map((s) => (
              <section key={s.key} className="ui-surface-1 space-y-3 rounded-xl p-5">
                <SignalCard s={s} />
                {open.some((x) => x.signal.key === s.key) ? (
                  <div className="flex items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--ui-rule)" }}>
                    <StatusPill tone="sky" label="Already tracked" size="sm" />
                    <button
                      type="button"
                      className="ui-btn-secondary px-3 text-[12px]"
                      style={{ minHeight: "32px" }}
                      onClick={() => show("Tasks")}
                    >
                      View tracked tasks
                    </button>
                  </div>
                ) : (
                  <AssignForm
                    s={s}
                    me={me}
                    members={v.members}
                    asOf={v.asOf}
                    onSubmitCommand={change}
                  />
                )}
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 2: Copilot */}
      {tab === "Copilot" && (
        <section className="ui-surface-1 space-y-4 rounded-xl p-5">
          <div>
            <h2
              className="ui-font-display text-[17px] font-semibold"
              style={{ color: "var(--ui-text-primary)" }}
            >
              Ask about your records
            </h2>
            <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
              Choose a month for deductions and profitability. Other answers use current balances and inventory.
            </p>
          </div>

          <form
            className="flex flex-wrap items-center gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              query(q);
            }}
          >
            <MonthPicker
              ariaLabel="Reporting month"
              value={month || v.month}
              max={v.month}
              onChange={(ym) => {
                period(ym);
                result(undefined);
              }}
            />
            <input
              required
              maxLength={250}
              aria-label="Question"
              className="ui-control min-w-0 flex-1 basis-64 px-3 py-2 text-[13px]"
              value={q}
              onChange={(e) => {
                ask(e.target.value);
                result(undefined);
              }}
            />
            <button type="submit" className="ui-btn-primary text-[12.5px]">
              <Bot size={14} />
              Ask Copilot
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {questions.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => query(x)}
                className="rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors"
                style={{
                  borderColor: q === x ? "var(--ui-brand-border)" : "var(--ui-rule)",
                  backgroundColor: q === x ? "var(--ui-brand-wash)" : "var(--ui-surface-2)",
                  color: q === x ? "var(--ui-brand-text)" : "var(--ui-text-secondary)",
                }}
              >
                {x}
              </button>
            ))}
          </div>

          {answer && (
            <article
              className="space-y-3 rounded-xl border p-4"
              style={{
                backgroundColor: "var(--ui-brand-wash)",
                borderColor: "var(--ui-brand-border)",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3
                  className="text-[15px] font-semibold"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {answer.summary}
                </h3>
                <StatusPill tone="mint" label={answer.month} size="sm" />
              </div>
              <p className="text-[12.5px]" style={{ color: "var(--ui-text-secondary)" }}>
                {answer.formula}
              </p>
              <Details data={answer.records} />
              <Link
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold underline underline-offset-2"
                style={{ color: "var(--ui-brand-text)" }}
                href={answer.route}
              >
                Open source
                <ArrowUpRight size={13} />
              </Link>
            </article>
          )}
        </section>
      )}

      {/* TAB 3: Forecasts */}
      {tab === "Forecasts" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Forecast
            title="Recovery likelihood"
            help="Share with verified recovery within 90 days among at least five mature cases of the same category and marketplace."
            rows={v.claims.map((x) => [
              <div key={x.po} className="flex flex-wrap items-center gap-2">
                <PlatformBadge platform={x.platform} size="sm" />
                <span className="ui-font-mono font-semibold">{x.po}</span>
                <span className="ui-font-mono">{formatMoney(x.amount)}</span>
                <StatusPill
                  tone={x.probability == null ? "neutral" : x.probability >= 60 ? "mint" : "amber"}
                  label={
                    x.probability == null
                      ? "Insufficient history"
                      : `${x.probability}% (${x.wins}/${x.peers.length})`
                  }
                  size="sm"
                />
              </div>,
              x,
            ])}
          />
          <Forecast
            title="Cash receipts"
            help="Invoice due date plus median delay across three or more fully cash-settled invoices on this marketplace."
            rows={v.cash.map((x) => [
              <div key={x.invoice} className="flex flex-wrap items-center gap-2">
                <PlatformBadge platform={x.platform} size="sm" />
                <span className="ui-font-mono font-semibold">{x.invoice}</span>
                <span className="ui-font-mono">{formatMoney(x.amount)}</span>
                <StatusPill
                  tone={x.late ? "coral" : "sky"}
                  label={`${x.expected}${x.late ? " past forecast" : ""}`}
                  size="sm"
                />
                <span className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  {x.delay == null ? "Due date only" : `${x.delay} days vs due date`}
                </span>
              </div>,
              x,
            ])}
          />
          <Forecast
            title="Demand and stockout"
            help="Available units divided by adjusted 28-day demand per day. Suggestions include lead time and safety stock."
            rows={v.demand.map((x) => [
              <span key={x.sku}>
                <strong className="ui-font-mono">{x.sku}</strong> · {x.rate ?? "Unknown"}/day ·
                stockout {x.stockout || "unknown"} · reorder {x.suggested ?? "unknown"}
              </span>,
              x,
            ])}
          />
          <Forecast
            title="Expiry risk"
            help="Unsold units at expiry using earliest expiry first, valued at cost when available."
            rows={v.expiry.map((x) => [
              <span key={`${x.sku}-${x.batch}`}>
                <strong className="ui-font-mono">{x.sku}</strong> · {x.batch} · {x.expiry} ·{" "}
                {x.atRisk} units · <span className="ui-font-mono">{formatMoney(x.loss)}</span>
              </span>,
              x,
            ])}
          />
          <Forecast
            title="Deduction review"
            help="Compared with at least five similar records from the prior 90 days. Review unusually large deductions with Copilot."
            rows={v.deductions.map((x) => [
              <div key={`${x.po}-${x.category}`} className="flex flex-wrap items-center gap-2">
                <span className="ui-font-mono font-semibold">{x.po}</span>
                <span>{x.category}</span>
                <span className="ui-font-mono">{formatMoney(x.amount)}</span>
                <StatusPill
                  tone={x.abnormal ? "coral" : x.threshold == null ? "neutral" : "mint"}
                  label={
                    x.abnormal
                      ? "Flagged"
                      : x.threshold == null
                        ? "Insufficient history"
                        : "Within threshold"
                  }
                  size="sm"
                />
              </div>,
              x,
            ])}
          />
          <Forecast
            title="Contribution trend"
            help={`Change since ${v.margin.previousMonth}. Review cost and revenue changes in Copilot.`}
            rows={[
              [
                v.margin.drop == null ? (
                  "Two complete months required"
                ) : (
                  <span className="ui-font-mono font-semibold">{formatMoney(-v.margin.drop)}</span>
                ),
                v.margin,
              ],
            ]}
          />
        </div>
      )}

      {/* TAB 4: Tasks */}
      {tab === "Tasks" && (
        <div className="space-y-3">
          {!v.tasks.length ? (
            <EmptyState
              icon={ClipboardList}
              title="No tracked tasks yet"
              description="Track an opportunity or run a workflow rule to assign accountable follow-ups."
              primaryAction={
                <button type="button" className="ui-btn-secondary text-[12.5px]" onClick={() => show("Opportunities")}>
                  Browse opportunities
                </button>
              }
            />
          ) : (
            [...v.tasks].reverse().map((t) => (
              <section key={`${t.id}-${t.stage}-${t.owner}-${t.due}`} className="ui-surface-1 space-y-3 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill
                      tone={
                        t.stage === "Pending"
                          ? "amber"
                          : t.stage === "Open"
                            ? "sky"
                            : t.stage === "Completed" || t.stage === "Approved"
                              ? "mint"
                              : "neutral"
                      }
                      label={`${t.stage} · ${t.action}`}
                      size="sm"
                    />
                    <span className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-primary)" }}>
                      {ownerName(t.owner)}
                    </span>
                    <span className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Follow up {t.due}
                    </span>
                    {t.due < v.asOf && open.includes(t) && (
                      <StatusPill tone="coral" label="Overdue" size="sm" />
                    )}
                  </div>
                </div>

                <SignalCard s={t.signal} />

                {t.message && (
                  <p
                    className="whitespace-pre-line rounded-lg border p-3 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                      color: "var(--ui-text-secondary)",
                    }}
                  >
                    To {t.recipient}
                    {"\n"}
                    {t.message}
                  </p>
                )}

                {t.receipt && (
                  <p className="ui-font-mono text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Reference {t.receipt}
                  </p>
                )}
                {t.note && (
                  <p className="text-[12.5px]" style={{ color: "var(--ui-text-secondary)" }}>
                    {t.note}
                  </p>
                )}
                {t.actual != null && (
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-mint-text)" }}>
                    {t.signal.caseId ? "Change in verified recovery" : "Reported outcome"} ·{" "}
                    <span className="ui-font-mono">{formatMoney(t.actual)}</span>
                  </p>
                )}

                {t.stage === "Open" && t.action === "task" && (
                  <AssignForm
                    s={t.signal}
                    t={t}
                    me={me}
                    members={v.members}
                    asOf={v.asOf}
                    onSubmitCommand={change}
                  />
                )}

                {["Pending", "Open"].includes(t.stage) && (
                  <form
                    className="flex flex-wrap items-center gap-2 border-t pt-3"
                    style={{ borderColor: "var(--ui-rule)" }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const note = f.get("note");
                      const actual = f.get("actual");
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
                      className="ui-control min-w-[200px] flex-1 px-3 py-1.5 text-[12.5px]"
                      placeholder="Decision or outcome note"
                    />
                    {t.stage === "Pending" ? (
                      <>
                        <button type="submit" value="reject" className="ui-btn-secondary text-[12px]" style={{ minHeight: "34px" }}>
                          Reject
                        </button>
                        {me === t.maker ? (
                          <span className="text-[12px]" style={{ color: "var(--ui-amber-text)" }}>
                            Another finance reviewer must approve.
                          </span>
                        ) : (
                          <button type="submit" value="approve" className="ui-btn-primary text-[12px]" style={{ minHeight: "34px" }}>
                            {t.action === "claim" ? "Approve and create draft" : "Approve and send"}
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {!t.signal.caseId && (
                          <input
                            className="ui-control w-44 px-3 py-1.5 text-[12.5px]"
                            type="number"
                            min="0"
                            step="0.01"
                            name="actual"
                            placeholder="Outcome ₹ (optional)"
                          />
                        )}
                        <button type="submit" className="ui-btn-primary text-[12px]" style={{ minHeight: "34px" }}>
                          Complete task
                        </button>
                      </>
                    )}
                  </form>
                )}
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 5: Workflows */}
      {tab === "Workflows" && (
        <div className="space-y-4">
          <form
            className="ui-surface-1 space-y-4 rounded-xl p-5"
            onSubmit={(e) => {
              e.preventDefault();
              see(undefined);
              void run(async () => see(await post<Proposal[]>("/preview", rule)));
            }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <input
                className="ui-control min-w-[220px] flex-1 px-3 py-2 text-[13px]"
                required
                placeholder="Rule name (e.g. High-value Blinkit deductions)"
                value={rule.name}
                onChange={(e) => update({ name: e.target.value })}
              />
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                  Schedule
                </span>
                <div className="w-32">
                  <Select
                    ariaLabel="Schedule"
                    size="sm"
                    value={rule.schedule}
                    onChange={(val) => update({ schedule: val })}
                    options={[
                      { value: "manual", label: "manual" },
                      { value: "hourly", label: "hourly" },
                      { value: "daily", label: "daily" },
                    ]}
                  />
                </div>
                <span className="text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                  IST
                </span>
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-3">
              <section
                className="grid content-start gap-3 rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  borderColor: "var(--ui-rule)",
                }}
              >
                <strong className="text-[12.5px]" style={{ color: "var(--ui-text-primary)" }}>
                  1 · When
                </strong>
                <Select
                  label="Trigger"
                  ariaLabel="Trigger"
                  value={rule.trigger}
                  onChange={(val) =>
                    update({
                      trigger: val,
                      complete: false,
                      action: "task",
                      platform: "Any",
                      within: 0,
                    })
                  }
                  options={[
                    { value: "claim", label: "Open discrepancy" },
                    { value: "deduction", label: "Abnormal deduction" },
                    { value: "invoice", label: "Invoice due or late" },
                    { value: "stock", label: "Stock risk" },
                    { value: "expiry", label: "Expiry risk" },
                    { value: "margin", label: "Margin alert" },
                  ]}
                />
                <Select
                  label="Marketplace"
                  ariaLabel="Marketplace"
                  disabled={["stock", "expiry", "margin"].includes(rule.trigger)}
                  value={rule.platform}
                  onChange={(val) => update({ platform: val })}
                  options={["Any", ...markets].map((x) => ({ value: x, label: x }))}
                />
              </section>

              <section
                className="grid content-start gap-3 rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  borderColor: "var(--ui-rule)",
                }}
              >
                <strong className="text-[12.5px]" style={{ color: "var(--ui-text-primary)" }}>
                  2 · If
                </strong>
                <label className="grid gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Exposure above ₹
                  <input
                    className="ui-control px-3 py-1.5 text-[13px]"
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    value={rule.above}
                    onChange={(e) => update({ above: e.target.value })}
                  />
                </label>
                <label className="grid gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Due within days
                  <input
                    disabled={["margin", "deduction"].includes(rule.trigger)}
                    type="number"
                    min="0"
                    max="365"
                    className="ui-control px-3 py-1.5 text-[13px]"
                    value={rule.within}
                    onChange={(e) => update({ within: +e.target.value })}
                  />
                </label>
                <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Zero disables each filter.
                </p>
                {rule.trigger === "claim" && (
                  <label className="inline-flex items-center gap-2 text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                    <input
                      type="checkbox"
                      checked={rule.complete}
                      onChange={(e) => update({ complete: e.target.checked })}
                    />
                    All required evidence present
                  </label>
                )}
              </section>

              <section
                className="grid content-start gap-3 rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--ui-brand-wash)",
                  borderColor: "var(--ui-brand-border)",
                }}
              >
                <strong className="text-[12.5px]" style={{ color: "var(--ui-brand-text)" }}>
                  3 · Then
                </strong>
                <Select
                  label="Action"
                  ariaLabel="Action"
                  value={rule.action}
                  onChange={(val) => update({ action: val })}
                  options={[
                    { value: "task", label: "Assign task" },
                    ...(rule.trigger === "claim"
                      ? [{ value: "claim", label: "Request claim draft" }]
                      : []),
                    { value: "email", label: "Email assignee" },
                    { value: "whatsapp", label: "WhatsApp workspace" },
                  ]}
                />
                <Select
                  label="Assign to"
                  ariaLabel="Assign to"
                  value={rule.owner}
                  onChange={(val) => update({ owner: val })}
                  options={memberOptions}
                />
                <label className="grid gap-1 text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Follow up in days
                  <input
                    className="ui-control px-3 py-1.5 text-[13px]"
                    min="0"
                    max="90"
                    type="number"
                    value={rule.days}
                    onChange={(e) => update({ days: +e.target.value })}
                  />
                </label>
              </section>
            </div>

            <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
              Messages and claim drafts wait for a second reviewer. Submission stays in Claims.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <button type="submit" className="ui-btn-secondary text-[12.5px]">
                Preview matches
              </button>
              {preview && (
                <>
                  <StatusPill tone="brand" label={`${preview.length} current matches`} size="sm" />
                  <button
                    className="ui-btn-primary text-[12.5px]"
                    type="button"
                    onClick={() => change({ kind: "save", rule })}
                  >
                    Save workflow
                  </button>
                </>
              )}
            </div>

            {preview?.map((p) => (
              <div
                key={p.signal.key}
                className="space-y-2 rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--ui-surface-2)",
                  borderColor: "var(--ui-rule)",
                }}
              >
                <SignalCard s={p.signal} />
                {p.recipient && (
                  <p className="whitespace-pre-line text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                    {p.recipient}
                    {"\n"}
                    {p.message}
                  </p>
                )}
              </div>
            ))}
          </form>

          {v.rules.map(({ id, rule: r }) => (
            <section key={id} className="ui-surface-1 space-y-2.5 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[14px]" style={{ color: "var(--ui-text-primary)" }}>
                    {r.name}
                  </strong>
                  <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    {r.schedule} · {r.trigger} → {r.action} · {ownerName(r.owner)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="ui-btn-secondary px-3 text-[12px]"
                    style={{ minHeight: "32px" }}
                    onClick={() => change({ kind: "run", id })}
                  >
                    Run now
                  </button>
                  <button
                    type="button"
                    className="ui-btn-secondary px-3 text-[12px]"
                    style={{ minHeight: "32px" }}
                    onClick={() => change({ kind: "disable", id })}
                  >
                    Disable workflow
                  </button>
                </div>
              </div>
              <Details data={r} label="Conditions" />
            </section>
          ))}
        </div>
      )}

      {/* TAB 6: Documents */}
      {tab === "Documents" && (
        <div className="space-y-4">
          <form
            className="ui-surface-1 space-y-3.5 rounded-xl p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              const file = f.get("file") as File;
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
                  platform: docPlatform,
                });
                form.reset();
                await reload();
                notify("Ready for review");
              });
            }}
          >
            <div>
              <h2 className="ui-font-display text-[16px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Extract and review
              </h2>
              <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                CSV up to 200 rows, text, PDF, PNG or JPEG · 1.3 MB maximum. Extracted text stays in the review journal. Approval does not post financial data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-44">
                <Select
                  ariaLabel="Platform"
                  name="platform"
                  value={docPlatform}
                  onChange={setDocPlatform}
                  options={markets.map((x) => ({ value: x, label: x }))}
                />
              </div>
              <input
                required
                type="file"
                name="file"
                accept=".txt,.csv,.pdf,.png,.jpg,.jpeg"
                className="ui-control min-w-0 flex-1 basis-60 px-3 py-1.5 text-[12.5px]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-[12.5px]" style={{ color: "var(--ui-text-secondary)" }}>
              <input name="ocr" type="checkbox" />
              Allow the configured OCR provider to process this file if text is unavailable
            </label>
            <div>
              <button type="submit" className="ui-btn-primary text-[12.5px]">
                <Upload size={14} />
                Analyze document
              </button>
            </div>
          </form>

          {[...v.events].reverse().map((e) => {
            const a = e.payload.analysis;
            if (!a) return null;
            const review = v.events.find(
              (x) => x.payload.target === e.id && x.payload.kind === "review",
            )?.payload;
            return (
              <section key={e.id} className="ui-surface-1 space-y-3 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-[14px]" style={{ color: "var(--ui-text-primary)" }}>
                      {a.file} · {a.kind}
                    </strong>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      <PlatformBadge platform={a.platform} size="sm" />
                      <span>{a.source}</span>
                      <span>· {e.actor}</span>
                    </div>
                  </div>
                  {review && (
                    <StatusPill
                      tone={review.approved ? "mint" : "coral"}
                      label={review.approved ? "Approved" : "Rejected"}
                      size="sm"
                    />
                  )}
                </div>

                {a.issues.length > 0 && (
                  <p
                    className="rounded-lg border px-3 py-2 text-[12px]"
                    style={{
                      backgroundColor: "var(--ui-amber-wash)",
                      borderColor: "var(--ui-amber-border)",
                      color: "var(--ui-amber-text)",
                    }}
                  >
                    {a.issues.join(" · ")}
                  </p>
                )}

                <details>
                  <summary className="cursor-pointer text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                    Original text
                  </summary>
                  <pre
                    className="ui-font-mono mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border p-3 text-[11.5px]"
                    style={{
                      backgroundColor: "var(--ui-surface-2)",
                      borderColor: "var(--ui-rule)",
                      color: "var(--ui-text-secondary)",
                    }}
                  >
                    {a.text}
                  </pre>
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
                  <div className="space-y-2 border-t pt-3" style={{ borderColor: "var(--ui-rule)" }}>
                    <p className="text-[12.5px]" style={{ color: "var(--ui-text-secondary)" }}>
                      {review.approved ? "Approved" : "Rejected"} · {review.note}
                    </p>
                    <Details data={review.corrections} label="Reviewer changes" />
                    {review.approved && (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          className="ui-btn-secondary text-[12px]"
                          style={{ minHeight: "32px" }}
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
                        <Link
                          className="text-[12.5px] font-medium underline underline-offset-2"
                          style={{ color: "var(--ui-brand-text)" }}
                          href="/imports"
                        >
                          Imports
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <form
                    className="space-y-3 border-t pt-3"
                    style={{ borderColor: "var(--ui-rule)" }}
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const f = new FormData(ev.currentTarget);
                      const corrections: Record<string, string> = {};
                      for (const el of ev.currentTarget.querySelectorAll<HTMLInputElement>(
                        "input[data-field]",
                      )) {
                        if (el.value !== el.defaultValue) corrections[el.name] = el.value;
                      }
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
                      <summary className="cursor-pointer text-[12px] font-medium" style={{ color: "var(--ui-brand-text)" }}>
                        Correct extracted fields
                      </summary>
                      <div className="mt-2 max-h-96 space-y-2 overflow-auto rounded-lg border p-3" style={{ borderColor: "var(--ui-rule)", backgroundColor: "var(--ui-surface-2)" }}>
                        <label className="grid gap-1 text-[12px]">
                          Document type
                          <input data-field name="kind" className="ui-control px-2.5 py-1.5 text-[12.5px]" defaultValue={a.kind} />
                        </label>
                        {a.lines.map((l, i) => (
                          <div className="flex flex-wrap items-end gap-2 border-t pt-2" style={{ borderColor: "var(--ui-rule)" }} key={i}>
                            <span className="text-[11.5px] font-semibold" style={{ color: "var(--ui-text-muted)" }}>
                              Line {i + 1}
                            </span>
                            {Object.entries(l).map(([k, x]) => (
                              <label key={k} className="grid gap-0.5 text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                                {k}
                                <input
                                  data-field
                                  name={`lines.${i}.${k}`}
                                  className="ui-control px-2 py-1 text-[12px]"
                                  defaultValue={x}
                                />
                              </label>
                            ))}
                          </div>
                        ))}
                      </div>
                    </details>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        name="note"
                        required
                        maxLength={250}
                        placeholder="Review note"
                        className="ui-control min-w-[200px] flex-1 px-3 py-1.5 text-[12.5px]"
                      />
                      <button type="submit" className="ui-btn-secondary text-[12px]" style={{ minHeight: "34px" }} value="reject">
                        Reject
                      </button>
                      {me !== e.authorId ? (
                        <button type="submit" value="approve" className="ui-btn-primary text-[12px]" style={{ minHeight: "34px" }}>
                          Approve extraction
                        </button>
                      ) : (
                        <span className="text-[12px]" style={{ color: "var(--ui-amber-text)" }}>
                          Awaiting independent review
                        </span>
                      )}
                    </div>
                  </form>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 7: Activity */}
      {tab === "Activity" && (
        <section className="ui-surface-1 divide-y rounded-xl p-5" style={{ borderColor: "var(--ui-rule)" }}>
          {!v.events.length ? (
            <EmptyState
              icon={Activity}
              title="No recorded actions yet"
              description="Every task update, approval, workflow execution, and document review appears here."
            />
          ) : (
            [...v.events].reverse().map((e) => (
              <div key={e.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="brand" label={e.payload.kind} size="sm" />
                  {e.payload.task?.stage && (
                    <StatusPill tone="neutral" label={e.payload.task.stage} size="sm" />
                  )}
                  {e.payload.count != null && (
                    <span className="text-[12px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      {e.payload.count} created
                    </span>
                  )}
                  <span className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    {formatDate(e.createdAt)} · {e.actor}
                  </span>
                </div>
                {e.payload.error && (
                  <p className="text-[12px] font-medium" style={{ color: "var(--ui-coral-text)" }}>
                    {e.payload.error}
                  </p>
                )}
                <Details data={{ id: e.id, ...e.payload }} label="Event details" />
              </div>
            ))
          )}
        </section>
      )}
    </fieldset>
  );
}
