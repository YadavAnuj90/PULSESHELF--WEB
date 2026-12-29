"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Boxes,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Coins,
  Copy,
  Download,
  FileDiff,
  FileSearch,
  FileText,
  Gauge,
  Landmark,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import {
  DetailDrawer,
  Select,
  StatusPill,
  type SelectOption,
  type StatusTone,
} from "@/components/ui-v2";
import { ApiClientError, apiFetch } from "@/lib/api";
import {
  formatInr,
  formatInrDetailed,
  formatPaise,
} from "@/lib/money";
import { normalizeRole } from "@/lib/rbac";
import { dispatchTabChange, useTabSync } from "@/lib/use-tab-sync";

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

const ALLOWED_TABS: readonly TabId[] = [
  "copilot",
  "predictive",
  "agreements",
  "automation",
];

const AGREEMENT_PLATFORM_OPTIONS: SelectOption[] = [
  { value: "Blinkit", label: "Blinkit" },
  { value: "Zepto", label: "Zepto" },
  { value: "Instamart", label: "Swiggy Instamart" },
  { value: "BigBasket", label: "BigBasket" },
  { value: "Minutes", label: "Flipkart Minutes" },
];

const GMV_PRESETS: readonly { label: string; value: string }[] = [
  { label: "₹1Cr", value: "10000000" },
  { label: "₹5Cr", value: "50000000" },
  { label: "₹10Cr", value: "100000000" },
  { label: "₹25Cr", value: "250000000" },
];

const MONOGRAM_INFO: Record<
  PlatformName,
  { code: string; bg: string; fg: string }
> = {
  Blinkit: {
    code: "b",
    bg: "var(--ui-plat-blinkit-bg)",
    fg: "var(--ui-plat-blinkit-fg)",
  },
  Zepto: {
    code: "Z",
    bg: "var(--ui-plat-zepto-bg)",
    fg: "var(--ui-plat-zepto-fg)",
  },
  Instamart: {
    code: "S",
    bg: "var(--ui-plat-instamart-bg)",
    fg: "var(--ui-plat-instamart-fg)",
  },
  BigBasket: {
    code: "bb",
    bg: "var(--ui-plat-bigbasket-bg)",
    fg: "var(--ui-plat-bigbasket-fg)",
  },
  Minutes: {
    code: "F",
    bg: "var(--ui-plat-minutes-bg)",
    fg: "var(--ui-plat-minutes-fg)",
  },
};

function decisionTone(status: DecisionRecord["status"]): StatusTone {
  switch (status) {
    case "EXECUTED":
      return "mint";
    case "APPROVED":
      return "sky";
    case "REJECTED":
      return "coral";
    case "PROPOSED":
      return "amber";
  }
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
  const router = useRouter();
  const activeOrg = me?.activeOrganization;
  const user = me?.user;
  const [tab, setTab] = useState<TabId>("copilot");
  useTabSync<TabId>("/intelligence", ALLOWED_TABS, setTab);

  function selectTab(next: TabId) {
    setTab(next);
    dispatchTabChange("/intelligence", next);
    router.replace(
      next === "copilot" ? "/intelligence" : `/intelligence?tab=${next}`,
      { scroll: false },
    );
  }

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
  const [copiedAnswerIdx, setCopiedAnswerIdx] = useState<number | null>(null);

  // Predictive state
  const [predictive, setPredictive] = useState<PredictiveResponse | null>(null);
  const [loadingPredictive, setLoadingPredictive] = useState(false);

  // Agreements state
  const [sales, setSales] = useState("50000000");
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
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const role = normalizeRole(me?.rbac?.effectiveRole ?? user?.role);
  const isFinanceApprover = role === "founder" || role === "ca";
  const canReadDashboard = isFinanceApprover || role === "ops";
  const loadRecommendations = !canReadDashboard && tab === "automation";

  useEffect(() => {
    if (!activeOrg?.id) return;
    void apiFetch<{ prompts: string[] }>("/api/ai/copilot/prompts")
      .then(({ prompts: list }) => {
        if (list?.length) setPrompts(list);
      })
      .catch(() => {});
  }, [activeOrg?.id]);

  const loadCoreData = useCallback(async () => {
    setLoadingPredictive(true);
    setErrorMsg("");
    try {
      if (!canReadDashboard) {
        const overview = await apiFetch<PredictiveResponse>(
          "/api/ai/predictive/overview",
        );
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
        const accRes = await apiFetch<{ ok: true } & AccuracySummary>(
          "/api/ai/accuracy",
        );
        setAccuracy(accRes);
      }
    } catch (e) {
      setErrorMsg(
        e instanceof ApiClientError ? e.message : "Failed to load AI Intelligence.",
      );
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
        apiFetch<{ ok: true; analysis: AgreementAnalysis }>(
          "/api/ai/agreements/analyze",
          {
            method: "POST",
            body: JSON.stringify({
              platform: agPlatform,
              annualGmvInr: Number(sales),
              title: `${agPlatform} Commercial Renewal Draft`,
              text: agText,
            }),
          },
        ),
        apiFetch<{ ok: true; comparison: AgreementComparison }>(
          "/api/ai/agreements/compare",
          {
            method: "POST",
            body: JSON.stringify({
              platform: agPlatform,
              annualGmvInr: Number(sales),
              baseTitle: `${agPlatform} Current Contract`,
              baseText,
              candidateTitle: `${agPlatform} Proposed Renewal`,
              candidateText: agText,
            }),
          },
        ),
      ]);
      setAnalysis(anRes.analysis);
      setComparison(cmpRes.comparison);
    } catch (e) {
      setErrorMsg(
        e instanceof ApiClientError ? e.message : "Agreement analysis failed.",
      );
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
      setErrorMsg(
        e instanceof ApiClientError ? e.message : "Failed to propose action.",
      );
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
      setErrorMsg(
        e instanceof ApiClientError ? e.message : "Could not prepare evidence pack.",
      );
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
    const blob = new Blob([execReport.markdownReport], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PulseShelf-Executive-Brief-${execReport.asOfDate}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyAnswer(res: CopilotResponse, idx: number) {
    if (typeof navigator === "undefined") return;
    const text = `Q: ${res.question}\n\n${res.answer}\n\nFormula: ${res.formula}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedAnswerIdx(idx);
      setTimeout(() => setCopiedAnswerIdx(null), 1600);
    });
  }

  function copyEvidenceEmail() {
    if (!evidencePrep || typeof navigator === "undefined") return;
    const text = `Subject: ${evidencePrep.draftEmailSubject}\n\n${evidencePrep.draftEmailBody}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1600);
    });
  }

  /* Formatted KPI details */
  const recDet = formatInrDetailed(
    predictive?.summary.expectedRecoveryInr ?? 0,
    { compact: true },
  );
  const leakDet = formatInrDetailed(
    predictive?.summary.predicted30dLeakageInr ?? 0,
    { compact: true },
  );
  const cashDet = formatInrDetailed(
    predictive?.summary.projected30dCashInflowInr ?? 0,
    { compact: true },
  );
  const expDet = formatInrDetailed(
    predictive?.summary.projectedExpiryLossInr ?? 0,
    { compact: true },
  );

  const maxCashBucket = useMemo(() => {
    const vals = (predictive?.cashFlowForecast.buckets ?? []).map(
      (b) => b.totalProjectedInflowInr,
    );
    return Math.max(1, ...vals);
  }, [predictive?.cashFlowForecast.buckets]);

  const maxLeakageForecast = useMemo(() => {
    const vals = (predictive?.revenueLeakageForecast ?? []).map(
      (r) => r.predictedNext30dLeakageInr,
    );
    return Math.max(1, ...vals);
  }, [predictive?.revenueLeakageForecast]);

  const pendingApprovals = decisions.filter(
    (d) => d.status === "PROPOSED" || d.status === "APPROVED",
  ).length;

  return (
    <WorkspacePageFrame
      title="AI intelligence"
      subtitle="Cited finance copilot, 9 predictive models, commercial agreement review, and human-approved automation."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {execReport && (
            <button
              type="button"
              onClick={downloadExecutiveMarkdown}
              className="ui-btn-secondary px-3 text-[12px]"
              style={{ minHeight: "34px" }}
            >
              <Download size={13.5} />
              <span>Executive Brief (.md)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadCoreData()}
            disabled={loadingPredictive}
            className="ui-btn-primary px-3.5 text-[12px]"
            style={{ minHeight: "34px" }}
          >
            <RefreshCw
              size={13.5}
              className={loadingPredictive ? "animate-spin" : ""}
            />
            <span>Refresh Models</span>
          </button>
        </div>
      }
    >
      <div className="min-w-0 max-w-full space-y-4">
        {/* Inline Notices */}
        {banner && (
          <div
            role="status"
            className="ui-surface-1 flex items-center justify-between gap-2 border-l-4 px-4 py-2.5 text-[12.5px] font-medium"
            style={{
              borderLeftColor: "var(--ui-mint-text)",
              backgroundColor: "var(--ui-mint-wash)",
              color: "var(--ui-mint-text)",
            }}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>{banner}</span>
            </span>
            <button
              type="button"
              onClick={() => setBanner("")}
              className="text-[11.5px] underline"
            >
              Dismiss
            </button>
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="ui-surface-1 flex items-center justify-between gap-2 border-l-4 px-4 py-2.5 text-[12.5px] font-medium"
            style={{
              borderLeftColor: "var(--ui-coral-text)",
              backgroundColor: "var(--ui-coral-wash)",
              color: "var(--ui-coral-text)",
            }}
          >
            <span className="flex items-center gap-2">
              <AlertTriangle size={15} />
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg("")}
              className="text-[11.5px] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ROW 1: 4 SEMANTIC GRADIENT HERO KPI CARDS */}
        {predictive && (
          <section
            aria-label="Predictive intelligence summary"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Card 1: Estimated Claim Recovery (Sovereign-Jade Mint Tint) */}
            <button
              type="button"
              onClick={() => selectTab("predictive")}
              className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4 text-left transition-transform hover:-translate-y-0.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                  color: "var(--ui-mint-text)",
                }}
              >
                <Coins size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[12.5px] font-medium"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  Estimated Claim Recovery
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-mint-text)" }}
                    title={recDet.fullText}
                  >
                    {formatInr(predictive.summary.expectedRecoveryInr)}
                  </span>
                  <StatusPill
                    label={`${predictive.summary.avgRecoveryProbabilityPct}% win`}
                    tone="mint"
                    hideIcon
                  />
                </div>
                <p
                  className="mt-1 truncate text-[11.5px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  Probability-weighted across open claims
                </p>
              </div>
            </button>

            {/* Card 2: Predicted 30-Day Leakage (Coral Blush Tint) */}
            <button
              type="button"
              onClick={() => selectTab("predictive")}
              className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4 text-left transition-transform hover:-translate-y-0.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-coral-icon-bg)",
                  color: "var(--ui-coral-text)",
                }}
              >
                <AlertTriangle size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[12.5px] font-medium"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  Predicted 30-Day Leakage
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-coral-text)" }}
                    title={leakDet.fullText}
                  >
                    {formatInr(predictive.summary.predicted30dLeakageInr)}
                  </span>
                  {predictive.summary.abnormalDeductionCount > 0 && (
                    <StatusPill
                      label={`${predictive.summary.abnormalDeductionCount} MAD`}
                      tone="coral"
                    />
                  )}
                </div>
                <p
                  className="mt-1 truncate text-[11.5px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  {predictive.summary.abnormalDeductionCount} abnormal deduction outlier(s)
                </p>
              </div>
            </button>

            {/* Card 3: Scheduled 30-Day Invoices (Cerulean Sky Tint) */}
            <Link
              href={isFinanceApprover ? "/finance" : "/reconciliation"}
              className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4 transition-transform hover:-translate-y-0.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-sky-icon-bg)",
                  color: "var(--ui-sky-text)",
                }}
              >
                <Landmark size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[12.5px] font-medium"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  Invoices Due in 30 Days
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                    title={cashDet.fullText}
                  >
                    {predictive.cashFlowForecast.invoiceCount
                      ? cashDet.text
                      : "No invoices"}
                  </span>
                  <StatusPill
                    label={
                      predictive.cashFlowForecast.invoiceCount
                        ? `${predictive.cashFlowForecast.invoiceCount} open`
                        : "Finance desk"
                    }
                    tone="sky"
                    hideIcon
                  />
                </div>
                <p
                  className="mt-1 truncate text-[11.5px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  {predictive.cashFlowForecast.invoiceCount
                    ? `${formatInr(predictive.cashFlowForecast.overdueReceivablesInr)} overdue receivables`
                    : "Post invoices in Finance desk →"}
                </p>
              </div>
            </Link>

            {/* Card 4: Supply, Stockout & Expiry Exposure (Royal Iris Tint) */}
            <button
              type="button"
              onClick={() => selectTab("predictive")}
              className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4 text-left transition-transform hover:-translate-y-0.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                  color: "var(--ui-brand-text)",
                }}
              >
                <Boxes size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[12.5px] font-medium"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  Supply &amp; Expiry Exposure
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                    title={expDet.fullText}
                  >
                    {expDet.text}
                  </span>
                  {(predictive.summary.criticalStockoutCount > 0 ||
                    predictive.summary.marginAlertCount > 0) && (
                    <StatusPill
                      label={`${predictive.summary.criticalStockoutCount + predictive.summary.marginAlertCount} signals`}
                      tone="amber"
                      hideIcon
                    />
                  )}
                </div>
                <p
                  className="mt-1 truncate text-[11.5px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  {predictive.summary.criticalStockoutCount} stockout risk(s) ·{" "}
                  {predictive.summary.marginAlertCount} margin alert(s)
                </p>
              </div>
            </button>
          </section>
        )}

        {/* STUDIO 4-TAB SWITCHER + GOVERNANCE DISCLOSURE */}
        <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5">
          <div
            role="tablist"
            aria-label="AI Intelligence workspaces"
            className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl p-1"
            style={{ backgroundColor: "var(--ui-surface-2)" }}
          >
            {(
              [
                {
                  id: "copilot" as const,
                  label: "Finance Copilot",
                  icon: Sparkles,
                  badge: copilotHistory.length ? String(copilotHistory.length) : "Cited",
                },
                {
                  id: "predictive" as const,
                  label: "Predictive Radar",
                  icon: TrendingUp,
                  badge: "9",
                },
                {
                  id: "agreements" as const,
                  label: "Agreement AI",
                  icon: FileSearch,
                  badge: renewals.length ? String(renewals.length) : "Diff",
                },
                {
                  id: "automation" as const,
                  label: "Automation",
                  icon: ShieldCheck,
                  badge: String(suggestions.length + pendingApprovals),
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectTab(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold transition-all"
                  style={{
                    backgroundColor: active
                      ? "var(--ui-brand-bg)"
                      : "transparent",
                    color: active
                      ? "var(--ui-on-brand)"
                      : "var(--ui-text-muted)",
                    boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                  }}
                >
                  <Icon size={13.5} />
                  <span>{item.label}</span>
                  <span
                    className="ui-font-mono rounded-full px-1.5 py-0.2 text-[10.5px]"
                    style={{
                      backgroundColor: active
                        ? "var(--ui-rail-surface-hover)"
                        : "var(--ui-surface-3)",
                      color: active
                        ? "var(--ui-on-brand)"
                        : "var(--ui-text-subtle)",
                    }}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <p
            className="text-[11.5px] leading-4"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            Grounded in workspace records · Consequential actions require human sign-off.
          </p>
        </div>

        {/* =================================================================
            TAB 1: AI FINANCE COPILOT STUDIO
            ================================================================= */}
        {tab === "copilot" && (
          <div className="space-y-4">
            {/* Luminous AI Command Composer */}
            <section
              className="ui-surface-1 overflow-hidden p-5"
              style={{
                background: "var(--ui-kpi-brand-bg)",
                borderColor: "var(--ui-kpi-brand-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      background: "var(--ui-rail-active-bg)",
                      boxShadow: "var(--ui-rail-active-shadow)",
                      color: "var(--ui-on-brand)",
                    }}
                  >
                    <Bot size={18} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        className="text-[15.5px] font-semibold tracking-tight"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        Finance Copilot
                      </h2>
                      <StatusPill
                        label="Cited ledger records"
                        tone="mint"
                      />
                    </div>
                    <p
                      className="text-[12px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Ask plain-English questions across payouts, deductions, SKUs, overdue receivables, and cash-flow horizons.
                    </p>
                  </div>
                </div>

                {copilotHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCopilotHistory([])}
                    className="ui-btn-secondary px-2.5 text-[12px]"
                    style={{ minHeight: "32px" }}
                  >
                    <Trash2 size={13} />
                    <span>Clear thread ({copilotHistory.length})</span>
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAsk();
                }}
                className="mt-4 flex flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Sparkles
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
                    style={{ color: "var(--ui-brand-text)" }}
                  />
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask: Why did my Blinkit profitability decrease? Which deductions should I dispute today?"
                    aria-label="Ask Finance Copilot"
                    className="ui-control w-full pr-4 pl-10 text-[13.5px]"
                    style={{
                      minHeight: "42px",
                      backgroundColor: "var(--ui-surface-1)",
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="ui-btn-primary shrink-0 px-5 text-[13px]"
                  style={{ minHeight: "42px" }}
                >
                  {asking ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  <span>Ask Copilot</span>
                </button>
              </form>

              {/* Executive Prompt Chips */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  Try asking:
                </span>
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={asking}
                    onClick={() => void handleAsk(p)}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-left text-[12px] font-medium transition-colors"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-1)",
                      color: "var(--ui-text-primary)",
                    }}
                  >
                    <span className="truncate">{p}</span>
                    <ArrowUpRight
                      size={12}
                      className="shrink-0"
                      style={{ color: "var(--ui-brand-text)" }}
                    />
                  </button>
                ))}
              </div>
            </section>

            {/* Conversational Cited Answers Thread */}
            {copilotHistory.map((res, idx) => (
              <article
                key={`${res.intent}-${idx}`}
                className="ui-surface-1 overflow-hidden p-5"
              >
                <div
                  className="flex flex-wrap items-start justify-between gap-3 border-b pb-3.5"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill label={res.intent} tone="brand" hideIcon />
                      <StatusPill
                        label={`${res.confidencePct}% grounded`}
                        tone={res.confidencePct >= 80 ? "mint" : "amber"}
                      />
                      {res.cogsRestricted && (
                        <StatusPill
                          label="COGS masked by role"
                          tone="neutral"
                          hideIcon
                        />
                      )}
                    </div>
                    <h3
                      className="mt-2 text-[15px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      &ldquo;{res.question}&rdquo;
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyAnswer(res, idx)}
                      className="ui-btn-secondary px-2.5 text-[11.5px]"
                      style={{ minHeight: "30px" }}
                    >
                      {copiedAnswerIdx === idx ? (
                        <Check
                          size={12.5}
                          style={{ color: "var(--ui-mint-text)" }}
                        />
                      ) : (
                        <Copy size={12.5} />
                      )}
                      <span>{copiedAnswerIdx === idx ? "Copied" : "Copy"}</span>
                    </button>
                    {res.recommendedRoute && (
                      <Link
                        href={res.recommendedRoute}
                        className="ui-btn-primary px-3 text-[11.5px]"
                        style={{ minHeight: "30px" }}
                      >
                        <span>Open desk</span>
                        <ArrowRight size={12.5} />
                      </Link>
                    )}
                  </div>
                </div>

                <p
                  className="mt-3.5 text-[13.5px] leading-relaxed"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  {res.answer}
                </p>

                {res.keyMetrics.length > 0 && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {res.keyMetrics.map((km) => (
                      <div
                        key={km.label}
                        className="rounded-xl border px-3.5 py-2.5"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <p
                          className="text-[11px] font-medium"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {km.label}
                        </p>
                        <p
                          className="ui-font-mono mt-0.5 text-[15px] font-bold tabular-nums"
                          style={{
                            color:
                              km.tone === "emerald"
                                ? "var(--ui-mint-text)"
                                : km.tone === "rose"
                                  ? "var(--ui-coral-text)"
                                  : km.tone === "amber"
                                    ? "var(--ui-amber-text)"
                                    : "var(--ui-text-primary)",
                          }}
                        >
                          {km.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="ui-font-mono mt-4 rounded-xl border px-3.5 py-2.5 text-[11.5px]"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: "var(--ui-surface-2)",
                    color: "var(--ui-text-muted)",
                  }}
                >
                  <strong style={{ color: "var(--ui-text-primary)" }}>
                    Calculation:{" "}
                  </strong>
                  {res.formula}
                </div>

                {res.evidenceRefs.length > 0 && (
                  <div className="mt-4">
                    <p
                      className="text-[11px] font-semibold"
                      style={{ color: "var(--ui-text-subtle)" }}
                    >
                      Cited workspace records ({res.evidenceRefs.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {res.evidenceRefs.map((ref) => (
                        <Link
                          key={`${ref.collection}-${ref.id}`}
                          href={ref.route || res.recommendedRoute || "/reconciliation"}
                          className="ui-font-mono inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition-opacity hover:opacity-90"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-mint-wash)",
                            color: "var(--ui-mint-text)",
                          }}
                        >
                          <span>{ref.label}</span>
                          {ref.amountPaisa !== undefined && (
                            <span>({formatPaise(ref.amountPaisa)})</span>
                          )}
                          <ArrowUpRight size={12} />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {res.suggestedFollowUps?.length > 0 && (
                  <div
                    className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3"
                    style={{ borderColor: "var(--ui-rule)" }}
                  >
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: "var(--ui-text-subtle)" }}
                    >
                      Follow-ups:
                    </span>
                    {res.suggestedFollowUps.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => void handleAsk(f)}
                        className="rounded-full border px-2.5 py-1 text-[11.5px] font-medium"
                        style={{
                          borderColor: "var(--ui-rule)",
                          color: "var(--ui-brand-text)",
                        }}
                      >
                        {f} →
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}

            {/* Personalized Executive Brief + Priority Decisions Bento */}
            {execReport && (
              <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
                <section className="ui-surface-1 min-w-0 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusPill
                        label={`Personalized ${execReport.persona} Brief · ${execReport.asOfDate}`}
                        tone="mint"
                      />
                      <StatusPill
                        label={
                          execReport.cogsIncluded
                            ? "Full P&L Access"
                            : "COGS Masked by Role"
                        }
                        tone="neutral"
                        hideIcon
                      />
                    </div>
                    <button
                      type="button"
                      onClick={downloadExecutiveMarkdown}
                      className="text-[12px] font-semibold hover:underline"
                      style={{ color: "var(--ui-brand-text)" }}
                    >
                      Export .md →
                    </button>
                  </div>

                  <p
                    className="mt-3 text-[14.5px] font-semibold leading-snug"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {execReport.headline}
                  </p>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {execReport.sections.map((sec, i) => (
                      <div
                        key={sec.title}
                        className="rounded-xl border p-3.5"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="ui-font-mono flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold"
                            style={{
                              backgroundColor: "var(--ui-brand-wash)",
                              color: "var(--ui-brand-text)",
                            }}
                          >
                            {i + 1}
                          </span>
                          <p
                            className="text-[12.5px] font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {sec.title.replace(/^\d+\.\s*/, "")}
                          </p>
                        </div>
                        <p
                          className="mt-1.5 text-[12px] leading-relaxed"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {sec.narrative}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Right: Top AI-Surfaced Decisions Today */}
                <section className="ui-surface-1 flex min-w-0 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: "var(--ui-brand-wash)",
                            color: "var(--ui-brand-text)",
                          }}
                        >
                          <Zap size={14} />
                        </span>
                        <h3
                          className="text-[14px] font-semibold"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          Recommended Actions Today
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectTab("automation")}
                        className="text-[12px] font-semibold hover:underline"
                        style={{ color: "var(--ui-brand-text)" }}
                      >
                        Queue ({suggestions.length}) →
                      </button>
                    </div>

                    <div className="mt-3.5 space-y-2.5">
                      {suggestions.slice(0, 3).map((s) => (
                        <div
                          key={s.suggestionKey}
                          className="rounded-xl border p-3"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <StatusPill
                              label={`P${s.priorityScore}`}
                              tone={s.priorityScore >= 80 ? "coral" : "amber"}
                              hideIcon
                            />
                            <span
                              className="ui-font-mono text-[12.5px] font-bold tabular-nums"
                              style={{ color: "var(--ui-mint-text)" }}
                            >
                              {formatInr(s.expectedImpactInr)}
                            </span>
                          </div>
                          <p
                            className="mt-1.5 text-[12.5px] font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {s.title}
                          </p>
                          <p
                            className="mt-0.5 line-clamp-2 text-[11.5px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {s.rationale}
                          </p>
                        </div>
                      ))}

                      {suggestions.length === 0 &&
                        (execReport.topDecisionsToday ?? []).map((line) => (
                          <div
                            key={line}
                            className="rounded-xl border p-3 text-[12px]"
                            style={{
                              borderColor: "var(--ui-rule)",
                              backgroundColor: "var(--ui-surface-2)",
                              color: "var(--ui-text-primary)",
                            }}
                          >
                            {line}
                          </div>
                        ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectTab("automation")}
                    className="ui-btn-secondary mt-4 w-full text-[12px]"
                    style={{ minHeight: "34px" }}
                  >
                    <span>Review &amp; approve recovery actions</span>
                    <ArrowRight size={13} />
                  </button>
                </section>
              </div>
            )}
          </div>
        )}

        {/* =================================================================
            TAB 2: PREDICTIVE INTELLIGENCE RADAR (9 MODELS)
            ================================================================= */}
        {tab === "predictive" &&
          (!predictive ? (
            loadingPredictive ? (
              <WorkspaceSectionLoader label="Computing 9 predictive FinOps models..." />
            ) : (
              <button
                type="button"
                className="ui-btn-secondary"
                onClick={() => void loadCoreData()}
              >
                Retry Predictive Radar
              </button>
            )
          ) : (
            <div className="space-y-4">
              {/* Cash Flow Horizon Bars + Marketplace Delay & Leakage Matrix */}
              <div className="grid gap-4 xl:grid-cols-[1fr_1.25fr]">
                <section className="ui-surface-1 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3
                        className="text-[14.5px] font-semibold"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        Cash-Flow &amp; Claim Recovery Horizon
                      </h3>
                      <p
                        className="ui-font-mono mt-0.5 text-[11px]"
                        style={{ color: "var(--ui-text-subtle)" }}
                      >
                        {predictive.cashFlowForecast.formula}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {predictive.cashFlowForecast.buckets.map((b) => {
                      const barPct =
                        b.totalProjectedInflowInr > 0
                          ? Math.max(
                              6,
                              Math.round(
                                (b.totalProjectedInflowInr * 100) / maxCashBucket,
                              ),
                            )
                          : 0;
                      return (
                        <div
                          key={b.horizonDays}
                          className="rounded-xl border p-3"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                          }}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className="ui-font-mono text-[11.5px] font-semibold"
                              style={{ color: "var(--ui-text-primary)" }}
                            >
                              Next {b.horizonDays} days
                            </span>
                            <span
                              className="ui-font-mono text-[14px] font-bold tabular-nums"
                              style={{ color: "var(--ui-mint-text)" }}
                            >
                              {formatInr(b.totalProjectedInflowInr)}
                            </span>
                          </div>
                          <div
                            className="mt-2 h-2 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: "var(--ui-surface-3)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${barPct}%`,
                                backgroundColor: "var(--ui-brand-bg)",
                              }}
                            />
                          </div>
                          <div
                            className="mt-1.5 flex items-center justify-between text-[11px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            <span>
                              {b.openItemCount} scheduled invoices (
                              {formatPaise(b.expectedPayoutInflowPaisa)})
                            </span>
                            <span>
                              Claim est. {formatPaise(b.expectedClaimRecoveryPaisa)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="ui-surface-1 overflow-hidden">
                  <div
                    className="border-b px-5 py-3.5"
                    style={{ borderColor: "var(--ui-rule)" }}
                  >
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Marketplace Payment Delay &amp; 30-Day Leakage Forecast
                    </h3>
                    <p
                      className="text-[12px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Settlement lag vs. contracted credit terms and projected deduction exposure.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full whitespace-nowrap text-left text-[12.5px]">
                      <thead>
                        <tr
                          className="border-b text-[11px]"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                            color: "var(--ui-text-muted)",
                          }}
                        >
                          <th className="px-4 py-2.5 font-semibold">Marketplace</th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Contract
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Median Lag
                          </th>
                          <th className="px-3 py-2.5 text-center font-semibold">
                            Delay Risk
                          </th>
                          <th className="px-4 py-2.5 text-right font-semibold">
                            30d Leakage
                          </th>
                        </tr>
                      </thead>
                      <tbody
                        className="divide-y"
                        style={{ borderColor: "var(--ui-rule)" }}
                      >
                        {predictive.paymentDelayPredictions.map((p) => {
                          const lk = predictive.revenueLeakageForecast.find(
                            (x) => x.platform === p.platform,
                          );
                          const leakVal = lk?.predictedNext30dLeakageInr ?? 0;
                          const leakBarPct =
                            leakVal > 0
                              ? Math.max(
                                  8,
                                  Math.round((leakVal * 100) / maxLeakageForecast),
                                )
                              : 0;
                          const badge = MONOGRAM_INFO[p.platform];
                          return (
                            <tr key={p.platform}>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold"
                                    style={{
                                      backgroundColor: badge.bg,
                                      color: badge.fg,
                                    }}
                                  >
                                    {badge.code}
                                  </span>
                                  <span
                                    className="font-semibold"
                                    style={{ color: "var(--ui-text-primary)" }}
                                  >
                                    {p.platform}
                                  </span>
                                </div>
                              </td>
                              <td
                                className="ui-font-mono px-3 py-3 text-right"
                                style={{ color: "var(--ui-text-muted)" }}
                              >
                                {p.contractedCreditDays}d
                              </td>
                              <td
                                className="ui-font-mono px-3 py-3 text-right"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {p.sampleSize
                                  ? `${p.medianSettlementDays}d (+${p.predictedDelayDays}d)`
                                  : "No data"}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <StatusPill
                                  label={p.riskLevel}
                                  tone={
                                    p.riskLevel === "HIGH"
                                      ? "coral"
                                      : p.riskLevel === "MEDIUM"
                                        ? "amber"
                                        : "mint"
                                  }
                                  hideIcon
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex flex-col items-end gap-1">
                                  <span
                                    className="ui-font-mono font-bold tabular-nums"
                                    style={{
                                      color:
                                        leakVal > 0
                                          ? "var(--ui-coral-text)"
                                          : "var(--ui-text-subtle)",
                                    }}
                                  >
                                    {formatInr(leakVal)}
                                  </span>
                                  {leakVal > 0 && (
                                    <div
                                      className="h-1 w-20 overflow-hidden rounded-full"
                                      style={{
                                        backgroundColor: "var(--ui-surface-3)",
                                      }}
                                    >
                                      <div
                                        className="h-full rounded-full"
                                        style={{
                                          width: `${leakBarPct}%`,
                                          backgroundColor:
                                            "var(--ui-coral-text)",
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Claim Recovery Probability Leaderboard */}
              <section className="ui-surface-1 overflow-hidden">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  <div>
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Intelligent Claim Prioritization &amp; Win Probability
                    </h3>
                    <p
                      className="text-[12px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Ranked by SLA urgency, evidence completeness, and historical platform win rate.
                    </p>
                  </div>
                  <Link
                    href="/claims"
                    className="text-[12px] font-semibold hover:underline"
                    style={{ color: "var(--ui-brand-text)" }}
                  >
                    Open Claims Desk →
                  </Link>
                </div>

                {predictive.claimRecoveryPredictions.length === 0 ? (
                  <p
                    className="px-5 py-6 text-[13px]"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    No open claims scored right now. Import settlement reports to score recovery probability.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-[12.5px]">
                      <thead>
                        <tr
                          className="border-b text-[11px]"
                          style={{
                            borderColor: "var(--ui-rule)",
                            backgroundColor: "var(--ui-surface-2)",
                            color: "var(--ui-text-muted)",
                          }}
                        >
                          <th className="px-4 py-2.5 font-semibold">PO / Claim</th>
                          <th className="px-3 py-2.5 font-semibold">
                            Marketplace &amp; Issue
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Open Amount
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            Win Probability
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Expected Recovery
                          </th>
                          <th className="px-4 py-2.5 text-right font-semibold">
                            Priority
                          </th>
                        </tr>
                      </thead>
                      <tbody
                        className="divide-y"
                        style={{ borderColor: "var(--ui-rule)" }}
                      >
                        {predictive.claimRecoveryPredictions
                          .slice(0, 10)
                          .map((c) => (
                            <tr key={c.claimId}>
                              <td className="px-4 py-3">
                                <span
                                  className="ui-font-mono font-bold"
                                  style={{ color: "var(--ui-text-primary)" }}
                                >
                                  {c.poNumber}
                                </span>
                                <span
                                  className="block text-[11px]"
                                  style={{ color: "var(--ui-text-subtle)" }}
                                >
                                  {c.hoursRemaining}h SLA · {c.evidenceReadinessPct}% proof
                                </span>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className="font-medium"
                                  style={{ color: "var(--ui-text-primary)" }}
                                >
                                  {c.platform}
                                </span>
                                <span
                                  className="block max-w-xs truncate text-[11.5px]"
                                  style={{ color: "var(--ui-text-muted)" }}
                                >
                                  {c.issueType}
                                </span>
                              </td>
                              <td
                                className="ui-font-mono px-3 py-3 text-right tabular-nums"
                                style={{ color: "var(--ui-text-primary)" }}
                              >
                                {formatInr(c.outstandingInr)}
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex items-center gap-2">
                                  <div
                                    className="h-1.5 w-16 overflow-hidden rounded-full"
                                    style={{
                                      backgroundColor: "var(--ui-surface-3)",
                                    }}
                                  >
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${c.recoveryProbabilityPct}%`,
                                        backgroundColor:
                                          c.recoveryProbabilityPct >= 60
                                            ? "var(--ui-mint-text)"
                                            : "var(--ui-amber-text)",
                                      }}
                                    />
                                  </div>
                                  <span
                                    className="ui-font-mono text-[12px] font-semibold"
                                    style={{ color: "var(--ui-mint-text)" }}
                                  >
                                    {c.recoveryProbabilityPct}%
                                  </span>
                                </div>
                              </td>
                              <td
                                className="ui-font-mono px-3 py-3 text-right font-bold tabular-nums"
                                style={{ color: "var(--ui-mint-text)" }}
                              >
                                {formatInr(c.expectedRecoveryInr)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <StatusPill
                                  label={`${c.priorityScore}/100`}
                                  tone={
                                    c.priorityScore >= 75
                                      ? "coral"
                                      : c.priorityScore >= 50
                                        ? "amber"
                                        : "brand"
                                  }
                                  hideIcon
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Stockout/Expiry + MAD Outliers & Margin Alerts */}
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="ui-surface-1 p-5">
                  <h3
                    className="text-[14.5px] font-semibold"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    Stockout &amp; FEFO Shelf-Life Forecasts
                  </h3>
                  <div className="mt-3 space-y-2.5 text-[12px]">
                    {predictive.stockoutPredictions.slice(0, 4).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div className="min-w-0">
                          <p
                            className="ui-font-mono truncate font-bold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {s.platform} {s.darkStoreCode} · {s.internalSku}
                          </p>
                          <p
                            className="text-[11px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {s.onHandUnits} units · DRR {s.dailyRunRate}/d · OOS{" "}
                            {s.predictedStockoutDate}
                          </p>
                        </div>
                        <StatusPill
                          label={`${s.daysUntilStockout}d cover`}
                          tone="coral"
                        />
                      </div>
                    ))}
                    {predictive.expiryLossForecasts.slice(0, 3).map((e) => (
                      <div
                        key={e.batchId}
                        className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-amber-wash)",
                        }}
                      >
                        <div className="min-w-0">
                          <p
                            className="ui-font-mono truncate font-bold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            Batch {e.batchNumber} · {e.internalSku}
                          </p>
                          <p
                            className="text-[11px]"
                            style={{ color: "var(--ui-amber-text)" }}
                          >
                            {e.remainingShelfLifePct}% life · {e.atRiskUnits} unit(s) at gate risk
                          </p>
                        </div>
                        <span
                          className="ui-font-mono font-bold tabular-nums"
                          style={{ color: "var(--ui-amber-text)" }}
                        >
                          {formatInr(e.projectedExpiryLossInr)}
                        </span>
                      </div>
                    ))}
                    {predictive.stockoutPredictions.length === 0 &&
                      predictive.expiryLossForecasts.length === 0 && (
                        <p style={{ color: "var(--ui-text-muted)" }}>
                          No immediate dark-store stockouts or warehouse FEFO shelf-life risks flagged.
                        </p>
                      )}
                  </div>
                </section>

                <section className="ui-surface-1 p-5">
                  <h3
                    className="text-[14.5px] font-semibold"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    Abnormal Deductions (MAD) &amp; Margin Erosion Alerts
                  </h3>
                  <div className="mt-3 space-y-2.5 text-[12px]">
                    {predictive.abnormalDeductions.slice(0, 4).map((a) => (
                      <div
                        key={a.claimId}
                        className="rounded-xl border p-3"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-coral-wash)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="ui-font-mono font-bold"
                            style={{ color: "var(--ui-coral-text)" }}
                          >
                            {a.platform} {a.poNumber} · {a.deviationMultiple}× Peer Median
                          </span>
                          <span
                            className="ui-font-mono font-bold tabular-nums"
                            style={{ color: "var(--ui-coral-text)" }}
                          >
                            {formatInr(a.amountInr)}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11.5px]"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {a.explanation}
                        </p>
                      </div>
                    ))}
                    {predictive.marginDeteriorationAlerts.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border p-3"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {m.label}
                          </span>
                          <span
                            className="ui-font-mono font-bold tabular-nums"
                            style={{ color: "var(--ui-amber-text)" }}
                          >
                            {formatInr(m.estimatedMonthlyErosionInr)}/mo
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11.5px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {m.reason}
                        </p>
                      </div>
                    ))}
                    {predictive.abnormalDeductions.length === 0 &&
                      predictive.marginDeteriorationAlerts.length === 0 && (
                        <p style={{ color: "var(--ui-text-muted)" }}>
                          No statistical deduction anomalies or margin erosion alerts detected.
                        </p>
                      )}
                  </div>
                </section>
              </div>
            </div>
          ))}

        {/* =================================================================
            TAB 3: COMMERCIAL AGREEMENT AI & TERM DIFF COMPARATOR
            ================================================================= */}
        {tab === "agreements" && (
          <div className="space-y-4">
            <section className="ui-surface-1 p-5">
              <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <FileSearch
                      size={17}
                      style={{ color: "var(--ui-brand-text)" }}
                    />
                    <h2
                      className="text-[15px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Commercial Agreement Analyzer &amp; Term Diff Studio
                    </h2>
                  </div>
                  <p
                    className="mt-0.5 text-[12px]"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    Compare current vs. proposed vendor terms, flag unfavorable clauses, and model annualized rupee impact.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-[11.5px] font-medium"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Annual GMV (₹):
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="1000000000000"
                      value={sales}
                      onChange={(e) => {
                        setSales(e.target.value);
                        setAnalysis(null);
                        setComparison(null);
                      }}
                      aria-label="Annual GMV in INR"
                      className="ui-control ui-font-mono w-32 px-2.5 text-[12.5px]"
                      style={{ minHeight: "34px" }}
                    />
                    <div className="hidden items-center gap-1 sm:flex">
                      {GMV_PRESETS.map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => {
                            setSales(p.value);
                            setAnalysis(null);
                            setComparison(null);
                          }}
                          className="rounded-md border px-2 py-1 text-[11px] font-semibold"
                          style={{
                            borderColor:
                              sales === p.value
                                ? "var(--ui-brand-text)"
                                : "var(--ui-rule)",
                            backgroundColor:
                              sales === p.value
                                ? "var(--ui-brand-wash)"
                                : "var(--ui-surface-2)",
                            color:
                              sales === p.value
                                ? "var(--ui-brand-text)"
                                : "var(--ui-text-muted)",
                          }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-40">
                    <Select
                      value={agPlatform}
                      onChange={(v) => setAgPlatform(v as PlatformName)}
                      options={AGREEMENT_PLATFORM_OPTIONS}
                      size="sm"
                      ariaLabel="Select agreement marketplace"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBaseText(SAMPLE_AGREEMENT_BASE);
                      setAgText(SAMPLE_AGREEMENT_NEW);
                      setAnalysis(null);
                      setComparison(null);
                    }}
                    className="ui-btn-secondary px-2.5 text-[12px]"
                    style={{ minHeight: "34px" }}
                    title="Reset sample contract text"
                  >
                    <RotateCcw size={13} />
                    <span>Sample</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      analyzingAg ||
                      !isFinanceApprover ||
                      !(Number(sales) > 0 && Number(sales) <= 1e12)
                    }
                    onClick={() => void handleAnalyzeAgreement()}
                    className="ui-btn-primary px-4 text-[12.5px]"
                    style={{ minHeight: "34px" }}
                  >
                    {analyzingAg ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <FileDiff size={14} />
                    )}
                    <span>Analyze &amp; Compare</span>
                  </button>
                </div>
              </div>

              {!isFinanceApprover && (
                <div
                  className="mt-3 rounded-xl border px-3.5 py-2 text-[12px]"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: "var(--ui-amber-wash)",
                    color: "var(--ui-amber-text)",
                  }}
                >
                  Commercial agreement risk analysis requires Founder or CA / Finance privileges.
                </div>
              )}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label
                    className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    <span>Current / Base Vendor Contract</span>
                    <span className="ui-font-mono text-[10.5px]">
                      {baseText.split("\n").length} lines
                    </span>
                  </label>
                  <textarea
                    rows={8}
                    value={baseText}
                    onChange={(e) => setBaseText(e.target.value)}
                    className="ui-control ui-font-mono w-full p-3 text-[12px] leading-relaxed"
                    style={{ backgroundColor: "var(--ui-surface-2)" }}
                  />
                </div>
                <div>
                  <label
                    className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    <span>Candidate Renewal / Proposed Draft</span>
                    <span className="ui-font-mono text-[10.5px]">
                      {agText.split("\n").length} lines
                    </span>
                  </label>
                  <textarea
                    rows={8}
                    value={agText}
                    onChange={(e) => setAgText(e.target.value)}
                    className="ui-control ui-font-mono w-full p-3 text-[12px] leading-relaxed"
                    style={{ backgroundColor: "var(--ui-surface-2)" }}
                  />
                </div>
              </div>
            </section>

            {analysis && (
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="ui-surface-1 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Unfavorable Clauses Flagged ({analysis.unfavorableClauses.length})
                    </h3>
                    <StatusPill
                      label={`Risk ${analysis.overallRiskScore}/100 (${analysis.riskGrade})`}
                      tone={analysis.overallRiskScore >= 60 ? "coral" : "amber"}
                    />
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {analysis.unfavorableClauses.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-xl border p-3.5 text-[12px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-coral-wash)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {u.title}
                          </span>
                          <span
                            className="ui-font-mono font-bold tabular-nums"
                            style={{ color: "var(--ui-coral-text)" }}
                          >
                            {formatInr(u.estimatedAnnualImpactInr)}/yr
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11.5px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {u.explanation}
                        </p>
                        <p
                          className="ui-font-mono mt-1 text-[10.5px]"
                          style={{ color: "var(--ui-text-subtle)" }}
                        >
                          Extracted: {u.extractedValue} · Benchmark: {u.marketBenchmark}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="ui-surface-1 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Negotiation Playbook &amp; Levers
                    </h3>
                    <StatusPill
                      label={`+${formatInr(analysis.estimatedTotalNegotiableSavingsInr, { compact: true })}/yr target`}
                      tone="mint"
                    />
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {analysis.negotiationOpportunities.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border p-3.5 text-[12px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-mint-wash)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {n.lever}
                          </span>
                          <span
                            className="ui-font-mono font-bold tabular-nums"
                            style={{ color: "var(--ui-mint-text)" }}
                          >
                            +{formatInr(n.estimatedAnnualSavingsInr)}/yr
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11.5px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {n.talkingPoint}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {comparison && (
              <section className="ui-surface-1 overflow-hidden">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
                  style={{ borderColor: "var(--ui-rule)" }}
                >
                  <div>
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Commercial Term Change Detection
                    </h3>
                    <p
                      className="text-[12px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      {comparison.summary}
                    </p>
                  </div>
                  <StatusPill
                    label={`Net annual impact: ${formatInr(comparison.netAnnualizedImpactInr)}/yr`}
                    tone={comparison.netAnnualizedImpactInr < 0 ? "coral" : "mint"}
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-[12.5px]">
                    <thead>
                      <tr
                        className="border-b text-[11px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                          color: "var(--ui-text-muted)",
                        }}
                      >
                        <th className="px-4 py-2.5 font-semibold">
                          Commercial Term
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Current</th>
                        <th className="px-3 py-2.5 font-semibold">Proposed</th>
                        <th className="px-3 py-2.5 font-semibold">Change</th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                          Annual Impact
                        </th>
                      </tr>
                    </thead>
                    <tbody
                      className="divide-y"
                      style={{ borderColor: "var(--ui-rule)" }}
                    >
                      {comparison.diffs.map((d) => (
                        <tr key={d.termKey}>
                          <td
                            className="px-4 py-2.5 font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {d.label}
                          </td>
                          <td
                            className="ui-font-mono px-3 py-2.5"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {String(d.baseValue ?? "—")}
                          </td>
                          <td
                            className="ui-font-mono px-3 py-2.5 font-bold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {String(d.candidateValue ?? "—")}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusPill
                              label={d.changeType}
                              tone={
                                d.annualizedImpactInr < 0
                                  ? "coral"
                                  : d.annualizedImpactInr > 0
                                    ? "mint"
                                    : "neutral"
                              }
                              hideIcon
                            />
                          </td>
                          <td
                            className="ui-font-mono px-4 py-2.5 text-right font-bold tabular-nums"
                            style={{
                              color:
                                d.annualizedImpactInr < 0
                                  ? "var(--ui-coral-text)"
                                  : d.annualizedImpactInr > 0
                                    ? "var(--ui-mint-text)"
                                    : "var(--ui-text-subtle)",
                            }}
                          >
                            {d.annualizedImpactInr !== 0
                              ? formatInr(d.annualizedImpactInr)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {canReadDashboard && (
              <section className="ui-surface-1 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock3
                      size={16}
                      style={{ color: "var(--ui-brand-text)" }}
                    />
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Contract &amp; Rate-Card Renewal Watch ({renewals.length})
                    </h3>
                  </div>
                  <Link
                    href="/margins"
                    className="text-[12px] font-semibold hover:underline"
                    style={{ color: "var(--ui-brand-text)" }}
                  >
                    Rate cards →
                  </Link>
                </div>

                {renewals.length === 0 ? (
                  <p
                    className="mt-2.5 text-[12.5px]"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    No expiring commercial rate cards within the next 30 days.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2 text-[12.5px]">
                    {renewals.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div>
                          <p
                            className="font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {r.name}
                          </p>
                          <p
                            className="text-[11.5px]"
                            style={{ color: "var(--ui-text-muted)" }}
                          >
                            {r.recommendedAction}
                          </p>
                        </div>
                        <StatusPill
                          label={`${r.urgency}${r.daysRemaining !== null ? ` · ${r.daysRemaining}d` : ""}`}
                          tone={
                            r.daysRemaining !== null && r.daysRemaining <= 14
                              ? "coral"
                              : "amber"
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* =================================================================
            TAB 4: CONTROLLED AUTOMATION, MAKER-CHECKER & BACKTEST ACCURACY
            ================================================================= */}
        {tab === "automation" && (
          <div className="space-y-4">
            {/* Historical Backtest & Calibration Scorecard */}
            {accuracy && (
              <section className="ui-surface-1 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gauge
                      size={17}
                      style={{ color: "var(--ui-mint-text)" }}
                    />
                    <h3
                      className="text-[14.5px] font-semibold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      Historical Recovery Backtest &amp; Calibration
                    </h3>
                  </div>
                  <span
                    className="ui-font-mono text-[11px]"
                    style={{ color: "var(--ui-text-subtle)" }}
                  >
                    {accuracy.formula}
                  </span>
                </div>
                <p
                  className="mt-1.5 text-[12px]"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  {accuracy.metrics.evaluatedSampleCount} resolved cases scored from{" "}
                  {accuracy.metrics.trackedClaimCount} tracked claims ·{" "}
                  {accuracy.metrics.manualCount} manual reports (
                  {formatInr(accuracy.metrics.manualOutcomeInr)}) excluded from verified bank credits.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <p
                      className="text-[11.5px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Approval Acceptance Rate
                    </p>
                    <p
                      className="ui-font-mono mt-1 text-[20px] font-bold"
                      style={{ color: "var(--ui-text-primary)" }}
                    >
                      {accuracy.metrics.acceptanceRatePct !== null
                        ? `${accuracy.metrics.acceptanceRatePct}%`
                        : "—"}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <p
                      className="text-[11.5px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Brier Score (lower is better)
                    </p>
                    <p
                      className="ui-font-mono mt-1 text-[20px] font-bold"
                      style={{ color: "var(--ui-mint-text)" }}
                    >
                      {accuracy.metrics.brierScore !== null
                        ? accuracy.metrics.brierScore.toFixed(3)
                        : "—"}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <p
                      className="text-[11.5px]"
                      style={{ color: "var(--ui-text-muted)" }}
                    >
                      Amount Prediction Accuracy
                    </p>
                    <p
                      className="ui-font-mono mt-1 text-[20px] font-bold"
                      style={{ color: "var(--ui-mint-text)" }}
                    >
                      {accuracy.metrics.avgAmountAccuracyPct !== null
                        ? `${accuracy.metrics.avgAmountAccuracyPct}%`
                        : "—"}
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-mint-wash)",
                    }}
                  >
                    <p
                      className="text-[11.5px]"
                      style={{ color: "var(--ui-mint-text)" }}
                    >
                      Verified Bank Credits Realized
                    </p>
                    <p
                      className="ui-font-mono mt-1 text-[20px] font-bold tabular-nums"
                      style={{ color: "var(--ui-mint-text)" }}
                    >
                      {formatInr(accuracy.metrics.verifiedValueRealizedInr)}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Suggested Recovery Actions */}
            <section className="ui-surface-1 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles
                    size={17}
                    style={{ color: "var(--ui-brand-text)" }}
                  />
                  <h3
                    className="text-[14.5px] font-semibold"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    Explainable Suggested Recovery Actions
                  </h3>
                </div>
                <StatusPill
                  label="Mandatory human sign-off"
                  tone="amber"
                />
              </div>

              {suggestions.length === 0 ? (
                <p
                  className="mt-3 text-[12.5px]"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  No pending AI recovery recommendations right now.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {suggestions.map((s) => (
                    <div
                      key={s.suggestionKey}
                      className="flex flex-col justify-between gap-3 rounded-xl border p-4 lg:flex-row lg:items-center"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill
                            label={`P${s.priorityScore}`}
                            tone={s.priorityScore >= 80 ? "coral" : "brand"}
                            hideIcon
                          />
                          <p
                            className="text-[13.5px] font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {s.title}
                          </p>
                          <span
                            className="ui-font-mono text-[13px] font-bold tabular-nums"
                            style={{ color: "var(--ui-mint-text)" }}
                          >
                            Est. {formatInr(s.expectedImpactInr)}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[12px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          {s.rationale}
                        </p>
                        <p
                          className="ui-font-mono mt-1 text-[11px]"
                          style={{ color: "var(--ui-text-subtle)" }}
                        >
                          {s.formula}
                        </p>
                      </div>

                      {canReadDashboard && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {[
                            "DISPATCH_CLAIM",
                            "ESCALATE_DISPUTE",
                            "PREPARE_EVIDENCE",
                          ].includes(s.actionType) && (
                            <button
                              type="button"
                              disabled={busyId === `prep:${s.targetId}`}
                              onClick={() => void handlePrepareEvidence(s.targetId)}
                              className="ui-btn-secondary px-3 text-[12px]"
                              style={{ minHeight: "32px" }}
                            >
                              <ClipboardCheck size={13} />
                              <span>Prep Evidence</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === s.suggestionKey}
                            onClick={() => void handlePropose(s)}
                            className="ui-btn-primary px-3 text-[12px]"
                            style={{ minHeight: "32px" }}
                          >
                            <ShieldCheck size={13} />
                            <span>Propose for Approval</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Maker-Checker Human Approval Queue */}
            <section className="ui-surface-1 p-5">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  size={17}
                  style={{ color: "var(--ui-brand-text)" }}
                />
                <h3
                  className="text-[14.5px] font-semibold"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  Human Approval &amp; Controlled Execution Queue ({decisions.length})
                </h3>
              </div>

              <div className="mt-3.5 space-y-2.5">
                {decisions.length === 0 ? (
                  <p
                    className="text-[12.5px]"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    No staged AI actions yet. Click &ldquo;Propose for Approval&rdquo; above to route a recommendation for Founder / CA review.
                  </p>
                ) : (
                  decisions.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-[12.5px]"
                      style={{ borderColor: "var(--ui-rule)" }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill
                            label={d.status}
                            tone={decisionTone(d.status)}
                          />
                          <span
                            className="font-semibold"
                            style={{ color: "var(--ui-text-primary)" }}
                          >
                            {d.title}
                          </span>
                          <span
                            className="ui-font-mono font-bold tabular-nums"
                            style={{ color: "var(--ui-mint-text)" }}
                          >
                            Est. {formatPaise(d.expectedImpactPaisa)}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11.5px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          Proposed by {d.proposedByEmail}
                          {d.approvedByEmail
                            ? ` · Decided by ${d.approvedByEmail}`
                            : ""}
                          {d.decisionNote ? ` · "${d.decisionNote}"` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {d.status === "PROPOSED" && isFinanceApprover && (
                          <>
                            <button
                              type="button"
                              disabled={
                                busyId === `dec:${d.id}` ||
                                d.proposedByEmail === user?.email
                              }
                              onClick={() => void handleDecide(d.id, "APPROVE")}
                              className="ui-btn-primary px-3 text-[12px]"
                              style={{ minHeight: "32px" }}
                            >
                              <ThumbsUp size={12.5} />
                              <span>
                                {d.proposedByEmail === user?.email
                                  ? "Second reviewer required"
                                  : "Approve"}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `dec:${d.id}`}
                              onClick={() => void handleDecide(d.id, "REJECT")}
                              className="ui-btn-secondary px-3 text-[12px]"
                              style={{
                                minHeight: "32px",
                                color: "var(--ui-coral-text)",
                              }}
                            >
                              <ThumbsDown size={12.5} />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        {d.status === "APPROVED" && isFinanceApprover && (
                          <button
                            type="button"
                            disabled={busyId === `exec:${d.id}`}
                            onClick={() => void handleExecute(d.id)}
                            className="ui-btn-primary px-3 text-[12px]"
                            style={{ minHeight: "32px" }}
                          >
                            <Play size={12.5} />
                            <span>
                              {d.actionType === "DISPATCH_CLAIM"
                                ? "Queue in Claims"
                                : d.actionType === "ESCALATE_DISPUTE"
                                  ? "Assign follow-up"
                                  : d.actionType === "PREPARE_EVIDENCE"
                                    ? "Check evidence"
                                    : "Acknowledge"}
                            </span>
                          </button>
                        )}
                        {d.status === "EXECUTED" && (
                          <span
                            className="ui-font-mono inline-flex items-center gap-1 text-[11.5px] font-bold"
                            style={{ color: "var(--ui-mint-text)" }}
                          >
                            <Activity size={13} />
                            <span>EXECUTED</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Prepared Evidence Pack Slide-Over Drawer */}
      <DetailDrawer
        open={Boolean(evidencePrep)}
        onClose={() => setEvidencePrep(null)}
        title={
          evidencePrep
            ? `Evidence Pack · ${evidencePrep.platform} ${evidencePrep.poNumber}`
            : "Prepared Evidence Pack"
        }
        subtitle={
          evidencePrep
            ? `${evidencePrep.readinessPct}% completeness across required portal proof artifacts`
            : undefined
        }
        footer={
          evidencePrep ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setEvidencePrep(null)}
                className="ui-btn-secondary px-3 text-[12.5px]"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyEvidenceEmail}
                  className="ui-btn-secondary px-3 text-[12.5px]"
                >
                  {copiedDraft ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedDraft ? "Copied draft" : "Copy email draft"}</span>
                </button>
                <Link
                  href="/claims"
                  className="ui-btn-primary px-3 text-[12.5px]"
                >
                  <FileText size={13} />
                  <span>Open in Claims Desk</span>
                </Link>
              </div>
            </div>
          ) : undefined
        }
      >
        {evidencePrep && (
          <div className="space-y-4 text-[12.5px]">
            <div className="grid grid-cols-2 gap-2">
              {evidencePrep.checklist.map((item) => (
                <div
                  key={item.item}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 font-medium"
                  style={{
                    borderColor: "var(--ui-rule)",
                    backgroundColor: item.present
                      ? "var(--ui-mint-wash)"
                      : "var(--ui-coral-wash)",
                    color: item.present
                      ? "var(--ui-mint-text)"
                      : "var(--ui-coral-text)",
                  }}
                >
                  <span>{item.present ? "✓" : "✕"}</span>
                  <span className="truncate">{item.item}</span>
                </div>
              ))}
            </div>

            <div>
              <p
                className="mb-1.5 text-[11.5px] font-semibold"
                style={{ color: "var(--ui-text-muted)" }}
              >
                Auto-drafted portal dispute email
              </p>
              <pre
                className="ui-font-mono overflow-x-auto rounded-xl border p-3.5 text-[11.5px] leading-relaxed whitespace-pre-wrap"
                style={{
                  borderColor: "var(--ui-rule)",
                  backgroundColor: "var(--ui-surface-2)",
                  color: "var(--ui-text-primary)",
                }}
              >
                {`Subject: ${evidencePrep.draftEmailSubject}\n\n${evidencePrep.draftEmailBody}`}
              </pre>
            </div>
          </div>
        )}
      </DetailDrawer>
    </WorkspacePageFrame>
  );
}
