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
import SpotlightCard from "./SpotlightCard";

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

export default function FinalCtaFooter({compactScanner=false}:{compactScanner?:boolean}) {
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
      {compactScanner ? <div className="bg-[#081614] px-5 py-6 text-center text-sm text-slate-300" id="scanner">Checking settlements? <Link className="text-emerald-300 underline" href="/scanner">Open the free leakage scanner</Link></div> : (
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
                  <Sparkles size={12} /> 2-Minute Free Leakage Scanner
                </span>
                <h2 className="font-display mt-4 text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
                  Scan a settlement file for missing payouts.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Upload a CSV with the platform, PO number, SKU, expected amount and actual amount. You can also try a sample file.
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
      </section>)}

      {/* High-Converting Final CTA Card */}
      <section className="relative overflow-hidden bg-[#050B0F] py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <SpotlightCard className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-[radial-gradient(ellipse_75%_65%_at_50%_0%,rgba(16,185,129,0.20),#091319_72%)] shadow-[0_32px_100px_-24px_rgba(16,185,129,0.32)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399]/75 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_25%,transparent_100%)]"
              />

              <div className="relative px-6 pt-12 pb-10 text-center sm:px-12 sm:pt-14 sm:pb-12">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#34D399] uppercase">
                  <span className="size-1.5 rounded-full bg-[#34D399]" />
                  14-day brand pilot
                </span>

                <h2 className="font-display mx-auto mt-5 max-w-2xl text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.1]">
                  Find your next opportunity{" "}
                  <br className="hidden sm:inline" />
                  <em
                    style={{ fontFamily: "var(--editorial)" }}
                    className="bg-gradient-to-r from-[#6EE7B7] via-[#34D399] to-[#10B981] bg-clip-text pr-1 font-normal text-transparent italic"
                  >
                    one PIN at a time.
                  </em>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  Bring your catalogue and marketplace reports. Find missing stock, compare shelf prices and decide where to spend next.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                  <Link
                    href="/signup"
                    className="btn-sheen group inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#041210] shadow-lg shadow-emerald-500/25 transition-all hover:bg-[#34D399]"
                  >
                    <span>Start your pilot</span>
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
              </div>

              {/* Integrated 3-Step Pilot Strip */}
              <div className="relative grid divide-y divide-white/[0.08] border-t border-white/[0.08] bg-[#060E13]/85 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  {
                    step: "01",
                    title: "Add your products",
                    detail: "Choose the SKUs, cities and PINs that matter to your brand.",
                  },
                  {
                    step: "02",
                    title: "Compare your shelf",
                    detail: "Import search results, prices and ad performance.",
                  },
                  {
                    step: "03",
                    title: "Review your priorities",
                    detail: "Plan restocks and review campaign changes with your team.",
                  },
                ].map((item) => (
                  <div key={item.step} className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                      <span>{item.step}</span>
                      <span className="h-px flex-1 bg-white/[0.08]" />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </ScrollReveal>
        </div>
      </section>

      {/* Multi-Column Enterprise Footer */}
      <footer className="relative border-t border-white/[0.08] bg-[#04090D] pt-16 pb-12 text-sm text-slate-400">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Link href="/" aria-label="PulseShelf Home">
                <PulseShelfBrandMark light showTagline />
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
                Growth intelligence for Indian D2C and FMCG brands. Monitor availability, track competitors and review advertising alongside orders and settlement recovery.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map(
                  (channel) => (
                    <span
                      key={channel}
                      className="rounded-md border border-emerald-500/20 bg-emerald-500/[0.07] px-2 py-0.5 font-mono text-[10px] font-medium text-[#34D399]"
                    >
                      {channel}
                    </span>
                  ),
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/status"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] font-medium text-slate-300 transition-colors hover:border-emerald-400/40 hover:text-white"
                >
                  <span className="size-1.5 rounded-full bg-[#10B981]" />
                  All Systems Operational
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#34D399] transition-colors hover:text-emerald-300"
                >
                  Workspace Sign In <ArrowRight size={11} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-3">
              <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <Link href="/#growth-preview" className="block hover:text-emerald-300">Growth intelligence</Link>
                </li>
                <li>
                  <Link href="/product" className="transition-colors hover:text-[#34D399]">
                    SKU Master &amp; Product Suite
                  </Link>
                </li>
                <li>
                  <a href="/#execution" className="transition-colors hover:text-[#34D399]">
                    PO &amp; FEFO Dispatch Traceability
                  </a>
                </li>
                <li>
                  <a href="/#platform" className="transition-colors hover:text-[#34D399]">
                    3-Way Reco &amp; Bank UTRs
                  </a>
                </li>
                <li>
                  <Link href="/scanner" className="transition-colors hover:text-[#34D399]">
                    Free Leakage Scanner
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
                Solutions &amp; Services
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <Link href="/solutions/brands" className="transition-colors hover:text-[#34D399]">
                    D2C Founders &amp; CFOs
                  </Link>
                </li>
                <li>
                  <Link href="/solutions/finance" className="transition-colors hover:text-[#34D399]">
                    Chartered Accountants &amp; Agencies
                  </Link>
                </li>
                <li>
                  <Link href="/solutions/controllers" className="transition-colors hover:text-[#34D399]">
                    Supply, Warehouse &amp; Growth Ops
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="transition-colors hover:text-[#34D399]">
                    FinOps &amp; Catalog Onboarding
                  </Link>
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
                Company &amp; Trust
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs">
                <li>
                  <Link href="/about" className="transition-colors hover:text-[#34D399]">
                    About PulseShelf
                  </Link>
                </li>
                <li>
                  <Link href="/research" className="transition-colors hover:text-[#34D399]">
                    Industry Research
                  </Link>
                </li>
                <li>
                  <Link href="/trust" className="transition-colors hover:text-[#34D399]">
                    Security &amp; Controls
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
              © 2026 PulseShelf Technologies · Built for Indian Quick Commerce.
            </p>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
              <span>SKU-to-UTR Lineage</span>
              <span aria-hidden="true">·</span>
              <span>0-Paisa Ledger</span>
              <span aria-hidden="true">·</span>
              <span>SHA-256 Vault</span>
              <span aria-hidden="true">·</span>
              <span>COGS Masking</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
