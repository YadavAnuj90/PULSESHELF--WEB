"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileDiff,
  FileSearch,
  FileText,
  Gauge,
  Loader2,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch } from "@/lib/api";
import { useTabSync } from "@/lib/use-tab-sync";

type TabId = "copilot" | "predictive" | "agreements" | "automation";
type PlatformName = "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";

interface EvidenceRef {
  collection: string;
  id: string;
  label: string;
  platform?: string;
  amountPaisa?: number;
  route?: string;
}

interface KeyMetric {
  label: string;
  value: string;
  amountPaisa?: number;
  tone?: "emerald" | "amber" | "rose" | "neutral";
}

interface CopilotResponse {
  ok: true;
  question: string;
  intent: string;
  answer: string;
  keyMetrics: KeyMetric[];
  formula: string;
  confidencePct: number;
  cogsRestricted: boolean;
  evidenceRefs: EvidenceRef[];
  recommendedRoute: string;
  suggestedFollowUps: string[];
  asOfDate: string;
}

interface PredictiveResponse {
  ok: true;
  asOfDate: string;
  cogsIncluded: boolean;
  summary: {
    predicted30dLeakageInr: number;
    totalOpenClaimsPaisa: number;
    expectedRecoveryInr: number;
    avgRecoveryProbabilityPct: number;
    projected30dCashInflowInr: number;
    criticalStockoutCount: number;
    projectedExpiryLossInr: number;
    marginAlertCount: number;
    abnormalDeductionCount: number;
  };
  revenueLeakageForecast: Array<{
    platform: PlatformName;
    historicalLeakagePct: number;
    predictedNext30dLeakageInr: number;
    trendDirection: string;
    confidencePct: number;
  }>;
  claimRecoveryPredictions: Array<{
    claimId: string;
    poNumber: string;
    platform: PlatformName;
    sku: string;
    issueType: string;
    status: string;
    outstandingInr: number;
    hoursRemaining: number;
    evidenceReadinessPct: number;
    recoveryProbabilityPct: number;
    expectedRecoveryInr: number;
    priorityScore: number;
    explanation: string;
  }>;
  cashFlowForecast: {
    buckets: Array<{
      horizonDays: number;
      expectedPayoutInflowPaisa: number;
      expectedClaimRecoveryPaisa: number;
      totalProjectedInflowInr: number;
      openItemCount: number;
    }>;
    invoiceCount: number;
    overdueReceivablesInr: number;
    formula: string;
  };
  paymentDelayPredictions: Array<{
    platform: PlatformName;
    sampleSize: number;
    contractedCreditDays: number;
    medianSettlementDays: number;
    p75SettlementDays: number;
    predictedDelayDays: number;
    riskLevel: "HIGH" | "MEDIUM" | "LOW";
  }>;
  stockoutPredictions: Array<{
    id: string;
    platform: PlatformName;
    city: string;
    darkStoreCode: string;
    internalSku: string;
    skuTitle: string;
    onHandUnits: number;
    dailyRunRate: number;
    daysUntilStockout: number;
    predictedStockoutDate: string;
    riskTier: string;
    projectedLostGmv14dPaisa: number;
    projectedAdWaste14dPaisa: number;
  }>;
  expiryLossForecasts: Array<{
    batchId: string;
    batchNumber: string;
    internalSku: string;
    skuTitle: string;
    expiryDate: string;
    remainingShelfLifePct: number;
    atRiskUnits: number;
    projectedExpiryLossInr: number;
    riskWindow: string;
  }>;
  marginDeteriorationAlerts: Array<{
    id: string;
    label: string;
    severity: string;
    deductionRatePct: number;
    adAcosPct: number;
    estimatedMonthlyErosionInr: number;
    netMarginPct?: number;
    reason: string;
  }>;
  abnormalDeductions: Array<{
    claimId: string;
    poNumber: string;
    platform: PlatformName;
    issueType: string;
    amountInr: number;
    deviationMultiple: number;
    explanation: string;
  }>;
}

interface AgreementAnalysis {
  platform: PlatformName;
  title: string;
  overallRiskScore: number;
  riskGrade: string;
  estimatedTotalNegotiableSavingsInr: number;
  clauses: Array<{
    termKey: string;
    label: string;
    value: number | string;
    unit: string;
    sourceQuote: string;
    confidencePct: number;
  }>;
  unfavorableClauses: Array<{
    id: string;
    severity: string;
    title: string;
    extractedValue: string;
    marketBenchmark: string;
    explanation: string;
    estimatedAnnualImpactInr: number;
  }>;
  negotiationOpportunities: Array<{
    id: string;
    priority: string;
    lever: string;
    currentTerm: string;
    targetTerm: string;
    estimatedAnnualSavingsInr: number;
    talkingPoint: string;
  }>;
}

interface AgreementComparison {
  summary: string;
  netAnnualizedImpactInr: number;
  diffs: Array<{
    termKey: string;
    label: string;
    baseValue: number | string | null;
    candidateValue: number | string | null;
    changeType: string;
    annualizedImpactInr: number;
    explanation: string;
  }>;
}

interface RenewalReminder {
  id: string;
  source: string;
  platform: PlatformName;
  name: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  daysRemaining: number | null;
  urgency: string;
  recommendedAction: string;
}

interface SuggestedAction {
  suggestionKey: string;
  actionType:
    | "DISPATCH_CLAIM"
    | "ESCALATE_DISPUTE"
    | "PREPARE_EVIDENCE"
    | "PAUSE_OOS_ADS"
    | "RENEGOTIATE_CLAUSE"
    | "REPLENISH_STOCK";
  targetId: string;
  platform?: PlatformName;
  title: string;
  rationale: string;
  formula: string;
  confidencePct: number;
  predictedProbabilityPct: number;
  expectedImpactPaisa: number;
  expectedImpactInr: number;
  priorityScore: number;
  sourceRefs: EvidenceRef[];
}

interface DecisionRecord {
  id: string;
  actionType: string;
  targetId: string;
  platform?: PlatformName;
  title: string;
  rationale: string;
  expectedImpactPaisa: number;
  predictedProbabilityPct: number;
  status: "PROPOSED" | "APPROVED" | "REJECTED" | "EXECUTED";
  proposedByEmail: string;
  approvedByEmail?: string;
  decisionNote?: string;
  actualOutcomePaisa?: number;
  createdAt: string;
}

interface ExecutiveReport {
  generatedAt: string;
  asOfDate: string;
  organizationName: string;
  persona: string;
  cogsIncluded: boolean;
  headline: string;
  sections: Array<{
    title: string;
    narrative: string;
    metrics: KeyMetric[];
  }>;
  topDecisionsToday: string[];
  markdownReport: string;
}

interface AccuracySummary {
  metrics: {
    totalProposals: number;
    pendingApprovalCount: number;
    approvedCount: number;
    executedCount: number;
    rejectedCount: number;
    acceptanceRatePct: number | null;
    evaluatedSampleCount: number;
    brierScore: number | null;
    calibrationAccuracyPct: number | null;
    avgAmountAccuracyPct: number | null;
    verifiedValueRealizedInr: number;
    manualCount: number;
    manualOutcomeInr: number;
    trackedClaimCount: number;
  };
  formula: string;
}

interface EvidencePrepResult {
  claimId: string;
  poNumber: string;
  platform: PlatformName;
  readinessPct: number;
  missingItems: string[];
  checklist: Array<{ item: string; present: boolean; ref: string | null }>;
  draftEmailSubject: string;
  draftEmailBody: string;
}

const SAMPLE_AGREEMENT_BASE = [
  "Blinkit Commercial Vendor Agreement (2026-01-01 to 2026-12-31)",
  "Marketplace Commission: 16.5% on net selling price",
  "Handling fee: Rs. 8 per unit",
  "Payment settlement cycle: 15 days from GRN acceptance",
  "Deduction dispute window: 15 calendar days from debit note date",
  "Minimum shelf-life gate: 70% remaining shelf life at dispatch",
  "Damage and expiry cap: 2.0% of monthly gross sales",
  "Commercial term change notice: 30 days prior written notice",
].join("\n");

const SAMPLE_AGREEMENT_NEW = [
  "Blinkit Commercial Renewal Draft (2027-01-01 to 2027-12-31)",
  "Marketplace Commission: 19.0% on net selling price",
  "Handling fee: Rs. 11 per unit",
  "Payment settlement cycle: 35 days from GRN acceptance",
  "Deduction dispute window: 7 calendar days from debit note date",
  "Minimum shelf-life gate: 78% remaining shelf life at dispatch",
  "Damage and expiry cap: 4.5% of monthly gross sales",
  "Platform may unilaterally revise fees at sole discretion with 7 days notice",
  "RTV reverse logistics freight shall be 100% borne by brand",
].join("\n");

const ALLOWED_TABS: readonly TabId[] = ["copilot", "predictive", "agreements", "automation"];

function fmtInr(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export default function AiIntelligencePage() {
  const { me } = useWorkspace();
  return (
    <IntelligenceWorkspace
      key={(me?.activeOrganization?.id ?? "") + "-" + me?.rbac?.effectiveRole}
    />
  );
}

function IntelligenceWorkspace() {
  const { me } = useWorkspace();
  const activeOrg = me?.activeOrganization;
  const user = me?.user;
  const [tab, setTab] = useState<TabId>("copilot");
  useTabSync<TabId>("/intelligence", ALLOWED_TABS, setTab);

  // Copilot state
  const [prompts, setPrompts] = useState<string[]>([
    "Why did my Blinkit profitability decrease?",
    "Which deductions should I dispute today?",
    "How much money is overdue?",
    "Which SKUs are losing money?",
    "Which marketplace has the highest deductions?",
    "What caused last month's margin decline?",
  ]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [copilotHistory, setCopilotHistory] = useState<CopilotResponse[]>([]);

  // Predictive state
  const [predictive, setPredictive] = useState<PredictiveResponse | null>(null);
  const [loadingPredictive, setLoadingPredictive] = useState(false);

  // Agreements state
  const [sales, setSales] = useState("");
  const [agPlatform, setAgPlatform] = useState<PlatformName>("Blinkit");
  const [agText, setAgText] = useState(SAMPLE_AGREEMENT_NEW);
  const [baseText, setBaseText] = useState(SAMPLE_AGREEMENT_BASE);
  const [analyzingAg, setAnalyzingAg] = useState(false);
  const [analysis, setAnalysis] = useState<AgreementAnalysis | null>(null);
  const [comparison, setComparison] = useState<AgreementComparison | null>(null);
  const [renewals, setRenewals] = useState<RenewalReminder[]>([]);

  // Automation & Accuracy state
  const [suggestions, setSuggestions] = useState<SuggestedAction[]>([]);
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [execReport, setExecReport] = useState<ExecutiveReport | null>(null);
  const [accuracy, setAccuracy] = useState<AccuracySummary | null>(null);
  const [evidencePrep, setEvidencePrep] = useState<EvidencePrepResult | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const role = me?.rbac?.effectiveRole ?? user?.role;
  const isFinanceApprover = role === "founder" || role === "ca";

  const canReadDashboard = isFinanceApprover || role === "ops";
  const loadRecommendations = !canReadDashboard && tab === "automation";

  useEffect(() => {
    if (!activeOrg?.id) return;
    // Keep the built-in questions when suggested prompts are unavailable.
    void apiFetch<{ prompts: string[] }>("/api/ai/copilot/prompts")
      .then(({ prompts }) => setPrompts(prompts))
      .catch(() => {});
  }, [activeOrg?.id]);

  const loadCoreData = useCallback(async () => {
    setLoadingPredictive(true);
    setErrorMsg("");
    try {
      if (!canReadDashboard) {
        const overview = await apiFetch<PredictiveResponse>("/api/ai/predictive/overview");
        setPredictive(overview);
        if (loadRecommendations) {
          const actions = await apiFetch<{
            suggestions: SuggestedAction[];
            decisions: DecisionRecord[];
          }>("/api/ai/automation/recommendations");
          setSuggestions(actions.suggestions);
          setDecisions(actions.decisions);
        }
        return;
      }
      const d = await apiFetch<
        PredictiveResponse & {
          renewals: RenewalReminder[];
          suggestions: SuggestedAction[];
          decisions: DecisionRecord[];
          report: ExecutiveReport;
        }
      >("/api/ai/dashboard");
      setPredictive(d);
      setRenewals(d.renewals);
      setSuggestions(d.suggestions);
      setDecisions(d.decisions);
      setExecReport(d.report);
      setAccuracy(null);
      if (isFinanceApprover) {
        const accRes = await apiFetch<{ ok: true } & AccuracySummary>("/api/ai/accuracy");
        setAccuracy(accRes);
      }
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Failed to load AI Intelligence.");
    } finally {
      setLoadingPredictive(false);
    }
  }, [canReadDashboard, isFinanceApprover, loadRecommendations]);

  useEffect(() => {
    if (activeOrg?.id) {
      void loadCoreData();
    }
  }, [activeOrg?.id, loadCoreData]);

  async function handleAsk(promptOverride?: string) {
    const q = (promptOverride ?? question).trim();
    if (!q || asking) return;
    setAsking(true);
    setErrorMsg("");
    try {
      const res = await apiFetch<CopilotResponse>("/api/ai/copilot/ask", {
        method: "POST",
        body: JSON.stringify({ question: q }),
      });
      setCopilotHistory((prev) => [res, ...prev]);
      if (!promptOverride) setQuestion("");
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Copilot query failed.");
    } finally {
      setAsking(false);
    }
  }

  async function handleAnalyzeAgreement() {
    setAnalyzingAg(true);
    setErrorMsg("");
    try {
      const [anRes, cmpRes] = await Promise.all([
        apiFetch<{ ok: true; analysis: AgreementAnalysis }>("/api/ai/agreements/analyze", {
          method: "POST",
          body: JSON.stringify({
            platform: agPlatform,
            annualGmvInr: Number(sales),
            title: `${agPlatform} Commercial Renewal Draft`,
            text: agText,
          }),
        }),
        apiFetch<{ ok: true; comparison: AgreementComparison }>("/api/ai/agreements/compare", {
          method: "POST",
          body: JSON.stringify({
            platform: agPlatform,
            annualGmvInr: Number(sales),
            baseTitle: `${agPlatform} Current Contract`,
            baseText,
            candidateTitle: `${agPlatform} Proposed Renewal`,
            candidateText: agText,
          }),
        }),
      ]);
      setAnalysis(anRes.analysis);
      setComparison(cmpRes.comparison);
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Agreement analysis failed.");
    } finally {
      setAnalyzingAg(false);
    }
  }

  async function handlePropose(s: SuggestedAction) {
    setBusyId(s.suggestionKey);
    setBanner("");
    setErrorMsg("");
    try {
      await apiFetch("/api/ai/automation/propose", {
        method: "POST",
        body: JSON.stringify({
          actionType: s.actionType,
          targetId: s.targetId,
          platform: s.platform,
          title: s.title,
          rationale: s.rationale,
          formula: s.formula,
          confidencePct: s.confidencePct,
          predictedProbabilityPct: s.predictedProbabilityPct,
          expectedImpactPaisa: s.expectedImpactPaisa,
          priorityScore: s.priorityScore,
          sourceRefs: s.sourceRefs,
        }),
      });
      setBanner(`Queued "${s.title}" for mandatory human approval.`);
      await loadCoreData();
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Failed to propose action.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePrepareEvidence(claimId: string) {
    setBusyId(`prep:${claimId}`);
    setErrorMsg("");
    try {
      const res = await apiFetch<{ ok: true } & EvidencePrepResult>(
        `/api/ai/automation/prepare-evidence/${claimId}`,
        { method: "POST" },
      );
      setEvidencePrep(res);
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Could not prepare evidence pack.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDecide(id: string, decision: "APPROVE" | "REJECT") {
    setBusyId(`dec:${id}`);
    setBanner("");
    setErrorMsg("");
    try {
      await apiFetch(`/api/ai/automation/${id}/decide`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          note:
            decision === "APPROVE"
              ? "Approved for the specified action."
              : "Rejected after finance review.",
        }),
      });
      setBanner(
        `Recommendation ${decision === "APPROVE" ? "approved" : "rejected"} and logged to Audit Trail.`,
      );
      await loadCoreData();
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Decision failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleExecute(id: string) {
    setBusyId(`exec:${id}`);
    setBanner("");
    setErrorMsg("");
    try {
      const result = await apiFetch<{ executionResult: { message: string } }>(
        `/api/ai/automation/${id}/execute`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      setBanner(result.executionResult.message);
      await loadCoreData();
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Execution failed.");
    } finally {
      setBusyId(null);
    }
  }

  function downloadExecutiveMarkdown() {
    if (!execReport) return;
    const blob = new Blob([execReport.markdownReport], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PulseShelf-Executive-Brief-${execReport.asOfDate}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <WorkspacePageFrame
      title="AI Financial Intelligence"
      subtitle="Grounded Finance Copilot · 9 Predictive Models · Commercial Agreement AI · Human-Controlled Automation"
      actions={
        <div className="flex items-center gap-2">
          {execReport && (
            <button
              type="button"
              onClick={downloadExecutiveMarkdown}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Download size={14} /> Executive Brief (.md)
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadCoreData()}
            disabled={loadingPredictive}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <RefreshCw size={14} className={loadingPredictive ? "animate-spin" : ""} />
            Refresh Models
          </button>
        </div>
      }
    >
      <p className="mb-4 text-xs leading-5 text-slate-600">
        Finance supplies posted invoice balances and due dates. Recovery, leakage, inventory risk
        and margins are estimates based on available records. Review source documents in Claims
        before approving a packet.
      </p>
      {/* Inline notices */}
      {banner && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 size={15} /> {banner}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          <AlertTriangle size={15} /> {errorMsg}
        </div>
      )}

      {/* Top KPI Summary Strip */}
      {predictive && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-corp rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-500">Estimated claim recovery</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
              {fmtInr(predictive.summary.expectedRecoveryInr)}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              {predictive.summary.avgRecoveryProbabilityPct}% estimated share recoverable
            </p>
          </div>
          <div className="card-corp rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-500">Predicted 30-Day Leakage</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-rose-700 tabular-nums">
              {fmtInr(predictive.summary.predicted30dLeakageInr)}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              {predictive.summary.abnormalDeductionCount} abnormal MAD outlier(s)
            </p>
          </div>
          <div className="card-corp rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-500">Invoices due in 30 days</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {predictive.cashFlowForecast.invoiceCount
                ? fmtInr(predictive.summary.projected30dCashInflowInr)
                : "No invoices"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-amber-700">
              {predictive.cashFlowForecast.invoiceCount
                ? fmtInr(predictive.cashFlowForecast.overdueReceivablesInr) + " overdue in Finance"
                : "Post invoices in Finance"}
            </p>
          </div>
          <div className="card-corp rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-500">Supply &amp; Expiry Exposure</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-amber-700 tabular-nums">
              {fmtInr(predictive.summary.projectedExpiryLossInr)}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              {predictive.summary.criticalStockoutCount} stockout risk(s) ·{" "}
              {predictive.summary.marginAlertCount} margin alert(s)
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: 13.1 AI Finance Copilot */}
      {tab === "copilot" && (
        <div className="space-y-5">
          <div className="card-corp rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot size={18} className="text-emerald-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Finance Copilot
                </h2>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                Rule-based analysis · review sources
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk();
              }}
              className="mt-4 flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask: Why did my Blinkit profitability decrease? Which deductions should I dispute today?"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
              >
                {asking ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Ask Copilot
              </button>
            </form>

            {/* Quick Executive Prompt Chips */}
            <div className="mt-4 flex flex-wrap gap-2">
              {prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void handleAsk(p)}
                  className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Grounded Answer Thread */}
          {copilotHistory.length === 0 && execReport && (
            <div className="card-corp rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-emerald-700 uppercase">
                  Personalized {execReport.persona} Brief · {execReport.asOfDate}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {execReport.cogsIncluded ? "Full P&L Access" : "COGS Masked by Role"}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">{execReport.headline}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {execReport.sections.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <p className="text-xs font-bold text-slate-900">{sec.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{sec.narrative}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {copilotHistory.map((res, idx) => (
            <div key={`${res.intent}-${idx}`} className="card-corp rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <p className="text-sm font-bold text-slate-900">“{res.question}”</p>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                    {res.intent}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                    Rule-based answer · check sources
                  </span>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-800">{res.answer}</p>

              {res.keyMetrics.length > 0 && (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {res.keyMetrics.map((km) => (
                    <div
                      key={km.label}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <p className="text-[11px] font-medium text-slate-500">{km.label}</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {km.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-[11px] text-slate-600">
                <strong>Formula:</strong> {res.formula}
              </div>

              {res.evidenceRefs.length > 0 && (
                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    Source records ({res.evidenceRefs.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {res.evidenceRefs.map((ref) => (
                      <Link
                        key={`${ref.collection}-${ref.id}`}
                        href={ref.route || res.recommendedRoute}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <span>{ref.label}</span>
                        <ArrowUpRight size={12} />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: 13.2 Predictive Intelligence */}
      {tab === "predictive" &&
        (!predictive ? (
          loadingPredictive ? (
            <WorkspaceSectionLoader label="Computing 9 predictive FinOps models..." />
          ) : (
            <button type="button" className="btn-ghost rounded-xl px-4 py-2" onClick={() => void loadCoreData()}>
              Retry Predictive Radar
            </button>
          )
        ) : (
          <div className="space-y-6">
            {/* Cash Flow & Payment Delay */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="card-corp rounded-2xl p-5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Invoice schedule and claim estimates
                </h3>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {predictive.cashFlowForecast.formula}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {predictive.cashFlowForecast.buckets.map((b) => (
                    <div
                      key={b.horizonDays}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <p className="font-mono text-[10px] font-bold text-slate-500">
                        NEXT {b.horizonDays} DAYS
                      </p>
                      <p className="mt-1 font-mono text-base font-extrabold text-emerald-700 tabular-nums">
                        {fmtInr(b.totalProjectedInflowInr)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {b.openItemCount} invoices · Separate claim estimate{" "}
                        {fmtInr(b.expectedClaimRecoveryPaisa / 100)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Marketplace Payment Delay &amp; Leakage Prediction
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase">
                        <th className="pb-2">Platform</th>
                        <th className="pb-2 text-right">Contract</th>
                        <th className="pb-2 text-right">Median Lag</th>
                        <th className="pb-2 text-right">Predicted Delay</th>
                        <th className="pb-2 text-right">30d Leakage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {predictive.paymentDelayPredictions.map((p) => {
                        const lk = predictive.revenueLeakageForecast.find(
                          (x) => x.platform === p.platform,
                        );
                        return (
                          <tr key={p.platform}>
                            <td className="py-2.5 font-semibold text-slate-900">{p.platform}</td>
                            <td className="py-2.5 text-right font-mono">
                              {p.contractedCreditDays}d
                            </td>
                            <td className="py-2.5 text-right font-mono">
                              {p.sampleSize ? p.medianSettlementDays + "d" : "No data"}
                            </td>
                            <td className="py-2.5 text-right font-mono font-bold text-amber-700">
                              {p.sampleSize ? "+" + p.predictedDelayDays + "d" : "—"}
                            </td>
                            <td className="py-2.5 text-right font-mono font-bold text-rose-700">
                              {fmtInr(lk?.predictedNext30dLeakageInr ?? 0)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Claim Recovery Probability & Expected Recovery */}
            <div className="card-corp rounded-2xl p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Intelligent Claim Prioritization &amp; Recovery Probability Estimation
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase">
                      <th className="pb-2">PO / Claim</th>
                      <th className="pb-2">Platform &amp; Issue</th>
                      <th className="pb-2 text-right">Open</th>
                      <th className="pb-2 text-right">Win Prob</th>
                      <th className="pb-2 text-right">Expected Recovery</th>
                      <th className="pb-2 text-right">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {predictive.claimRecoveryPredictions.slice(0, 10).map((c) => (
                      <tr key={c.claimId}>
                        <td className="py-2.5 font-mono font-bold text-slate-900">{c.poNumber}</td>
                        <td className="py-2.5 text-slate-600">
                          {c.platform} · {c.issueType}
                        </td>
                        <td className="py-2.5 text-right font-mono">{fmtInr(c.outstandingInr)}</td>
                        <td className="py-2.5 text-right font-mono font-semibold text-emerald-700">
                          {c.recoveryProbabilityPct}%
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold text-emerald-800">
                          {fmtInr(c.expectedRecoveryInr)}
                        </td>
                        <td className="py-2.5 text-right">
                          <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                            {c.priorityScore}/100
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stockout, Expiry Loss, Margin Alerts & Abnormal Deductions */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="card-corp rounded-2xl p-5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Stockout &amp; Expiry Loss Forecasts
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {predictive.stockoutPredictions.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <p className="font-mono font-bold text-slate-900">
                          {s.platform} {s.darkStoreCode} · {s.internalSku}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {s.onHandUnits} units · DRR {s.dailyRunRate}/d · Est. OOS{" "}
                          {s.predictedStockoutDate}
                        </p>
                      </div>
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                        {s.daysUntilStockout}d cover
                      </span>
                    </div>
                  ))}
                  {predictive.expiryLossForecasts.slice(0, 3).map((e) => (
                    <div
                      key={e.batchId}
                      className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2.5"
                    >
                      <div>
                        <p className="font-mono font-bold text-slate-900">
                          Batch {e.batchNumber} · {e.internalSku}
                        </p>
                        <p className="text-[11px] text-amber-800">
                          {e.remainingShelfLifePct}% life · {e.atRiskUnits} unit(s) at gate risk
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-amber-900">
                        {fmtInr(e.projectedExpiryLossInr)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Abnormal Deductions (MAD) &amp; Margin Deterioration Alerts
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {predictive.abnormalDeductions.slice(0, 4).map((a) => (
                    <div
                      key={a.claimId}
                      className="rounded-xl border border-rose-200 bg-rose-50/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-rose-800">
                          {a.platform} {a.poNumber} · {a.deviationMultiple}× Peer Median
                        </span>
                        <span className="font-mono font-bold text-rose-700">
                          {fmtInr(a.amountInr)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700">{a.explanation}</p>
                    </div>
                  ))}
                  {predictive.marginDeteriorationAlerts.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{m.label}</span>
                        <span className="font-mono font-bold text-amber-800">
                          {fmtInr(m.estimatedMonthlyErosionInr)}/mo
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{m.reason}</p>
                    </div>
                  ))}
                  {predictive.abnormalDeductions.length === 0 &&
                    predictive.marginDeteriorationAlerts.length === 0 && (
                      <p className="text-xs text-slate-500">
                        No statistical deduction anomalies or margin erosion alerts currently
                        detected.
                      </p>
                    )}
                </div>
              </div>
            </div>
          </div>
        ))}

      {/* TAB 3: 13.3 AI Agreement Intelligence */}
      {tab === "agreements" && (
        <div className="space-y-6">
          <div className="card-corp rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileSearch size={18} className="text-emerald-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Commercial Agreement Analyzer &amp; Term Diff Comparator
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs text-slate-600">
                  Annual GMV (₹) for estimates
                  <input
                    type="number"
                    min="1"
                    max="1000000000000"
                    required
                    placeholder="Enter sales"
                    className="ml-2 w-32 rounded-lg border border-slate-300 px-2 py-1.5"
                    value={sales}
                    onChange={(e) => {
                      setSales(e.target.value);
                      setAnalysis(null);
                      setComparison(null);
                    }}
                  />
                </label>
                <select
                  value={agPlatform}
                  onChange={(e) => setAgPlatform(e.target.value as PlatformName)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  {(["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"] as const).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={
                    analyzingAg ||
                    !isFinanceApprover ||
                    !(Number(sales) > 0 && Number(sales) <= 1e12)
                  }
                  onClick={() => void handleAnalyzeAgreement()}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {analyzingAg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <FileDiff size={14} />
                  )}
                  Analyze &amp; Compare
                </button>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-600">The editor starts with example contracts. Replace both texts before reviewing your terms. Annual savings are estimates based on the GMV you enter.</p>
            {!isFinanceApprover && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Commercial agreement risk analysis requires Founder or CA privileges.
              </p>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold text-slate-600 uppercase">
                  Base / Current Contract Text
                </label>
                <textarea
                  rows={7}
                  value={baseText}
                  onChange={(e) => setBaseText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold text-slate-600 uppercase">
                  Candidate Renewal / New Agreement Text
                </label>
                <textarea
                  rows={7}
                  value={agText}
                  onChange={(e) => setAgText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {analysis && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Unfavorable Clauses Flagged ({analysis.unfavorableClauses.length})
                  </h3>
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-rose-700">
                    Risk {analysis.overallRiskScore}/100 ({analysis.riskGrade})
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {analysis.unfavorableClauses.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-rose-900">{u.title}</span>
                        <span className="font-mono font-bold text-rose-700">
                          {fmtInr(u.estimatedAnnualImpactInr)}/yr
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700">{u.explanation}</p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        Extracted: {u.extractedValue} · Model assumption: {u.marketBenchmark}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-corp rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Negotiation Opportunities
                  </h3>
                  <span className="font-mono text-xs font-bold text-emerald-700">
                    Potential savings {fmtInr(analysis.estimatedTotalNegotiableSavingsInr)}/yr
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {analysis.negotiationOpportunities.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-900">{n.lever}</span>
                        <span className="font-mono font-bold text-emerald-700">
                          +{fmtInr(n.estimatedAnnualSavingsInr)}/yr
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700">{n.talkingPoint}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {comparison && (
            <div className="card-corp rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Commercial Term Change Detection
                </h3>
                <span
                  className={`font-mono text-xs font-bold ${
                    comparison.netAnnualizedImpactInr < 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  Estimated annual impact: {fmtInr(comparison.netAnnualizedImpactInr)}/yr
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{comparison.summary}</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase">
                      <th className="pb-2">Commercial Term</th>
                      <th className="pb-2">Current</th>
                      <th className="pb-2">Proposed</th>
                      <th className="pb-2">Change</th>
                      <th className="pb-2 text-right">Annual Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparison.diffs.map((d) => (
                      <tr key={d.termKey}>
                        <td className="py-2 font-semibold text-slate-900">{d.label}</td>
                        <td className="py-2 font-mono">{String(d.baseValue ?? "—")}</td>
                        <td className="py-2 font-mono font-bold">
                          {String(d.candidateValue ?? "—")}
                        </td>
                        <td className="py-2 font-mono text-[10px] font-bold">{d.changeType}</td>
                        <td className="py-2 text-right font-mono font-bold">
                          {d.annualizedImpactInr !== 0 ? fmtInr(d.annualizedImpactInr) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Contract Renewal Reminders */}
          {canReadDashboard && (
            <div className="card-corp rounded-2xl p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Contract Renewal Reminders ({renewals.length})
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {renewals.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{r.name}</p>
                      <p className="text-[11px] text-slate-600">{r.recommendedAction}</p>
                    </div>
                    <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-800">
                      {r.urgency} {r.daysRemaining !== null ? `(${r.daysRemaining}d)` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: 13.4 Intelligent Automation, Human Approval & Accuracy Evaluation */}
      {tab === "automation" && (
        <div className="space-y-6">
          {/* AI Accuracy Scorecard */}
          {accuracy && (
            <div className="card-corp rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gauge size={17} className="text-emerald-700" />
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Historical recovery backtest
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-slate-500">{accuracy.formula}</span>
              </div>
              <p className="my-3 text-xs text-slate-600">
                {accuracy.metrics.evaluatedSampleCount} resolved cases scored from{" "}
                {accuracy.metrics.trackedClaimCount} tracked claims · {accuracy.metrics.manualCount}{" "}
                manual reports ({fmtInr(accuracy.metrics.manualOutcomeInr)}) excluded from scores
                and verified credits.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Approval Acceptance Rate</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                    {accuracy.metrics.acceptanceRatePct !== null
                      ? `${accuracy.metrics.acceptanceRatePct}%`
                      : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Brier score · lower is better</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700">
                    {accuracy.metrics.brierScore !== null
                      ? accuracy.metrics.brierScore.toFixed(3)
                      : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Amount Prediction Accuracy</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700">
                    {accuracy.metrics.avgAmountAccuracyPct !== null
                      ? `${accuracy.metrics.avgAmountAccuracyPct}%`
                      : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    Verified bank credits after prediction
                  </p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-emerald-800">
                    {fmtInr(accuracy.metrics.verifiedValueRealizedInr)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Suggested Recovery Actions */}
          <div className="card-corp rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-emerald-700" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Explainable Suggested Recovery Actions (Human Approval Required)
                </h3>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                ZERO AUTONOMOUS DISPATCH WITHOUT SIGN-OFF
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {suggestions.map((s) => (
                <div
                  key={s.suggestionKey}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        P{s.priorityScore}
                      </span>
                      <p className="text-sm font-bold text-slate-900">{s.title}</p>
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        Est. {fmtInr(s.expectedImpactInr)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{s.rationale}</p>
                    <p className="mt-1 font-mono text-[10px] text-slate-500">{s.formula}</p>
                  </div>
                  {canReadDashboard && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {["DISPATCH_CLAIM", "ESCALATE_DISPUTE", "PREPARE_EVIDENCE"].includes(
                        s.actionType,
                      ) && (
                        <button
                          type="button"
                          disabled={busyId === `prep:${s.targetId}`}
                          onClick={() => void handlePrepareEvidence(s.targetId)}
                          className="btn-ghost inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                        >
                          <ClipboardCheck size={13} /> Prep Evidence
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === s.suggestionKey}
                        onClick={() => void handlePropose(s)}
                        className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <ShieldCheck size={13} /> Propose for Approval
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Prepared Evidence Drawer Card */}
          {evidencePrep && (
            <div className="card-corp rounded-2xl border-emerald-300 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-emerald-700" />
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    Prepared Evidence Pack · {evidencePrep.platform} {evidencePrep.poNumber} (
                    {evidencePrep.readinessPct}% Ready)
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setEvidencePrep(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-5">
                {evidencePrep.checklist.map((item) => (
                  <div
                    key={item.item}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                      item.present
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {item.present ? "✓" : "✕"} {item.item}
                  </div>
                ))}
              </div>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] whitespace-pre-wrap text-slate-700">
                {`Subject: ${evidencePrep.draftEmailSubject}\n\n${evidencePrep.draftEmailBody}`}
              </pre>
            </div>
          )}

          {/* Human Approval Queue */}
          <div className="card-corp rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ShieldAlert size={17} className="text-emerald-700" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Human Approval &amp; Controlled Execution Queue ({decisions.length})
              </h3>
            </div>
            <div className="mt-4 space-y-2.5">
              {decisions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No proposed AI actions yet. Click &ldquo;Propose for Approval&rdquo; above to
                  stage a consequential action for Founder/CA sign-off.
                </p>
              ) : (
                decisions.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          {d.status}
                        </span>
                        <span className="font-bold text-slate-900">{d.title}</span>
                        <span className="font-mono font-bold text-emerald-700">
                          Est. {fmtInr(d.expectedImpactPaisa / 100)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Proposed by {d.proposedByEmail}
                        {d.approvedByEmail ? ` · Decided by ${d.approvedByEmail}` : ""}
                        {d.decisionNote ? ` · "${d.decisionNote}"` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {d.status === "PROPOSED" && isFinanceApprover && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === `dec:${d.id}` || d.proposedByEmail === user?.email}
                            onClick={() => void handleDecide(d.id, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                          >
                            <ThumbsUp size={12} />{" "}
                            {d.proposedByEmail === user?.email
                              ? "Another reviewer required"
                              : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === `dec:${d.id}`}
                            onClick={() => void handleDecide(d.id, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <ThumbsDown size={12} /> Reject
                          </button>
                        </>
                      )}
                      {d.status === "APPROVED" && isFinanceApprover && (
                        <button
                          type="button"
                          disabled={busyId === `exec:${d.id}`}
                          onClick={() => void handleExecute(d.id)}
                          className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
                        >
                          <Play size={12} />{" "}
                          {d.actionType === "DISPATCH_CLAIM"
                            ? "Queue in Claims"
                            : d.actionType === "ESCALATE_DISPUTE"
                              ? "Assign follow-up"
                              : d.actionType === "PREPARE_EVIDENCE"
                                ? "Check evidence"
                                : "Acknowledge only"}
                        </button>
                      )}
                      {d.status === "EXECUTED" && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-700">
                          <Activity size={12} /> EXECUTED
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
