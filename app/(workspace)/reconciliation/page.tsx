"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileCode2,
  Landmark,
  Mail,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  WorkspaceLoadError,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi, getStoredToken } from "@/lib/api";
import { SlideOverDrawer } from "@/components/pulseshelf/SlideOverDrawer";
import { Select } from "@/components/ui-v2";
import { useTabSync } from "@/lib/use-tab-sync";

const RECON_TABS = ["CLAIMS", "BANK_UTR", "CN_LIFECYCLE"] as const;
const RECON_TAB_ALIASES: Record<string, (typeof RECON_TABS)[number]> = {
  claims: "CLAIMS",
  "bank-utr": "BANK_UTR",
  "cn-lifecycle": "CN_LIFECYCLE",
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
  agingBuckets?: Record<"0-7d" | "8-15d" | "16-30d" | "30d+", { count: number; amountInr: number }>;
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

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

function statusPill(status: ReconciliationRow["status"]) {
  switch (status) {
    case "RECOVERED":
      return "border-emerald-200 bg-emerald-50 text-[#047857]";
    case "PARTIAL_RECOVERED":
      return "border-teal-200 bg-teal-50 text-[#047857]";
    case "DISPUTE_SUBMITTED":
      return "border-emerald-200 bg-emerald-50 text-[#059669]";
    case "CLAIMS_SUSPENSE":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "DISPUTE_READY":
      return "border-emerald-200 bg-emerald-50 text-[#047857]";
    case "AUTO_WRITTEN_OFF":
      return "border-slate-200 bg-slate-100 text-slate-500";
    default:
      return "border-rose-200 bg-rose-50 text-[#E11D48]";
  }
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

export default function ReconciliationPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const finance = Boolean(me?.rbac?.canExportTally);
  const canOperate = finance || me?.rbac?.effectiveRole === "ops";
  const [activeView, setActiveView] = useState<"CLAIMS" | "BANK_UTR" | "CN_LIFECYCLE">("CLAIMS");
  useTabSync("/reconciliation", RECON_TABS, (next) => {
    if (!canOperate && (next === "BANK_UTR" || next === "CN_LIFECYCLE")) {
      setActiveView("CLAIMS");
    } else {
      setActiveView(next);
    }
  }, RECON_TAB_ALIASES);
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
  const [bankFormat, setBankFormat] = useState<"HDFC" | "ICICI" | "AXIS" | "KOTAK" | "GENERIC">(
    "HDFC",
  );
  const [stmtCsv, setStmtCsv] = useState("");
  const [parsingStmt, setParsingStmt] = useState(false);
  const [voucherSummary, setVoucherSummary] = useState<ExportSummaryResponse | null>(() =>
    getCachedApi<ExportSummaryResponse>("/api/reconciliation/export/summary"),
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi("/api/reconciliation"));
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
  const [proofKind, setProofKind] = useState<"POD_SCAN" | "QC_PHOTO" | "PACKING_VIDEO">("POD_SCAN");
  const [proofLabel, setProofLabel] = useState("");
  const [proofVideoUrl, setProofVideoUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs =
        modelTab === "ALL" && channel === "ALL" ? "" : `?model=${modelTab}&platform=${channel}`;
      const recUrl = `/api/reconciliation${qs}`;
      const cachedRec = getCachedApi<ReconResponse>(recUrl);
      if (cachedRec) setData(cachedRec);
      const [recRes, sumRes, utrRes, cnRes] = await Promise.all([
        cachedApiFetch<ReconResponse>(recUrl),
        finance ? cachedApiFetch<ExportSummaryResponse>("/api/reconciliation/export/summary").catch(
          () => null,
        ) : null,
        cachedApiFetch<BankUtrResponse>("/api/reconciliation/bank-utrs").catch(() => null),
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
      setSelected((prev) => (prev ? (recRes.items.find((r) => r.id === prev.id) ?? null) : null));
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
        err instanceof Error ? err.message : "Failed to re-match Bank UTR statements.",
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
      setMatchBanner(err instanceof Error ? err.message : "Failed to parse bank statement.");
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
      setMatchBanner(`Updated Credit Note reversal stage → ${stage}.`);
      await loadAll();
    } catch (err) {
      setMatchBanner(err instanceof Error ? err.message : "Could not update CN stage.");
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
      setMatchBanner(err instanceof Error ? err.message : "Failed to attach warehouse proof.");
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
      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  const [posting, setPosting] = useState(false);
  const [postingError, setPostingError] = useState("");
  useEffect(() => {
    setPostingError("");
    setRecoveredAmtInput("");
    setRecoveryUtrInput("");
  }, [selected?.id]);
  async function correctEntry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected || posting) return;
    const form = e.currentTarget,
      values = new FormData(form);
    const reverses = String(values.get("target") || "");
    const referenceNumber = String(values.get("reference") || "").trim();
    const note = String(values.get("note") || "").trim();
    const amount = String(values.get("amount") || "");
    if (!reverses && !/^\d+(\.\d{1,2})?$/.test(amount)) {
      setPostingError("Enter a positive adjustment in INR or select a posting to reverse.");
      return;
    }
    setPosting(true);
    setPostingError("");
    try {
      const previous = JSON.stringify([selected.id, reverses, amount, referenceNumber, note]);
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
          ...(reverses ? { reverses } : { amountPaisa: Math.round(Number(amount) * 100) }),
        }),
      });
      form.reset();
      delete form.dataset.previous;
      await loadAll();
    } catch (err) {
      setPostingError(err instanceof Error ? err.message : "Unable to post correction");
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
      setPostingError(err instanceof Error ? err.message : "Status update failed");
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
      setMatchBanner(`Updated ${res.updatedCount} selected claims to ${status}.`);
      setSelectedIds([]);
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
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
        `Cross-batch engine analyzed ${res.outrightAnalyzed} Outright POs & ${res.sorAnalyzed} SOR snapshots — ${res.matchedExceptions} exceptions matched. ${res.unchanged} unchanged, ${res.review} need review. Missing GRNs (${res.missingGrns.length}) ${res.missingGrns
          .slice(0, 5)
          .map((x) => x.platform + " " + x.poNumber)
          .join(", ")}`,
      );
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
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
      title: "Disputes & claims",
      subtitle:
        "Dual-Track Outright & SOR 3-Way Match · Claim approval and recovery · Section 52 TCS",
    },
    BANK_UTR: {
      title: "Bank UTR & Statement Match",
      subtitle:
        "Reconcile NEFT / RTGS bank credits against platform payout advices down to 0 paisa",
    },
    CN_LIFECYCLE: {
      title: "Credit Note Reversal Lifecycle",
      subtitle:
        "Track raised claims through KAM approval, Credit Note issuance & Tally reversal XML",
    },
  }[activeView];

  if (!loading && (!data || (activeView === "BANK_UTR" && !bankUtrData) || (activeView === "CN_LIFECYCLE" && !cnData))) {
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

  return (
    <WorkspacePageFrame
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {canOperate && (<Link href="/claims" className="btn-ghost rounded-xl px-4 py-2 text-xs text-emerald-800">Claims desk</Link>)}{canOperate && (<Link href="/reconciliation/investigate" className="btn-ghost rounded-xl px-4 py-2 text-xs text-emerald-800">Investigate &amp; agreements</Link>)}
          {activeView === "BANK_UTR" && (
            <button
              type="button"
              disabled={!canOperate || matchingUtrs}
              onClick={handleMatchBankUtrs}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#047857] disabled:opacity-50"
            >
              <RefreshCw size={13} className={matchingUtrs ? "animate-spin" : ""} />
              {matchingUtrs ? "Re-matching UTRs..." : "Re-match Bank UTRs"}
            </button>
          )}
          <button
            type="button"
            disabled={!canOperate || runningMatch}
            onClick={runCrossBatchMatch}
            className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={runningMatch ? "animate-spin text-[#047857]" : "text-[#047857]"}
            />
            {runningMatch ? "Matching..." : "Run 3-Way Match"}
          </button>
          <button disabled={!finance}
            type="button"
            onClick={() =>
              downloadCsv(
                "/api/reconciliation/export/tally-xml",
                `PulseShelf_TallyPrime_${me.activeOrganization.slug}.xml`,
              )
            }
            className="btn-ghost hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:inline-flex"
          >
            <FileCode2 size={14} className="text-[#047857]" /> Tally XML
          </button>
          <button disabled={!finance}
            type="button"
            onClick={() =>
              downloadCsv(
                "/api/reconciliation/export/recovery-xml",
                `PulseShelf_Recovery_Reversal_${me.activeOrganization.slug}.xml`,
              )
            }
            className="btn-ghost hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#047857] xl:inline-flex"
          >
            <FileCode2 size={14} /> Recovery XML
          </button>
          <button disabled={!finance}
            type="button"
            onClick={() =>
              downloadCsv(
                "/api/reconciliation/export/tally",
                `PulseShelf_Tally_Sec52_${me.activeOrganization.slug}.csv`,
              )
            }
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Download size={14} /> Zoho / Tally CSV
          </button>
        </div>
      }
    >
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {matchBanner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} /> {matchBanner}
          </span>
          <button
            onClick={() => setMatchBanner("")}
            className="text-slate-400 hover:text-slate-700"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {activeView === "CLAIMS" ? (
        <>
          {/* Pantone KPI Strip */}
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#10B981]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Total Recoverable
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#047857]">
                  <ShieldCheck size={16} />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold text-[#047857] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.totalRecoverableInr)}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">{data.summary.openCount} active claims</span>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-[#E11D48]">
                  {data.summary.urgentCount} urgent &lt;24h
                </span>
              </div>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Outright PO Leakage
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#047857]">
                  <AlertTriangle size={16} />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold text-[#0B0F14] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.outrightLeakageInr)}
              </p>
              <p className="mt-3 text-[11px] text-slate-500">
                Double RTVs, GRN short-receipt &amp; partial POs
              </p>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  SOR Shrinkage / Unpaid
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <TrendingUp size={16} />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold text-[#047857] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.sorLeakageInr)}
              </p>
              <p className="mt-3 text-[11px] text-slate-500">
                Unaccounted dark-store closing stock variances
              </p>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Claims Suspense &amp; SLA
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock size={16} />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-bold text-amber-700 tabular-nums sm:text-[26px]">
                {formatInr(data.summary.suspenseInr)}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  D+3: {data.slaAlerts?.staleD3Count ?? 0} · D+7:{" "}
                  {data.slaAlerts?.staleD7Count ?? 0}
                </span>
                <span className="font-bold text-[#047857]">
                  {data.recoveryStats?.recoveryRatePct ?? 0}% win rate
                </span>
              </div>
            </div>
          </div>

          {/* Recovery Funnel Pipeline & Dispute Reason Mix */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card-corp rounded-2xl p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0B0F14]">
                    Recovery Breakdown (Open → Disputed → Settled)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time stage progression across PO disputes, KAM tickets &amp; UTR
                    settlements
                  </p>
                </div>
                <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-[#047857]">
                  Recovered: {formatInr(data.recoveryStats?.totalRecoveredInr ?? 0)}
                </span>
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

              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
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
                      {formatInr(s.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Aging & Reason Card */}
            <div className="card-corp rounded-2xl p-5">
              <h2 className="text-sm font-bold text-[#0B0F14]">Leakage by Dispute Reason</h2>
              <p className="text-xs text-slate-500">Active claim exposure &amp; recovery</p>
              <div className="mt-3 space-y-2 text-xs">
                {(data.byReason ?? [])
                  .filter((r) => r.count > 0)
                  .map((r) => (
                    <div
                      key={r.reason}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <span className="font-mono text-[11px] font-bold text-[#0B0F14]">
                          {r.reason}
                        </span>
                        <span className="ml-2 text-[10px] text-slate-400">{r.count} cases</span>
                      </div>
                      <span className="font-mono font-bold text-[#E11D48]">
                        {formatInr(r.openInr)}
                      </span>
                    </div>
                  ))}
                {(!data.byReason || data.byReason.every((r) => r.count === 0)) && (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No active leakage categories yet.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Accounting Voucher Strip */}
          {voucherSummary && (
            <div className="ui-surface-2 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="ui-pill-mint ui-font-mono rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold">
                  {voucherSummary.balanced ? "Dr === Cr balanced" : "Unbalanced"}
                </span>
                <span style={{ color: "var(--ui-text-muted)" }}>
                  Slabs:{" "}
                  <strong style={{ color: "var(--ui-text-primary)" }}>
                    {voucherSummary.slabBreakdown
                      .map((s) => `${s.gstSlab}% (${formatInr(s.taxableInr)})`)
                      .join(" · ") || "—"}
                  </strong>
                </span>
                <span style={{ color: "var(--ui-text-muted)" }}>
                  CGST+SGST:{" "}
                  {formatInr(
                    voucherSummary.totals.outputCgstInr + voucherSummary.totals.outputSgstInr,
                  )}{" "}
                  · IGST: {formatInr(voucherSummary.totals.outputIgstInr)}
                </span>
              </div>
              <div className="ui-font-mono text-[11px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
                Sec 52 TCS:{" "}
                <span className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {formatInr(voucherSummary.totals.sec52TcsInr)}
                </span>{" "}
                · 194-O TDS:{" "}
                <span className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {formatInr(voucherSummary.totals.tds194OInr)}
                </span>
              </div>
            </div>
          )}

          {/* Filter + Bulk Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["ALL", "All Exceptions"],
                  ["OUTRIGHT", "Outright PO Track"],
                  ["SOR", "SOR Inventory Track"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setModelTab(val)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    modelTab === val
                      ? "ui-btn-primary"
                      : "ui-btn-secondary"
                  }`}
                >
                  {label}
                </button>
              ))}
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
                <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs">
                  <span className="font-bold text-[#0B0F14]">{selectedIds.length} selected</span>
                  <button
                    disabled={!canOperate || bulkBusy}
                    onClick={() => handleBulkStatus("DISPUTE_SUBMITTED")}
                    className="rounded-lg bg-[#047857] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Mark Submitted
                  </button>
                  <button
                    disabled={!canOperate || bulkBusy}
                    onClick={() => handleBulkStatus("RECOVERED")}
                    className="rounded-lg bg-[#047857] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Mark Recovered
                  </button>
                </div>
              )}

              <div className="relative w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search PO, SKU, CLM ticket..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs text-[#0B0F14] outline-none focus:border-[#059669]"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="w-8 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={
                          filteredItems.length > 0 && selectedIds.length === filteredItems.length
                        }
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? filteredItems.map((r) => r.id) : [])
                        }
                      />
                    </th>
                    <th className="px-3 py-3.5">PO / Ticket</th>
                    <th className="px-3 py-3.5">Channel &amp; Track</th>
                    <th className="px-3 py-3.5">Variance &amp; SKU</th>
                    <th className="px-3 py-3.5">Status &amp; SLA</th>
                    <th className="px-3 py-3.5 text-right">Outstanding</th>
                    <th className="px-4 py-3.5 text-right">Dispatch &amp; Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelected(row)}
                      className="cursor-pointer transition hover:bg-emerald-50/35"
                    >
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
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
                      <td className="whitespace-nowrap px-3 py-4">
                        <p className="font-mono font-bold text-[#0B0F14]">{row.poNumber}</p>
                        {row.claimTicketId ? (
                          <p className="font-mono text-[10px] font-bold text-[#059669]">
                            {row.claimTicketId}
                          </p>
                        ) : row.debitNoteNumber ? (
                          <p className="font-mono text-[10px] font-medium text-amber-700">
                            {row.debitNoteNumber}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span className="mr-1.5 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#0B0F14]">
                          {row.platform}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            row.model === "SOR"
                              ? "bg-emerald-50 text-[#059669]"
                              : "bg-teal-50 text-[#047857]"
                          }`}
                        >
                          {row.model}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <p className="font-semibold text-[#0B0F14]">{row.issueType}</p>
                        <p className="text-[11px] text-slate-500">{row.sku}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPill(row.status)}`}
                          >
                            {row.status.replaceAll("_", " ")}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                              row.deadlineHours <= 24 ? "text-[#E11D48]" : "text-amber-700"
                            }`}
                          >
                            <Clock size={10} />{" "}
                            {row.deadlineHours ? row.deadlineHours + "h left" : "Expired"}
                            {(row.nudgeCount ?? 0) > 0 ? ` · ${row.nudgeCount} nudges` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-right font-mono font-bold text-[#0B0F14]">
                        {formatInr(row.outstandingInr ?? row.amountInr)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
{canOperate && (<Link className="btn-primary rounded-lg px-3 py-2 text-xs" href={"/claims?case="+encodeURIComponent(row.id)} onClick={e=>e.stopPropagation()}>Claims desk</Link>)}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadCsv(
                                `/api/reconciliation/${row.id}/evidence-zip`,
                                `PulseShelf_ProofPack_${row.poNumber}.zip`,
                              );
                            }}
                            className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] text-[#047857]"
                          >
                            <FileCheck2 size={12} /> ZIP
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
                            className="btn-ghost rounded-lg px-2 py-1.5 text-[11px] text-slate-700"
                            title="Download ready-to-send .EML claim email with Proof ZIP attached"
                          >
                            .EML
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : activeView === "BANK_UTR" ? (
        <div className="space-y-6">
          {/* Multi-PO Bank Statement Importer (HDFC / ICICI / Axis / Kotak) */}
          <form onSubmit={handleParseBankStatement} className="card-corp rounded-2xl p-5 space-y-3">
            <fieldset className="contents" disabled={!canOperate}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B0F14]">
                  Multi-PO Bank Statement Parser (1-to-Many NEFT / RTGS Match)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Paste HDFC, ICICI, Axis, or Kotak statement lines (Date, Narration, UTR, Credit
                  Amount) to auto-tie 1 bank credit against multiple POs.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={bankFormat}
                  onChange={(e) =>
                    setBankFormat(e.target.value as "HDFC" | "ICICI" | "AXIS" | "KOTAK" | "GENERIC")
                  }
                  className="rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-1.5 text-xs font-semibold text-[#0B0F14]"
                >
                  <option value="HDFC">HDFC Bank</option>
                  <option value="ICICI">ICICI Bank</option>
                  <option value="AXIS">Axis Bank</option>
                  <option value="KOTAK">Kotak Mahindra</option>
                  <option value="GENERIC">Generic CSV</option>
                </select>
                <button
                  disabled={parsingStmt}
                  className="btn-primary rounded-xl px-4 py-1.5 text-xs disabled:opacity-50"
                >
                  {parsingStmt ? "Matching..." : "Parse & 1-to-Many Match"}
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={stmtCsv}
              onChange={(e) => setStmtCsv(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F7F8FA] p-3 font-mono text-[11px] text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
            />
          </fieldset>
          </form>
          {/* Bank UTR KPI Strip */}
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#10B981]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Bank Credited
              </p>
              <p className="font-mono mt-2 text-2xl font-extrabold tabular-nums text-[#047857] sm:text-3xl">
                {formatInr(bankUtrData?.summary.totalBankCreditInr ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Across {bankUtrData?.summary.totalStatements ?? 0} NEFT/RTGS settlement(s)
              </p>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#047857] to-[#059669]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Expected Net Payout
              </p>
              <p className="font-mono mt-2 text-2xl font-extrabold tabular-nums text-[#0B0F14] sm:text-3xl">
                {formatInr(bankUtrData?.summary.totalExpectedInr ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Derived from linked payouts &amp; PO advices
              </p>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#E11D48] to-orange-500" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Short-Settled Gap
              </p>
              <p className="font-mono mt-2 text-2xl font-extrabold tabular-nums text-[#E11D48] sm:text-3xl">
                {formatInr(bankUtrData?.summary.totalShortfallInr ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {bankUtrData?.summary.shortSettledCount ?? 0} short-settled UTR(s)
              </p>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#059669] to-[#047857]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                UTR Match Health
              </p>
              <p className="font-mono mt-2 text-2xl font-extrabold tabular-nums text-[#0B0F14] sm:text-3xl">
                {bankUtrData?.summary.matchedCount ?? 0} Matched
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {bankUtrData?.summary.unmatchedCount ?? 0} unmatched awaiting PO/payout link
              </p>
            </div>
          </div>

          {/* Bank UTR Settlement Ledger */}
          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-[#0B0F14]">
                  Bank UTR vs. Portal Payout Reconciliation
                </h2>
                <p className="text-[11px] text-slate-500">
                  Verifies actual NEFT/IMPS credits against expected portal net settlements.
                </p>
              </div>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600">
                {bankUtrData?.settlements.length ?? 0} UTR rows
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">UTR Number</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Settlement Date</th>
                    <th className="px-4 py-3">Matched POs</th>
                    <th className="px-4 py-3 text-right">Expected INR</th>
                    <th className="px-4 py-3 text-right">Bank Credited INR</th>
                    <th className="px-4 py-3 text-right">Variance</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(!bankUtrData || bankUtrData.settlements.length === 0) && (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                        No Bank UTR statements ingested yet. Upload a{" "}
                        <span className="font-semibold text-[#0B0F14]">BANK_UTR</span> CSV via{" "}
                        <Link href="/imports" className="font-semibold text-[#059669] underline">
                          Imports &amp; R2 Vault
                        </Link>{" "}
                        or click &ldquo;Re-match Bank UTRs&rdquo;.
                      </td>
                    </tr>
                  )}
                  {(bankUtrData?.settlements ?? []).map((utr) => (
                    <tr key={utr.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#0B0F14]">
                        {utr.utrNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {utr.platform}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">{utr.settlementDate}</td>
                      <td className="px-4 py-3.5">
                        {utr.matchedPoNumbers.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {utr.matchedPoNumbers.map((po) => (
                              <span
                                key={po}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#059669]"
                              >
                                {po}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-600">Unlinked UTR</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                        {formatInr(utr.expectedSettlementInr)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0B0F14]">
                        {formatInr(utr.bankCreditInr)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono font-bold tabular-nums ${
                          utr.discrepancyInr > 0 ? "text-[#E11D48]" : "text-[#047857]"
                        }`}
                      >
                        {utr.discrepancyInr > 0 ? `-${formatInr(utr.discrepancyInr)}` : "₹0"}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            utr.status === "MATCHED"
                              ? "border-emerald-200 bg-emerald-50 text-[#047857]"
                              : utr.status === "SHORT_SETTLED"
                                ? "border-rose-200 bg-rose-50 text-[#E11D48]"
                                : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {utr.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Credit Note Reversal Lifecycle Pipeline */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(cnData?.stageSummary ?? []).map((st) => (
              <div key={st.stage} className="card-corp rounded-2xl p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {st.stage.replaceAll("_", " ")}
                </p>
                <p className="font-mono mt-1.5 text-xl font-extrabold text-[#0B0F14]">
                  {formatInr(st.totalInr)}
                </p>
                <p className="mt-1 text-[11px] text-[#047857]">{st.count} claim(s)</p>
              </div>
            ))}
          </div>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <h2 className="text-sm font-bold text-[#0B0F14]">
                Credit Note (CN) Reversal Lifecycle Tracker
              </h2>
              <p className="text-[11px] text-slate-500">
                Track won disputes from DN Raised → CN Promised → CN Issued → Tied in GSTR-2B.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">PO / DN Ref</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3 text-right">Claim Amount</th>
                    <th className="px-4 py-3">CN Lifecycle Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(cnData?.items ?? []).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-[#0B0F14]">
                        {item.poNumber}
                        {item.debitNoteNumber && (
                          <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                            ({item.debitNoteNumber})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{item.platform}</td>
                      <td className="px-4 py-3 text-slate-600">{item.sku}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-[#047857]">
                        {formatInr(item.amountInr)}
                      </td>
                      <td className="px-4 py-3">
                        <select disabled={!canOperate}
                          value={item.cnLifecycleStage}
                          onChange={(e) => handleUpdateCnStage(item.id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B0F14]"
                        >
                          <option value="DN_RAISED">DN Raised</option>
                          <option value="DISPUTE_WON">Dispute Won</option>
                          <option value="CN_PROMISED">CN Promised</option>
                          <option value="CN_ISSUED">CN Issued</option>
                          <option value="TIED_GSTR2B">Tied in GSTR-2B (Recovered)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <SlideOverDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `${selected.platform} · ${selected.model === "SOR" ? "SOR Consignment" : "Outright PO"}` : undefined}
        title={selected ? `${selected.poNumber}${selected.claimTicketId ? ` · ${selected.claimTicketId}` : ""}` : ""}
        subtitle={selected?.issueType}
        icon={<FileCheck2 size={18} />}
        footer={
          selected ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    `/api/reconciliation/${selected.id}/claim-eml`,
                    `PulseShelf_Claim_${selected.poNumber}.eml`,
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-[#047857]"
              >
                <Download size={14} className="text-[#047857]" /> .EML
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    `/api/reconciliation/${selected.id}/evidence-zip`,
                    `PulseShelf_ProofPack_${selected.poNumber}.zip`,
                  )
                }
                className="btn-primary ml-auto flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
              >
                <FileCheck2 size={15} /> Proof Pack (.ZIP)
              </button>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-4">
            {canOperate && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2 text-xs">
                <span className="font-medium text-emerald-900">Need deeper source trail?</span>
                <Link
                  className="font-semibold text-[#047857] underline"
                  href={"/reconciliation/investigate?case=" + encodeURIComponent(selected.id)}
                >
                  Investigate source documents
                </Link>
              </div>
            )}

              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">PO / Invoiced / GRN</span>
                  <span className="font-mono font-semibold text-[#0B0F14]">
                    {selected.poQty} / {selected.invoicedQty} / {selected.grnAcceptedQty}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expected vs Actual Payout</span>
                  <span className="font-mono font-semibold text-[#0B0F14]">
                    {formatInr(selected.expectedPayoutInr)} vs {formatInr(selected.actualPayoutInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Claim Amount</span>
                  <span className="font-mono font-bold text-[#047857]">
                    {formatInr(selected.amountInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Default KAM Desk</span>
                  <span className="font-mono text-[11px] text-[#047857]">
                    {selected.kamEmail || data.kamDirectory?.[selected.platform] || "—"}
                  </span>
                </div>
              </div>

              <section
                className="space-y-2 rounded-xl border border-emerald-200 bg-white p-4 text-xs"
                key={selected.id}
              >
                <div className="flex justify-between font-semibold">
                  <span>Outstanding</span>
                  <span>{formatInr(selected.outstandingInr ?? selected.amountInr)}</span>
                </div>
                {selected.financials && (
                  <>
                    <p>
                      Recovered {formatInr(selected.financials.recoveredPaisa / 100)} · Written off{" "}
                      {formatInr(selected.financials.writtenOffPaisa / 100)}
                    </p>
                    <p className="text-slate-500">{selected.financials.explanation}</p>
                  </>
                )}
                {selected.reviewReason && <p className="text-amber-800">{selected.reviewReason}</p>}
                <details>
                  <summary className="cursor-pointer font-medium">
                    Case history and postings
                  </summary>
                  <p className="my-2 break-all">
                    Sources {(selected.sourceBatches ?? [selected.batchId]).join(", ")}
                  </p>
                  {selected.history?.map((h) => (
                    <p className="py-1" key={h.revision}>
                      v{h.revision} · {new Date(h.at).toLocaleString("en-IN")} · {h.actor} ·{" "}
                      {h.reason} · {formatInr(h.outstandingPaisa / 100)} open
                    </p>
                  ))}
                  {selected.allocationLedger?.map((a) => (
                    <p className="py-1 font-mono" key={a.id}>
                      {a.entryType} · {a.referenceNumber} · {formatInr(a.amountPaisa / 100)}
                    </p>
                  ))}
                  {me?.rbac?.canExportTally && (
                    <form onSubmit={correctEntry} className="mt-3 grid gap-2">
                      <select
                        name="target"
                        className="w-full rounded border p-2"
                        aria-label="Correction type"
                      >
                        <option value="">Add a recovery adjustment</option>
                        {selected.allocationLedger
                          ?.filter(
                            (a) =>
                              !a.reverses &&
                              !selected.allocationLedger?.some((b) => b.reverses === a.id),
                          )
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              Reverse {a.referenceNumber} · {formatInr(a.amountPaisa / 100)}
                            </option>
                          ))}
                      </select>
                      <input
                        className="rounded border p-2"
                        name="amount"
                        placeholder="Adjustment INR (leave blank for reversal)"
                        inputMode="decimal"
                      />
                      <input
                        className="rounded border p-2"
                        name="reference"
                        required
                        minLength={2}
                        placeholder="Correction reference"
                      />
                      <input
                        className="rounded border p-2"
                        name="note"
                        required
                        minLength={3}
                        placeholder="Reason for correction"
                      />
                      <button className="rounded bg-emerald-800 p-2 text-white" disabled={posting}>
                        Post correction
                      </button>
                    </form>
                  )}
                </details>
                {postingError && (
                  <p role="alert" className="text-rose-700">
                    {postingError}
                  </p>
                )}
              </section>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["DISPUTE_SUBMITTED", "Dispute Submitted"],
                    ["CLAIMS_SUSPENSE", "Claims Suspense"],
                    ["RECOVERED", "Mark fully recovered"],
                    ["DISPUTE_READY", "Dispute Ready"],
                    ["AUTO_WRITTEN_OFF", "Write off remainder"],
                  ] as const
                ).map(([st, label]) => (
                  <button disabled={!canOperate}
                    key={st}
                    onClick={() =>
                      updateStatus(selected.id, st, {
                        ...(recoveryUtrInput ? { recoveryUtrNumber: recoveryUtrInput } : {}),
                      })
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      selected.status === st
                        ? "border-[#10B981] bg-teal-50 text-[#047857]"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Warehouse POD / QC Photo / Packing Video Evidence Vault */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-bold text-[#0B0F14]">
                    <Paperclip size={13} className="text-[#047857]" />
                    POD Scans, QC Photos &amp; Video Proof
                  </p>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#047857]">
                    {(selected.evidenceAttachments ?? []).length} in ZIP/.EML
                  </span>
                </div>

                {(selected.evidenceAttachments ?? []).length > 0 && (
                  <div className="space-y-1.5">
                    {(selected.evidenceAttachments ?? []).map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0B0F14]">{att.label}</p>
                          <p className="truncate font-mono text-[10px] text-slate-500">
                            {att.kind}
                            {att.sha256 ? ` · sha256:${att.sha256.slice(0, 10)}` : ""}
                            {att.videoUrl ? ` · ${att.videoUrl}` : ""}
                          </p>
                        </div>
                        <button disabled={!canOperate}
                          type="button"
                          onClick={() => handleDeleteProof(selected.id, att.id)}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remove attachment"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={proofKind}
                    onChange={(e) =>
                      setProofKind(e.target.value as "POD_SCAN" | "QC_PHOTO" | "PACKING_VIDEO")
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0B0F14]"
                  >
                    <option value="POD_SCAN">Signed POD Scan</option>
                    <option value="QC_PHOTO">Carton QC Photo</option>
                    <option value="PACKING_VIDEO">Packing Video Link</option>
                  </select>
                  <input
                    placeholder="Label (e.g. Stamped POD)"
                    value={proofLabel}
                    onChange={(e) => setProofLabel(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-[#0B0F14] outline-none focus:border-[#059669]"
                  />
                </div>

                {proofKind === "PACKING_VIDEO" ? (
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://drive.google.com/... or CCTV link"
                      value={proofVideoUrl}
                      onChange={(e) => setProofVideoUrl(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-[#0B0F14] outline-none focus:border-[#059669]"
                    />
                    <button
                      type="button"
                      disabled={!canOperate || uploadingProof || !proofVideoUrl.trim()}
                      onClick={() => handleAttachProof(selected.id)}
                      className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] disabled:opacity-40"
                    >
                      <Video size={12} /> {uploadingProof ? "Saving..." : "Attach URL"}
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-emerald-300 bg-white px-3 py-2 text-[11px] font-semibold text-[#047857] hover:bg-emerald-50/60">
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
                    {uploadingProof
                      ? "Uploading to Vault..."
                      : "Upload Signed POD / QC Photo (PDF, PNG, JPG)"}
                  </label>
                )}
              </div>

{canOperate && (<Link href={"/claims?case="+encodeURIComponent(selected.id)} className="btn-primary inline-flex rounded-lg p-3 text-xs">Manage evidence approval, submission and verified recovery</Link>)}
              {/* Partial Recovery / UTR Closure */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F7F8FA] p-3.5 text-xs">
                <p className="font-semibold text-[#0B0F14]">Cumulative recovery to date (INR)</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Recovered INR"
                    value={recoveredAmtInput}
                    onChange={(e) => setRecoveredAmtInput(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[#0B0F14] outline-none focus:border-[#059669]"
                  />
                  <input
                    placeholder="Bank UTR #"
                    value={recoveryUtrInput}
                    onChange={(e) => setRecoveryUtrInput(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[#0B0F14] outline-none focus:border-[#059669]"
                  />
                </div>
                <button
                  type="button"
                  disabled={!canOperate || !recoveredAmtInput}
                  onClick={() =>
                    updateStatus(selected.id, "PARTIAL_RECOVERED", {
                      recoveredAmountInr: Number(recoveredAmtInput),
                      ...(recoveryUtrInput ? { recoveryUtrNumber: recoveryUtrInput } : {}),
                    })
                  }
                  className="btn-ghost w-full rounded-lg py-1.5 text-[11px] text-[#047857] disabled:opacity-40"
                >
                  Record Partial Recovery
                </button>
              </div>
          </div>
        )}
      </SlideOverDrawer>
    </WorkspacePageFrame>
  );
}
