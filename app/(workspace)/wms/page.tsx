"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Layers,
  ListOrdered,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanBarcode,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Warehouse,
  WifiOff,
  X,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";

type Wh = {
  code: string;
  name: string;
  city: string;
  pincode: string;
  maxCapacityUnits: number;
  usedUnits: number;
  utilizationPct: number;
  pickStrategy: "FEFO" | "FIFO";
  binCount: number;
  active: boolean;
};

type Bin = {
  locationCode: string;
  warehouseCode: string;
  zone: string;
  zoneType: string;
  rack: string;
  shelf: string;
  bin: string;
  pickSequence: number;
  capacityUnits: number;
  usedUnits: number;
  utilizationPct: number;
  barcode: string;
  qrPayload: string;
};

type Perm = {
  id: string;
  warehouseCode: string;
  userEmail: string;
  canReceive: boolean;
  canPick: boolean;
  canPack: boolean;
  canDispatch: boolean;
  canAdjust: boolean;
  canApproveAdjustment: boolean;
};

type BalanceBuckets = {
  available: number;
  reserved: number;
  damaged: number;
  quarantined: number;
  inTransit: number;
  expired: number;
  returned: number;
};

type BalanceRow = {
  warehouseCode: string;
  locationCode: string;
  sku: string;
  batchNumber: string;
} & BalanceBuckets;

type Movement = {
  id: string;
  seq: number;
  at: string;
  type: string;
  warehouseCode: string;
  locationCode: string;
  sku: string;
  batchNumber: string;
  qty: number;
  bucketFrom: string;
  bucketTo: string;
  ref: string;
  actor: string;
  clientOpId?: string;
};

type Adjustment = {
  id: string;
  warehouseCode: string;
  locationCode: string;
  sku: string;
  batchNumber: string;
  bucket: string;
  qtyDelta: number;
  reason: string;
  auditType: string;
  status: string;
  requestedBy: string;
  decidedBy?: string;
};

type Transfer = {
  id: string;
  fromWarehouse: string;
  fromLocation: string;
  toWarehouse: string;
  toLocation: string;
  sku: string;
  batchNumber: string;
  qty: number;
  status: string;
  ref: string;
  initiatedBy: string;
};

type Recall = {
  sku: string;
  batchNumber: string;
  reason: string;
  active: boolean;
  updatedBy: string;
  updatedAt: string;
};

type BatchRow = {
  id: string;
  sku: string;
  batchNumber: string;
  warehouseLocation: string;
  expiryDate: string;
  qtyAvailable: number;
  recalled: boolean;
};

type WorkerRow = {
  actor: string;
  totalActions: number;
  totalUnitsHandled: number;
  receipts: number;
  putaways: number;
  picks: number;
  packs: number;
  dispatches: number;
  adjustments: number;
  transfers: number;
};

type PicklistResult = {
  warehouseCode: string;
  strategy: "FEFO" | "FIFO";
  sku: string;
  requestedQty: number;
  allocatedQty: number;
  shortfallQty: number;
  picks: {
    step: number;
    locationCode: string;
    pickSequence: number;
    batchNumber: string;
    expiryDate: string;
    pickQty: number;
    qrPayload: string;
  }[];
};

type SyncOutcome = { clientOpId: string; status: "APPLIED" | "DUPLICATE_SKIPPED" | "CONFLICT"; message: string };

type Snapshot = {
  ok: true;
  version: number;
  canConfigure: boolean;
  summary: {
    warehouses: number;
    bins: number;
    movementsCount: number;
    pendingAdjustments: number;
    inTransitTransfers: number;
    activeRecalls: number;
  } & BalanceBuckets;
  ledgerIntegrity?: {
    valid: boolean;
    movementsChecked: number;
    negativeBucketViolations: number;
    doubleAllocationCount: number;
    digest: string;
  };
  warehouses: Wh[];
  bins: Bin[];
  permissions: Perm[];
  balanceRows: BalanceRow[];
  movements: Movement[];
  adjustments: Adjustment[];
  transfers: Transfer[];
  recalls: Recall[];
  batches: BatchRow[];
  productivity: WorkerRow[];
  skus: { internalSku: string; title: string; ean13Barcode: string }[];
};

type OfflineOp = {
  clientOpId: string;
  type: string;
  warehouseCode: string;
  locationCode: string;
  sku: string;
  batchNumber: string;
  qty: number;
  ref: string;
};

type Tab = "structure" | "ledger" | "execution" | "transfers" | "mobile" | "productivity";

const BUCKETS: (keyof BalanceBuckets)[] = [
  "available",
  "reserved",
  "damaged",
  "quarantined",
  "inTransit",
  "expired",
  "returned",
];

const inputCls = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const btnCls = "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primaryCls = "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50";

function BarcodeSvg({ value }: { value: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 8;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const w1 = (code % 3) + 1.5;
    const g1 = ((code >> 2) % 2) + 1.5;
    const w2 = ((code >> 4) % 2) + 1;
    bars.push({ x, w: w1 });
    x += w1 + g1;
    bars.push({ x, w: w2 });
    x += w2 + 2;
  }
  return (
    <svg viewBox={`0 0 ${Math.max(180, x + 8)} 56`} className="h-14 w-full max-w-[260px]" role="img" aria-label={`Barcode ${value}`}>
      <rect x={0} y={0} width={Math.max(180, x + 8)} height={56} fill="#ffffff" rx={4} />
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={6} width={b.w} height={36} fill="#0b0f14" />
      ))}
      <text x={Math.max(180, x + 8) / 2} y={52} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#334155">
        {value}
      </text>
    </svg>
  );
}

export default function AdvancedWmsPage() {
  const { me } = useWorkspace();
  const orgId = me?.activeOrganization?.id || "default";
  const storageKey = `ps_wms_offline_queue_${orgId}`;

  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("structure");

  // Label preview modal
  const [labelBin, setLabelBin] = useState<Bin | null>(null);

  // Warehouse / Bin / Permissions forms
  const [whCode, setWhCode] = useState("");
  const [whName, setWhName] = useState("");
  const [whCity, setWhCity] = useState("Gurugram");
  const [whPin, setWhPin] = useState("122001");
  const [whCap, setWhCap] = useState("10000");
  const [whStrat, setWhStrat] = useState<"FEFO" | "FIFO">("FEFO");

  const [bWh, setBWh] = useState("");
  const [bZone, setBZone] = useState("Z1");
  const [bZoneType, setBZoneType] = useState("AMBIENT");
  const [bRack, setBRack] = useState("R01");
  const [bShelf, setBShelf] = useState("S01");
  const [bBin, setBBin] = useState("B01");
  const [bSeq, setBSeq] = useState("10");
  const [bCap, setBCap] = useState("500");

  const [permEmail, setPermEmail] = useState("");
  const [permReceive, setPermReceive] = useState(true);
  const [permPick, setPermPick] = useState(true);
  const [permPack, setPermPack] = useState(true);
  const [permDispatch, setPermDispatch] = useState(true);
  const [permAdjust, setPermAdjust] = useState(false);

  // Opening / Closing balance date range
  const [balFrom, setBalFrom] = useState("");
  const [balTo, setBalTo] = useState("");
  const [rangeBal, setRangeBal] = useState<{ opening: BalanceBuckets; closing: BalanceBuckets } | null>(null);

  // Execute movement & Picklist generator
  const [exType, setExType] = useState("GOODS_RECEIPT");
  const [exWh, setExWh] = useState("");
  const [exLoc, setExLoc] = useState("");
  const [exSku, setExSku] = useState("");
  const [exBatch, setExBatch] = useState("");
  const [exExpiry, setExExpiry] = useState("");
  const [exQty, setExQty] = useState("50");
  const [exRef, setExRef] = useState("");
  const [plQty, setPlQty] = useState("40");
  const [picklist, setPicklist] = useState<PicklistResult | null>(null);

  // Cycle count, Transfer & Recall
  const [ccCounted, setCcCounted] = useState("0");
  const [ccBucket, setCcBucket] = useState<keyof BalanceBuckets>("available");
  const [ccAuditType, setCcAuditType] = useState<"CYCLE_COUNT" | "PHYSICAL_AUDIT">("CYCLE_COUNT");
  const [ccReason, setCcReason] = useState("");
  const [trfToLoc, setTrfToLoc] = useState("");
  const [trfToWh, setTrfToWh] = useState("");
  const [rcSku, setRcSku] = useState("");
  const [rcBatch, setRcBatch] = useState("");
  const [rcReason, setRcReason] = useState("");

  // Mobile scanner (camera + offline persistent queue)
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState<string>("");
  const [syncOutcomes, setSyncOutcomes] = useState<SyncOutcome[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const [offlineQueue, setOfflineQueue] = useState<OfflineOp[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as OfflineOp[];
        if (Array.isArray(parsed)) setOfflineQueue(parsed);
      }
    } catch {
      // ignore corrupted local storage queue
    }
  }, [storageKey]);

  const persistQueue = useCallback(
    (next: OfflineOp[]) => {
      setOfflineQueue(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
    },
    [storageKey],
  );

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await apiFetch<Snapshot>("/api/operations/wms");
      setData(snap);
      if (!bWh && snap.warehouses[0]) setBWh(snap.warehouses[0].code);
      if (!exWh && snap.warehouses[0]) setExWh(snap.warehouses[0].code);
      if (!exLoc && snap.bins[0]) setExLoc(snap.bins[0].locationCode);
      if (!exSku && snap.skus[0]) setExSku(snap.skus[0].internalSku);
    } catch (e) {
      setError((e as Error).message || "Failed to load Advanced WMS.");
    } finally {
      setLoading(false);
    }
  }, [bWh, exWh, exLoc, exSku]);

  useEffect(() => {
    void load();
  }, [load, orgId]);

  const act = async (path: string, body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch<Record<string, unknown>>(path, { method: "POST", body: JSON.stringify(body) });
      setNotice(okMsg);
      await load();
      return res;
    } catch (e) {
      setError((e as Error).message || "WMS action failed.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = async (type: "locations" | "balances" | "ledger" | "transfers") => {
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/operations/wms/export?type=${type}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pulseshelf-wms-${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message || "CSV export failed.");
    }
  };

  const runScan = async (overrideCode?: string) => {
    const code = (overrideCode ?? scanCode).trim();
    if (!code) return;
    setError("");
    try {
      const res = await apiFetch<Record<string, unknown>>(`/api/operations/wms/scan?code=${encodeURIComponent(code)}`);
      setScanResult(JSON.stringify(res, null, 2));
      setNotice(`Scanned: ${code}`);
    } catch (e) {
      setError((e as Error).message || "Scan lookup failed.");
    }
  };

  const startCamera = async () => {
    setCameraNote("");
    setError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraNote("Camera API unavailable in this browser. Use a USB/Bluetooth barcode scanner or enter the code manually.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);

      const BD = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
      if (!BD) {
        setCameraNote("Camera preview active. Native BarcodeDetector is unavailable in this browser—scan with a handheld wedge or type the code below.");
        return;
      }
      const detector = new BD({ formats: ["ean_13", "ean_8", "code_128", "qr_code"] });
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const hits = await detector.detect(videoRef.current);
          if (hits[0]?.rawValue) {
            const code = hits[0].rawValue;
            setScanCode(code);
            stopCamera();
            await runScan(code);
          }
        } catch {
          // continue scanning
        }
      }, 500);
    } catch (e) {
      setCameraNote(`Camera access blocked: ${(e as Error).message || "permission denied"}.`);
      stopCamera();
    }
  };

  const loadRangeBalances = async () => {
    setError("");
    try {
      const q = new URLSearchParams();
      if (balFrom) q.set("from", balFrom);
      if (balTo) q.set("to", balTo);
      const res = await apiFetch<{ ok: true; opening: BalanceBuckets; closing: BalanceBuckets }>(`/api/operations/wms/balances?${q.toString()}`);
      setRangeBal({ opening: res.opening, closing: res.closing });
    } catch (e) {
      setError((e as Error).message || "Failed to load opening/closing balances.");
    }
  };

  const generatePicklist = async () => {
    if (!exWh || !exSku) return;
    setError("");
    try {
      const res = await apiFetch<PicklistResult & { ok: true }>(
        `/api/operations/wms/picklist?warehouseCode=${encodeURIComponent(exWh)}&sku=${encodeURIComponent(exSku)}&qty=${encodeURIComponent(plQty)}`,
      );
      setPicklist(res);
    } catch (e) {
      setError((e as Error).message || "Failed to generate picklist.");
    }
  };

  const queueOfflineOp = () => {
    if (!exWh || !exLoc || !exSku || !exBatch || !exRef) {
      setError("Fill warehouse, bin, SKU, batch, and ref before queuing offline.");
      return;
    }
    const op: OfflineOp = {
      clientOpId: `mob_${Date.now()}_${offlineQueue.length + 1}`,
      type: exType,
      warehouseCode: exWh,
      locationCode: exLoc,
      sku: exSku,
      batchNumber: exBatch,
      qty: Number(exQty),
      ref: exRef,
    };
    persistQueue([...offlineQueue, op]);
    setNotice(`Queued ${op.clientOpId} locally (survives page reload).`);
  };

  const syncQueue = async () => {
    if (!offlineQueue.length) return;
    const res = await act(
      "/api/operations/wms/sync",
      { expectedVersion: data?.version, operations: offlineQueue },
      "Offline queue synced with conflict protection.",
    );
    if (res) {
      setSyncOutcomes((res.results as SyncOutcome[]) || []);
      persistQueue([]);
    }
  };

  return (
    <WorkspacePageFrame
      title="Advanced Warehouse & Inventory (WMS)"
      subtitle="Multi-warehouse Zone/Rack/Shelf/Bin hierarchy, 7-bucket immutable movement ledger, FEFO/FIFO picklists, cycle audits & camera/offline mobile ops"
    >
      <div className="space-y-5">
        {/* Hero */}
        <section className="rounded-2xl border border-emerald-950/60 bg-gradient-to-br from-[#061812] via-[#072219] to-[#0B1915] p-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Warehouse className="h-3 w-3" /> PLAN 42 · Zero Negative Inventory
                </span>
                {data?.ledgerIntegrity && (
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${data.ledgerIntegrity.valid ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-rose-400/40 bg-rose-500/20 text-rose-200"}`}>
                    <ShieldCheck className="h-3 w-3" /> {data.ledgerIntegrity.valid ? `LEDGER VERIFIED · #${data.ledgerIntegrity.digest}` : "INTEGRITY ALERT"}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-semibold">Trace every unit from GRN to dispatch</h2>
              <p className="mt-1 text-xs text-slate-300">
                Immutable double-bucket ledger across Available, Reserved, Damaged, Quarantined, In-Transit, Expired, and Returned stock with capacity caps, recalls &amp; Maker-Checker audits.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void downloadCsv("locations")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><Download className="h-3.5 w-3.5" /> Bins CSV</button>
              <button onClick={() => void downloadCsv("balances")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><Download className="h-3.5 w-3.5" /> Balances CSV</button>
              <button onClick={() => void downloadCsv("ledger")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"><Download className="h-3.5 w-3.5" /> Ledger CSV</button>
              <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04140e] hover:bg-emerald-400"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
            </div>
          </div>

          {data && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {BUCKETS.map((bucket) => (
                <div key={bucket} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">{bucket}</div>
                  <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">{data.summary[bucket].toLocaleString("en-IN")}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</div>}
        {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</div>}

        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
          {([
            ["structure", `Warehouses & bins (${data?.summary.warehouses ?? 0} / ${data?.summary.bins ?? 0})`],
            ["ledger", `Immutable ledger (${data?.summary.movementsCount ?? 0})`],
            ["execution", "Execution & picklist"],
            ["transfers", `Audits & transfers (${data?.summary.pendingAdjustments ?? 0} / ${data?.summary.inTransitTransfers ?? 0})`],
            ["mobile", `Mobile scanner (${offlineQueue.length} queued)`],
            ["productivity", `Productivity & recalls (${data?.summary.activeRecalls ?? 0})`],
          ] as [Tab, string][]).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{label}</button>
          ))}
        </div>

        {/* === TAB 1: STRUCTURE, LABELS & PERMISSIONS === */}
        {tab === "structure" && data && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="grid gap-3 sm:grid-cols-2">
                {data.warehouses.map((w) => (
                  <div key={w.code} className="rounded-xl border border-slate-200 bg-white p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-slate-900">{w.code}</span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{w.pickStrategy}</span>
                    </div>
                    <div className="mt-1 font-medium text-slate-700">{w.name} · {w.city} ({w.pincode})</div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full ${w.utilizationPct > 90 ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, w.utilizationPct)}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
                      <span>{w.usedUnits} / {w.maxCapacityUnits} units ({w.utilizationPct}%)</span>
                      <span>{w.binCount} bins</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Location Code</th>
                      <th className="px-3 py-2">Zone</th>
                      <th className="px-3 py-2">Pick Seq</th>
                      <th className="px-3 py-2">Barcode / QR</th>
                      <th className="px-3 py-2 text-right">Capacity</th>
                      <th className="px-3 py-2 text-right">Label</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {data.bins.map((b) => (
                      <tr key={b.locationCode} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-semibold text-slate-900">{b.locationCode}</td>
                        <td className="px-3 py-2 font-sans">{b.zoneType}</td>
                        <td className="px-3 py-2">#{b.pickSequence}</td>
                        <td className="px-3 py-2"><QrCode className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />{b.barcode}</td>
                        <td className="px-3 py-2 text-right">{b.usedUnits}/{b.capacityUnits} ({b.utilizationPct}%)</td>
                        <td className="px-3 py-2 text-right">
                          <button onClick={() => setLabelBin(b)} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 font-sans text-[10px] font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700">
                            <Printer className="h-3 w-3" /> Label
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Warehouse User Permissions Table */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-bold text-slate-900">Warehouse User Permissions ({data.permissions.length})</h3>
                {data.permissions.length === 0 ? (
                  <p className="mt-1 text-[11px] text-slate-500">No per-warehouse restrictions configured yet; ops members can work across active warehouses until restricted.</p>
                ) : (
                  <div className="mt-2 space-y-1.5 text-[11px]">
                    {data.permissions.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 font-mono">
                        <span><strong>{p.warehouseCode}</strong> · {p.userEmail}</span>
                        <span className="flex flex-wrap gap-1 font-sans text-[10px]">
                          {p.canReceive && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Receive</span>}
                          {p.canPick && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Pick</span>}
                          {p.canPack && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Pack</span>}
                          {p.canDispatch && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Dispatch</span>}
                          {p.canAdjust && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">Cycle Count</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {data.canConfigure && (
              <div className="space-y-4 lg:col-span-4">
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold"><Plus className="h-4 w-4 text-emerald-600" /> Add Warehouse</div>
                  <input value={whCode} onChange={(e) => setWhCode(e.target.value)} placeholder="Code (e.g. WH-GGN)" className={inputCls} />
                  <input value={whName} onChange={(e) => setWhName(e.target.value)} placeholder="Name" className={inputCls} />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={whCity} onChange={(e) => setWhCity(e.target.value)} placeholder="City" className={inputCls} />
                    <input value={whPin} onChange={(e) => setWhPin(e.target.value)} placeholder="PIN" className={inputCls} />
                    <input type="number" value={whCap} onChange={(e) => setWhCap(e.target.value)} placeholder="Capacity" className={inputCls} />
                    <select value={whStrat} onChange={(e) => setWhStrat(e.target.value as "FEFO" | "FIFO")} className={inputCls}><option value="FEFO">FEFO</option><option value="FIFO">FIFO</option></select>
                  </div>
                  <button disabled={busy || !whCode.trim() || !whName.trim()} onClick={() => void act("/api/operations/wms/warehouses", { code: whCode.trim(), name: whName.trim(), city: whCity, pincode: whPin, maxCapacityUnits: Number(whCap), pickStrategy: whStrat }, "Warehouse saved.")} className={primaryCls + " w-full"}>Save Warehouse</button>
                </div>

                <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold"><Layers className="h-4 w-4 text-emerald-600" /> Add Zone / Rack / Shelf / Bin</div>
                  <input value={bWh} onChange={(e) => setBWh(e.target.value)} placeholder="Warehouse code" className={inputCls} />
                  <select value={bZoneType} onChange={(e) => setBZoneType(e.target.value)} className={inputCls}>
                    {["AMBIENT", "COLD", "QUARANTINE", "RETURNS", "STAGING"].map((z) => <option key={z} value={z}>{z}</option>)}
                  </select>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input value={bZone} onChange={(e) => setBZone(e.target.value)} placeholder="Zone" className={inputCls} />
                    <input value={bRack} onChange={(e) => setBRack(e.target.value)} placeholder="Rack" className={inputCls} />
                    <input value={bShelf} onChange={(e) => setBShelf(e.target.value)} placeholder="Shelf" className={inputCls} />
                    <input value={bBin} onChange={(e) => setBBin(e.target.value)} placeholder="Bin" className={inputCls} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={bSeq} onChange={(e) => setBSeq(e.target.value)} placeholder="Pick seq" className={inputCls} />
                    <input type="number" value={bCap} onChange={(e) => setBCap(e.target.value)} placeholder="Bin cap" className={inputCls} />
                  </div>
                  <button disabled={busy || !bWh.trim()} onClick={() => void act("/api/operations/wms/bins", { warehouseCode: bWh, zone: bZone, zoneType: bZoneType, rack: bRack, shelf: bShelf, bin: bBin, pickSequence: Number(bSeq), capacityUnits: Number(bCap) }, "Bin created with barcode & QR.")} className={btnCls + " w-full"}>Create Bin</button>
                </div>

                <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-bold">Set Operator Permission</div>
                  <input value={bWh} onChange={(e) => setBWh(e.target.value)} placeholder="Warehouse code" className={inputCls} />
                  <input value={permEmail} onChange={(e) => setPermEmail(e.target.value)} placeholder="ops@company.in" className={inputCls} />
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={permReceive} onChange={(e) => setPermReceive(e.target.checked)} /> Receive</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={permPick} onChange={(e) => setPermPick(e.target.checked)} /> Pick</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={permPack} onChange={(e) => setPermPack(e.target.checked)} /> Pack</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={permDispatch} onChange={(e) => setPermDispatch(e.target.checked)} /> Dispatch</label>
                    <label className="col-span-2 flex items-center gap-1.5"><input type="checkbox" checked={permAdjust} onChange={(e) => setPermAdjust(e.target.checked)} /> Cycle Count / Request Adjustments</label>
                  </div>
                  <button
                    disabled={busy || !bWh.trim() || !permEmail.trim()}
                    onClick={() => void act("/api/operations/wms/permissions", { warehouseCode: bWh, userEmail: permEmail.trim(), canReceive: permReceive, canPick: permPick, canPack: permPack, canDispatch: permDispatch, canAdjust: permAdjust }, "Warehouse permissions saved.").then(() => setPermEmail(""))}
                    className={btnCls + " w-full"}
                  >
                    Save Permission
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* === TAB 2: IMMUTABLE LEDGER & OPENING/CLOSING BALANCES === */}
        {tab === "ledger" && data && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Opening &amp; Closing Balances</h3>
                  <p className="text-[11px] text-slate-500">Recomputed directly from the immutable movement ledger across all 7 buckets.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="date" value={balFrom} onChange={(e) => setBalFrom(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs" />
                  <span className="text-xs text-slate-400">to</span>
                  <input type="date" value={balTo} onChange={(e) => setBalTo(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs" />
                  <button onClick={() => void loadRangeBalances()} className={primaryCls}>Compute</button>
                </div>
              </div>
              {rangeBal && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                      <tr><th className="px-3 py-1.5">Bucket</th>{BUCKETS.map((b) => <th key={b} className="px-3 py-1.5 text-right">{b}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr><td className="px-3 py-1.5 font-sans font-semibold">Opening</td>{BUCKETS.map((b) => <td key={b} className="px-3 py-1.5 text-right">{rangeBal.opening[b]}</td>)}</tr>
                      <tr><td className="px-3 py-1.5 font-sans font-semibold text-emerald-700">Closing</td>{BUCKETS.map((b) => <td key={b} className="px-3 py-1.5 text-right font-bold text-emerald-800">{rangeBal.closing[b]}</td>)}</tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Immutable Inventory Movement Ledger</h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Location</th>
                    <th className="px-3 py-2">SKU / Batch</th>
                    <th className="px-3 py-2">Buckets</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2">Ref / Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {data.movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2">{m.seq}</td>
                      <td className="px-3 py-2 font-sans font-semibold text-slate-900">{m.type}</td>
                      <td className="px-3 py-2">{m.locationCode}</td>
                      <td className="px-3 py-2">{m.sku} · {m.batchNumber}</td>
                      <td className="px-3 py-2">{m.bucketFrom} → {m.bucketTo}</td>
                      <td className="px-3 py-2 text-right font-bold">{m.qty}</td>
                      <td className="px-3 py-2 font-sans text-slate-600">{m.ref} · {m.actor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === TAB 3: EXECUTION & OPTIMAL PICKLIST === */}
        {tab === "execution" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">Execute Traceable Warehouse Operation</h3>
              <div className="grid grid-cols-2 gap-3">
                <select value={exType} onChange={(e) => setExType(e.target.value)} className={inputCls}>
                  {["GOODS_RECEIPT", "PUTAWAY", "RESERVE", "PICK", "PACK_VERIFY", "DISPATCH_VERIFY", "RETURN_IN", "DAMAGE_MARK", "QUARANTINE_MOVE", "EXPIRY_HOLD"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <input value={exWh} onChange={(e) => setExWh(e.target.value)} placeholder="Warehouse code" className={inputCls} />
                <input value={exLoc} onChange={(e) => setExLoc(e.target.value)} placeholder="Bin location code" className={inputCls} />
                <input value={exSku} onChange={(e) => setExSku(e.target.value)} placeholder="SKU" className={inputCls} />
                <input value={exBatch} onChange={(e) => setExBatch(e.target.value)} placeholder="Batch number" className={inputCls} />
                <input type="date" value={exExpiry} onChange={(e) => setExExpiry(e.target.value)} className={inputCls} />
                <input type="number" value={exQty} onChange={(e) => setExQty(e.target.value)} placeholder="Qty" className={inputCls} />
                <input value={exRef} onChange={(e) => setExRef(e.target.value)} placeholder="Doc ref (GRN/PO/ASN)" className={inputCls} />
              </div>
              <div className="flex gap-2">
                <button disabled={busy} onClick={() => void act("/api/operations/wms/execute", { type: exType, warehouseCode: exWh, locationCode: exLoc, sku: exSku, batchNumber: exBatch, ...(exExpiry ? { expiryDate: exExpiry } : {}), qty: Number(exQty), ref: exRef }, `Executed ${exType}.`)} className={primaryCls + " flex-1"}>Execute now</button>
                <button onClick={queueOfflineOp} className={btnCls}><WifiOff className="h-3.5 w-3.5" /> Queue offline</button>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <ListOrdered className="h-4 w-4 text-emerald-600" /> FEFO / FIFO Optimal Picklist Route
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input value={exWh} onChange={(e) => setExWh(e.target.value)} placeholder="WH code" className={inputCls} />
                <input value={exSku} onChange={(e) => setExSku(e.target.value)} placeholder="SKU" className={inputCls} />
                <input type="number" value={plQty} onChange={(e) => setPlQty(e.target.value)} placeholder="Qty" className={inputCls} />
              </div>
              <button onClick={() => void generatePicklist()} className={primaryCls + " w-full"}>Generate route-ordered picklist</button>
              {picklist && (
                <div className="space-y-2 pt-2 text-xs">
                  <div className="flex justify-between font-mono text-[11px] text-slate-600">
                    <span>Strategy: <strong>{picklist.strategy}</strong></span>
                    <span>Allocated: <strong>{picklist.allocatedQty}/{picklist.requestedQty}</strong> {picklist.shortfallQty > 0 && <span className="text-rose-600">(short {picklist.shortfallQty})</span>}</span>
                  </div>
                  {picklist.picks.map((p) => (
                    <div key={`${p.locationCode}|${p.batchNumber}`} className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 font-mono text-[11px]">
                      <span><strong>#{p.step}</strong> {p.locationCode} <span className="text-slate-500">(seq {p.pickSequence})</span></span>
                      <span>{p.batchNumber}{p.expiryDate ? ` · exp ${p.expiryDate}` : ""} · <strong>{p.pickQty}u</strong></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* === TAB 4: CYCLE COUNTS, AUDITS, ADJUSTMENTS & TRANSFERS === */}
        {tab === "transfers" && data && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-1.5 text-sm font-semibold"><ClipboardCheck className="h-4 w-4 text-emerald-600" /> Cycle Count / Physical Stock Audit</div>
              <div className="grid grid-cols-2 gap-2">
                <input value={exWh} onChange={(e) => setExWh(e.target.value)} placeholder="Warehouse" className={inputCls} />
                <input value={exLoc} onChange={(e) => setExLoc(e.target.value)} placeholder="Location code" className={inputCls} />
                <input value={exSku} onChange={(e) => setExSku(e.target.value)} placeholder="SKU" className={inputCls} />
                <input value={exBatch} onChange={(e) => setExBatch(e.target.value)} placeholder="Batch" className={inputCls} />
                <select value={ccAuditType} onChange={(e) => setCcAuditType(e.target.value as "CYCLE_COUNT" | "PHYSICAL_AUDIT")} className={inputCls}>
                  <option value="CYCLE_COUNT">Cycle Count</option>
                  <option value="PHYSICAL_AUDIT">Physical Stock Audit</option>
                </select>
                <select value={ccBucket} onChange={(e) => setCcBucket(e.target.value as keyof BalanceBuckets)} className={inputCls}>
                  {BUCKETS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <input type="number" min="0" value={ccCounted} onChange={(e) => setCcCounted(e.target.value)} placeholder="Physical counted qty" className={inputCls} />
                <input value={ccReason} onChange={(e) => setCcReason(e.target.value)} placeholder="Audit note / reason" className={inputCls} />
                <button
                  disabled={busy || ccReason.trim().length < 3}
                  onClick={() =>
                    void act(
                      "/api/operations/wms/cycle-count",
                      { warehouseCode: exWh, locationCode: exLoc, sku: exSku, batchNumber: exBatch, bucket: ccBucket, countedQty: Number(ccCounted), auditType: ccAuditType, reason: ccReason.trim() },
                      "Cycle count recorded (any variance queued for Maker-Checker approval).",
                    ).then(() => setCcReason(""))
                  }
                  className={primaryCls + " col-span-2"}
                >
                  Record Count &amp; Check Variance
                </button>
              </div>
              {data.adjustments.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex justify-between font-mono"><span>{a.sku} · {a.qtyDelta > 0 ? `+${a.qtyDelta}` : a.qtyDelta} ({a.bucket})</span><span className="font-bold">{a.status}</span></div>
                  <div className="text-slate-500">{a.locationCode} · {a.reason} · by {a.requestedBy}</div>
                  {a.status === "PENDING_APPROVAL" && data.canConfigure && (
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => void act(`/api/operations/wms/adjustments/${a.id}/decision`, { decision: "APPROVED", note: "Approved physical audit" }, "Adjustment approved.")} className={primaryCls}>Approve</button>
                      <button onClick={() => void act(`/api/operations/wms/adjustments/${a.id}/decision`, { decision: "REJECTED", note: "Rejected count" }, "Adjustment rejected.")} className={btnCls}>Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold"><ArrowLeftRight className="h-4 w-4 text-emerald-600" /> Inter-Warehouse Transfers</span>
                <button onClick={() => void downloadCsv("transfers")} className={btnCls}><Download className="h-3.5 w-3.5" /> CSV</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input value={exWh} onChange={(e) => setExWh(e.target.value)} placeholder="From WH" className={inputCls} />
                <input value={exLoc} onChange={(e) => setExLoc(e.target.value)} placeholder="From Bin" className={inputCls} />
                <input value={trfToWh} onChange={(e) => setTrfToWh(e.target.value)} placeholder="To WH" className={inputCls} />
                <input value={trfToLoc} onChange={(e) => setTrfToLoc(e.target.value)} placeholder="To Bin" className={inputCls} />
                <button disabled={busy || !trfToWh || !trfToLoc} onClick={() => void act("/api/operations/wms/transfers", { fromWarehouse: exWh, fromLocation: exLoc, toWarehouse: trfToWh, toLocation: trfToLoc, sku: exSku, batchNumber: exBatch, qty: Number(exQty), ref: exRef || "TRF-UI" }, "Transfer initiated.")} className={primaryCls + " col-span-2"}>Initiate transfer</button>
              </div>
              {data.transfers.map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex justify-between font-mono"><span>{t.fromLocation} → {t.toLocation}</span><span className="font-bold">{t.status}</span></div>
                  <div className="text-slate-500">{t.sku} · {t.qty} units ({t.batchNumber})</div>
                  {t.status === "IN_TRANSIT" && (
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => void act(`/api/operations/wms/transfers/${t.id}/receive`, {}, "Transfer received at destination.")} className={primaryCls}>Receive at destination</button>
                      <button onClick={() => void act(`/api/operations/wms/transfers/${t.id}/cancel`, {}, "Transfer cancelled & stock restored.")} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100">Cancel transfer</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 5: MOBILE CAMERA SCANNER & PERSISTENT OFFLINE QUEUE === */}
        {tab === "mobile" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold"><ScanBarcode className="h-4 w-4 text-emerald-600" /> Mobile Barcode &amp; Camera Scanner</span>
                {cameraActive ? (
                  <button onClick={stopCamera} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"><CameraOff className="h-3.5 w-3.5" /> Stop camera</button>
                ) : (
                  <button onClick={() => void startCamera()} className={btnCls}><Camera className="h-3.5 w-3.5" /> Start camera</button>
                )}
              </div>
              {cameraActive && (
                <div className="overflow-hidden rounded-xl border border-emerald-300 bg-black">
                  <video ref={videoRef} playsInline muted className="h-48 w-full object-cover" />
                </div>
              )}
              {cameraNote && <p className="text-[11px] text-amber-700">{cameraNote}</p>}
              <div className="flex gap-2">
                <input value={scanCode} onChange={(e) => setScanCode(e.target.value)} placeholder="Scan EAN-13, batch, bin barcode, or PSLOC: QR" className={inputCls} />
                <button onClick={() => void runScan()} className={primaryCls}>Lookup</button>
              </div>
              {scanResult && <pre className="max-h-60 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">{scanResult}</pre>}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-semibold"><WifiOff className="h-4 w-4 text-amber-600" /> Persistent Offline Queue ({offlineQueue.length})</span>
                <div className="flex gap-1.5">
                  <button disabled={offlineQueue.length === 0} onClick={() => persistQueue([])} className={btnCls}><Trash2 className="h-3.5 w-3.5" /> Clear</button>
                  <button disabled={busy || offlineQueue.length === 0} onClick={() => void syncQueue()} className={primaryCls}>Sync conflict-safe</button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">Stored locally per workspace so tablet reloads or Wi-Fi drops never lose scanned operations.</p>
              {offlineQueue.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">Queue empty. Add operations from the Execution tab.</p>
              ) : (
                offlineQueue.map((op) => (
                  <div key={op.clientOpId} className="rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono text-[11px]">{op.clientOpId} · {op.type} · {op.sku} × {op.qty}</div>
                ))
              )}
              {syncOutcomes.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-xs font-semibold text-slate-800">Last Sync Results</div>
                  {syncOutcomes.map((o) => (
                    <div key={o.clientOpId} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px]">
                      <span className="font-mono">{o.clientOpId}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${o.status === "APPLIED" ? "bg-emerald-100 text-emerald-800" : o.status === "DUPLICATE_SKIPPED" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"}`}>{o.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* === TAB 6: PRODUCTIVITY, BATCHES & RECALLS === */}
        {tab === "productivity" && data && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><Users className="h-4 w-4 text-emerald-600" /> Worker Productivity Dashboard</div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-2">Operator</th>
                    <th className="px-2 py-2 text-right">Actions</th>
                    <th className="px-2 py-2 text-right">Units</th>
                    <th className="px-2 py-2 text-right">GRN</th>
                    <th className="px-2 py-2 text-right">Putaway</th>
                    <th className="px-2 py-2 text-right">Pick</th>
                    <th className="px-2 py-2 text-right">Pack</th>
                    <th className="px-2 py-2 text-right">Dispatch</th>
                    <th className="px-2 py-2 text-right">Audit</th>
                    <th className="px-2 py-2 text-right">Transfer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {data.productivity.map((p) => (
                    <tr key={p.actor}>
                      <td className="px-2 py-2 font-sans font-semibold">{p.actor}</td>
                      <td className="px-2 py-2 text-right font-bold">{p.totalActions}</td>
                      <td className="px-2 py-2 text-right">{p.totalUnitsHandled}</td>
                      <td className="px-2 py-2 text-right">{p.receipts}</td>
                      <td className="px-2 py-2 text-right">{p.putaways}</td>
                      <td className="px-2 py-2 text-right">{p.picks}</td>
                      <td className="px-2 py-2 text-right">{p.packs}</td>
                      <td className="px-2 py-2 text-right">{p.dispatches}</td>
                      <td className="px-2 py-2 text-right">{p.adjustments}</td>
                      <td className="px-2 py-2 text-right">{p.transfers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-1.5 text-sm font-semibold"><ShieldAlert className="h-4 w-4 text-rose-600" /> Batch Recall Holds</div>
                {data.canConfigure && (
                  <div className="grid grid-cols-2 gap-2">
                    <input value={rcSku} onChange={(e) => setRcSku(e.target.value)} placeholder="SKU" className={inputCls} />
                    <input value={rcBatch} onChange={(e) => setRcBatch(e.target.value)} placeholder="Batch number" className={inputCls} />
                    <input value={rcReason} onChange={(e) => setRcReason(e.target.value)} placeholder="Recall reason" className={inputCls + " col-span-2"} />
                    <button disabled={busy || !rcSku || !rcBatch || rcReason.length < 3} onClick={() => void act("/api/operations/wms/recalls", { sku: rcSku, batchNumber: rcBatch, reason: rcReason, active: true }, "Recall hold activated.")} className="col-span-2 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white">Place recall hold</button>
                  </div>
                )}
                {data.recalls.map((r) => (
                  <div key={`${r.sku}|${r.batchNumber}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/50 p-2.5 text-xs">
                    <div>
                      <div className="font-mono font-bold text-rose-800">{r.sku} · {r.batchNumber} — {r.active ? "ACTIVE HOLD" : "LIFTED"}</div>
                      <div className="text-slate-600">{r.reason}</div>
                    </div>
                    {r.active && data.canConfigure && (
                      <button
                        onClick={() => void act("/api/operations/wms/recalls", { sku: r.sku, batchNumber: r.batchNumber, reason: "QA cleared — recall lifted", active: false }, `Recall lifted on ${r.batchNumber}.`)}
                        className={btnCls}
                      >
                        Lift hold
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Batch Registry ({data.batches.length})</h3>
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                    <tr><th className="px-2 py-1.5">SKU / Batch</th><th className="px-2 py-1.5">Expiry</th><th className="px-2 py-1.5 text-right">Qty</th><th className="px-2 py-1.5">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.batches.map((b) => (
                      <tr key={b.id}>
                        <td className="px-2 py-1.5">{b.sku} · {b.batchNumber}</td>
                        <td className="px-2 py-1.5">{b.expiryDate}</td>
                        <td className="px-2 py-1.5 text-right">{b.qtyAvailable}</td>
                        <td className="px-2 py-1.5">{b.recalled ? <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">RECALLED</span> : <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">OK</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bin Barcode / QR Label Preview Modal */}
      {labelBin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Bin Barcode &amp; QR Label</h3>
              <button onClick={() => setLabelBin(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
              <div className="font-mono text-base font-bold text-slate-900">{labelBin.locationCode}</div>
              <div className="text-[11px] text-slate-500">{labelBin.warehouseCode} · {labelBin.zoneType} · Pick Seq #{labelBin.pickSequence}</div>
              <div className="mt-3"><BarcodeSvg value={labelBin.barcode} /></div>
              <div className="mt-2 rounded bg-white px-2 py-1 font-mono text-[10px] text-emerald-700 border border-emerald-200">{labelBin.qrPayload}</div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => window.print()} className={primaryCls + " flex-1"}><Printer className="h-3.5 w-3.5" /> Print label</button>
              <button onClick={() => setLabelBin(null)} className={btnCls}>Close</button>
            </div>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
