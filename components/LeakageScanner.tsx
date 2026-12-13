"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileUp,
  Lock,
  Sparkles,
  Terminal,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { SAMPLE_LEAKS, type SampleLeakItem } from "@/lib/data";
import Reveal from "./Reveal";

function formatInr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

interface ScanApiResponse {
  ok: true;
  scan: {
    batchId: string;
    fileName: string;
    sha256: string;
    parsedFromUpload: boolean;
    totalRecoverableInr: number;
    exceptions: SampleLeakItem[];
  };
}

export default function LeakageScanner() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [batchId, setBatchId] = useState("bch_2026_demo");
  const [shaPreview, setShaPreview] = useState("9f4c...e28a");
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(true);
  const [sample, setSample] = useState(true);
  const [apiError, setApiError] = useState("");
  const [exceptions, setExceptions] = useState<SampleLeakItem[]>(SAMPLE_LEAKS);
  const [selectedPlatform, setSelectedPlatform] = useState<"ALL" | "Blinkit" | "Zepto" | "Instamart">("ALL");

  async function triggerScan(label: string, csvSample = "") {
    setFileName(label);
    setScanning(true);
    setScanned(false);
    setApiError("");
    try {
      const res = await apiFetch<ScanApiResponse>("/api/scanner/analyze", {
        method: "POST",
        body: JSON.stringify({ fileName: label, csvSample, platform: "ALL" }),
      });
      setSample(!csvSample || !res.scan.parsedFromUpload);
      setExceptions(res.scan.exceptions);
      setBatchId(res.scan.batchId);
      setShaPreview(`${res.scan.sha256.slice(0, 6)}...${res.scan.sha256.slice(-4)}`);
      setScanned(true);
    } catch {
      setSample(true);
      setExceptions(SAMPLE_LEAKS);
      setApiError("Scan unavailable. Showing sample results.");
      setScanned(true);
    } finally {
      setScanning(false);
    }
  }

  const visibleLeaks =
    selectedPlatform === "ALL" ? exceptions : exceptions.filter((item) => item.platform === selectedPlatform);

  const totalRecoverable = visibleLeaks.reduce((acc, r) => acc + r.amountInr, 0);

  return (
    <section id="scanner" className="relative overflow-hidden bg-white py-16 md:py-20">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[380px] -translate-y-1/2 bg-gradient-to-r from-emerald-50/70 via-slate-50/50 to-amber-50/40 blur-3xl" />

      <div className="relative mx-auto max-w-[1224px] px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-3 py-1 text-xs font-semibold text-[#047857]">
              <Sparkles size={13} className="text-[#059669]" /> Free payout scanner
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold tracking-[-.045em] text-balance text-[#082d28] sm:text-5xl">
              Find deductions <span className="text-emerald-700">worth disputing.</span>
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Filter a sample audit by channel or select a payout CSV to check your own figures.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["ALL", "Blinkit", "Zepto", "Instamart"] as const).map((plat) => (
              <button
                key={plat}
                type="button"
                aria-pressed={selectedPlatform === plat}
                onClick={() => setSelectedPlatform(plat)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  selectedPlatform === plat
                    ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {plat === "ALL" ? "All Channels" : plat}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={90} className="mt-10 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Upload / Trigger Panel */}
          <div className="card-corp flex min-w-0 flex-col justify-between rounded-2xl p-6">
            <div>
              <label className="group flex cursor-pointer focus-within:ring-2 focus-within:ring-emerald-600 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-300/80 bg-gradient-to-b from-slate-50 to-emerald-50/30 px-5 py-9 text-center transition hover:border-[#059669] hover:from-emerald-50/60 hover:to-teal-50/30">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls,.pdf"
                  className="sr-only"
                  disabled={scanning}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const csvSample = f.name.toLowerCase().endsWith(".csv")
                      ? (await f.text()).slice(0, 120_000)
                      : "";
                    e.target.value = "";
                    await triggerScan(f.name, csvSample);
                  }}
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#047857] to-[#059669] text-white shadow-md shadow-emerald-950/25 transition group-hover:scale-105">
                  <FileUp size={22} />
                </span>
                <p className="mt-4 text-sm font-semibold text-[#0B0F14]">Choose a payout file</p>
                <p className="mt-1 text-xs text-slate-500">CSV for analysis · XLSX and PDF for preview</p>
              </label>

              <button
                type="button"
                disabled={scanning}
                onClick={() => triggerScan("Sample_Blinkit_Zepto_Nov2026.csv")}
                className="btn-brand mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm"
              >
                <Terminal size={16} />
                {scanning ? "Running 3-Way Match..." : "Run sample scan"}
              </button>

              {(fileName || apiError) && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  {fileName && (
                    <div className="flex items-center justify-between text-slate-800">
                      <span className="truncate font-mono font-medium">{fileName}</span>
                      <span className="font-semibold text-[#10B981]">
                        {scanning ? "Parsing..." : sample ? "Preview" : "Scanned"}
                      </span>
                    </div>
                  )}
                  {!sample && !scanning && (
                    <p className="mt-1.5 break-all font-mono text-[11px] text-slate-500">
                      sha256: {shaPreview} · batchId: {batchId}
                    </p>
                  )}
                  {apiError && <p className="mt-1.5 text-[11px] text-amber-700">{apiError}</p>}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Lock size={14} className="text-[#047857]" />
                <span>CSV preview limited to 120,000 characters</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-[#10B981]" />
                <span>Review flagged items before filing a claim</span>
              </div>
            </div>
          </div>

          {/* Results Table Panel */}
          <div className="card-gradient-border overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-blue-50/50 to-teal-50/50 px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {scanning
                    ? "Checking payouts"
                    : sample
                      ? "Sample audit · Potential claims"
                      : "Potential claims"}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-3xl font-bold tabular-nums text-[#047857]">
                    {scanning ? "Scanning..." : formatInr(totalRecoverable)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    across {visibleLeaks.length} flagged exceptions
                  </span>
                </div>
              </div>
              <Link
                href="/signup"
                className="btn-outline inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
              >
                Sign up to export claims <ArrowRight size={14} />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {visibleLeaks.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-3 px-6 py-4 transition hover:bg-emerald-50/25 sm:grid-cols-[125px_minmax(0,1fr)_auto] sm:items-center"
                >
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#0B0F14]">{row.poNumber}</span>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                        {row.platform}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          row.model === "SOR" ? "bg-emerald-50 text-[#059669]" : "bg-teal-50 text-[#047857]"
                        }`}
                      >
                        {row.model}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#0B0F14]">{row.issueType}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {row.sku} · <span className="font-mono text-slate-400">{row.parserVersion}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <span className="font-display text-base font-bold tabular-nums text-[#0B0F14]">
                      {formatInr(row.amountInr)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        row.deadlineHours <= 24 ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {row.deadlineHours <= 24 ? <AlertTriangle size={11} /> : <Clock size={11} />}
                      {row.deadlineHours}h left to dispute
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {scanned && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-600">
                <span>
                  <strong className="text-[#0B0F14]">Tally &amp; Zoho ready:</strong> Unresolved claims
                  automatically park in{" "}
                  <code className="rounded border border-emerald-200 bg-white px-1.5 py-0.5 font-mono text-[#047857]">
                    Q-Comm Claims Receivable (Suspense)
                  </code>
                </span>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
