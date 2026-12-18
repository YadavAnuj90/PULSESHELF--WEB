"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Download, FileUp, ArrowRight, LoaderCircle } from "lucide-react";
const csv =
  "Platform,PO Number,SKU,Expected,Actual\nBlinkit,PO-8043,TEA-01,12000,11000\nZepto,PO-9021,OAT-02,6400,6000\nMinutes,PO-8011,TEA-01,12000,12000\nBigBasket,PO-1112,TEA-01,8000,7670\nInstamart,PO-1234,OAT-02,2500,2460";
type Scan = {
  batchId: string;
  sha256: string;
  fileName: string;
  parsedFromUpload: boolean;
  exceptions: {
    id: string;
    poNumber: string;
    platform: string;
    sku: string;
    issueType: string;
    amountInr: number;
  }[];
};
const money = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
export default function LeakageScanner({ solo = false }: { solo?: boolean }) {
  const file = useRef<HTMLInputElement>(null),
    [scan, set] = useState<Scan>(),
    [sample, demo] = useState(false),
    [busy, load] = useState(false),
    [error, fail] = useState(""),
    [market, filter] = useState("ALL"),
    [drag, hover] = useState(false);
  async function analyze(f?: File) {
    if (busy) return;
    load(true);
    fail("");
    set(undefined);
    demo(!f);
    filter("ALL");
    try {
      if (f && (!/\.csv$/i.test(f.name) || f.size > 1500000))
        throw Error("Select a CSV up to 1.5 MB.");
      const data = f ? await f.text() : csv;
      if (!data.trim() || data.includes("\0")) throw Error("Use a nonempty UTF-8 CSV.");
      const { scan } = await apiFetch<{ scan: Scan }>("/api/scanner/analyze", {
        method: "POST",
        body: JSON.stringify({
          fileName: f?.name || "PulseShelf-example.csv",
          csvSample: data,
          platform: "ALL",
        }),
      });
      if (!scan.parsedFromUpload) throw Error("No uploaded records were processed.");
      set(scan);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Scan unavailable. Check the file and try again.");
    } finally {
      load(false);
      if (file.current) file.current.value = "";
    }
  }
  const rows = scan?.exceptions.filter((x) => market === "ALL" || x.platform === market) ?? [];
  const Heading = solo ? "h1" : "h2";
  return (
    <section id="scanner" className="blockSpace tint">
      <div className="wrap split">
        <div>
          <div className="kicker">2-Minute Leakage Scanner</div>
          <Heading className="headline">
            Upload one CSV and see your leaks <em>in 2 minutes.</em>
          </Heading>
          <p className="lede">
            Compare expected and paid amounts across Blinkit, Zepto, Instamart,
            and Minutes in seconds. The scanner flags shortfalls immediately so you
            can inspect claim eligibility with your own records.
          </p>
          <p className="columns">
            Include Platform, PO Number, SKU, Expected and Actual in INR. Add a unique Reference for
            repeated PO and SKU pairs.
          </p>
          <a
            download="PulseShelf-example.csv"
            className="textLink"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            <Download size={16} />
            Download sample CSV
          </a>
        </div>
        <div className="scannerCard">
          <input
            type="file"
            accept=".csv"
            ref={file}
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) void analyze(e.target.files[0]);
            }}
          />
          <button
            disabled={busy}
            className={"dropZone " + (drag ? "drag" : "")}
            onClick={() => file.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              hover(true);
            }}
            onDragLeave={() => hover(false)}
            onDrop={(e) => {
              e.preventDefault();
              hover(false);
              if (e.dataTransfer.files[0]) void analyze(e.dataTransfer.files[0]);
            }}
          >
            {busy ? <LoaderCircle className="animate-spin" /> : <FileUp />}
            {busy ? "Checking payouts…" : "Drop a CSV or choose a file"}
            <small>UTF-8 CSV · Up to 1.5 MB</small>
          </button>
          <button disabled={busy} className="textLink" onClick={() => analyze()}>
            Run a sample scan <ArrowRight size={16} />
          </button>
          {error && (
            <p role="alert" className="mt-3 text-red-800">
              {error}
            </p>
          )}
          {scan && (
            <div className="scanResults" aria-live="polite">
              <p>
                {sample ? "Demo · " : ""}
                {scan.fileName}
              </p>
              <select
                aria-label="Filter results by channel"
                value={market}
                onChange={(e) => filter(e.target.value)}
              >
                {["ALL", "Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((x) => (
                  <option key={x} value={x}>
                    {x === "ALL" ? "All channels" : x}
                  </option>
                ))}
              </select>
              <strong>
                {money(rows.reduce((n, x) => n + Math.round(x.amountInr * 100), 0) / 100)}
              </strong>
              Potential shortfall · {rows.length} exceptions
              <div className="max-h-64 overflow-auto">
                {rows.map((x) => (
                  <details key={x.id}>
                    <summary>
                      {x.platform} · {x.poNumber} · {money(x.amountInr)}
                    </summary>
                    {x.sku} · {x.issueType}
                  </details>
                ))}
              </div>
              <details>
                <summary>Scan reference</summary>
                {scan.batchId}
                <br />
                {scan.sha256}
              </details>
              <Link href="/signup" className="textLink">
                Start a workspace <ArrowRight size={16} />
              </Link>
            </div>
          )}
          <p className="privacyNote">
            Files are sent to PulseShelf for analysis. Scan results and file references are stored.
            Remove sensitive information before upload. <Link href="/privacy">Privacy policy</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
