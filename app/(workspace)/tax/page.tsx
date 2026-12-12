"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  SAMPLE_TAX_FILINGS_CSV,
  triggerCsvDownload,
} from "@/lib/sample-csv";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import {
  ApiClientError,
  apiFetch,
  cachedApiFetch,
  getCachedApi,
  getStoredToken,
} from "@/lib/api";

type FilingType = "GSTR_2B" | "GSTR_8" | "FORM_26AS";
type PlatformName = "Blinkit" | "Zepto" | "Instamart" | "Minutes";

interface StatutoryComparisonRow {
  platform: PlatformName;
  filingType: FilingType;
  label: string;
  bookBaseInr: number;
  expectedInr: number;
  filedInr: number;
  varianceInr: number;
  status:
    | "MATCHED"
    | "ITC_SHORTFALL_CLAIMABLE"
    | "TCS_MISSING_IN_GSTR8"
    | "TDS_MISSING_IN_26AS"
    | "PORTAL_HIGHER_THAN_BOOKS";
  recommendation: string;
}

interface StatutoryFilingRecord {
  id: string;
  organizationId: string;
  filingType: FilingType;
  platform: PlatformName;
  period: string;
  counterpartyGstin?: string;
  documentRef?: string;
  taxableBaseInr: number;
  igstCreditInr: number;
  cgstCreditInr: number;
  sgstCreditInr: number;
  totalTaxCreditInr: number;
  createdAt: string;
}

interface TaxReconcileResponse {
  ok: true;
  summary: {
    totalExpectedItcInr: number;
    totalFiledItcInr: number;
    itcGapInr: number;
    totalExpectedTcsInr: number;
    totalFiledTcsInr: number;
    tcsGapInr: number;
    totalExpectedTdsInr: number;
    totalFiledTdsInr: number;
    tdsGapInr: number;
    totalUnclaimedStatutoryCashInr: number;
    complianceScorePct: number;
  };
  platformMatrix: StatutoryComparisonRow[];
  filings: StatutoryFilingRecord[];
}

function formatInr(value: number) {
  const abs = Math.abs(Math.round(value));
  const f = abs.toLocaleString("en-IN");
  return value < 0 ? `-₹${f}` : `₹${f}`;
}

function filingTypeLabel(type: FilingType) {
  if (type === "GSTR_2B") return "GSTR-2B (18% ITC)";
  if (type === "GSTR_8") return "GSTR-8 (0.5% TCS)";
  return "Form 26AS (0.1% 194-O)";
}

function platformAccent(platform: PlatformName) {
  switch (platform) {
    case "Blinkit":
      return "bg-amber-400";
    case "Zepto":
      return "bg-[#059669]";
    case "Instamart":
      return "bg-orange-500";
    default:
      return "bg-[#047857]";
  }
}

function statusMeta(status: StatutoryComparisonRow["status"]) {
  switch (status) {
    case "MATCHED":
      return {
        text: "Matched",
        cls: "border-emerald-200 bg-emerald-50 text-[#047857]",
        dot: "bg-[#047857]",
      };
    case "ITC_SHORTFALL_CLAIMABLE":
      return {
        text: "ITC Shortfall",
        cls: "border-amber-200 bg-amber-50 text-amber-700",
        dot: "bg-amber-500",
      };
    case "TCS_MISSING_IN_GSTR8":
      return {
        text: "TCS Missing",
        cls: "border-rose-200 bg-rose-50 text-[#E11D48]",
        dot: "bg-[#E11D48]",
      };
    case "TDS_MISSING_IN_26AS":
      return {
        text: "26AS TDS Missing",
        cls: "border-rose-200 bg-rose-50 text-[#E11D48]",
        dot: "bg-[#E11D48]",
      };
    case "PORTAL_HIGHER_THAN_BOOKS":
      return {
        text: "Portal > Books",
        cls: "border-emerald-200 bg-emerald-50 text-[#047857]",
        dot: "bg-[#047857]",
      };
  }
}

export default function TaxMatcherPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const user = me?.user ?? null;
  const activeOrganization = me?.activeOrganization ?? null;

  const [data, setData] = useState<TaxReconcileResponse | null>(
    () => getCachedApi<TaxReconcileResponse>("/api/tax/reconcile")
  );
  const [loading, setLoading] = useState(() => !getCachedApi("/api/tax/reconcile"));
  const [refreshing, setRefreshing] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<"ALL" | FilingType>("ALL");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTab, setUploadTab] = useState<"MANUAL" | "CSV">("MANUAL");
  const [submitting, setSubmitting] = useState(false);
  const [filingType, setFilingType] = useState<FilingType>("GSTR_2B");
  const [platform, setPlatform] = useState<PlatformName>("Blinkit");
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [taxableBaseInr, setTaxableBaseInr] = useState("");
  const [totalTaxCreditInr, setTotalTaxCreditInr] = useState("");
  const [counterpartyGstin, setCounterpartyGstin] = useState("");
  const [documentRef, setDocumentRef] = useState("");
  const [csvText, setCsvText] = useState(
    "filingType,platform,period,taxableBaseInr,totalTaxCreditInr,counterpartyGstin,documentRef\nGSTR_2B,Blinkit,2026-12,480000,86400,06AABCB1234F1Z2,GSTR2B-DEC26\nGSTR_8,Zepto,2026-12,1850000,9250,27AABCZ9876M1Z9,GSTR8-DEC26"
  );

  async function loadData(force = false) {
    if (force) setRefreshing(true);
    if (!force && !getCachedApi<TaxReconcileResponse>("/api/tax/reconcile")) {
      setLoading(true);
    }
    setError(null);
    setForbidden(false);
    try {
      const res = force
        ? await apiFetch<TaxReconcileResponse>("/api/tax/reconcile")
        : await cachedApiFetch<TaxReconcileResponse>("/api/tax/reconcile");
      setData(res);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) return;
        if (err.status === 403) {
          setForbidden(true);
          return;
        }
      }
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load statutory reconciliation"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    const cached = getCachedApi<TaxReconcileResponse>("/api/tax/reconcile");
    if (cached) {
      setData(cached);
      setLoading(false);
    }
    loadData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceEpoch]);

  async function handleExportAuditWorkbookXlsx() {
    const token = getStoredToken();
    setExportingXlsx(true);
    try {
      const res = await fetch("/api/tax/export/audit-workbook.xlsx", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });
      if (!res.ok) throw new Error("CA Audit Workbook (.xlsx) export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_CA_Audit_Workbook_${activeOrganization?.slug ?? "org"}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workbook export failed");
    } finally {
      setExportingXlsx(false);
    }
  }

  async function handleExportWorkingPaper() {
    const token = getStoredToken();
    setExportingCsv(true);
    try {
      const res = await fetch("/api/tax/export/working-paper", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });
      if (!res.ok) throw new Error("Working paper export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_CA_Statutory_Match_${activeOrganization?.slug ?? "org"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportingCsv(false);
    }
  }

  async function handleSubmitFiling(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload =
        uploadTab === "MANUAL"
          ? {
              rows: [
                {
                  filingType,
                  platform,
                  period: period.trim(),
                  taxableBaseInr: Number(taxableBaseInr || 0),
                  totalTaxCreditInr: Number(totalTaxCreditInr || 0),
                  ...(counterpartyGstin.trim()
                    ? { counterpartyGstin: counterpartyGstin.trim() }
                    : {}),
                  ...(documentRef.trim()
                    ? { documentRef: documentRef.trim() }
                    : {}),
                },
              ],
            }
          : {
              csvText,
              defaultFilingType: filingType,
            };

      const res = await apiFetch<TaxReconcileResponse & { savedCount: number }>(
        "/api/tax/filings",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
      setData({
        ok: true,
        summary: res.summary,
        platformMatrix: res.platformMatrix,
        filings: res.filings,
      });
      setUploadOpen(false);
      setTaxableBaseInr("");
      setTotalTaxCreditInr("");
      setCounterpartyGstin("");
      setDocumentRef("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save portal filing");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCsvFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setUploadTab("CSV");
  }

  async function handleDeleteFiling(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      await apiFetch(`/api/tax/filings/${id}`, { method: "DELETE" });
      await loadData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete filing");
    } finally {
      setDeletingId(null);
    }
  }

  const filteredMatrix =
    data?.platformMatrix.filter(
      (r) => typeFilter === "ALL" || r.filingType === typeFilter
    ) ?? [];

  return (
    <WorkspacePageFrame
      title="GST & 26AS Statutory Matcher"
      subtitle="GSTR-2B 18% Input ITC • Section 52 0.5% TCS Cash Ledger • Section 194-O 0.1% TDS Verification"
      actions={
        !forbidden && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B0F14] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#047857] ${refreshing ? "animate-spin" : ""}`} />
              Re-match
            </button>
            <button
              onClick={handleExportAuditWorkbookXlsx}
              disabled={exportingXlsx || !data}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-[#047857] shadow-xs transition hover:bg-emerald-100 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-[#047857]" />
              {exportingXlsx ? "Building .xlsx..." : "CA Audit Workbook (.xlsx)"}
            </button>
            <button
              onClick={handleExportWorkingPaper}
              disabled={exportingCsv || !data}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0F14] shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-[#047857]" />
              {exportingCsv ? "Exporting..." : "Working Paper CSV"}
            </button>
            <button
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Portal Return
            </button>
          </div>
        )
      }
    >
      {forbidden ? (
        <div className="card-corp p-10">
          <div className="mx-auto max-w-lg text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-[#0B0F14]">
              Statutory Tax Vault Locked for {(user?.role ?? "member").toUpperCase()}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              GSTR-2B ITC claims, Section 52 TCS cash-ledger balances, and Form 26AS 194-O TDS statements are restricted to{" "}
              <span className="font-semibold text-[#0B0F14]">Founder / Workspace Owner</span> and{" "}
              <span className="font-semibold text-[#0B0F14]">Chartered Accountant (CA)</span> seats.
            </p>
          </div>
        </div>
      ) : loading ? (
        <WorkspaceSectionLoader label="Reconciling book payouts with GSTR-2B, GSTR-8 & Form 26AS..." />
      ) : error ? (
        <div className="card-corp border-rose-200 bg-rose-50/60 p-5 text-sm text-[#E11D48]">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* KPI Ribbon */}
          <div className="grid items-stretch grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  GSTR-2B Input ITC
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#047857]">
                  <Scale className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-bold tracking-tight text-[#0B0F14] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.totalFiledItcInr)}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Book 18%: {formatInr(data.summary.totalExpectedItcInr)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-semibold ${
                    data.summary.itcGapInr > 10
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-[#047857]"
                  }`}
                >
                  {data.summary.itcGapInr > 10
                    ? `${formatInr(data.summary.itcGapInr)} unclaimed`
                    : "Matched"}
                </span>
              </div>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  GSTR-8 Sec 52 TCS
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <FileSpreadsheet className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-bold tracking-tight text-[#0B0F14] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.totalFiledTcsInr)}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Expected 0.5%: {formatInr(data.summary.totalExpectedTcsInr)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-semibold ${
                    data.summary.tcsGapInr > 10
                      ? "bg-rose-50 text-[#E11D48]"
                      : "bg-emerald-50 text-[#047857]"
                  }`}
                >
                  {data.summary.tcsGapInr > 10
                    ? `${formatInr(data.summary.tcsGapInr)} missing`
                    : "Matched"}
                </span>
              </div>
            </div>

            <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Form 26AS 194-O TDS
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#047857]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <div className="font-display mt-3 text-2xl font-bold tracking-tight text-[#0B0F14] tabular-nums sm:text-[26px]">
                {formatInr(data.summary.totalFiledTdsInr)}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Expected 0.1%: {formatInr(data.summary.totalExpectedTdsInr)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-semibold ${
                    data.summary.tdsGapInr > 10
                      ? "bg-rose-50 text-[#E11D48]"
                      : "bg-emerald-50 text-[#047857]"
                  }`}
                >
                  {data.summary.tdsGapInr > 10
                    ? `${formatInr(data.summary.tdsGapInr)} missing`
                    : "Matched"}
                </span>
              </div>
            </div>

            <div className="card-gradient-border relative flex flex-col justify-between overflow-hidden rounded-2xl p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#E11D48] to-[#059669]" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Unclaimed Tax Cash
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                    data.summary.totalUnclaimedStatutoryCashInr > 0
                      ? "bg-rose-50 text-[#E11D48]"
                      : "bg-emerald-50 text-[#047857]"
                  }`}
                >
                  {data.summary.totalUnclaimedStatutoryCashInr > 0 ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                </span>
              </div>
              <div
                className={`font-display mt-3 text-2xl font-bold tracking-tight tabular-nums sm:text-[26px] ${
                  data.summary.totalUnclaimedStatutoryCashInr > 0
                    ? "text-[#E11D48]"
                    : "text-[#047857]"
                }`}
              >
                {formatInr(data.summary.totalUnclaimedStatutoryCashInr)}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Statutory Match Score</span>
                <span className="rounded-full bg-[#0B0F14] px-2 py-0.5 font-bold text-white">
                  {data.summary.complianceScorePct}% Ready
                </span>
              </div>
            </div>
          </div>

          {/* CA Filing Readiness Meter Strip */}
          <div className="card-corp rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0B0F14]">
                  Monthly Statutory Filing Tie-Out Health
                </h2>
                <p className="text-xs text-slate-500">
                  Book payout ledgers vs. uploaded GSTN (GSTR-2B / GSTR-8) and TRACES (Form 26AS)
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#0B0F14]">
                {data.summary.complianceScorePct}% Reconciled
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${Math.max(4, data.summary.complianceScorePct)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#047857] via-[#059669] to-[#10B981] transition-all"
              />
            </div>
          </div>

          {/* Filter Strip + Matrix Table */}
          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#0B0F14]">
                  Platform-Wise Statutory Tie-Out Matrix
                </h2>
                <p className="text-xs text-slate-500">
                  Cross-checked within ₹10 GST rounding tolerance across Blinkit, Zepto, Instamart &amp; Minutes
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "GSTR_2B", "GSTR_8", "FORM_26AS"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setTypeFilter(tab)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      typeFilter === tab
                        ? "bg-[#0B0F14] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab === "ALL"
                      ? "All Returns"
                      : tab === "GSTR_2B"
                        ? "GSTR-2B ITC"
                        : tab === "GSTR_8"
                          ? "GSTR-8 TCS"
                          : "26AS 194-O"}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Platform</th>
                    <th className="px-4 py-3.5">Statutory Return</th>
                    <th className="px-4 py-3.5 text-right">Book Base</th>
                    <th className="px-4 py-3.5 text-right">Book Expected</th>
                    <th className="px-4 py-3.5 text-right">Portal Filed</th>
                    <th className="px-4 py-3.5 text-right">Variance Gap</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5">CA Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMatrix.map((row) => {
                    const badge = statusMeta(row.status);
                    return (
                      <tr
                        key={`${row.platform}-${row.filingType}`}
                        className="transition hover:bg-emerald-50/35"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 font-bold text-[#0B0F14]">
                            <span className={`h-2 w-2 rounded-full ${platformAccent(row.platform)}`} />
                            {row.platform}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-800">
                            {filingTypeLabel(row.filingType)}
                          </div>
                          <div className="text-[11px] text-slate-400">{row.label}</div>
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-slate-600 tabular-nums">
                          {formatInr(row.bookBaseInr)}
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-semibold text-[#0B0F14] tabular-nums">
                          {formatInr(row.expectedInr)}
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-semibold text-[#047857] tabular-nums">
                          {formatInr(row.filedInr)}
                        </td>
                        <td
                          className={`px-4 py-4 text-right font-mono font-bold tabular-nums ${
                            row.varianceInr > 10
                              ? "text-[#E11D48]"
                              : row.varianceInr < -10
                                ? "text-[#047857]"
                                : "text-[#047857]"
                          }`}
                        >
                          {row.varianceInr > 10
                            ? `-${formatInr(row.varianceInr)}`
                            : row.varianceInr < -10
                              ? `+${formatInr(Math.abs(row.varianceInr))}`
                              : "₹0"}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.text}
                          </span>
                        </td>
                        <td className="max-w-xs px-5 py-4 text-xs text-slate-600">
                          {row.recommendation}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredMatrix.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        No platform payouts or statutory filings recorded for this filter yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Uploaded Portal Filings Table */}
          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#0B0F14]">
                  Uploaded Portal Returns ({data.filings.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Persisted per organization, return type, platform &amp; filing period
                </p>
              </div>
              <button
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0F14] hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Return
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Return Type</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">GSTIN / Ref</th>
                    <th className="px-4 py-3 text-right">Taxable Base</th>
                    <th className="px-4 py-3 text-right">Credit / Tax Filed</th>
                    <th className="px-5 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.filings.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-[#0B0F14]">
                        {filingTypeLabel(f.filingType)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{f.platform}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">{f.period}</td>
                      <td className="px-4 py-3.5 text-slate-500">
                        <div>{f.counterpartyGstin || "—"}</div>
                        {f.documentRef && (
                          <div className="text-[11px] text-slate-400">{f.documentRef}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                        {formatInr(f.taxableBaseInr)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-[#047857] tabular-nums">
                        {formatInr(f.totalTaxCreditInr)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => handleDeleteFiling(f.id)}
                          disabled={deletingId === f.id}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-[#E11D48] disabled:opacity-50"
                          title="Delete portal filing record"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.filings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                        No portal returns uploaded yet. Click &ldquo;Upload Portal Return&rdquo; to ingest GSTR-2B, GSTR-8, or 26AS rows.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* Upload Portal Return Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0B0F14]">
                  Upload GSTN / TRACES Portal Return
                </h3>
                <p className="text-xs text-slate-500">
                  Match against PulseShelf payout ledgers for GSTR-2B, GSTR-8 TCS, or Form 26AS
                </p>
              </div>
              <button
                onClick={() => setUploadOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setUploadTab("MANUAL")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  uploadTab === "MANUAL"
                    ? "bg-[#0B0F14] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Single Filing Entry
              </button>
              <button
                type="button"
                onClick={() => setUploadTab("CSV")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  uploadTab === "CSV"
                    ? "bg-[#0B0F14] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Bulk CSV / Portal Export
              </button>
            </div>

            <form onSubmit={handleSubmitFiling} className="mt-4 space-y-4">
              {uploadTab === "MANUAL" ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Return Type
                      </label>
                      <select
                        value={filingType}
                        onChange={(e) => setFilingType(e.target.value as FilingType)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14]"
                      >
                        <option value="GSTR_2B">GSTR-2B (18% ITC)</option>
                        <option value="GSTR_8">GSTR-8 (0.5% TCS)</option>
                        <option value="FORM_26AS">Form 26AS (194-O TDS)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Platform
                      </label>
                      <select
                        value={platform}
                        onChange={(e) => setPlatform(e.target.value as PlatformName)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B0F14]"
                      >
                        <option value="Blinkit">Blinkit</option>
                        <option value="Zepto">Zepto</option>
                        <option value="Instamart">Instamart</option>
                        <option value="Minutes">Minutes</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Return Period
                      </label>
                      <input
                        type="text"
                        required
                        pattern="\d{4}-\d{2}"
                        placeholder="YYYY-MM"
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0B0F14]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Taxable Base (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        placeholder="e.g. 480000"
                        value={taxableBaseInr}
                        onChange={(e) => setTaxableBaseInr(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0B0F14]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Filed Credit / TCS / TDS (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        placeholder="e.g. 86400"
                        value={totalTaxCreditInr}
                        onChange={(e) => setTotalTaxCreditInr(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0B0F14]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Counterparty GSTIN / TAN (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="06AABCB1234F1Z2"
                        value={counterpartyGstin}
                        onChange={(e) => setCounterpartyGstin(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0B0F14]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Portal Reference (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="GSTR2B-DEC26"
                        value={documentRef}
                        onChange={(e) => setDocumentRef(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#0B0F14]"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Paste CSV or Load File
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerCsvDownload(
                            "pulseshelf_tax_filings_sample.csv",
                            SAMPLE_TAX_FILINGS_CSV
                          )
                        }
                        className="btn-ghost inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#047857]"
                      >
                        <Download size={12} /> Sample GSTR-2B/8/26AS CSV
                      </button>
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvFilePick}
                        className="text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#0B0F14]"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    required
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-[#0B0F14]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-[#0B0F14] via-[#047857] to-[#059669] px-5 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
                >
                  {submitting ? "Reconciling..." : "Save & Reconcile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
