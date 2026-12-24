"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Download, FileUp, LoaderCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { trackLandingEvent } from "./analytics";
import { appUrl, formatInr } from "./ledger-data";

const SAMPLE_CSV =
  "Platform,PO Number,SKU,Expected,Actual\nBlinkit,PO-8043,TEA-01,12000,11000\nZepto,PO-9021,OAT-02,6400,6000\nMinutes,PO-8011,TEA-01,12000,12000\nBigBasket,PO-1112,TEA-01,8000,7670\nInstamart,PO-1234,OAT-02,2500,2460";

interface ScanResult {
  batchId: string;
  sha256: string;
  fileName: string;
  parsedFromUpload: boolean;
  exceptions: Array<{
    id: string;
    poNumber: string;
    platform: string;
    sku: string;
    issueType: string;
    amountInr: number;
  }>;
}

export default function EmbeddedScanner() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [dragging, setDragging] = useState(false);

  async function runScan(file?: File) {
    if (busy) return;
    setBusy(true);
    setError("");
    setScan(null);
    setIsSample(!file);
    setChannelFilter("ALL");
    trackLandingEvent("scanner_start", { source: file ? "upload" : "sample_csv" });

    try {
      if (file && (!/\.csv$/i.test(file.name) || file.size > 1_500_000)) {
        throw new Error("Select a UTF-8 CSV file up to 1.5 MB.");
      }
      const csvSample = file ? await file.text() : SAMPLE_CSV;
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
      setScan(res.scan);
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

  const visibleRows =
    scan?.exceptions.filter((ex) => channelFilter === "ALL" || ex.platform === channelFilter) ?? [];
  const totalShortfallInr =
    visibleRows.reduce((sum, row) => sum + Math.round(row.amountInr * 100), 0) / 100;

  const signupHref = appUrl("/signup");
  const isExternalSignup = signupHref.startsWith("http");

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5">
        <h2 className="ledger-display text-[clamp(1.75rem,2.8vw,2.375rem)] font-bold leading-[1.12]">
          Test it on one CSV before you sign up
        </h2>
        <p className="mt-4 max-w-[54ch] text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Upload a quick-commerce payout CSV (UTF-8, up to 1.5 MB) with Platform, PO Number, SKU,
          Expected, and Actual columns—or run our sample file. PulseShelf compares expected against
          paid amounts in paise and flags every shortfall immediately. Need XLSX or PDF imports?
          Create a workspace to unlock the full multi-file vault.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
          <a
            download="PulseShelf-sample-payouts.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE_CSV)}`}
            className="inline-flex min-h-[44px] items-center gap-2 font-medium underline underline-offset-4"
            style={{ color: "var(--brand)" }}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download sample CSV</span>
          </a>
          <Link
            href="/scanner"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-medium underline underline-offset-4"
            style={{ color: "var(--text-muted)" }}
          >
            <span>Open full-screen scanner</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <p
          className="mt-6 max-w-[54ch] border-t pt-4 text-xs leading-relaxed"
          style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}
        >
          Your CSV is sent to PulseShelf to calculate shortfalls and generate a SHA-256 reference;
          we save the scan summary and flagged rows (not the raw file), so remove unrelated
          sensitive columns before uploading.{" "}
          <Link href="/privacy" className="underline underline-offset-2" style={{ color: "var(--text)" }}>
            Privacy policy
          </Link>
          .
        </p>

        <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
          Not ready to upload a file?{" "}
          <Link
            href="/calculator"
            className="font-medium underline underline-offset-4"
            style={{ color: "var(--brand)" }}
          >
            Estimate your annual leakage with the ROI calculator
          </Link>
          .
        </p>
      </div>

      <div className="lg:col-span-7">
        <div
          className="rounded-[10px] border p-5 sm:p-6"
          style={{ borderColor: "var(--rule)", backgroundColor: "var(--surface)" }}
        >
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
            className="flex min-h-[148px] w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center transition-colors cursor-pointer disabled:opacity-60"
            style={{
              borderColor: dragging ? "var(--brand)" : "var(--rule-strong)",
              backgroundColor: dragging ? "var(--brand-bg)" : "var(--surface-raised)",
              color: "var(--text)",
            }}
          >
            {busy ? (
              <LoaderCircle size={22} className="animate-spin" style={{ color: "var(--brand)" }} aria-hidden="true" />
            ) : (
              <FileUp size={22} style={{ color: "var(--brand)" }} aria-hidden="true" />
            )}
            <span className="text-sm font-semibold">
              {busy ? "Checking payouts in paise…" : "Drop a CSV here or choose a file"}
            </span>
            <span className="ledger-mono text-xs" style={{ color: "var(--text-muted)" }}>
              UTF-8 CSV · Up to 1.5 MB · No account needed
            </span>
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void runScan()}
              className="ledger-btn-secondary"
            >
              <span>Run sample CSV</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            <span className="ledger-mono text-xs" style={{ color: "var(--text-muted)" }}>
              Blinkit · Zepto · Instamart · Minutes · BigBasket
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-md border px-3.5 py-3 text-sm"
              style={{
                borderColor: "var(--amber)",
                backgroundColor: "var(--amber-bg)",
                color: "var(--amber)",
              }}
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {scan && (
            <div
              className="mt-5 border-t pt-5"
              style={{ borderColor: "var(--rule)" }}
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="ledger-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    {isSample ? "Sample data · " : ""}
                    {scan.fileName}
                  </p>
                  <p className="ledger-display ledger-num mt-1 text-2xl font-bold" style={{ color: "var(--amber)" }}>
                    {formatInr(totalShortfallInr)}{" "}
                    <span className="text-sm font-normal" style={{ color: "var(--text-muted)" }}>
                      flagged across {visibleRows.length}{" "}
                      {visibleRows.length === 1 ? "row" : "rows"}
                    </span>
                  </p>
                </div>

                <label className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
                  <span>Channel</span>
                  <select
                    aria-label="Filter scanner results by channel"
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                    className="min-h-[38px] rounded border px-2.5 text-xs font-medium"
                    style={{
                      borderColor: "var(--rule-strong)",
                      backgroundColor: "var(--surface-raised)",
                      color: "var(--text)",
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

              {visibleRows.length === 0 ? (
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm" style={{ color: "var(--mint)" }}>
                  <Check size={15} aria-hidden="true" />
                  <span>No shortfalls found for this filter.</span>
                </p>
              ) : (
                <div
                  className="mt-4 max-h-60 overflow-auto rounded-md border"
                  style={{ borderColor: "var(--rule)" }}
                >
                  <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                    <thead>
                      <tr style={{ backgroundColor: "var(--surface-raised)", color: "var(--text-muted)" }}>
                        <th className="px-3 py-2 font-medium">Platform</th>
                        <th className="px-3 py-2 font-medium">PO &amp; SKU</th>
                        <th className="px-3 py-2 font-medium">Detail</th>
                        <th className="px-3 py-2 text-right font-medium">Shortfall</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map((row) => (
                        <tr
                          key={row.id}
                          className="border-t"
                          style={{ borderColor: "var(--rule)" }}
                        >
                          <td className="px-3 py-2.5 font-medium" style={{ color: "var(--text)" }}>
                            {row.platform}
                          </td>
                          <td className="ledger-mono px-3 py-2.5" style={{ color: "var(--text)" }}>
                            {row.poNumber} · {row.sku}
                          </td>
                          <td className="px-3 py-2.5" style={{ color: "var(--text-muted)" }}>
                            {row.issueType}
                          </td>
                          <td
                            className="ledger-num px-3 py-2.5 text-right font-semibold"
                            style={{ color: "var(--amber)" }}
                          >
                            {formatInr(row.amountInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <details className="text-xs" style={{ color: "var(--text-muted)" }}>
                  <summary className="cursor-pointer font-medium">Scan reference (SHA-256)</summary>
                  <p className="ledger-mono mt-1 break-all text-[11px]">
                    {scan.batchId} · {scan.sha256}
                  </p>
                </details>

                {isExternalSignup ? (
                  <a
                    href={signupHref}
                    rel="noopener noreferrer"
                    onClick={() => trackLandingEvent("signup_start", { source: "scanner_results" })}
                    className="ledger-btn-primary"
                  >
                    <span>Create account</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={signupHref}
                    onClick={() => trackLandingEvent("signup_start", { source: "scanner_results" })}
                    className="ledger-btn-primary"
                  >
                    <span>Create account</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
