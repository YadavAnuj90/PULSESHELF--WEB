"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Download, FileUp, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { trackLandingEvent } from "./analytics";
import {
  RICH_SAMPLE_CSV,
  SAMPLE_PREVIEW_DATA,
  appUrl,
  formatInr,
} from "./v2-data";

interface ScanResult {
  batchId: string;
  sha256: string;
  fileName: string;
  parsedFromUpload: boolean;
  exceptions: readonly {
    id: string;
    poNumber: string;
    platform: string;
    sku: string;
    issueType: string;
    amountInr: number;
  }[];
}

export default function ScannerCentrepieceV2() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [liveScan, setLiveScan] = useState<ScanResult | null>(null);
  const [isSampleRun, setIsSampleRun] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [dragging, setDragging] = useState(false);

  async function runScan(file?: File) {
    if (busy) return;
    setBusy(true);
    setError("");
    setIsSampleRun(!file);
    setChannelFilter("ALL");
    trackLandingEvent("scanner_start", { source: file ? "upload" : "sample_csv" });

    try {
      if (file && (!/\.csv$/i.test(file.name) || file.size > 1_500_000)) {
        throw new Error("Select a UTF-8 CSV file up to 1.5 MB.");
      }
      const csvSample = file ? await file.text() : RICH_SAMPLE_CSV;
      if (!csvSample.trim() || csvSample.includes("\0")) {
        throw new Error("Upload a non-empty UTF-8 CSV file.");
      }

      const res = await apiFetch<{ scan: ScanResult }>("/api/scanner/analyze", {
        method: "POST",
        body: JSON.stringify({
          fileName: file?.name || "PulseShelf-sample-payouts.csv",
          csvSample,
          platform: "ALL",
        }),
      });
      if (!res.scan?.parsedFromUpload) {
        throw new Error("No rows were parsed from this file. Check column headers and try again.");
      }
      setLiveScan(res.scan);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Scanner could not reach the server. Check your file or try again shortly.",
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const activeScan: ScanResult = liveScan ?? {
    batchId: SAMPLE_PREVIEW_DATA.batchId,
    sha256: SAMPLE_PREVIEW_DATA.sha256,
    fileName: SAMPLE_PREVIEW_DATA.fileName,
    parsedFromUpload: true,
    exceptions: SAMPLE_PREVIEW_DATA.exceptions,
  };
  const showingPreview = !liveScan;
  const visibleRows = activeScan.exceptions.filter(
    (ex) => channelFilter === "ALL" || ex.platform === channelFilter,
  );
  const totalShortfallInr =
    visibleRows.reduce((sum, r) => sum + Math.round(r.amountInr * 100), 0) / 100;

  const signupHref = appUrl("/signup");
  const isExternalSignup = signupHref.startsWith("http");

  return (
    <section
      id="scanner"
      className="border-t py-20 lg:py-24"
      style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
      aria-labelledby="scanner-heading"
    >
      <div className="wrap">
        <div className="max-w-[66ch]">
          <h2
            id="scanner-heading"
            className="f-display text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.08]"
          >
            Test it on one CSV before you sign up
          </h2>
          <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--v2-muted)" }}>
            Upload a quick-commerce payout CSV (UTF-8, up to 1.5 MB) with Platform, PO Number, SKU,
            Expected, and Actual columns—or run our 8-row sample file. Need XLSX or PDF imports?
            Create a workspace for the full multi-file vault.
          </p>
        </div>

        {/* Full-width two-pane layout with zero dead space */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Drop Zone */}
          <div
            className="flex flex-col justify-between rounded-xl border p-5 sm:p-6 lg:col-span-5"
            style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-surface)" }}
          >
            <div>
              <p className="f-mono text-xs font-semibold" style={{ color: "var(--v2-muted)" }}>
                YOUR FILE
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                aria-label="Choose payout CSV file"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) void runScan(chosen);
                }}
              />

              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void runScan(dropped);
                }}
                className="mt-4 flex min-h-[196px] w-full flex-col items-center justify-center gap-2.5 rounded-lg border border-dashed px-4 py-8 text-center transition-colors cursor-pointer disabled:opacity-60"
                style={{
                  borderColor: dragging ? "var(--v2-violet)" : "var(--v2-edge)",
                  backgroundColor: dragging ? "var(--v2-violet-wash)" : "var(--v2-raised)",
                  color: "var(--v2-text)",
                }}
              >
                {busy ? (
                  <LoaderCircle
                    size={26}
                    className="animate-spin"
                    style={{ color: "var(--v2-violet)" }}
                    aria-hidden="true"
                  />
                ) : (
                  <FileUp size={26} style={{ color: "var(--v2-violet)" }} aria-hidden="true" />
                )}
                <span className="text-base font-semibold">
                  {busy ? "Checking payouts in paise…" : "Drop a CSV or choose a file"}
                </span>
                <span className="f-mono text-xs" style={{ color: "var(--v2-muted)" }}>
                  UTF-8 CSV · up to 1.5 MB · zero signup
                </span>
              </button>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runScan()}
                  className="btn btn-primary"
                >
                  <span>Run sample CSV</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <a
                  download="PulseShelf-sample-payouts.csv"
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent(RICH_SAMPLE_CSV)}`}
                  className="inline-flex min-h-[44px] items-center gap-2 px-2 text-sm font-medium underline underline-offset-4"
                  style={{ color: "var(--v2-violet)" }}
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Download sample</span>
                </a>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border px-3.5 py-3 text-sm"
                  style={{
                    borderColor: "var(--v2-amber)",
                    backgroundColor: "var(--v2-amber-wash)",
                    color: "var(--v2-amber)",
                  }}
                >
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div
              className="mt-6 border-t pt-4 text-xs leading-relaxed"
              style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}
            >
              <p>
                Your CSV is sent to PulseShelf to calculate shortfalls and generate a SHA-256
                reference; we save the scan summary and flagged rows (not the raw file), so remove
                unrelated sensitive columns before uploading.{" "}
                <Link
                  href="/privacy"
                  className="underline underline-offset-2"
                  style={{ color: "var(--v2-text)" }}
                >
                  Privacy policy
                </Link>
                .
              </p>
            </div>
          </div>

          {/* RIGHT: Live Result Preview (never empty) */}
          <div
            className="flex flex-col overflow-hidden rounded-xl border lg:col-span-7"
            style={{ borderColor: "var(--v2-edge)", backgroundColor: "var(--v2-surface)" }}
            aria-live="polite"
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
              style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
            >
              <div className="min-w-0">
                <p className="f-mono text-xs font-semibold" style={{ color: "var(--v2-muted)" }}>
                  {showingPreview
                    ? "RESULT PREVIEW · Sample data"
                    : isSampleRun
                      ? "LIVE API RESULT · Sample CSV"
                      : `YOUR FILE · ${activeScan.fileName}`}
                </p>
                <p className="f-mono mt-1 text-2xl font-bold" style={{ color: "var(--v2-amber)" }}>
                  {formatInr(totalShortfallInr)}{" "}
                  <span className="text-xs font-normal" style={{ color: "var(--v2-muted)" }}>
                    shortfall across {visibleRows.length}{" "}
                    {visibleRows.length === 1 ? "flagged row" : "flagged rows"}
                  </span>
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs" style={{ color: "var(--v2-muted)" }}>
                <span>Channel</span>
                <select
                  aria-label="Filter scanner results by channel"
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  className="min-h-[40px] rounded-md border px-2.5 text-xs font-medium"
                  style={{
                    borderColor: "var(--v2-edge)",
                    backgroundColor: "var(--v2-surface)",
                    color: "var(--v2-text)",
                  }}
                >
                  {["ALL", "Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((ch) => (
                    <option key={ch} value={ch}>
                      {ch === "ALL" ? "All channels" : ch}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex-1 overflow-x-auto" tabIndex={0} role="region" aria-label="Scanner shortfall results table">
              {visibleRows.length === 0 ? (
                <div className="flex h-40 items-center justify-center gap-2 text-sm" style={{ color: "var(--v2-mint)" }}>
                  <Check size={16} aria-hidden="true" />
                  <span>No shortfalls for this channel filter.</span>
                </div>
              ) : (
                <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                  <thead>
                    <tr style={{ color: "var(--v2-muted)" }}>
                      <th className="px-5 py-2.5 font-medium">Platform</th>
                      <th className="px-3 py-2.5 font-medium">PO &amp; SKU</th>
                      <th className="px-3 py-2.5 font-medium">Detail</th>
                      <th className="px-5 py-2.5 text-right font-medium">Shortfall</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => (
                      <tr
                        key={`${activeScan.batchId}-${row.id}`}
                        data-state={liveScan ? "gap" : undefined}
                        className="border-t"
                        style={{ borderColor: "var(--v2-rule)" }}
                      >
                        <td className="px-5 py-3 font-medium" style={{ color: "var(--v2-text)" }}>
                          {row.platform}
                        </td>
                        <td className="f-mono px-3 py-3" style={{ color: "var(--v2-text)" }}>
                          {row.poNumber} · {row.sku}
                        </td>
                        <td className="px-3 py-3" style={{ color: "var(--v2-muted)" }}>
                          {row.issueType}
                        </td>
                        <td
                          className="f-mono px-5 py-3 text-right font-semibold whitespace-nowrap"
                          style={{ color: "var(--v2-amber)" }}
                        >
                          −{formatInr(row.amountInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5"
              style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-raised)" }}
            >
              <div className="min-w-0">
                <p className="f-mono text-[11px]" style={{ color: "var(--v2-muted)" }}>
                  {showingPreview ? "Illustrative SHA-256 reference" : `Scan ref: ${activeScan.batchId}`}
                </p>
                <p className="f-mono truncate text-[11px] max-w-[300px] sm:max-w-[380px]" style={{ color: "var(--v2-mint)" }}>
                  {activeScan.sha256}
                </p>
              </div>

              {isExternalSignup ? (
                <a
                  href={signupHref}
                  rel="noopener noreferrer"
                  onClick={() => trackLandingEvent("signup_start", { source: "scanner_pane" })}
                  className="btn btn-ghost !text-xs"
                >
                  <span>Create account</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href={signupHref}
                  onClick={() => trackLandingEvent("signup_start", { source: "scanner_pane" })}
                  className="btn btn-ghost !text-xs"
                >
                  <span>Create account</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
