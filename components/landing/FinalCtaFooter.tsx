"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileUp,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PulseShelfBrandMark } from "./LandingNavbar";
import ScrollReveal from "./ScrollReveal";

const SAMPLE_SCANNER_CSV = [
  "Platform,PO Number,SKU,Expected,Actual",
  "Blinkit,BL-PO-88412,NP-BAR-PRO60,148500,132000",
  "Zepto,ZP-PO-55901,NP-CB-250ML,94200,81400",
  "Instamart,IM-PO-71230,NP-EL-FIZZ20,68000,61200",
  "Minutes,FM-PO-80119,NP-MAT-TIN50,54000,54000",
].join("\n");

interface ScanExceptionRow {
  id: string;
  poNumber: string;
  platform: string;
  sku: string;
  issueType: string;
  amountInr: number;
}

interface ScanApiResult {
  batchId: string;
  sha256: string;
  fileName: string;
  parsedFromUpload: boolean;
  totalRecoverableInr?: number;
  exceptions: ScanExceptionRow[];
}

function formatInr(amount: number): string {
  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

export default function FinalCtaFooter() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [scanResult, setScanResult] = useState<ScanApiResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [dragging, setDragging] = useState(false);

  async function runLeakageScan(uploadedFile?: File) {
    if (scanning) return;
    setScanning(true);
    setErrorMsg("");
    setScanResult(null);

    try {
      if (
        uploadedFile &&
        (!/\.csv$/i.test(uploadedFile.name) || uploadedFile.size > 1_500_000)
      ) {
        throw new Error("Please select a UTF-8 .csv file up to 1.5 MB.");
      }

      const csvText = uploadedFile
        ? await uploadedFile.text()
        : SAMPLE_SCANNER_CSV;

      if (!csvText.trim() || csvText.includes("\0")) {
        throw new Error("CSV file is empty or contains invalid binary bytes.");
      }

      const response = await apiFetch<{ scan: ScanApiResult }>(
        "/api/scanner/analyze",
        {
          method: "POST",
          body: JSON.stringify({
            fileName: uploadedFile?.name ?? "PulseShelf_Sample_Payouts.csv",
            csvSample: csvText,
            platform: "ALL",
          }),
        }
      );

      setScanResult(response.scan);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to complete scan right now. Please check your CSV format."
      );
    } finally {
      setScanning(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const totalFlaggedInr =
    scanResult?.exceptions.reduce((sum, row) => sum + row.amountInr, 0) ?? 0;

  return (
    <>
      {/* Public Leakage Scanner Banner */}
      <section
        id="scanner"
        className="relative overflow-hidden border-b border-white/[0.08] bg-[#071117] py-20 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_50%_at_25%_50%,rgba(16,185,129,0.11),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="grid items-start gap-8 rounded-3xl border border-white/[0.08] bg-[#0B151C]/95 p-6 shadow-2xl sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-[#34D399] uppercase">
                  <Sparkles size={12} /> Instant Public Leakage Scanner
                </span>
                <h2 className="font-display mt-4 text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
                  Test a settlement CSV before creating an account.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Drop a UTF-8 payout summary (Platform, PO Number, SKU,
                  Expected, Actual) or run our representative Blinkit/Zepto
                  sample to inspect shortfalls and SHA-256 batch hashing live.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => void runLeakageScan()}
                    className="btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-xs font-bold text-[#041210] shadow-md shadow-emerald-500/20 transition-colors hover:bg-[#34D399] disabled:opacity-60"
                  >
                    {scanning ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    <span>Try Sample Settlement File</span>
                  </button>

                  <a
                    download="PulseShelf_Sample_Payouts.csv"
                    href={`data:text/csv;charset=utf-8,${encodeURIComponent(
                      SAMPLE_SCANNER_CSV
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.08]"
                  >
                    <Download size={13} className="text-[#34D399]" />
                    <span>Sample CSV</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void runLeakageScan(f);
                  }}
                />

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) void runLeakageScan(f);
                  }}
                  className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
                    dragging
                      ? "border-[#34D399] bg-emerald-500/15"
                      : "border-white/15 bg-[#060E13] hover:border-emerald-400/60 hover:bg-emerald-500/[0.06]"
                  }`}
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[#10B981] text-[#041210] shadow-md shadow-emerald-500/20">
                    {scanning ? (
                      <LoaderCircle size={20} className="animate-spin" />
                    ) : (
                      <FileUp size={20} />
                    )}
                  </span>
                  <span className="mt-3 text-sm font-bold text-white">
                    {scanning
                      ? "Validating bytes & computing payout variances..."
                      : "Drop settlement CSV here or click to browse"}
                  </span>
                  <span className="mt-1 font-mono text-[11px] text-slate-400">
                    UTF-8 CSV · Up to 1.5 MB · Magic-byte &amp; formula-safe
                  </span>
                </button>

                {errorMsg && (
                  <p
                    role="alert"
                    className="mt-3 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {errorMsg}
                  </p>
                )}

                {scanResult && (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#060E13]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-emerald-500/10 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={15} className="text-[#34D399]" />
                        <span className="font-mono text-xs font-bold text-white">
                          {scanResult.fileName} · {scanResult.exceptions.length}{" "}
                          exceptions flagged
                        </span>
                      </div>
                      <span className="font-mono text-sm font-extrabold text-[#34D399] tabular-nums">
                        {formatInr(totalFlaggedInr)} Reviewable
                      </span>
                    </div>

                    <div className="divide-y divide-white/[0.07] px-4 py-2 text-xs">
                      {scanResult.exceptions.slice(0, 4).map((row) => (
                        <div
                          key={row.id}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <div>
                            <span className="font-mono font-bold text-white">
                              {row.poNumber}
                            </span>{" "}
                            <span className="text-slate-400">
                              · {row.platform} · {row.issueType}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-rose-300 tabular-nums">
                            {formatInr(row.amountInr)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.02] px-4 py-2.5">
                      <span className="font-mono text-[10px] text-slate-400">
                        SHA-256: {scanResult.sha256.slice(0, 18)}…
                      </span>
                      <Link
                        href="/signup"
                        className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#34D399] hover:underline"
                      >
                        Open in Full 3-Way Workspace <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* High-Converting Final CTA Card */}
      <section className="relative overflow-hidden bg-[#050B0F] py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-[radial-gradient(ellipse_70%_70%_at_50%_0%,rgba(16,185,129,0.22),#091319_72%)] px-6 py-14 text-center shadow-[0_30px_90px_-20px_rgba(16,185,129,0.28)] sm:px-12 sm:py-16">
              <h2 className="font-display mx-auto max-w-2xl text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl">
                Stop guessing what marketplaces{" "}
                <em
                  style={{ fontFamily: "var(--editorial)" }}
                  className="font-normal italic text-[#34D399]"
                >
                  owe you.
                </em>
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Replace fragile payout spreadsheets with an integer-paisa
                reconciliation ledger, commercial clause auditing, and
                bank-UTR-verified recovery tracking.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/scanner"
                  className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-lg shadow-emerald-500/25 transition-all hover:bg-[#34D399]"
                >
                  <span>Run Free Leakage Scanner</span>
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-white/[0.1]"
                >
                  Book a Pilot Demo
                </Link>
              </div>

              <p className="mt-5 font-mono text-xs text-slate-400">
                Bring one month of Blinkit, Zepto, or Instamart settlement
                sheets for a live walkthrough.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Multi-Column Enterprise Footer */}
      <footer className="border-t border-white/[0.08] bg-[#04090D] pt-16 pb-12 text-sm text-slate-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Link href="/" aria-label="PulseShelf Home">
                <PulseShelfBrandMark light />
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
                The financial operating system for India&apos;s quick-commerce
                brands—unifying 3-way PO/GRN/Payout reconciliation, commercial
                agreement verification, bank-UTR recovery, and CA-ready tax
                tie-outs.
              </p>
              <p className="mt-4 font-mono text-[11px] text-[#34D399]">
                Built for Blinkit · Zepto · Swiggy Instamart · Flipkart Minutes
              </p>
            </div>

            <div className="lg:col-span-3">
              <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
                Product
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <a href="#platform" className="transition-colors hover:text-[#34D399]">
                    Permanent Financial Ledger
                  </a>
                </li>
                <li>
                  <a href="#execution" className="transition-colors hover:text-[#34D399]">
                    Supply-to-Settlement Flow
                  </a>
                </li>
                <li>
                  <Link href="/scanner" className="transition-colors hover:text-[#34D399]">
                    Public Leakage Scanner
                  </Link>
                </li>
                <li>
                  <Link href="/integrations" className="transition-colors hover:text-[#34D399]">
                    ERP, GSTN &amp; Bank Integrations
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="transition-colors hover:text-[#34D399]">
                    Transparent INR Pricing
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
                Solutions
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <a href="#roles" className="transition-colors hover:text-[#34D399]">
                    D2C Founders &amp; CFOs
                  </a>
                </li>
                <li>
                  <a href="#roles" className="transition-colors hover:text-[#34D399]">
                    Chartered Accountants &amp; Agencies
                  </a>
                </li>
                <li>
                  <a href="#roles" className="transition-colors hover:text-[#34D399]">
                    Supply, Warehouse &amp; Growth Ops
                  </a>
                </li>
                <li>
                  <Link href="/calculator" className="transition-colors hover:text-[#34D399]">
                    Margin Leakage Calculator
                  </Link>
                </li>
                <li>
                  <Link href="/demo" className="transition-colors hover:text-[#34D399]">
                    Book a 14-Day Pilot Walkthrough
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
                Governance &amp; Legal
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li><Link href="/research" className="transition-colors hover:text-[#34D399]">Industry research</Link></li>
                <li>
                  <Link href="/trust" className="transition-colors hover:text-[#34D399]">
                    Security &amp; Controls
                  </Link>
                </li>
                <li>
                  <Link href="/status" className="transition-colors hover:text-[#34D399]">
                    System Status
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-[#34D399]">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="transition-colors hover:text-[#34D399]">
                    Privacy Policy (DPDP)
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition-colors hover:text-[#34D399]">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-slate-400">
            <p suppressHydrationWarning>
              © 2026 PulseShelf Technologies. All rights reserved.
            </p>
            <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400">
              <span>Dr == Cr Double-Entry</span>
              <span>·</span>
              <span>SHA-256 Vault</span>
              <span>·</span>
              <span>Role-Based COGS Masking</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
