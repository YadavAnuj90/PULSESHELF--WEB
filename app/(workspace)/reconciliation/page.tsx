"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  GitCompareArrows,
  Landmark,
  Paperclip,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspaceLoadError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
} from "@/components/WorkspaceProvider";
import {
  DetailDrawer,
  PlatformBadge,
  Select,
  StatusPill,
  type StatusTone,
} from "@/components/ui-v2";
import {
  ApiClientError,
  apiFetch,
  cachedApiFetch,
  getCachedApi,
  getStoredToken,
} from "@/lib/api";
import { formatInr, formatInrDetailed, formatPaise } from "@/lib/money";
import { dispatchTabChange, useTabSync } from "@/lib/use-tab-sync";

const RECON_TABS = ["CLAIMS", "BANK_UTR", "CN_LIFECYCLE"] as const;
type ReconTab = (typeof RECON_TABS)[number];

const RECON_TAB_ALIASES: Record<string, ReconTab> = {
  claims: "CLAIMS",
  "bank-utr": "BANK_UTR",
  "cn-lifecycle": "CN_LIFECYCLE",
};

const RECON_TAB_SLUGS: Record<ReconTab, string> = {
  CLAIMS: "claims",
  BANK_UTR: "bank-utr",
  CN_LIFECYCLE: "cn-lifecycle",
};

interface ReconciliationRow {
  outstandingInr?: number;
  reviewReason?: string;
  sourceBatches?: string[];
  financials?: {
    writtenOffPaisa: number;
    recoveredPaisa: number;
    outstandingPaisa: number;
    explanation: string;
  };
  history?: Array<{
    revision: number;
    at: string;
    actor: string;
    reason: string;
    outstandingPaisa: number;
  }>;
  allocationLedger?: Array<{
    id: string;
    amountPaisa: number;
    referenceNumber: string;
    entryType: string;
    reverses?: string;
  }>;
  id: string;
  batchId: string;
  sourceRowNumber: number;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  poNumber: string;
  debitNoteNumber?: string;
  sku: string;
  internalSku: string;
  model: "OUTRIGHT" | "SOR";
  issueType: string;
  poQty: number;
  invoicedQty: number;
  grnAcceptedQty: number;
  soldUnits?: number;
  closingStock?: number;
  expectedPayoutInr: number;
  actualPayoutInr: number;
  amountInr: number;
  deadlineHours: number;
  parserVersion: string;
  status:
    | "OPEN"
    | "DISPUTE_READY"
    | "DISPUTE_SUBMITTED"
    | "CLAIMS_SUSPENSE"
    | "PARTIAL_RECOVERED"
    | "RECOVERED"
    | "AUTO_WRITTEN_OFF";
  docDate?: string;
  creditNoteNumbers?: string[];
  portalTicketId?: string;
  claimTicketId?: string;
  kamEmail?: string;
  submittedAt?: string;
  lastEscalatedAt?: string;
  nudgeCount?: number;
  recoveredAmountInr?: number;
  recoveryUtrNumber?: string;
  evidenceAttachments?: Array<{
    id: string;
    kind: "POD_SCAN" | "QC_PHOTO" | "PACKING_VIDEO";
    label: string;
    fileName?: string;
    sha256?: string;
    videoUrl?: string;
    uploadedByEmail: string;
    uploadedAt: string;
  }>;
  notes?: Array<{ at: string; actorEmail: string; text: string }>;
}

interface ReconResponse {
  ok: true;
  summary: {
    totalRecoverableInr: number;
    outrightLeakageInr: number;
    sorLeakageInr: number;
    suspenseInr: number;
    openCount: number;
    urgentCount: number;
  };
  agingBuckets?: Record<
    "0-7d" | "8-15d" | "16-30d" | "30d+",
    { count: number; amountInr: number }
  >;
  funnel?: {
    openInr: number;
    disputeReadyInr: number;
    disputeSubmittedInr: number;
    claimsSuspenseInr: number;
    partialOpenInr: number;
    partialRecoveredInr: number;
    recoveredInr: number;
    writtenOffInr: number;
  };
  byReason?: Array<{
    reason: string;
    count: number;
    openInr: number;
    recoveredInr: number;
  }>;
  slaAlerts?: {
    critical24hCount: number;
    staleD3Count: number;
    staleD7Count: number;
  };
  kamDirectory?: Record<string, string>;
  recoveryStats?: {
    totalRecoveredInr: number;
    writeOffInr: number;
    autoWrittenOffCount: number;
    recoveryRatePct: number;
    byPlatform?: Array<{
      platform: string;
      openInr: number;
      recoveredInr: number;
      winRatePct: number;
    }>;
  };
  items: ReconciliationRow[];
}

interface ExportSummaryResponse {
  ok: true;
  balanced: boolean;
  totals: {
    grossSalesInr: number;
    taxableSalesInr: number;
    outputCgstInr: number;
    outputSgstInr: number;
    outputIgstInr: number;
    inputGst18Inr: number;
    sec52TcsInr: number;
    tds194OInr: number;
    claimsSuspenseInr: number;
    totalDebitsInr: number;
    totalCreditsInr: number;
  };
  slabBreakdown: { gstSlab: number; taxableInr: number }[];
}

interface BankUtrSettlement {
  id: string;
  batchId: string;
  platform: string;
  utrNumber: string;
  settlementDate: string;
  bankCreditInr: number;
  expectedSettlementInr: number;
  matchedPoNumbers: string[];
  discrepancyInr: number;
  status: "MATCHED" | "SHORT_SETTLED" | "UNMATCHED";
  payoutCount?: number;
  poCount?: number;
  linkedClaimId?: string | null;
  linkedClaimStatus?: string | null;
}

interface BankUtrResponse {
  ok: true;
  summary: {
    totalStatements: number;
    totalBankCreditInr: number;
    totalExpectedInr: number;
    totalShortfallInr: number;
    matchedCount: number;
    shortSettledCount: number;
    unmatchedCount: number;
  };
  settlements: BankUtrSettlement[];
}

function claimStatusTone(status: ReconciliationRow["status"]): StatusTone {
  switch (status) {
    case "RECOVERED":
      return "mint";
    case "PARTIAL_RECOVERED":
    case "DISPUTE_SUBMITTED":
      return "sky";
    case "CLAIMS_SUSPENSE":
      return "amber";
    case "DISPUTE_READY":
      return "brand";
    case "AUTO_WRITTEN_OFF":
      return "neutral";
    default:
      return "coral";
  }
}

function utrStatusTone(status: BankUtrSettlement["status"]): StatusTone {
  if (status === "MATCHED") return "mint";
  if (status === "SHORT_SETTLED") return "coral";
  return "amber";
}

function utrStatusLabel(status: BankUtrSettlement["status"]): string {
  if (status === "MATCHED") return "Matched";
  if (status === "SHORT_SETTLED") return "Short settled";
  return "Unmatched";
}

const CN_STAGE_OPTIONS = [
  { value: "DN_RAISED", label: "DN Raised" },
  { value: "DISPUTE_WON", label: "Dispute Won" },
  { value: "CN_PROMISED", label: "CN Promised" },
  { value: "CN_ISSUED", label: "CN Issued" },
  { value: "TIED_GSTR2B", label: "Tied in GSTR-2B" },
];

const CN_STAGE_COLORS: Record<string, string> = {
  DN_RAISED: "var(--ui-coral-text)",
  DISPUTE_WON: "var(--ui-amber-text)",
  CN_PROMISED: "var(--ui-brand-text)",
  CN_ISSUED: "var(--ui-sky-text)",
  TIED_GSTR2B: "var(--ui-mint-text)",
};

export default function ReconciliationPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const router = useRouter();
  const [actionError, setActionError] = useState("");
  const finance = Boolean(me?.rbac?.canExportTally);
  const canOperate = finance || me?.rbac?.effectiveRole === "ops";
  const [activeView, setActiveView] = useState<ReconTab>("CLAIMS");

  useTabSync(
    "/reconciliation",
    RECON_TABS,
    (next) => {
      if (!canOperate && (next === "BANK_UTR" || next === "CN_LIFECYCLE")) {
        setActiveView("CLAIMS");
      } else {
        setActiveView(next);
      }
    },
    RECON_TAB_ALIASES,
  );

  function selectTab(next: ReconTab) {
    if (!canOperate && next !== "CLAIMS") return;
    setActiveView(next);
    const slug = RECON_TAB_SLUGS[next];
    dispatchTabChange("/reconciliation", slug);
    router.replace(
      next === "CLAIMS" ? "/reconciliation" : `/reconciliation?tab=${slug}`,
      { scroll: false },
    );
  }

  const [data, setData] = useState<ReconResponse | null>(() =>
    getCachedApi<ReconResponse>("/api/reconciliation"),
  );
  const [bankUtrData, setBankUtrData] = useState<BankUtrResponse | null>(() =>
    getCachedApi<BankUtrResponse>("/api/reconciliation/bank-utrs"),
  );
  const [cnData, setCnData] = useState<{
    stageSummary: Array<{ stage: string; count: number; totalInr: number }>;
    items: Array<{
      id: string;
      poNumber: string;
      debitNoteNumber?: string;
      platform: string;
      sku: string;
      amountInr: number;
      status: string;
      cnLifecycleStage: string;
      cnReferenceNumber: string | null;
      cnExpectedDate: string | null;
    }>;
  } | null>(null);
  const [matchingUtrs, setMatchingUtrs] = useState(false);
  const [bankFormat, setBankFormat] = useState<
    "HDFC" | "ICICI" | "AXIS" | "KOTAK" | "GENERIC"
  >("HDFC");
  const [stmtCsv, setStmtCsv] = useState("");
  const [parsingStmt, setParsingStmt] = useState(false);
  const [voucherSummary, setVoucherSummary] = useState<ExportSummaryResponse | null>(
    () => getCachedApi<ExportSummaryResponse>("/api/reconciliation/export/summary"),
  );
  const [loading, setLoading] = useState<boolean>(
    () => !getCachedApi("/api/reconciliation"),
  );
  const [runningMatch, setRunningMatch] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [matchBanner, setMatchBanner] = useState("");
  const [channel, setChannel] = useState("ALL");
  const [modelTab, setModelTab] = useState<"ALL" | "OUTRIGHT" | "SOR">("ALL");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<ReconciliationRow | null>(null);
  const [recoveredAmtInput, setRecoveredAmtInput] = useState("");
  const [recoveryUtrInput, setRecoveryUtrInput] = useState("");
  const [proofKind, setProofKind] = useState<
    "POD_SCAN" | "QC_PHOTO" | "PACKING_VIDEO"
  >("POD_SCAN");
  const [proofLabel, setProofLabel] = useState("");
  const [proofVideoUrl, setProofVideoUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState("");
  const [posting, setPosting] = useState(false);
  const [postingError, setPostingError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs =
        modelTab === "ALL" && channel === "ALL"
          ? ""
          : `?model=${modelTab}&platform=${channel}`;
      const recUrl = `/api/reconciliation${qs}`;
      const cachedRec = getCachedApi<ReconResponse>(recUrl);
      if (cachedRec) setData(cachedRec);
      const [recRes, sumRes, utrRes, cnRes] = await Promise.all([
        cachedApiFetch<ReconResponse>(recUrl),
        finance
          ? cachedApiFetch<ExportSummaryResponse>(
              "/api/reconciliation/export/summary",
            ).catch(() => null)
          : null,
        cachedApiFetch<BankUtrResponse>("/api/reconciliation/bank-utrs").catch(
          () => null,
        ),
        cachedApiFetch<{
          ok: true;
          stageSummary: Array<{ stage: string; count: number; totalInr: number }>;
          items: Array<{
            id: string;
            poNumber: string;
            debitNoteNumber?: string;
            platform: string;
            sku: string;
            amountInr: number;
            status: string;
            cnLifecycleStage: string;
            cnReferenceNumber: string | null;
            cnExpectedDate: string | null;
          }>;
        }>("/api/reconciliation/cn-lifecycle").catch(() => null),
      ]);
      setData(recRes);
      setSelected((prev) =>
        prev ? (recRes.items.find((r) => r.id === prev.id) ?? null) : null,
      );
      setVoucherSummary(sumRes);
      setBankUtrData(utrRes);
      setCnData(cnRes);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [modelTab, channel, workspaceEpoch, finance]);

  useEffect(() => {
    setSelectedIds([]);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setPostingError("");
    setRecoveredAmtInput("");
    setRecoveryUtrInput("");
    setCorrectionTarget("");
  }, [selected?.id]);

  async function handleMatchBankUtrs() {
    setMatchingUtrs(true);
    setMatchBanner("");
    try {
      const res = await apiFetch<BankUtrResponse & { processedCount: number }>(
        "/api/reconciliation/bank-utrs/match",
        { method: "POST" },
      );
      setBankUtrData(res);
      setMatchBanner(
        `Matched ${res.processedCount} Bank UTR statement(s) — ${res.summary.shortSettledCount} short-settled (${formatInr(res.summary.totalShortfallInr)} gap).`,
      );
    } catch (err) {
      setMatchBanner(
        err instanceof Error
          ? err.message
          : "Failed to re-match Bank UTR statements.",
      );
    } finally {
      setMatchingUtrs(false);
    }
  }

  async function handleParseBankStatement(e: React.FormEvent) {
    e.preventDefault();
    setParsingStmt(true);
    setMatchBanner("");
    try {
      const res = await apiFetch<
        BankUtrResponse & { parsedCount: number; multiPoMatchedCount: number }
      >("/api/reconciliation/bank-utrs/parse-statement", {
        method: "POST",
        body: JSON.stringify({ bankFormat, csvText: stmtCsv }),
      });
      setBankUtrData(res);
      setMatchBanner(
        `Parsed ${res.parsedCount} ${bankFormat} bank credit(s) — ${res.multiPoMatchedCount} multi-PO 1-to-Many batch match(es) linked.`,
      );
    } catch (err) {
      setMatchBanner(
        err instanceof Error ? err.message : "Failed to parse bank statement.",
      );
    } finally {
      setParsingStmt(false);
    }
  }

  async function handleUpdateCnStage(claimId: string, stage: string) {
    try {
      await apiFetch(`/api/reconciliation/${claimId}/cn-lifecycle`, {
        method: "PATCH",
        body: JSON.stringify({ cnLifecycleStage: stage }),
      });
      setMatchBanner(`Updated Credit Note reversal stage → ${stage.replaceAll("_", " ")}.`);
      await loadAll();
    } catch (err) {
      setMatchBanner(
        err instanceof Error ? err.message : "Could not update CN stage.",
      );
    }
  }

  async function handleAttachProof(claimId: string, file?: File) {
    setUploadingProof(true);
    setMatchBanner("");
    try {
      const form = new FormData();
      form.append("kind", proofKind);
      form.append("label", proofLabel.trim() || file?.name || proofKind);
      if (proofVideoUrl.trim()) {
        form.append("videoUrl", proofVideoUrl.trim());
      }
      if (file) {
        form.append("file", file);
      }
      const token = getStoredToken();
      const res = await fetch(`/api/reconciliation/${claimId}/evidence-files`, {
        method: "POST",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        item?: ReconciliationRow;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not attach warehouse proof.");
      }
      setProofLabel("");
      setProofVideoUrl("");
      if (json.item) setSelected(json.item);
      setMatchBanner(
        "Warehouse proof attached — automatically bundled into Proof Pack ZIP & .EML.",
      );
      await loadAll();
    } catch (err) {
      setMatchBanner(
        err instanceof Error ? err.message : "Failed to attach warehouse proof.",
      );
    } finally {
      setUploadingProof(false);
    }
  }

  async function handleDeleteProof(claimId: string, attachmentId: string) {
    try {
      const res = await apiFetch<{ ok: true; item: ReconciliationRow }>(
        `/api/reconciliation/${claimId}/evidence-files/${attachmentId}`,
        { method: "DELETE" },
      );
      if (res.item) setSelected(res.item);
      await loadAll();
    } catch {
      // ignore
    }
  }

  async function downloadCsv(path: string, filename: string) {
    try {
      const token = getStoredToken();
      const res = await fetch(path, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(
          `Download failed (${res.status}). Check access and available records.`,
        );
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Action failed. Please try again.",
      );
    }
  }

  async function correctEntry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || posting) return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const reverses = correctionTarget;
    const referenceNumber = String(values.get("reference") || "").trim();
    const note = String(values.get("note") || "").trim();
    const rawAmt = String(values.get("amount") || "");
    if (!reverses && !/^\d+(\.\d{1,2})?$/.test(rawAmt)) {
      setPostingError(
        "Enter a positive adjustment in INR or select a posting to reverse.",
      );
      return;
    }
    setPosting(true);
    setPostingError("");
    try {
      const previous = JSON.stringify([
        selected.id,
        reverses,
        rawAmt,
        referenceNumber,
        note,
      ]);
      if (form.dataset.previous !== previous) {
        form.dataset.key = crypto.randomUUID();
        form.dataset.previous = previous;
      }
      await apiFetch("/api/reconciliation/" + selected.id + "/corrections", {
        method: "POST",
        body: JSON.stringify({
          idempotencyKey: form.dataset.key,
          referenceNumber,
          note,
          ...(reverses
            ? { reverses }
            : { amountPaisa: Math.round(Number(rawAmt) * 100) }),
        }),
      });
      form.reset();
      setCorrectionTarget("");
      delete form.dataset.previous;
      await loadAll();
    } catch (err) {
      setPostingError(
        err instanceof Error ? err.message : "Unable to post correction",
      );
    } finally {
      setPosting(false);
    }
  }

  async function updateStatus(
    id: string,
    status: ReconciliationRow["status"],
    extra?: { recoveredAmountInr?: number; recoveryUtrNumber?: string },
  ) {
    try {
      setPostingError("");
      const res = await apiFetch<{ ok: true; item: ReconciliationRow }>(
        `/api/reconciliation/${id}/status`,
        { method: "PATCH", body: JSON.stringify({ status, ...extra }) },
      );
      setSelected(res.item);
      await loadAll();
    } catch (err) {
      setPostingError(
        err instanceof Error ? err.message : "Status update failed",
      );
    }
  }

  async function handleBulkStatus(status: ReconciliationRow["status"]) {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await apiFetch<{ ok: true; updatedCount: number }>(
        "/api/reconciliation/bulk-status",
        {
          method: "POST",
          body: JSON.stringify({ ids: selectedIds, status }),
        },
      );
      setMatchBanner(
        `Updated ${res.updatedCount} selected claims to ${status.replaceAll("_", " ")}.`,
      );
      setSelectedIds([]);
      await loadAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Action failed. Please try again.",
      );
    } finally {
      setBulkBusy(false);
    }
  }

  async function runCrossBatchMatch() {
    setRunningMatch(true);
    setMatchBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        matchedExceptions: number;
        missingGrns: { poNumber: string; platform: string }[];
        review: number;
        unchanged: number;
        outrightAnalyzed: number;
        sorAnalyzed: number;
      }>("/api/reconciliation/run", { method: "POST" });
      setMatchBanner(
        `Analyzed ${res.outrightAnalyzed} Outright POs & ${res.sorAnalyzed} SOR snapshots — ${res.matchedExceptions} exceptions matched, ${res.unchanged} unchanged, ${res.review} need review. Missing GRNs (${res.missingGrns.length}): ${res.missingGrns
          .slice(0, 5)
          .map((x) => `${x.platform} ${x.poNumber}`)
          .join(", ") || "none"}`,
      );
      await loadAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Action failed. Please try again.",
      );
    } finally {
      setRunningMatch(false);
    }
  }

  const filteredItems = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.items;
    return data.items.filter(
      (r) =>
        r.poNumber.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.internalSku.toLowerCase().includes(q) ||
        r.issueType.toLowerCase().includes(q) ||
        (r.claimTicketId ?? "").toLowerCase().includes(q),
    );
  }, [data, search]);

  const pageMeta = {
    CLAIMS: {
      title: "Revenue assurance",
      subtitle:
        "Match POs, GRNs, deductions, credit notes, and bank UTR credits.",
    },
    BANK_UTR: {
      title: "Revenue assurance",
      subtitle:
        "Reconcile NEFT / RTGS bank credits against expected portal payout advices.",
    },
    CN_LIFECYCLE: {
      title: "Revenue assurance",
      subtitle:
        "Track raised disputes from debit note through credit note issuance and GSTR-2B tie-out.",
    },
  }[activeView];

  if (
    !loading &&
    (!data ||
      (activeView === "BANK_UTR" && !bankUtrData) ||
      (activeView === "CN_LIFECYCLE" && !cnData))
  ) {
    return <WorkspaceLoadError retry={loadAll} />;
  }
  if ((loading && !data) || !me || !data) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        <WorkspaceSectionLoader label="Loading 3-Way Reconciliation & Claims Funnel..." />
      </WorkspacePageFrame>
    );
  }

  const funnelStages = [
    { label: "Open", amount: data.funnel?.openInr ?? 0, color: "var(--ui-coral-text)" },
    { label: "Dispute ready", amount: data.funnel?.disputeReadyInr ?? 0, color: "var(--ui-brand-text)" },
    { label: "Submitted", amount: data.funnel?.disputeSubmittedInr ?? 0, color: "var(--ui-sky-text)" },
    { label: "Suspense", amount: data.funnel?.claimsSuspenseInr ?? 0, color: "var(--ui-amber-text)" },
    { label: "Partial", amount: data.funnel?.partialOpenInr ?? 0, color: "var(--ui-sky-text)" },
    { label: "Written off", amount: data.recoveryStats?.writeOffInr ?? 0, color: "var(--ui-text-subtle)" },
    { label: "Recovered", amount: data.recoveryStats?.totalRecoveredInr ?? 0, color: "var(--ui-mint-text)" },
  ];
  const funnelTotal = Math.max(
    1,
    funnelStages.reduce((s, f) => s + f.amount, 0),
  );

  const cnTotal = Math.max(
    1,
    (cnData?.stageSummary ?? []).reduce((s, st) => s + st.totalInr, 0),
  );
  const cnStageCount = (stageKey: string) =>
    cnData?.stageSummary.find((x) => x.stage === stageKey);

  const recDet = formatInrDetailed(data.summary.totalRecoverableInr, {
    compact: true,
  });

  return (
    <WorkspacePageFrame
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {canOperate && (
            <Link
              href="/claims"
              className="ui-btn-secondary px-3 text-[12px]"
              style={{ minHeight: "34px" }}
            >
              <span>Claims desk</span>
            </Link>
          )}
          {canOperate && (
            <Link
              href="/reconciliation/investigate"
              className="ui-btn-secondary hidden px-3 text-[12px] md:inline-flex"
              style={{ minHeight: "34px" }}
            >
              <span>Investigate</span>
            </Link>
          )}
          {finance && (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "/api/reconciliation/export/tally-xml",
                    `PulseShelf_TallyPrime_${me.activeOrganization.slug}.xml`,
                  )
                }
                className="ui-btn-secondary hidden px-3 text-[12px] lg:inline-flex"
                style={{ minHeight: "34px" }}
              >
                <FileCode2 size={13.5} style={{ color: "var(--ui-brand-text)" }} />
                <span>Tally XML</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "/api/reconciliation/export/recovery-xml",
                    `PulseShelf_Recovery_Reversal_${me.activeOrganization.slug}.xml`,
                  )
                }
                className="ui-btn-secondary hidden px-3 text-[12px] xl:inline-flex"
                style={{ minHeight: "34px" }}
              >
                <FileCode2 size={13.5} style={{ color: "var(--ui-mint-text)" }} />
                <span>Recovery XML</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "/api/reconciliation/export/tally",
                    `PulseShelf_Tally_Sec52_${me.activeOrganization.slug}.csv`,
                  )
                }
                className="ui-btn-secondary px-3 text-[12px]"
                style={{ minHeight: "34px" }}
              >
                <Download size={13.5} />
                <span className="hidden sm:inline">Zoho / Tally CSV</span>
              </button>
            </>
          )}
          <button
            type="button"
            disabled={!canOperate || runningMatch}
            onClick={runCrossBatchMatch}
            className="ui-btn-primary px-3.5 text-[12px]"
            style={{ minHeight: "34px" }}
          >
            <RefreshCw
              size={13.5}
              className={runningMatch ? "animate-spin" : ""}
            />
            <span>{runningMatch ? "Matching…" : "Run 3-Way Match"}</span>
          </button>
        </div>
      }
    >
      {actionError && (
        <WorkspaceActionError
          message={actionError}
          dismiss={() => setActionError("")}
        />
      )}

      <div className="min-w-0 max-w-full space-y-4">
        {/* Inline Single-Row 3-Tab Studio Switcher */}
        <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5">
          <div
            role="tablist"
            aria-label="Reconciliation views"
            className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl p-1"
            style={{ backgroundColor: "var(--ui-surface-2)" }}
          >
            {(
              [
                {
                  id: "CLAIMS" as const,
                  label: "Disputes & Claims",
                  icon: GitCompareArrows,
                  badge: String(data.summary.openCount),
                  visible: true,
                },
                {
                  id: "BANK_UTR" as const,
                  label: "Bank UTR Match",
                  icon: Landmark,
                  badge: String(bankUtrData?.settlements.length ?? 0),
                  visible: canOperate,
                },
                {
                  id: "CN_LIFECYCLE" as const,
                  label: "Credit Notes",
                  icon: FileSpreadsheet,
                  badge: String(cnData?.items.length ?? 0),
                  visible: canOperate,
                },
              ] as const
            )
              .filter((t) => t.visible)
              .map((t) => {
                const Icon = t.icon;
                const active = activeView === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectTab(t.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-all"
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
                    <span>{t.label}</span>
                    <span
                      className="ui-font-mono rounded-full px-1.5 text-[10.5px]"
                      style={{
                        backgroundColor: active
                          ? "var(--ui-rail-surface-hover)"
                          : "var(--ui-surface-3)",
                        color: active
                          ? "var(--ui-on-brand)"
                          : "var(--ui-text-subtle)",
                      }}
                    >
                      {t.badge}
                    </span>
                  </button>
                );
              })}
          </div>

          <p
            className="text-[11.5px] leading-4"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            Integer-paise ledger · Accepted portal claim ≠ verified cash in bank.
          </p>
        </div>

        {matchBanner && (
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
              <span>{matchBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setMatchBanner("")}
              aria-label="Dismiss banner"
              className="rounded p-0.5"
              style={{ color: "var(--ui-mint-text)" }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* ============================================================
            TAB 1: DISPUTES & CLAIMS
            ============================================================ */}
        {activeView === "CLAIMS" && (
          <>
            {/* 4 Semantic Gradient Hero KPI Cards */}
            <section
              aria-label="Reconciliation KPI summary"
              className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
            >
              <div className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-coral-icon-bg)",
                    color: "var(--ui-coral-text)",
                  }}
                >
                  <ShieldCheck size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Total Recoverable
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                      style={{ color: "var(--ui-coral-text)" }}
                      title={recDet.fullText}
                    >
                      {formatInr(data.summary.totalRecoverableInr)}
                    </span>
                    <StatusPill
                      label={`${data.summary.urgentCount} urgent`}
                      tone={data.summary.urgentCount > 0 ? "coral" : "mint"}
                      hideIcon
                    />
                  </div>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {data.summary.openCount} active discrepancy lines
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <AlertTriangle size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Outright PO Leakage
                  </p>
                  <p
                    className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {formatInr(data.summary.outrightLeakageInr)}
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    Double RTVs, GRN short-receipt &amp; partial POs
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-sky-icon-bg)",
                    color: "var(--ui-sky-text)",
                  }}
                >
                  <TrendingUp size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    SOR Shrinkage &amp; Unpaid
                  </p>
                  <p
                    className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                    style={{ color: "var(--ui-text-primary)" }}
                  >
                    {formatInr(data.summary.sorLeakageInr)}
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    Unaccounted dark-store closing stock variances
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                    color: "var(--ui-mint-text)",
                  }}
                >
                  <Clock size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Claims Suspense &amp; Win Rate
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className="ui-font-mono text-[22px] font-bold leading-7 tracking-tight tabular-nums"
                      style={{ color: "var(--ui-mint-text)" }}
                    >
                      {formatInr(data.summary.suspenseInr)}
                    </span>
                    <StatusPill
                      label={`${data.recoveryStats?.recoveryRatePct ?? 0}% win`}
                      tone="mint"
                      hideIcon
                    />
                  </div>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    D+3: {data.slaAlerts?.staleD3Count ?? 0} · D+7: {data.slaAlerts?.staleD7Count ?? 0}
                  </p>
                </div>
              </div>
            </section>

            {/* Funnel Pipeline & Dispute Reasons */}
            <div className="grid min-w-0 gap-4 lg:grid-cols-3">
              <section className="ui-surface-1 min-w-0 p-5 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      Recovery Breakdown (Open → Disputed → Settled)
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                      Stage progression across PO disputes, KAM tickets, and bank UTR settlements.
                    </p>
                  </div>
                  <StatusPill
                    label={`Recovered: ${formatInr(data.recoveryStats?.totalRecoveredInr ?? 0)}`}
                    tone="mint"
                  />
                </div>

                <div
                  className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--ui-surface-3)" }}
                >
                  {funnelStages
                    .filter((s) => s.amount > 0)
                    .map((stage) => (
                      <div
                        key={stage.label}
                        style={{
                          width: `${Math.max(4, (stage.amount / funnelTotal) * 100)}%`,
                          backgroundColor: stage.color,
                        }}
                        title={`${stage.label}: ${formatInr(stage.amount)}`}
                        className="h-full transition-all"
                      />
                    ))}
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
                  {funnelStages.map((s) => (
                    <div
                      key={s.label}
                      className="rounded-lg border px-2.5 py-2"
                      style={{
                        backgroundColor: "var(--ui-surface-2)",
                        borderColor: "var(--ui-rule)",
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-[11px] font-medium"
                        style={{ color: "var(--ui-text-muted)" }}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="truncate">{s.label}</span>
                      </div>
                      <p
                        className="ui-font-mono mt-1 text-[12px] font-semibold tabular-nums"
                        style={{ color: "var(--ui-text-primary)" }}
                      >
                        {formatInr(s.amount, { compact: true })}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="ui-surface-1 min-w-0 p-5">
                <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Leakage by Dispute Reason
                </h2>
                <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Active claim exposure &amp; count
                </p>
                <div className="mt-3 space-y-2 text-[12px]">
                  {(data.byReason ?? [])
                    .filter((r) => r.count > 0)
                    .map((r) => (
                      <div
                        key={r.reason}
                        className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: "var(--ui-surface-2)",
                        }}
                      >
                        <div className="min-w-0">
                          <span className="ui-font-mono block truncate text-[11.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {r.reason}
                          </span>
                          <span className="text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                            {r.count} cases
                          </span>
                        </div>
                        <span className="ui-font-mono shrink-0 font-bold tabular-nums" style={{ color: "var(--ui-coral-text)" }}>
                          {formatInr(r.openInr)}
                        </span>
                      </div>
                    ))}
                  {(!data.byReason || data.byReason.every((r) => r.count === 0)) && (
                    <p className="py-4 text-center text-[12px]" style={{ color: "var(--ui-text-subtle)" }}>
                      No active leakage categories yet.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Balanced Voucher Strip */}
            {voucherSummary && (
              <div className="ui-surface-2 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[12px]">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusPill
                    label={voucherSummary.balanced ? "Dr === Cr balanced" : "Unbalanced"}
                    tone={voucherSummary.balanced ? "mint" : "coral"}
                  />
                  <span style={{ color: "var(--ui-text-muted)" }}>
                    Slabs:{" "}
                    <strong className="ui-font-mono" style={{ color: "var(--ui-text-primary)" }}>
                      {voucherSummary.slabBreakdown
                        .map((s) => `${s.gstSlab}% (${formatInr(s.taxableInr)})`)
                        .join(" · ") || "—"}
                    </strong>
                  </span>
                  <span style={{ color: "var(--ui-text-muted)" }}>
                    CGST+SGST: {formatInr(voucherSummary.totals.outputCgstInr + voucherSummary.totals.outputSgstInr)} · IGST: {formatInr(voucherSummary.totals.outputIgstInr)}
                  </span>
                </div>
                <div className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                  Sec 52 TCS:{" "}
                  <strong style={{ color: "var(--ui-text-primary)" }}>
                    {formatInr(voucherSummary.totals.sec52TcsInr)}
                  </strong>{" "}
                  · 194-O TDS:{" "}
                  <strong style={{ color: "var(--ui-text-primary)" }}>
                    {formatInr(voucherSummary.totals.tds194OInr)}
                  </strong>
                </div>
              </div>
            )}

            {/* Filter & Bulk Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex flex-wrap items-center gap-1 rounded-xl p-1"
                style={{ backgroundColor: "var(--ui-surface-2)" }}
              >
                {(
                  [
                    ["ALL", "All Exceptions"],
                    ["OUTRIGHT", "Outright PO"],
                    ["SOR", "SOR Inventory"],
                  ] as const
                ).map(([val, label]) => {
                  const active = modelTab === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setModelTab(val)}
                      className="rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all"
                      style={{
                        backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                        color: active ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  ariaLabel="Marketplace"
                  size="sm"
                  value={channel}
                  onChange={setChannel}
                  className="w-44"
                  options={[
                    { value: "ALL", label: "All marketplaces" },
                    { value: "Blinkit", label: "Blinkit" },
                    { value: "Zepto", label: "Zepto" },
                    { value: "Instamart", label: "Swiggy Instamart" },
                    { value: "Minutes", label: "Flipkart Minutes" },
                    { value: "BigBasket", label: "BigBasket" },
                  ]}
                />

                {selectedIds.length > 0 && (
                  <div
                    className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[12px]"
                    style={{
                      borderColor: "var(--ui-brand-text)",
                      backgroundColor: "var(--ui-brand-wash)",
                    }}
                  >
                    <span className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      disabled={!canOperate || bulkBusy}
                      onClick={() => handleBulkStatus("DISPUTE_SUBMITTED")}
                      className="ui-btn-secondary px-2.5 text-[11px]"
                      style={{ minHeight: "26px" }}
                    >
                      Mark Submitted
                    </button>
                    <button
                      type="button"
                      disabled={!canOperate || bulkBusy}
                      onClick={() => handleBulkStatus("RECOVERED")}
                      className="ui-btn-primary px-2.5 text-[11px]"
                      style={{ minHeight: "26px" }}
                    >
                      Mark Recovered
                    </button>
                  </div>
                )}

                <div className="relative w-full sm:w-64">
                  <Search
                    size={13.5}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                    style={{ color: "var(--ui-text-subtle)" }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search PO, SKU, CLM ticket…"
                    className="ui-control w-full pr-3 pl-8 text-[12px]"
                    style={{ minHeight: "32px" }}
                  />
                </div>
              </div>
            </div>

            {/* Claims Table */}
            <section className="ui-surface-1 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr
                      className="border-b text-[11px]"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                        color: "var(--ui-text-muted)",
                      }}
                    >
                      <th className="w-8 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all claims"
                          checked={
                            filteredItems.length > 0 &&
                            selectedIds.length === filteredItems.length
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? filteredItems.map((r) => r.id) : [],
                            )
                          }
                        />
                      </th>
                      <th className="px-3 py-3 font-semibold">PO / Ticket</th>
                      <th className="px-3 py-3 font-semibold">Channel &amp; Track</th>
                      <th className="px-3 py-3 font-semibold">Variance &amp; SKU</th>
                      <th className="px-3 py-3 font-semibold">Status &amp; SLA</th>
                      <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                      <th className="px-4 py-3 text-right font-semibold">Dispatch &amp; Proof</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                    {filteredItems.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => setSelected(row)}
                        className="cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.poNumber}`}
                            checked={selectedIds.includes(row.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, row.id]
                                  : prev.filter((x) => x !== row.id),
                              )
                            }
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <p className="ui-font-mono font-bold" style={{ color: "var(--ui-text-primary)" }}>
                            {row.poNumber}
                          </p>
                          {row.claimTicketId ? (
                            <p className="ui-font-mono text-[11px] font-semibold" style={{ color: "var(--ui-mint-text)" }}>
                              {row.claimTicketId}
                            </p>
                          ) : row.debitNoteNumber ? (
                            <p className="ui-font-mono text-[11px]" style={{ color: "var(--ui-amber-text)" }}>
                              {row.debitNoteNumber}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <PlatformBadge platform={row.platform} size="sm" />
                            <StatusPill
                              label={row.model}
                              tone={row.model === "SOR" ? "brand" : "sky"}
                              hideIcon
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {row.issueType}
                          </p>
                          <p className="text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                            {row.sku}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <StatusPill
                              label={row.status.replaceAll("_", " ")}
                              tone={claimStatusTone(row.status)}
                            />
                            <span
                              className="ui-font-mono inline-flex items-center gap-1 text-[11px] font-semibold"
                              style={{
                                color:
                                  row.deadlineHours <= 24
                                    ? "var(--ui-coral-text)"
                                    : "var(--ui-amber-text)",
                              }}
                            >
                              <Clock size={10} />
                              <span>
                                {row.deadlineHours ? `${row.deadlineHours}h left` : "Expired"}
                                {(row.nudgeCount ?? 0) > 0 ? ` · ${row.nudgeCount} nudges` : ""}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td
                          className="ui-font-mono whitespace-nowrap px-3 py-3.5 text-right font-bold tabular-nums"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {formatInr(row.outstandingInr ?? row.amountInr)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canOperate && (
                              <Link
                                className="ui-btn-primary px-2.5 text-[11.5px]"
                                style={{ minHeight: "28px" }}
                                href={"/claims?case=" + encodeURIComponent(row.id)}
                                onClick={(e) => e.stopPropagation()}
                              >
                                Claims desk
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadCsv(
                                  `/api/reconciliation/${row.id}/evidence-zip`,
                                  `PulseShelf_ProofPack_${row.poNumber}.zip`,
                                );
                              }}
                              className="ui-btn-secondary px-2 text-[11px]"
                              style={{ minHeight: "28px" }}
                            >
                              <FileCheck2 size={12} />
                              <span>ZIP</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadCsv(
                                  `/api/reconciliation/${row.id}/claim-eml`,
                                  `PulseShelf_Claim_${row.poNumber}.eml`,
                                );
                              }}
                              className="ui-btn-secondary px-2 text-[11px]"
                              style={{ minHeight: "28px" }}
                              title="Download ready-to-send .EML claim email"
                            >
                              .EML
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredItems.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-6 py-10 text-center text-[13px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          No matching disputes for this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* ============================================================
            TAB 2: BANK UTR MATCH
            ============================================================ */}
        {activeView === "BANK_UTR" && (
          <div className="space-y-4">
            {/* Multi-PO Bank Statement Parser Studio Card */}
            <form
              onSubmit={handleParseBankStatement}
              className="ui-surface-1 space-y-3.5 p-5"
              style={{
                background: "var(--ui-kpi-brand-bg)",
                borderColor: "var(--ui-kpi-brand-border)",
              }}
            >
              <fieldset className="contents" disabled={!canOperate}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                        color: "var(--ui-brand-text)",
                      }}
                    >
                      <Landmark size={18} />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        Multi-PO Bank Statement Parser
                      </h2>
                      <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                        Paste HDFC, ICICI, Axis, or Kotak statement lines (Date, Narration, UTR, Credit Amount) to auto-tie 1 bank credit to multiple POs.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      ariaLabel="Bank format"
                      value={bankFormat}
                      onChange={(v) =>
                        setBankFormat(
                          v as "HDFC" | "ICICI" | "AXIS" | "KOTAK" | "GENERIC",
                        )
                      }
                      size="sm"
                      className="w-40"
                      options={[
                        { value: "HDFC", label: "HDFC Bank" },
                        { value: "ICICI", label: "ICICI Bank" },
                        { value: "AXIS", label: "Axis Bank" },
                        { value: "KOTAK", label: "Kotak Mahindra" },
                        { value: "GENERIC", label: "Generic CSV" },
                      ]}
                    />
                    <button
                      type="button"
                      disabled={!canOperate || matchingUtrs}
                      onClick={handleMatchBankUtrs}
                      className="ui-btn-secondary px-3 text-[12px]"
                      style={{ minHeight: "32px" }}
                    >
                      <RefreshCw
                        size={13}
                        className={matchingUtrs ? "animate-spin" : ""}
                      />
                      <span>{matchingUtrs ? "Re-matching…" : "Re-match UTRs"}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={parsingStmt || !stmtCsv.trim()}
                      className="ui-btn-primary px-4 text-[12px]"
                      style={{ minHeight: "32px" }}
                    >
                      {parsingStmt ? "Matching…" : "Parse & 1-to-Many Match"}
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={stmtCsv}
                  onChange={(e) => setStmtCsv(e.target.value)}
                  placeholder="2026-12-10,NEFT CR BLINKIT PAYOUT,UTR-HDFC-10921,250000"
                  className="ui-control ui-font-mono w-full p-3 text-[12px]"
                  style={{ backgroundColor: "var(--ui-surface-1)" }}
                />
              </fieldset>
            </form>

            {/* 4 Semantic Gradient Hero KPI Cards */}
            <section className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                    color: "var(--ui-mint-text)",
                  }}
                >
                  <CheckCircle2 size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Total Bank Credited
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-mint-text)" }}>
                    {formatInr(bankUtrData?.summary.totalBankCreditInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    Across {bankUtrData?.summary.totalStatements ?? 0} NEFT/RTGS settlement(s)
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4">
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
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Expected Net Payout
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                    {formatInr(bankUtrData?.summary.totalExpectedInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    Derived from linked payouts &amp; PO advices
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4">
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
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Short-Settled Gap
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-coral-text)" }}>
                    {formatInr(bankUtrData?.summary.totalShortfallInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {bankUtrData?.summary.shortSettledCount ?? 0} short-settled UTR(s)
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <ShieldCheck size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    UTR Match Health
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                    {bankUtrData?.summary.matchedCount ?? 0} Matched
                  </p>
                  <p className="mt-1 truncate text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {bankUtrData?.summary.unmatchedCount ?? 0} unmatched awaiting PO/payout link
                  </p>
                </div>
              </div>
            </section>

            {/* Bank UTR Table */}
            <section className="ui-surface-1 overflow-hidden">
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <div>
                  <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Bank UTR vs. Portal Payout Reconciliation
                  </h2>
                  <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Verifies actual NEFT/IMPS credits against expected portal net settlements.
                  </p>
                </div>
                <StatusPill
                  label={`${bankUtrData?.settlements.length ?? 0} UTR rows`}
                  tone="neutral"
                  hideIcon
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-[12.5px]">
                  <thead>
                    <tr
                      className="border-b text-[11px]"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                        color: "var(--ui-text-muted)",
                      }}
                    >
                      <th className="px-4 py-3 font-semibold">UTR Number</th>
                      <th className="px-3 py-3 font-semibold">Platform</th>
                      <th className="px-3 py-3 font-semibold">Settlement Date</th>
                      <th className="px-3 py-3 font-semibold">Matched POs</th>
                      <th className="px-3 py-3 text-right font-semibold">Expected</th>
                      <th className="px-3 py-3 text-right font-semibold">Bank Credited</th>
                      <th className="px-3 py-3 text-right font-semibold">Variance</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                    {(!bankUtrData || bankUtrData.settlements.length === 0) && (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-6 py-10 text-center text-[13px]"
                          style={{ color: "var(--ui-text-muted)" }}
                        >
                          No Bank UTR statements ingested yet. Upload a CSV via{" "}
                          <Link
                            href="/imports"
                            className="font-semibold underline"
                            style={{ color: "var(--ui-brand-text)" }}
                          >
                            Imports &amp; Vault
                          </Link>{" "}
                          or paste statement lines above.
                        </td>
                      </tr>
                    )}
                    {(bankUtrData?.settlements ?? []).map((utr) => (
                      <tr key={utr.id}>
                        <td className="ui-font-mono px-4 py-3.5 font-bold" style={{ color: "var(--ui-text-primary)" }}>
                          {utr.utrNumber}
                        </td>
                        <td className="px-3 py-3.5">
                          <PlatformBadge platform={utr.platform} size="sm" />
                        </td>
                        <td className="ui-font-mono px-3 py-3.5" style={{ color: "var(--ui-text-muted)" }}>
                          {utr.settlementDate}
                        </td>
                        <td className="px-3 py-3.5">
                          {utr.matchedPoNumbers.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {utr.matchedPoNumbers.map((po) => (
                                <span
                                  key={po}
                                  className="ui-font-mono rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold"
                                  style={{
                                    borderColor: "var(--ui-rule)",
                                    backgroundColor: "var(--ui-mint-wash)",
                                    color: "var(--ui-mint-text)",
                                  }}
                                >
                                  {po}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11.5px]" style={{ color: "var(--ui-amber-text)" }}>
                              Unlinked UTR
                            </span>
                          )}
                        </td>
                        <td className="ui-font-mono px-3 py-3.5 text-right tabular-nums" style={{ color: "var(--ui-text-muted)" }}>
                          {formatInr(utr.expectedSettlementInr, { decimals: 2 })}
                        </td>
                        <td className="ui-font-mono px-3 py-3.5 text-right font-semibold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                          {formatInr(utr.bankCreditInr, { decimals: 2 })}
                        </td>
                        <td
                          className="ui-font-mono px-3 py-3.5 text-right font-bold tabular-nums"
                          style={{
                            color:
                              utr.discrepancyInr > 0
                                ? "var(--ui-coral-text)"
                                : "var(--ui-mint-text)",
                          }}
                        >
                          {utr.discrepancyInr > 0
                            ? formatInr(-utr.discrepancyInr, { decimals: 2 })
                            : "₹0"}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill
                            label={utrStatusLabel(utr.status)}
                            tone={utrStatusTone(utr.status)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 3: CREDIT NOTE REVERSAL LIFECYCLE
            ============================================================ */}
        {activeView === "CN_LIFECYCLE" && (
          <div className="space-y-4">
            {/* 4 Semantic Gradient Hero KPI Cards */}
            <section className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="ui-kpi-tint-coral flex min-w-0 items-start gap-3.5 p-4">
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
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    DN Raised
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-coral-text)" }}>
                    {formatInr(cnStageCount("DN_RAISED")?.totalInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {cnStageCount("DN_RAISED")?.count ?? 0} claim(s)
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-brand flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-brand-icon-bg)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <ShieldCheck size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Dispute Won &amp; Promised
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                    {formatInr(
                      (cnStageCount("DISPUTE_WON")?.totalInr ?? 0) +
                        (cnStageCount("CN_PROMISED")?.totalInr ?? 0),
                      { decimals: 2 },
                    )}
                  </p>
                  <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {(cnStageCount("DISPUTE_WON")?.count ?? 0) +
                      (cnStageCount("CN_PROMISED")?.count ?? 0)}{" "}
                    claim(s)
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-sky flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-sky-icon-bg)",
                    color: "var(--ui-sky-text)",
                  }}
                >
                  <FileSpreadsheet size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    CN Issued
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                    {formatInr(cnStageCount("CN_ISSUED")?.totalInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {cnStageCount("CN_ISSUED")?.count ?? 0} claim(s)
                  </p>
                </div>
              </div>

              <div className="ui-kpi-tint-mint flex min-w-0 items-start gap-3.5 p-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--ui-kpi-mint-icon-bg)",
                    color: "var(--ui-mint-text)",
                  }}
                >
                  <CheckCircle2 size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Tied in GSTR-2B
                  </p>
                  <p className="ui-font-mono mt-1 text-[22px] font-bold leading-7 tracking-tight tabular-nums" style={{ color: "var(--ui-mint-text)" }}>
                    {formatInr(cnStageCount("TIED_GSTR2B")?.totalInr ?? 0, { decimals: 2 })}
                  </p>
                  <p className="mt-1 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {cnStageCount("TIED_GSTR2B")?.count ?? 0} claim(s)
                  </p>
                </div>
              </div>
            </section>

            {/* 5-Stage Horizontal CN Reversal Pipeline */}
            <section className="ui-surface-1 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    5-Stage CN Reversal Pipeline
                  </h2>
                  <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    DN Raised → Dispute Won → CN Promised → CN Issued → Tied in GSTR-2B
                  </p>
                </div>
              </div>

              <div
                className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--ui-surface-3)" }}
              >
                {(cnData?.stageSummary ?? [])
                  .filter((st) => st.totalInr > 0)
                  .map((st) => (
                    <div
                      key={st.stage}
                      style={{
                        width: `${Math.max(4, (st.totalInr / cnTotal) * 100)}%`,
                        backgroundColor: CN_STAGE_COLORS[st.stage] || "var(--ui-brand-bg)",
                      }}
                      title={`${st.stage}: ${formatInr(st.totalInr)}`}
                      className="h-full"
                    />
                  ))}
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(cnData?.stageSummary ?? []).map((st) => (
                  <div
                    key={st.stage}
                    className="rounded-lg border px-3 py-2"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-2)",
                    }}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: CN_STAGE_COLORS[st.stage] || "var(--ui-brand-bg)" }}
                      />
                      <span className="truncate">{st.stage.replaceAll("_", " ")}</span>
                    </div>
                    <p className="ui-font-mono mt-1 text-[13px] font-bold tabular-nums" style={{ color: "var(--ui-text-primary)" }}>
                      {formatInr(st.totalInr, { compact: true })}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {st.count} claim(s)
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* CN Reversal Lifecycle Table */}
            <section className="ui-surface-1 overflow-hidden">
              <div
                className="border-b px-5 py-3.5"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <h2 className="text-[14.5px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Credit Note (CN) Reversal Lifecycle Tracker
                </h2>
                <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Advance each won dispute as the marketplace issues its Credit Note and files GSTR-2B.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-[12.5px]">
                  <thead>
                    <tr
                      className="border-b text-[11px]"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-2)",
                        color: "var(--ui-text-muted)",
                      }}
                    >
                      <th className="px-4 py-3 font-semibold">PO / DN Ref</th>
                      <th className="px-3 py-3 font-semibold">Platform</th>
                      <th className="px-3 py-3 font-semibold">SKU</th>
                      <th className="px-3 py-3 text-right font-semibold">Claim Amount</th>
                      <th className="px-4 py-3 font-semibold">CN Lifecycle Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                    {(cnData?.items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <span className="ui-font-mono font-bold" style={{ color: "var(--ui-text-primary)" }}>
                            {item.poNumber}
                          </span>
                          {item.debitNoteNumber && (
                            <span className="ui-font-mono ml-1.5 text-[11px]" style={{ color: "var(--ui-text-subtle)" }}>
                              ({item.debitNoteNumber})
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <PlatformBadge platform={item.platform} size="sm" />
                        </td>
                        <td className="px-3 py-3" style={{ color: "var(--ui-text-muted)" }}>
                          {item.sku}
                        </td>
                        <td className="ui-font-mono px-3 py-3 text-right font-bold tabular-nums" style={{ color: "var(--ui-mint-text)" }}>
                          {formatInr(item.amountInr, { decimals: 2 })}
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            ariaLabel={`CN stage for ${item.poNumber}`}
                            disabled={!canOperate}
                            size="sm"
                            value={item.cnLifecycleStage}
                            onChange={(v) => handleUpdateCnStage(item.id, v)}
                            className="w-44"
                            options={CN_STAGE_OPTIONS}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Token-Pure Discrepancy Inspection Drawer */}
      <DetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${selected.poNumber}${selected.claimTicketId ? ` · ${selected.claimTicketId}` : ""}`
            : ""
        }
        subtitle={
          selected
            ? `${selected.platform} · ${selected.model === "SOR" ? "SOR Consignment" : "Outright PO"} · ${selected.issueType}`
            : undefined
        }
        footer={
          selected ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="ui-btn-secondary px-3 text-[12px]"
              >
                Close
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `/api/reconciliation/${selected.id}/claim-eml`,
                      `PulseShelf_Claim_${selected.poNumber}.eml`,
                    )
                  }
                  className="ui-btn-secondary px-3 text-[12px]"
                >
                  <Download size={13} />
                  <span>.EML</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `/api/reconciliation/${selected.id}/evidence-zip`,
                      `PulseShelf_ProofPack_${selected.poNumber}.zip`,
                    )
                  }
                  className="ui-btn-primary px-3.5 text-[12px]"
                >
                  <FileCheck2 size={13.5} />
                  <span>Proof Pack (.ZIP)</span>
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-4 text-[12.5px]">
            {canOperate && (
              <div
                className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                style={{
                  borderColor: "var(--ui-rule)",
                  backgroundColor: "var(--ui-mint-wash)",
                  color: "var(--ui-mint-text)",
                }}
              >
                <span className="font-medium">Need deeper source trail?</span>
                <Link
                  className="font-semibold underline"
                  href={"/reconciliation/investigate?case=" + encodeURIComponent(selected.id)}
                >
                  Investigate source documents
                </Link>
              </div>
            )}

            <div
              className="space-y-2 rounded-xl border p-4"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
              }}
            >
              <div className="flex justify-between gap-2">
                <span style={{ color: "var(--ui-text-muted)" }}>PO / Invoiced / GRN</span>
                <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {selected.poQty} / {selected.invoicedQty} / {selected.grnAcceptedQty}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span style={{ color: "var(--ui-text-muted)" }}>Expected vs Actual Payout</span>
                <span className="ui-font-mono font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {formatInr(selected.expectedPayoutInr)} vs {formatInr(selected.actualPayoutInr)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span style={{ color: "var(--ui-text-muted)" }}>Claim Amount</span>
                <span className="ui-font-mono font-bold" style={{ color: "var(--ui-mint-text)" }}>
                  {formatInr(selected.amountInr)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span style={{ color: "var(--ui-text-muted)" }}>Default KAM Desk</span>
                <span className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-brand-text)" }}>
                  {selected.kamEmail || data.kamDirectory?.[selected.platform] || "—"}
                </span>
              </div>
            </div>

            <section
              className="space-y-2 rounded-xl border p-4"
              style={{ borderColor: "var(--ui-rule)" }}
              key={selected.id}
            >
              <div className="flex justify-between font-semibold">
                <span style={{ color: "var(--ui-text-primary)" }}>Outstanding</span>
                <span className="ui-font-mono" style={{ color: "var(--ui-coral-text)" }}>
                  {formatInr(selected.outstandingInr ?? selected.amountInr)}
                </span>
              </div>
              {selected.financials && (
                <>
                  <p style={{ color: "var(--ui-text-muted)" }}>
                    Recovered {formatPaise(selected.financials.recoveredPaisa)} · Written off{" "}
                    {formatPaise(selected.financials.writtenOffPaisa)}
                  </p>
                  <p className="text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                    {selected.financials.explanation}
                  </p>
                </>
              )}
              {selected.reviewReason && (
                <p style={{ color: "var(--ui-amber-text)" }}>{selected.reviewReason}</p>
              )}
              <details>
                <summary className="cursor-pointer font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Case history and postings
                </summary>
                <p className="ui-font-mono my-2 break-all text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                  Sources: {(selected.sourceBatches ?? [selected.batchId]).join(", ")}
                </p>
                {selected.history?.map((h) => (
                  <p className="ui-font-mono py-1 text-[11px]" style={{ color: "var(--ui-text-muted)" }} key={h.revision}>
                    v{h.revision} · {new Date(h.at).toLocaleString("en-IN")} · {h.actor} · {h.reason} ·{" "}
                    {formatPaise(h.outstandingPaisa)} open
                  </p>
                ))}
                {selected.allocationLedger?.map((a) => (
                  <p className="ui-font-mono py-1 text-[11px]" style={{ color: "var(--ui-text-primary)" }} key={a.id}>
                    {a.entryType} · {a.referenceNumber} · {formatPaise(a.amountPaisa)}
                  </p>
                ))}
                {me?.rbac?.canExportTally && (
                  <form onSubmit={correctEntry} className="mt-3 grid gap-2">
                    <Select
                      ariaLabel="Correction type"
                      value={correctionTarget}
                      onChange={setCorrectionTarget}
                      size="sm"
                      name="target"
                      options={[
                        { value: "", label: "Add a recovery adjustment" },
                        ...(selected.allocationLedger
                          ?.filter(
                            (a) =>
                              !a.reverses &&
                              !selected.allocationLedger?.some(
                                (b) => b.reverses === a.id,
                              ),
                          )
                          .map((a) => ({
                            value: a.id,
                            label: `Reverse ${a.referenceNumber} · ${formatPaise(a.amountPaisa)}`,
                          })) ?? []),
                      ]}
                    />
                    <input
                      className="ui-control px-2.5 text-[12px]"
                      style={{ minHeight: "32px" }}
                      name="amount"
                      placeholder="Adjustment INR (blank for reversal)"
                      inputMode="decimal"
                    />
                    <input
                      className="ui-control px-2.5 text-[12px]"
                      style={{ minHeight: "32px" }}
                      name="reference"
                      required
                      minLength={2}
                      placeholder="Correction reference"
                    />
                    <input
                      className="ui-control px-2.5 text-[12px]"
                      style={{ minHeight: "32px" }}
                      name="note"
                      required
                      minLength={3}
                      placeholder="Reason for correction"
                    />
                    <button
                      type="submit"
                      className="ui-btn-primary text-[12px]"
                      style={{ minHeight: "32px" }}
                      disabled={posting}
                    >
                      Post correction
                    </button>
                  </form>
                )}
              </details>
              {postingError && (
                <p role="alert" style={{ color: "var(--ui-coral-text)" }}>
                  {postingError}
                </p>
              )}
            </section>

            {/* Quick Status Transitions */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["DISPUTE_SUBMITTED", "Dispute Submitted"],
                  ["CLAIMS_SUSPENSE", "Claims Suspense"],
                  ["RECOVERED", "Mark fully recovered"],
                  ["DISPUTE_READY", "Dispute Ready"],
                  ["AUTO_WRITTEN_OFF", "Write off remainder"],
                ] as const
              ).map(([st, label]) => {
                const active = selected.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={!canOperate}
                    onClick={() =>
                      updateStatus(selected.id, st, {
                        ...(recoveryUtrInput
                          ? { recoveryUtrNumber: recoveryUtrInput }
                          : {}),
                      })
                    }
                    className={
                      active
                        ? "ui-btn-primary px-3 text-[11.5px]"
                        : "ui-btn-secondary px-3 text-[11.5px]"
                    }
                    style={{ minHeight: "32px" }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Warehouse POD / QC Photo / Video Proof Vault */}
            <div
              className="space-y-2.5 rounded-xl border p-3.5"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  <Paperclip size={13} style={{ color: "var(--ui-mint-text)" }} />
                  <span>POD Scans, QC Photos &amp; Video Proof</span>
                </p>
                <StatusPill
                  label={`${(selected.evidenceAttachments ?? []).length} attached`}
                  tone="mint"
                  hideIcon
                />
              </div>

              {(selected.evidenceAttachments ?? []).length > 0 && (
                <div className="space-y-1.5">
                  {(selected.evidenceAttachments ?? []).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2"
                      style={{
                        borderColor: "var(--ui-rule)",
                        backgroundColor: "var(--ui-surface-1)",
                      }}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                          {att.label}
                        </p>
                        <p className="ui-font-mono truncate text-[10.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                          {att.kind}
                          {att.sha256 ? ` · sha256:${att.sha256.slice(0, 10)}` : ""}
                          {att.videoUrl ? ` · ${att.videoUrl}` : ""}
                        </p>
                      </div>
                      <button
                        disabled={!canOperate}
                        type="button"
                        onClick={() => handleDeleteProof(selected.id, att.id)}
                        className="rounded-md p-1"
                        style={{ color: "var(--ui-coral-text)" }}
                        title="Remove attachment"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Select
                  ariaLabel="Proof kind"
                  value={proofKind}
                  onChange={(v) =>
                    setProofKind(v as "POD_SCAN" | "QC_PHOTO" | "PACKING_VIDEO")
                  }
                  size="sm"
                  options={[
                    { value: "POD_SCAN", label: "Signed POD Scan" },
                    { value: "QC_PHOTO", label: "Carton QC Photo" },
                    { value: "PACKING_VIDEO", label: "Packing Video Link" },
                  ]}
                />
                <input
                  placeholder="Label (e.g. Stamped POD)"
                  value={proofLabel}
                  onChange={(e) => setProofLabel(e.target.value)}
                  className="ui-control px-2.5 text-[11.5px]"
                  style={{ minHeight: "32px" }}
                />
              </div>

              {proofKind === "PACKING_VIDEO" ? (
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://drive.google.com/... or CCTV link"
                    value={proofVideoUrl}
                    onChange={(e) => setProofVideoUrl(e.target.value)}
                    className="ui-control flex-1 px-2.5 text-[11.5px]"
                    style={{ minHeight: "32px" }}
                  />
                  <button
                    type="button"
                    disabled={!canOperate || uploadingProof || !proofVideoUrl.trim()}
                    onClick={() => handleAttachProof(selected.id)}
                    className="ui-btn-primary px-3 text-[11.5px]"
                    style={{ minHeight: "32px" }}
                  >
                    <Video size={12} />
                    <span>{uploadingProof ? "Saving…" : "Attach"}</span>
                  </button>
                </div>
              ) : (
                <label
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-[11.5px] font-semibold"
                  style={{
                    borderColor: "var(--ui-brand-text)",
                    backgroundColor: "var(--ui-surface-1)",
                    color: "var(--ui-brand-text)",
                  }}
                >
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    disabled={!canOperate || uploadingProof}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAttachProof(selected.id, f);
                      e.currentTarget.value = "";
                    }}
                  />
                  <Paperclip size={12} />
                  <span>
                    {uploadingProof
                      ? "Uploading to Vault…"
                      : "Upload Signed POD / QC Photo (PDF, PNG, JPG)"}
                  </span>
                </label>
              )}
            </div>

            {canOperate && (
              <Link
                href={"/claims?case=" + encodeURIComponent(selected.id)}
                className="ui-btn-primary w-full justify-between px-4 text-[12px]"
              >
                <span>Manage approval, submission &amp; verified recovery</span>
                <ArrowRight size={13} />
              </Link>
            )}

            {/* Partial Recovery / UTR Closure */}
            <div
              className="space-y-2 rounded-xl border p-3.5"
              style={{
                borderColor: "var(--ui-rule)",
                backgroundColor: "var(--ui-surface-2)",
              }}
            >
              <p className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                Cumulative recovery to date (INR)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Recovered INR"
                  value={recoveredAmtInput}
                  onChange={(e) => setRecoveredAmtInput(e.target.value)}
                  className="ui-control ui-font-mono px-2.5 text-[12px]"
                  style={{ minHeight: "32px" }}
                />
                <input
                  placeholder="Bank UTR #"
                  value={recoveryUtrInput}
                  onChange={(e) => setRecoveryUtrInput(e.target.value)}
                  className="ui-control ui-font-mono px-2.5 text-[12px]"
                  style={{ minHeight: "32px" }}
                />
              </div>
              <button
                type="button"
                disabled={!canOperate || !recoveredAmtInput}
                onClick={() =>
                  updateStatus(selected.id, "PARTIAL_RECOVERED", {
                    recoveredAmountInr: Number(recoveredAmtInput),
                    ...(recoveryUtrInput
                      ? { recoveryUtrNumber: recoveryUtrInput }
                      : {}),
                  })
                }
                className="ui-btn-secondary w-full text-[11.5px]"
                style={{ minHeight: "32px" }}
              >
                Record Partial Recovery
              </button>
            </div>
          </div>
        )}
      </DetailDrawer>
    </WorkspacePageFrame>
  );
}
