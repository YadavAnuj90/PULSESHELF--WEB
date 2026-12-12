"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Mail,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { SlideOverDrawer } from "@/components/pulseshelf/SlideOverDrawer";
import { getStoredToken } from "@/lib/api";
import {
  buildImportSampleCsv,
  triggerCsvDownload,
} from "@/lib/sample-csv";
import {
  useWorkspace,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi } from "@/lib/api";

interface ImportBatch {
  batchId: string;
  platform: string;
  docType?: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  storageDriver: "local" | "s3";
  parserVersion: string;
  status: string;
  rowCount: number;
  sheetNames?: string[];
  createdAt: string;
}

interface BackgroundJob {
  id: string;
  type: string;
  driver: string;
  status: string;
  createdAt: string;
}

interface MappingTemplate {
  id: string;
  platform: string;
  docType: string;
  mapping: Record<string, string>;
}

interface PreviewResponse {
  ok: true;
  fileName: string;
  sizeBytes: number;
  format: "csv" | "xlsx" | "pdf";
  adapterVersion?: string;
  mappingConfidencePct?: number;
  activeRateCard?: {
    commissionPct: number;
    creditDays: number;
    disputeWindowDays: number;
  } | null;
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  sampleRows: Record<string, string>[];
  totalRowsDetected: number;
  suggestedMapping: Record<string, string>;
  canonicalFields: { key: string; label: string; required: boolean }[];
  hasSavedTemplate: boolean;
  rawTextPreview?: string;
}

interface ImportsResponse {
  ok: true;
  ingestEmail: string;
  batches: ImportBatch[];
  jobs: BackgroundJob[];
  mappingTemplates: MappingTemplate[];
}

export default function ImportsPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [data, setData] = useState<ImportsResponse | null>(() =>
    getCachedApi<ImportsResponse>("/api/imports")
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi("/api/imports"));
  const [platform, setPlatform] = useState<"Blinkit" | "Zepto" | "Instamart" | "Minutes">("Blinkit");
  const [docType, setDocType] = useState<
    "PO" | "GRN" | "DEBIT_NOTE" | "CREDIT_NOTE" | "PAYOUT" | "BANK_UTR" | "SOR_STOCK"
  >("GRN");
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [simulatingEmail, setSimulatingEmail] = useState(false);
  const [reparsingId, setReparsingId] = useState<string | null>(null);
  const [banner, setBanner] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  // Mapping Modal State
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [selectedSheet, setSelectedSheet] = useState("");

  // Ops Gmail / Outlook Auto-Pull State
  const [inboxConns, setInboxConns] = useState<
    Array<{
      id: string;
      provider: "GMAIL_INBOX" | "OUTLOOK_INBOX";
      label: string;
      senderFilters?: string[];
      syncIntervalMinutes?: number;
      lastSyncedAt?: string;
      maskedSecret: string;
    }>
  >([]);
  const [inboxModalProvider, setInboxModalProvider] = useState<
    "GMAIL_INBOX" | "OUTLOOK_INBOX" | null
  >(null);
  const [inboxEmailLabel, setInboxEmailLabel] = useState("");
  const [inboxOAuthToken, setInboxOAuthToken] = useState("");
  const [oauthConsentUrl, setOauthConsentUrl] = useState("");
  const [savingInbox, setSavingInbox] = useState(false);
  const [syncingInboxId, setSyncingInboxId] = useState<string | null>(null);
  const [diagBatchId, setDiagBatchId] = useState<string | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagData, setDiagData] = useState<{
    batch: ImportBatch;
    matchedCount: number;
    issueCount: number;
    issues: Array<{
      rowNumber: number;
      severity: "ERROR" | "WARNING";
      code: string;
      identifier: string;
      reason: string;
      suggestedFix: string;
    }>;
  } | null>(null);

  async function openBatchDiagnostics(batchId: string) {
    setDiagBatchId(batchId);
    setDiagLoading(true);
    setDiagData(null);
    try {
      const res = await apiFetch<{
        ok: true;
        batch: ImportBatch;
        matchedCount: number;
        issueCount: number;
        issues: Array<{
          rowNumber: number;
          severity: "ERROR" | "WARNING";
          code: string;
          identifier: string;
          reason: string;
          suggestedFix: string;
        }>;
      }>(`/api/imports/${batchId}/failed-rows`);
      setDiagData(res);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Could not load batch diagnostics."
      );
      setDiagBatchId(null);
    } finally {
      setDiagLoading(false);
    }
  }

  async function handleDownloadFailedRowsCsv(batchId: string) {
    const token = getStoredToken();
    const res = await fetch(`/api/imports/${batchId}/failed-rows.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PulseShelf_Failed_Rows_${batchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const loadAll = useCallback(async () => {
    try {
      const [impRes, connRes] = await Promise.all([
        cachedApiFetch<ImportsResponse>("/api/imports"),
        cachedApiFetch<{
          ok: true;
          connections: Array<{
            id: string;
            provider: string;
            label: string;
            senderFilters?: string[];
            syncIntervalMinutes?: number;
            lastSyncedAt?: string;
            maskedSecret: string;
          }>;
        }>("/api/connectors").catch(() => null),
      ]);
      setData(impRes);
      if (connRes?.connections) {
        setInboxConns(
          connRes.connections.filter(
            (c): c is {
              id: string;
              provider: "GMAIL_INBOX" | "OUTLOOK_INBOX";
              label: string;
              senderFilters?: string[];
              syncIntervalMinutes?: number;
              lastSyncedAt?: string;
              maskedSecret: string;
            } => c.provider === "GMAIL_INBOX" || c.provider === "OUTLOOK_INBOX"
          )
        );
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [workspaceEpoch]);

  async function openInboxConnect(provider: "GMAIL_INBOX" | "OUTLOOK_INBOX") {
    setInboxModalProvider(provider);
    setInboxEmailLabel(
      provider === "GMAIL_INBOX" ? "ops-gmail@yourbrand.in" : "finance-outlook@yourbrand.in"
    );
    setInboxOAuthToken("");
    setOauthConsentUrl("");
    try {
      const res = await apiFetch<{ ok: true; oauthUrl: string }>(
        `/api/connectors/oauth/url?provider=${provider}`
      );
      setOauthConsentUrl(res.oauthUrl);
    } catch {
      // optional
    }
  }

  async function handleSaveInboxConnector(e: React.FormEvent) {
    e.preventDefault();
    if (!inboxModalProvider) return;
    setSavingInbox(true);
    setErrorBanner("");
    setBanner("");
    try {
      await apiFetch("/api/connectors", {
        method: "POST",
        body: JSON.stringify({
          provider: inboxModalProvider,
          label: inboxEmailLabel.trim() || inboxModalProvider,
          secretToken: inboxOAuthToken.trim() || "oauth_sandbox_pulseshelf_token",
          syncIntervalMinutes: 60,
        }),
      });
      setInboxModalProvider(null);
      setBanner(
        `Connected ${inboxModalProvider === "GMAIL_INBOX" ? "Ops Gmail" : "Ops Outlook"} for hourly Blinkit, Zepto, Instamart & Minutes auto-pull.`
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Could not save inbox connector."
      );
    } finally {
      setSavingInbox(false);
    }
  }

  async function handleSyncInboxNow(id: string) {
    setSyncingInboxId(id);
    setErrorBanner("");
    setBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        ingestedCount: number;
        provider: string;
      }>(`/api/connectors/${id}/sync-inbox`, {
        method: "POST",
        body: JSON.stringify({ livePull: false }),
      });
      setBanner(
        `Synced ${res.provider}: pulled & archived ${res.ingestedCount} portal statement(s) straight into R2 Vault & 3-Way Match.`
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Inbox sync failed."
      );
    } finally {
      setSyncingInboxId(null);
    }
  }

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSelectFile(file: File, overrideSheet?: string) {
    setPreviewing(true);
    setErrorBanner("");
    setBanner("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("platform", platform);
      fd.append("docType", docType);
      if (overrideSheet) fd.append("sheetName", overrideSheet);

      const res = await apiFetch<PreviewResponse>("/api/imports/preview", {
        method: "POST",
        body: fd,
      });
      setPendingFile(file);
      setPreview(res);
      setColumnMapping(res.suggestedMapping);
      setSelectedSheet(res.selectedSheet);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Could not inspect uploaded file."
      );
    } finally {
      setPreviewing(false);
    }
  }

  async function handleCommitUpload() {
    if (!pendingFile) return;
    setCommitting(true);
    setErrorBanner("");
    try {
      const fd = new FormData();
      fd.append("file", pendingFile);
      fd.append("platform", platform);
      fd.append("docType", docType);
      fd.append("fileName", pendingFile.name);
      if (selectedSheet) fd.append("sheetName", selectedSheet);
      fd.append("columnMapping", JSON.stringify(columnMapping));

      const res = await apiFetch<{
        ok: true;
        deduplicated: boolean;
        matchedExceptions: number;
        newUnmappedCount?: number;
        batch: ImportBatch;
      }>("/api/imports/upload", {
        method: "POST",
        body: fd,
      });

      setBanner(
        res.deduplicated
          ? `SHA-256 matched existing archive (${res.batch.batchId}) — zero duplicate rows.`
          : `Archived ${res.batch.fileName} (${res.batch.parserVersion}) · Extracted ${res.matchedExceptions} exceptions${
              res.newUnmappedCount ? ` & flagged ${res.newUnmappedCount} unmapped SKUs` : ""
            }.`
      );
      setPreview(null);
      setPendingFile(null);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof ApiClientError ? err.message : "Ingestion failed.");
    } finally {
      setCommitting(false);
    }
  }

  async function handleSimulateEmail() {
    setSimulatingEmail(true);
    setBanner("");
    setErrorBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        matchedExceptions: number;
        batch: ImportBatch;
      }>("/api/imports/simulate-email", { method: "POST" });
      setBanner(
        `Inbound email processed for ${data?.ingestEmail}: archived ${res.batch.fileName} (${res.matchedExceptions} exceptions).`
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof ApiClientError ? err.message : "Simulation failed.");
    } finally {
      setSimulatingEmail(false);
    }
  }

  async function handleReparse(batchId: string) {
    setReparsingId(batchId);
    setBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        parserVersion: string;
        rebuiltRows: number;
      }>(`/api/imports/${batchId}/reparse`, { method: "POST" });
      setBanner(
        `Idempotent re-parse completed on ${batchId} (${res.parserVersion}) · Rebuilt ${res.rebuiltRows} rows from archived raw file.`
      );
      await loadAll();
    } finally {
      setReparsingId(null);
    }
  }

  async function handleDownloadRaw(batchId: string) {
    setBanner("");
    setErrorBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        url: string;
        fileName: string;
        driver: string;
        expiresInSeconds: number;
      }>(`/api/imports/${batchId}/download-url`);
      const targetUrl = res.url.startsWith("/") ? res.url : res.url;
      const a = document.createElement("a");
      a.href = targetUrl;
      a.download = res.fileName;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.click();
      setBanner(
        `Generated signed ${res.driver.toUpperCase()} download URL (${res.expiresInSeconds}s TTL) for ${res.fileName}.`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : "Could not generate download link."
      );
    }
  }

  if ((loading && !data) || !me || !data) {
    return (
      <WorkspacePageFrame
        title="Imports & Immutable Archive Hub"
        subtitle="Safeguard #1 · Real CSV/XLSX/PDF parsers, fuzzy column mapping & 1-click Re-parse"
      >
        <WorkspaceSectionLoader label="Loading Imports & Archive Hub..." />
      </WorkspacePageFrame>
    );
  }

  return (
    <WorkspacePageFrame
      title="Imports & Immutable Archive Hub"
      subtitle="Safeguard #1 · Real CSV/XLSX/PDF parsers, fuzzy column mapping & 1-click Re-parse"
      actions={
        <Link
          href="/reconciliation"
          className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#047857]"
        >
          View Matched Exceptions <ArrowRight size={13} />
        </Link>
      }
    >
      {banner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} /> {banner}
          </span>
          <Link href="/reconciliation" className="font-semibold underline">
            Open Reconciliation →
          </Link>
        </div>
      )}

      {errorBanner && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {errorBanner}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Binary Multipart Uploader */}
        <div className="card-corp relative overflow-hidden rounded-2xl p-6 lg:col-span-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Upload Raw Portal Export (CSV · XLSX · PDF)
            </h2>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
              Fuzzy Auto-Mapper
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Channel</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as typeof platform)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              >
                <option value="Blinkit">Blinkit</option>
                <option value="Zepto">Zepto</option>
                <option value="Instamart">Swiggy Instamart</option>
                <option value="Minutes">Flipkart Minutes</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Document Type</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as typeof docType)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              >
                <option value="GRN">GRN / Goods Receipt</option>
                <option value="PO">Purchase Order (PO)</option>
                <option value="DEBIT_NOTE">Debit Note PDF / CSV</option>
                <option value="CREDIT_NOTE">Credit Note / DN Reversal</option>
                <option value="PAYOUT">Settlement / Payout Advice</option>
                <option value="BANK_UTR">Bank UTR Settlement Statement</option>
                <option value="SOR_STOCK">SOR Closing Stock Report</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600">
              {platform === "Minutes" ? (
                <>
                  Using <strong className="text-[#0B0F14]">Flipkart Minutes</strong> parser headers (
                  <code className="font-mono text-[11px] text-[#059669]">Flipkart PO ID / FSN / Claim Amt</code>)
                </>
              ) : (
                <>
                  Need a clean header schema for <strong className="text-[#0B0F14]">{platform} {docType}</strong>?
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                const sample = buildImportSampleCsv(platform, docType);
                triggerCsvDownload(sample.fileName, sample.csv);
              }}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#047857] hover:border-[#059669]/40"
            >
              <Download size={12} /> Download Sample {docType} CSV
            </button>
          </div>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-[#F7F8FA] px-5 py-9 text-center transition hover:border-[#059669] hover:bg-emerald-50/40">
            <input
              type="file"
              accept=".csv,.xlsx,.xls,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectFile(f);
                e.currentTarget.value = "";
              }}
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#047857] to-[#059669] text-white shadow-md shadow-emerald-950/20">
              {previewing ? <Loader2 size={22} className="animate-spin" /> : <FileUp size={22} />}
            </span>
            <p className="mt-3 text-sm font-bold text-[#0B0F14]">
              {previewing
                ? "Parsing headers & auto-mapping columns..."
                : "Drop CSV, multi-tab XLSX, or Debit Note PDF"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Preview headers &amp; confirm column mapping before archiving to raw vault
            </p>
          </label>
        </div>

        {/* Email Auto-Forwarder + Saved Mapping Templates */}
        <div className="card-corp relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 lg:col-span-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#047857]">
                <Mail size={18} />
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Email Auto-Forwarder
                </h2>
              </div>
              <button
                type="button"
                disabled={simulatingEmail}
                onClick={handleSimulateEmail}
                className="btn-ghost rounded-lg px-2.5 py-1 text-[11px] text-[#047857] disabled:opacity-50"
              >
                {simulatingEmail ? "Simulating..." : "Test Email Ingest"}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Auto-forward Blinkit, Zepto, or Instamart payout &amp; Debit Note emails to your workspace address.
            </p>
            <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3 font-mono text-xs font-semibold text-[#047857]">
              {data.ingestEmail}
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0B0F14]">Saved Column Templates</span>
              <span className="font-mono font-bold text-[#047857]">{data.mappingTemplates.length}</span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              {data.mappingTemplates.length === 0 ? (
                <p className="text-slate-500">
                  Templates are saved automatically after your first mapped upload.
                </p>
              ) : (
                data.mappingTemplates.slice(0, 3).map((tpl) => (
                  <div key={tpl.id} className="flex items-center justify-between text-slate-600">
                    <span className="font-medium text-[#0B0F14]">
                      {tpl.platform} · {tpl.docType}
                    </span>
                    <span className="font-mono font-semibold text-[#047857]">
                      {Object.keys(tpl.mapping).length} cols mapped
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Scheduled Ops Gmail / Outlook OAuth Auto-Pull Strip */}
      <div className="card-gradient-border rounded-2xl bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                Zero Forwarding Rules
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-500">
                Hourly OAuth Inbox Auto-Pull
              </span>
            </div>
            <h2 className="font-display mt-1 text-base font-bold text-[#0B0F14]">
              Connect Ops Gmail or Outlook to Auto-Pull Portal POs, GRNs &amp; Debit Notes
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Automatically scans <span className="font-mono text-[#047857]">blinkit.com · zeptonow.com · swiggy.in · flipkart.com</span> attachments every 60 minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openInboxConnect("GMAIL_INBOX")}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Mail size={13} /> Connect Ops Gmail
            </button>
            <button
              type="button"
              onClick={() => openInboxConnect("OUTLOOK_INBOX")}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#0B0F14]"
            >
              <Mail size={13} className="text-[#047857]" /> Connect Ops Outlook
            </button>
          </div>
        </div>

        {inboxConns.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {inboxConns.map((conn) => (
              <div
                key={conn.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span className="font-bold text-[#0B0F14]">{conn.label}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                      {conn.provider === "GMAIL_INBOX" ? "Gmail OAuth" : "Outlook Graph"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-slate-500">
                    Every {conn.syncIntervalMinutes ?? 60}m ·{" "}
                    {conn.lastSyncedAt
                      ? `Last synced ${new Date(conn.lastSyncedAt).toLocaleString("en-IN")}`
                      : "Ready for first pull"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncingInboxId === conn.id}
                  onClick={() => handleSyncInboxNow(conn.id)}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] disabled:opacity-50"
                >
                  <RefreshCw
                    size={12}
                    className={syncingInboxId === conn.id ? "animate-spin" : ""}
                  />
                  {syncingInboxId === conn.id ? "Pulling..." : "Sync Inbox Now"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connect Ops Gmail / Outlook Modal */}
      {inboxModalProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveInboxConnector}
            className="card-gradient-border w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B0F14]">
                  {inboxModalProvider === "GMAIL_INBOX"
                    ? "Connect Ops Gmail (Hourly Auto-Pull)"
                    : "Connect Ops Outlook / M365 (Hourly Auto-Pull)"}
                </h3>
                <p className="text-xs text-slate-500">
                  Read-only scope filtered strictly to quick-commerce portal senders.
                </p>
              </div>
              <button type="button" onClick={() => setInboxModalProvider(null)}>
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>

            {oauthConsentUrl && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                <p className="font-semibold text-[#047857]">OAuth Consent Ready</p>
                <a
                  href={oauthConsentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-mono text-[11px] text-[#0B0F14] underline"
                >
                  Open {inboxModalProvider === "GMAIL_INBOX" ? "Google" : "Microsoft"} Read-Only OAuth Screen →
                </a>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#0B0F14]">
                  Shared Ops Inbox Label / Address
                </label>
                <input
                  required
                  value={inboxEmailLabel}
                  onChange={(e) => setInboxEmailLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#0B0F14]">
                  OAuth Access / Refresh Token (leave blank for sandbox test pull)
                </label>
                <input
                  value={inboxOAuthToken}
                  onChange={(e) => setInboxOAuthToken(e.target.value)}
                  placeholder="ya29.a0... or leave blank for immediate sandbox sync"
                  className="w-full rounded-xl border border-slate-300 bg-[#F7F8FA] px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInboxModalProvider(null)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={savingInbox}
                className="btn-primary rounded-xl px-5 py-2 text-xs disabled:opacity-50"
              >
                {savingInbox ? "Connecting..." : "Save & Enable Hourly Sync"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Archived Raw Batches Table */}
      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Archive size={16} className="text-[#059669]" />
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Archived Raw Batches ({data.batches.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Reads archived file back from storage on Re-parse
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-4 py-3 font-semibold">Batch ID</th>
                <th className="px-3 py-3 font-semibold">File &amp; Channel</th>
                <th className="px-3 py-3 font-semibold">Parser Version</th>
                <th className="px-3 py-3 font-semibold">SHA-256 Vault</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Idempotent Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.batches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No raw batches archived yet. Drop a CSV, XLSX, or PDF file above or click &ldquo;Test Email Ingest&rdquo;.
                  </td>
                </tr>
              ) : (
                data.batches.map((b) => (
                  <tr key={b.batchId} className="hover:bg-emerald-50/35">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[#047857]">
                      {b.batchId}
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="font-semibold text-[#0B0F14]">{b.fileName}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.platform} · {b.docType ?? "FILE"} · {b.rowCount} rows
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-mono font-medium text-[#047857]">
                      {b.parserVersion}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-slate-500">
                      {b.sha256.slice(0, 10)}... ({b.storageDriver})
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                        {b.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openBatchDiagnostics(b.batchId)}
                          className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] text-[#0B0F14]"
                          title="Inspect row-level parse errors & unmapped SKUs"
                        >
                          <AlertTriangle size={12} className="text-amber-600" />
                          Inspect Rows
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadRaw(b.batchId)}
                          className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] text-[#0B0F14]"
                          title="Generate 5-minute signed Vault download link"
                        >
                          <Download size={12} className="text-[#047857]" />
                          Vault File
                        </button>
                        <button
                          type="button"
                          disabled={reparsingId === b.batchId}
                          onClick={() => handleReparse(b.batchId)}
                          className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] text-[#047857]"
                        >
                          <RefreshCw
                            size={12}
                            className={
                              reparsingId === b.batchId ? "animate-spin text-[#059669]" : "text-[#059669]"
                            }
                          />
                          Re-parse
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Mapping & Preview Modal */}
      {preview && pendingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <div className="card-gradient-border max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={18} className="text-[#059669]" />
                  <h2 className="font-display text-lg font-bold text-[#0B0F14]">
                    Confirm Column Mapping — {preview.fileName}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Format: <span className="font-semibold uppercase text-[#047857]">{preview.format}</span>
                  {preview.adapterVersion ? ` (${preview.adapterVersion})` : ""} ·{" "}
                  {preview.totalRowsDetected} rows ·{" "}
                  {preview.mappingConfidencePct !== undefined
                    ? `${preview.mappingConfidencePct}% match confidence`
                    : preview.hasSavedTemplate
                      ? "Saved org mapping"
                      : "Auto-mapped"}
                  {preview.activeRateCard
                    ? ` · Rate Card: ${preview.activeRateCard.commissionPct}% comm / ${preview.activeRateCard.creditDays}d credit`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setPendingFile(null);
                }}
              >
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>

            {preview.format === "xlsx" && preview.sheetNames.length > 1 && (
              <div className="mt-4 flex items-center gap-3 text-xs">
                <span className="font-medium text-slate-600">Worksheet Tab:</span>
                <select
                  value={selectedSheet}
                  onChange={(e) => handleSelectFile(pendingFile, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium text-[#0B0F14] outline-none"
                >
                  {preview.sheetNames.map((s) => (
                    <option key={s} value={s} className="bg-white">
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Mapping Selectors */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {preview.canonicalFields.slice(0, 8).map((field) => (
                <div
                  key={field.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#0B0F14]">{field.label}</span>
                    {field.required && <span className="ml-1 text-rose-600">*</span>}
                  </div>
                  <select
                    value={columnMapping[field.key] ?? ""}
                    onChange={(e) =>
                      setColumnMapping((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    className="max-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669]"
                  >
                    <option value="">-- Skip --</option>
                    {preview.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Sample Data Preview */}
            {preview.sampleRows.length > 0 && (
              <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-[#F7F8FA]">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-slate-600">
                      {preview.headers.slice(0, 6).map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                    {preview.sampleRows.slice(0, 3).map((row, idx) => (
                      <tr key={idx}>
                        {preview.headers.slice(0, 6).map((h) => (
                          <td key={h} className="max-w-[160px] truncate px-3 py-2">
                            {row[h] || "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Sparkles size={13} className="text-[#059669]" /> Mapping is saved for future {platform} {docType} uploads
              </span>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPreview(null);
                    setPendingFile(null);
                  }}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={committing}
                  onClick={handleCommitUpload}
                  className="btn-primary rounded-xl px-5 py-2 text-xs disabled:opacity-60"
                >
                  {committing ? "Archiving & Parsing..." : "Archive & Run 3-Way Match"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Row-Level Diagnostics & Error Repair Slide-Over Drawer */}
      <SlideOverDrawer
        open={Boolean(diagBatchId)}
        onClose={() => {
          setDiagBatchId(null);
          setDiagData(null);
        }}
        title={diagData ? `Batch Diagnostics — ${diagData.batch.fileName}` : "Batch Row Diagnostics"}
        subtitle={
          diagData
            ? `${diagData.batch.platform} · ${diagData.batch.rowCount} rows parsed · ${diagData.matchedCount} matched exceptions · SHA-256 ${diagData.batch.sha256.slice(0, 12)}`
            : "Inspecting row-level validation & SKU mapping status..."
        }
        footer={
          diagBatchId ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDownloadFailedRowsCsv(diagBatchId)}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#0B0F14]"
              >
                <Download size={13} className="text-[#047857]" />
                Download Failed Rows CSV
              </button>
              <button
                type="button"
                disabled={reparsingId === diagBatchId}
                onClick={async () => {
                  await handleReparse(diagBatchId);
                  await openBatchDiagnostics(diagBatchId);
                }}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                <RefreshCw size={13} className={reparsingId === diagBatchId ? "animate-spin" : ""} />
                1-Click Re-parse Batch
              </button>
            </div>
          ) : undefined
        }
      >
        {diagLoading || !diagData ? (
          <div className="flex items-center gap-2 py-10 text-xs text-slate-500">
            <Loader2 size={15} className="animate-spin text-[#047857]" />
            Loading row-level validation logs...
          </div>
        ) : diagData.issues.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
            <CheckCircle2 size={28} className="mx-auto text-[#047857]" />
            <p className="mt-2 text-sm font-bold text-[#0B0F14]">
              Zero Quarantined or Unmapped Rows
            </p>
            <p className="mt-1 text-xs text-slate-600">
              All {diagData.batch.rowCount} rows parsed cleanly against your saved column template and SKU master.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {diagData.issues.map((issue, i) => (
              <div
                key={`${issue.code}-${i}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                      issue.severity === "ERROR"
                        ? "bg-rose-100 text-[#BE123C]"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {issue.code}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    Row #{issue.rowNumber} · {issue.identifier}
                  </span>
                </div>
                <p className="mt-2 font-medium text-[#0B0F14]">{issue.reason}</p>
                <p className="mt-1 text-[11px] text-[#047857]">
                  Fix: {issue.suggestedFix}
                </p>
              </div>
            ))}
          </div>
        )}
      </SlideOverDrawer>
    </WorkspacePageFrame>
  );
}
