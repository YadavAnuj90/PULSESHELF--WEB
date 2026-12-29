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
} from "lucide-react";
import { SAMPLE_TAX_FILINGS_CSV, triggerCsvDownload } from "@/lib/sample-csv";
import {
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  useWorkspace,
} from "@/components/WorkspaceProvider";
import {
  DetailDrawer,
  EmptyState,
  MonthPicker,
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
import { formatInr, formatInrDetailed } from "@/lib/money";

type FilingType = "GSTR_2B" | "GSTR_8" | "FORM_26AS";
type PlatformName = "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";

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

const fmt = (value: number) => formatInr(Math.round(value), { decimals: 0 });

function filingTypeLabel(type: FilingType) {
  if (type === "GSTR_2B") return "GSTR-2B (18% ITC)";
  if (type === "GSTR_8") return "GSTR-8 (0.5% TCS)";
  return "Form 26AS (0.1% 194-O)";
}

function statusMeta(status: StatutoryComparisonRow["status"]): { text: string; tone: StatusTone } {
  switch (status) {
    case "MATCHED":
      return { text: "Matched", tone: "mint" };
    case "ITC_SHORTFALL_CLAIMABLE":
      return { text: "ITC shortfall", tone: "amber" };
    case "TCS_MISSING_IN_GSTR8":
      return { text: "TCS missing", tone: "coral" };
    case "TDS_MISSING_IN_26AS":
      return { text: "26AS TDS missing", tone: "coral" };
    case "PORTAL_HIGHER_THAN_BOOKS":
      return { text: "Portal > Books", tone: "sky" };
  }
}

export default function TaxMatcherPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const user = me?.user ?? null;
  const activeOrganization = me?.activeOrganization ?? null;

  const [data, setData] = useState<TaxReconcileResponse | null>(() =>
    getCachedApi<TaxReconcileResponse>("/api/tax/reconcile"),
  );
  const [loading, setLoading] = useState(() => !getCachedApi("/api/tax/reconcile"));
  const [refreshing, setRefreshing] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<"ALL" | FilingType>("ALL");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Upload drawer state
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
    "filingType,platform,period,taxableBaseInr,totalTaxCreditInr,counterpartyGstin,documentRef\nGSTR_2B,Blinkit,2026-12,480000,86400,06AABCB1234F1Z2,GSTR2B-DEC26\nGSTR_8,Zepto,2026-12,1850000,9250,27AABCZ9876M1Z9,GSTR8-DEC26",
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
        err instanceof Error ? err.message : "Failed to load statutory reconciliation",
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
                  ...(documentRef.trim() ? { documentRef: documentRef.trim() } : {}),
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
        },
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
    data?.platformMatrix.filter((r) => typeFilter === "ALL" || r.filingType === typeFilter) ?? [];

  const itcDet = data ? formatInrDetailed(Math.round(data.summary.totalFiledItcInr), { decimals: 0 }) : null;
  const tcsDet = data ? formatInrDetailed(Math.round(data.summary.totalFiledTcsInr), { decimals: 0 }) : null;
  const tdsDet = data ? formatInrDetailed(Math.round(data.summary.totalFiledTdsInr), { decimals: 0 }) : null;
  const unclaimedDet = data
    ? formatInrDetailed(Math.round(data.summary.totalUnclaimedStatutoryCashInr), { decimals: 0 })
    : null;

  return (
    <WorkspacePageFrame
      title="GST & 26AS tax"
      subtitle="GSTR-2B input ITC, GSTR-8 Sec 52 TCS, Form 26AS 194-O TDS, and audit exports."
      actions={
        !forbidden && (
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="ui-btn-secondary whitespace-nowrap text-[12.5px]"
            >
              <RefreshCw size={13.5} className={refreshing ? "animate-spin" : ""} />
              Re-match
            </button>
            <button
              type="button"
              onClick={handleExportAuditWorkbookXlsx}
              disabled={exportingXlsx || !data}
              className="ui-btn-secondary whitespace-nowrap text-[12.5px]"
            >
              <Download size={13.5} />
              {exportingXlsx ? "Building .xlsx…" : "Audit Workbook (.xlsx)"}
            </button>
            <button
              type="button"
              onClick={handleExportWorkingPaper}
              disabled={exportingCsv || !data}
              className="ui-btn-secondary whitespace-nowrap text-[12.5px]"
            >
              <Download size={13.5} />
              {exportingCsv ? "Exporting…" : "Working Paper CSV"}
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="ui-btn-primary whitespace-nowrap text-[12.5px]"
            >
              <Upload size={14} />
              Upload Return
            </button>
          </div>
        )
      }
    >
      {forbidden ? (
        <section className="ui-surface-1 rounded-xl p-10">
          <div className="mx-auto max-w-lg text-center">
            <div
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: "var(--ui-amber-wash)",
                borderColor: "var(--ui-amber-border)",
                color: "var(--ui-amber-text)",
              }}
            >
              <Lock size={22} />
            </div>
            <h2
              className="ui-font-display text-[18px] font-bold"
              style={{ color: "var(--ui-text-primary)" }}
            >
              Statutory Tax Vault locked for {(user?.role ?? "member").toUpperCase()}
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed" style={{ color: "var(--ui-text-secondary)" }}>
              GSTR-2B ITC claims, Section 52 TCS cash-ledger balances, and Form 26AS 194-O TDS statements are restricted to{" "}
              <strong style={{ color: "var(--ui-text-primary)" }}>Founder / Workspace Owner</strong> and{" "}
              <strong style={{ color: "var(--ui-text-primary)" }}>Chartered Accountant (CA)</strong> seats.
            </p>
          </div>
        </section>
      ) : loading ? (
        <WorkspaceSectionLoader label="Reconciling book payouts with GSTR-2B, GSTR-8 & Form 26AS…" />
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border p-5 text-[13px] font-medium"
          style={{
            backgroundColor: "var(--ui-coral-wash)",
            borderColor: "var(--ui-coral-border)",
            color: "var(--ui-coral-text)",
          }}
        >
          {error}
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* 4 Tinted Executive KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="ui-kpi-tint-brand flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  GSTR-2B Input ITC
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-brand-icon-bg)", color: "var(--ui-brand-text)" }}
                >
                  <Scale size={15} />
                </span>
              </div>
              <div
                title={itcDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {itcDet?.text}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span style={{ color: "var(--ui-text-muted)" }}>
                  Book 18%: {fmt(data.summary.totalExpectedItcInr)}
                </span>
                <StatusPill
                  tone={data.summary.itcGapInr > 10 ? "amber" : "mint"}
                  label={
                    data.summary.itcGapInr > 10
                      ? `${fmt(data.summary.itcGapInr)} unclaimed`
                      : "Matched"
                  }
                  size="sm"
                />
              </div>
            </div>

            <div className="ui-kpi-tint-sky flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  GSTR-8 Sec 52 TCS
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-sky-icon-bg)", color: "var(--ui-sky-text)" }}
                >
                  <FileSpreadsheet size={15} />
                </span>
              </div>
              <div
                title={tcsDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {tcsDet?.text}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span style={{ color: "var(--ui-text-muted)" }}>
                  Expected 0.5%: {fmt(data.summary.totalExpectedTcsInr)}
                </span>
                <StatusPill
                  tone={data.summary.tcsGapInr > 10 ? "coral" : "mint"}
                  label={
                    data.summary.tcsGapInr > 10
                      ? `${fmt(data.summary.tcsGapInr)} missing`
                      : "Matched"
                  }
                  size="sm"
                />
              </div>
            </div>

            <div className="ui-kpi-tint-mint flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Form 26AS 194-O TDS
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--ui-kpi-mint-icon-bg)", color: "var(--ui-mint-text)" }}
                >
                  <ShieldCheck size={15} />
                </span>
              </div>
              <div
                title={tdsDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {tdsDet?.text}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span style={{ color: "var(--ui-text-muted)" }}>
                  Expected 0.1%: {fmt(data.summary.totalExpectedTdsInr)}
                </span>
                <StatusPill
                  tone={data.summary.tdsGapInr > 10 ? "coral" : "mint"}
                  label={
                    data.summary.tdsGapInr > 10
                      ? `${fmt(data.summary.tdsGapInr)} missing`
                      : "Matched"
                  }
                  size="sm"
                />
              </div>
            </div>

            <div className="ui-kpi-tint-coral flex flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium" style={{ color: "var(--ui-text-secondary)" }}>
                  Unclaimed statutory cash
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor:
                      data.summary.totalUnclaimedStatutoryCashInr > 0
                        ? "var(--ui-kpi-coral-icon-bg)"
                        : "var(--ui-kpi-mint-icon-bg)",
                    color:
                      data.summary.totalUnclaimedStatutoryCashInr > 0
                        ? "var(--ui-coral-text)"
                        : "var(--ui-mint-text)",
                  }}
                >
                  {data.summary.totalUnclaimedStatutoryCashInr > 0 ? (
                    <AlertTriangle size={15} />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                </span>
              </div>
              <div
                title={unclaimedDet?.fullText}
                className="ui-font-mono mt-3 text-[24px] font-bold leading-none tabular-nums"
                style={{
                  color:
                    data.summary.totalUnclaimedStatutoryCashInr > 0
                      ? "var(--ui-coral-text)"
                      : "var(--ui-mint-text)",
                }}
              >
                {unclaimedDet?.text}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span style={{ color: "var(--ui-text-muted)" }}>Statutory match score</span>
                <StatusPill
                  tone={data.summary.complianceScorePct >= 80 ? "mint" : "brand"}
                  label={`${data.summary.complianceScorePct}% ready`}
                  size="sm"
                />
              </div>
            </div>
          </div>

          {/* Monthly Statutory Filing Tie-Out Health Meter */}
          <section className="ui-surface-1 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  className="ui-font-display text-[15px] font-semibold"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  Monthly statutory filing tie-out health
                </h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Book payout ledgers vs. uploaded GSTN (GSTR-2B / GSTR-8) and TRACES (Form 26AS)
                </p>
              </div>
              <span
                className="ui-font-mono text-[14px] font-bold"
                style={{ color: "var(--ui-text-primary)" }}
              >
                {data.summary.complianceScorePct}% reconciled
              </span>
            </div>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--ui-surface-2)" }}
            >
              <div
                style={{
                  width: `${Math.max(4, data.summary.complianceScorePct)}%`,
                  background: "linear-gradient(90deg, var(--ui-brand-bg), var(--ui-mint-solid))",
                }}
                className="h-full rounded-full transition-all"
              />
            </div>
          </section>

          {/* Platform-Wise Statutory Tie-Out Matrix */}
          <section className="ui-surface-1 overflow-hidden rounded-xl">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              <div>
                <h2
                  className="ui-font-display text-[15px] font-semibold"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  Platform-wise statutory tie-out matrix
                </h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Cross-checked within ₹10 GST rounding tolerance across Blinkit, Zepto, Instamart &amp; Minutes
                </p>
              </div>
              <div
                className="flex flex-wrap gap-1 rounded-lg p-1"
                style={{ backgroundColor: "var(--ui-surface-2)" }}
              >
                {(["ALL", "GSTR_2B", "GSTR_8", "FORM_26AS"] as const).map((tab) => {
                  const active = typeFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setTypeFilter(tab)}
                      className="rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all"
                      style={{
                        backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                        color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                        boxShadow: active ? "var(--ui-btn-bevel)" : "none",
                      }}
                    >
                      {tab === "ALL"
                        ? "All returns"
                        : tab === "GSTR_2B"
                          ? "GSTR-2B ITC"
                          : tab === "GSTR_8"
                            ? "GSTR-8 TCS"
                            : "26AS 194-O"}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-[12.5px]">
                <thead
                  className="border-b text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--ui-surface-2)",
                    borderColor: "var(--ui-rule)",
                    color: "var(--ui-text-muted)",
                  }}
                >
                  <tr>
                    <th className="px-5 py-3">Platform</th>
                    <th className="px-4 py-3">Statutory return</th>
                    <th className="px-4 py-3 text-right">Book base</th>
                    <th className="px-4 py-3 text-right">Book expected</th>
                    <th className="px-4 py-3 text-right">Portal filed</th>
                    <th className="px-4 py-3 text-right">Variance gap</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3">CA action</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                  {filteredMatrix.map((row) => {
                    const badge = statusMeta(row.status);
                    return (
                      <tr key={`${row.platform}-${row.filingType}`}>
                        <td className="px-5 py-3.5">
                          <PlatformBadge platform={row.platform} size="sm" />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {filingTypeLabel(row.filingType)}
                          </div>
                          <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                            {row.label}
                          </div>
                        </td>
                        <td
                          className="ui-font-mono px-4 py-3.5 text-right tabular-nums"
                          style={{ color: "var(--ui-text-secondary)" }}
                        >
                          {fmt(row.bookBaseInr)}
                        </td>
                        <td
                          className="ui-font-mono px-4 py-3.5 text-right font-semibold tabular-nums"
                          style={{ color: "var(--ui-text-primary)" }}
                        >
                          {fmt(row.expectedInr)}
                        </td>
                        <td
                          className="ui-font-mono px-4 py-3.5 text-right font-semibold tabular-nums"
                          style={{ color: "var(--ui-mint-text)" }}
                        >
                          {fmt(row.filedInr)}
                        </td>
                        <td
                          className="ui-font-mono px-4 py-3.5 text-right font-bold tabular-nums"
                          style={{
                            color:
                              row.varianceInr > 10
                                ? "var(--ui-coral-text)"
                                : "var(--ui-mint-text)",
                          }}
                        >
                          {row.varianceInr > 10
                            ? `-${fmt(row.varianceInr)}`
                            : row.varianceInr < -10
                              ? `+${fmt(Math.abs(row.varianceInr))}`
                              : "₹0"}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill tone={badge.tone} label={badge.text} size="sm" />
                        </td>
                        <td className="max-w-xs px-5 py-3.5 text-[12px]" style={{ color: "var(--ui-text-secondary)" }}>
                          {row.recommendation}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredMatrix.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6">
                        <EmptyState
                          icon={Scale}
                          title="No statutory tie-out rows match"
                          description="Switch return filter or upload portal returns to compare against book ledgers."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Uploaded Portal Returns Table */}
          <section className="ui-surface-1 overflow-hidden rounded-xl">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
              style={{ borderColor: "var(--ui-rule)" }}
            >
              <div>
                <h2
                  className="ui-font-display text-[15px] font-semibold"
                  style={{ color: "var(--ui-text-primary)" }}
                >
                  Uploaded portal returns ({data.filings.length})
                </h2>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  Persisted per organization, return type, platform &amp; filing period
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="ui-btn-secondary text-[12px]"
                style={{ minHeight: "32px" }}
              >
                <Plus size={13.5} />
                Add return
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[12.5px]">
                <thead
                  className="border-b text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--ui-surface-2)",
                    borderColor: "var(--ui-rule)",
                    color: "var(--ui-text-muted)",
                  }}
                >
                  <tr>
                    <th className="px-5 py-3">Return type</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">GSTIN / ref</th>
                    <th className="px-4 py-3 text-right">Taxable base</th>
                    <th className="px-4 py-3 text-right">Credit / tax filed</th>
                    <th className="px-5 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                  {data.filings.map((f) => (
                    <tr key={f.id}>
                      <td className="px-5 py-3.5 font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                        {filingTypeLabel(f.filingType)}
                      </td>
                      <td className="px-4 py-3.5">
                        <PlatformBadge platform={f.platform} size="sm" />
                      </td>
                      <td className="ui-font-mono px-4 py-3.5" style={{ color: "var(--ui-text-secondary)" }}>
                        {f.period}
                      </td>
                      <td className="px-4 py-3.5" style={{ color: "var(--ui-text-secondary)" }}>
                        <div className="ui-font-mono">{f.counterpartyGstin || "—"}</div>
                        {f.documentRef && (
                          <div className="text-[11px]" style={{ color: "var(--ui-text-muted)" }}>
                            {f.documentRef}
                          </div>
                        )}
                      </td>
                      <td
                        className="ui-font-mono px-4 py-3.5 text-right tabular-nums"
                        style={{ color: "var(--ui-text-secondary)" }}
                      >
                        {fmt(f.taxableBaseInr)}
                      </td>
                      <td
                        className="ui-font-mono px-4 py-3.5 text-right font-bold tabular-nums"
                        style={{ color: "var(--ui-mint-text)" }}
                      >
                        {fmt(f.totalTaxCreditInr)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteFiling(f.id)}
                          disabled={deletingId === f.id}
                          className="ui-btn-secondary inline-flex px-2 text-[12px] disabled:opacity-50"
                          style={{ minHeight: "30px", color: "var(--ui-coral-text)" }}
                          title="Delete portal filing record"
                          aria-label="Delete portal filing record"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.filings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6">
                        <EmptyState
                          icon={Upload}
                          title="No portal returns uploaded yet"
                          description="Ingest GSTR-2B, GSTR-8, or Form 26AS rows to reconcile against platform payouts."
                          primaryAction={
                            <button
                              type="button"
                              className="ui-btn-primary text-[12.5px]"
                              onClick={() => setUploadOpen(true)}
                            >
                              Upload Portal Return
                            </button>
                          }
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {/* Upload Portal Return DetailDrawer */}
      <DetailDrawer
        open={uploadOpen}
        title="Upload GSTN / TRACES portal return"
        subtitle="Match against PulseShelf payout ledgers for GSTR-2B, GSTR-8 TCS, or Form 26AS."
        onClose={() => setUploadOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="ui-btn-secondary text-[12.5px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tax-upload-form"
              disabled={submitting}
              className="ui-btn-primary text-[12.5px]"
            >
              {submitting ? "Reconciling…" : "Save & Reconcile"}
            </button>
          </>
        }
      >
        <div
          className="mb-4 inline-flex gap-1 rounded-lg p-1"
          style={{ backgroundColor: "var(--ui-surface-2)" }}
        >
          {(["MANUAL", "CSV"] as const).map((t) => {
            const active = uploadTab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setUploadTab(t)}
                className="rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all"
                style={{
                  backgroundColor: active ? "var(--ui-brand-bg)" : "transparent",
                  color: active ? "var(--ui-on-brand)" : "var(--ui-text-secondary)",
                }}
              >
                {t === "MANUAL" ? "Single filing entry" : "Bulk CSV / portal export"}
              </button>
            );
          })}
        </div>

        <form id="tax-upload-form" onSubmit={handleSubmitFiling} className="space-y-4">
          {uploadTab === "MANUAL" ? (
            <>
              <div className="space-y-3">
                <Select
                  label="Return type"
                  ariaLabel="Return type"
                  value={filingType}
                  onChange={(v) => setFilingType(v as FilingType)}
                  options={[
                    { value: "GSTR_2B", label: "GSTR-2B", hint: "18% ITC reconciliation" },
                    { value: "GSTR_8", label: "GSTR-8", hint: "0.5% Sec 52 TCS" },
                    { value: "FORM_26AS", label: "Form 26AS", hint: "194-O TDS statements" },
                  ]}
                />
                <Select
                  label="Platform"
                  ariaLabel="Platform"
                  value={platform}
                  onChange={(v) => setPlatform(v as PlatformName)}
                  options={[
                    { value: "Blinkit", label: "Blinkit" },
                    { value: "Zepto", label: "Zepto" },
                    { value: "Instamart", label: "Swiggy Instamart" },
                    { value: "Minutes", label: "Flipkart Minutes" },
                    { value: "BigBasket", label: "BigBasket" },
                  ]}
                />
                <div className="grid gap-1.5">
                  <span className="text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                    Return period
                  </span>
                  <MonthPicker
                    ariaLabel="Return period"
                    value={period}
                    onChange={setPeriod}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                  Taxable base (INR)
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 480000"
                    value={taxableBaseInr}
                    onChange={(e) => setTaxableBaseInr(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                  />
                </label>
                <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                  Filed credit / TCS / TDS (INR)
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 86400"
                    value={totalTaxCreditInr}
                    onChange={(e) => setTotalTaxCreditInr(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                  Counterparty GSTIN / TAN (optional)
                  <input
                    type="text"
                    placeholder="06AABCB1234F1Z2"
                    value={counterpartyGstin}
                    onChange={(e) => setCounterpartyGstin(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                  />
                </label>
                <label className="grid gap-1 text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                  Portal reference (optional)
                  <input
                    type="text"
                    placeholder="GSTR2B-DEC26"
                    value={documentRef}
                    onChange={(e) => setDocumentRef(e.target.value)}
                    className="ui-control ui-font-mono px-3 py-2 text-[12.5px]"
                  />
                </label>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold" style={{ color: "var(--ui-text-secondary)" }}>
                  Paste CSV or load file
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerCsvDownload("pulseshelf_tax_filings_sample.csv", SAMPLE_TAX_FILINGS_CSV)
                    }
                    className="ui-btn-secondary px-2.5 text-[11.5px]"
                    style={{ minHeight: "30px" }}
                  >
                    <Download size={12} />
                    Sample CSV
                  </button>
                  <label className="ui-btn-secondary cursor-pointer px-2.5 text-[11.5px]" style={{ minHeight: "30px" }}>
                    <Upload size={12} />
                    Pick file
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFilePick}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <textarea
                rows={8}
                required
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="ui-control ui-font-mono w-full p-3 text-[11.5px]"
              />
            </div>
          )}
        </form>
      </DetailDrawer>
    </WorkspacePageFrame>
  );
}
