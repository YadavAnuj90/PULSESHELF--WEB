"use client";
import LookupFilter from "@/components/LookupFilter";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  FileUp,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  WorkspaceLoadError,
} from "@/components/WorkspaceProvider";
import { ApiClientError, apiFetch, cachedApiFetch, getCachedApi } from "@/lib/api";
import { canShowCostUi } from "@/lib/rbac";
import { Select } from "@/components/ui-v2";

type SupplyModel = "OUTRIGHT" | "SOR";
type GstSlab = 0 | 5 | 12 | 18 | 28;
type QCommPlatform = "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";

interface SkuItem {
  id: string;
  internalSku: string;
  title: string;
  mrp: number;
  baseCogs: number | null;
  cogsMasked?: boolean;
  hsnCode: string;
  gstSlab: GstSlab;
  shelfLifeDays: number;
  supplyModel: SupplyModel;
  ean13Barcode?: string;
  fssaiLicense?: string;
  platformMappings: {
    platform: QCommPlatform;
    platformSkuId: string;
    platformTitle?: string;
  }[];
}

interface UnmappedItem {
  id: string;
  platform: QCommPlatform;
  platformSkuId: string;
  platformTitle: string;
  seenInBatchId: string;
}

interface ImportBatch {
  batchId: string;
  fileName: string;
  sha256: string;
  storageDriver: "local" | "s3";
  parserVersion: string;
  status: string;
  rowCount: number;
  createdAt: string;
}

interface SkuListResponse {
  ok: true;
  canViewCogs: boolean;
  summary: {
    totalSkus: number;
    outrightCount: number;
    sorCount: number;
    unmappedCount: number;
    archivedBatchesCount: number;
  };
  skus: SkuItem[];
  unmappedItems: UnmappedItem[];
  recentBatches: ImportBatch[];
}

const SAMPLE_CSV = `internalSku,title,mrp,baseCogs,hsnCode,gstSlab,shelfLifeDays,supplyModel,blinkitId,zeptoId,instamartId
NP-EL-FIZZ20,Electrolyte Hydration Fizz (20 Tabs),399,118,21069099,18,365,OUTRIGHT,BL-88120,ZP-77102,IM-71230
NP-CHIPS-90,Baked Millet Chips Sea Salt 90g,99,34,19059090,12,180,OUTRIGHT,BL-44901,ZP-56118,
NP-GHEE-500,A2 Cultured Cow Ghee 500ml,1199,580,04059020,12,270,SOR,BL-99102,,IM-20194`;

export default function SkusPage() {
  const { me, workspaceEpoch } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const [data, setData] = useState<SkuListResponse | null>(() =>
    getCachedApi<SkuListResponse>("/api/skus?")
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi("/api/skus?"));
  const [search, setSearch] = useState("");
  const [modelFilter, setModelFilter] = useState<"ALL" | SupplyModel>("ALL");

  // Modals & forms
  const [showSkuModal, setShowSkuModal] = useState(false);
  const [editingSku, setEditingSku] = useState<SkuItem | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvFileName, setCsvFileName] = useState("pulseshelf_sku_template.csv");
  const [importing, setImporting] = useState(false);
  const [importBanner, setImportBanner] = useState("");
  const [formError, setFormError] = useState("");
  const [savingSku, setSavingSku] = useState(false);
  const [resolveChoice, setResolveChoice] = useState<Record<string, string>>({});

  // SKU Form state
  const [internalSku, setInternalSku] = useState("");
  const [title, setTitle] = useState("");
  const [mrp, setMrp] = useState("399");
  const [baseCogs, setBaseCogs] = useState("120");
  const [hsnCode, setHsnCode] = useState("21069099");
  const [gstSlab, setGstSlab] = useState<GstSlab>(18);
  const [shelfLifeDays, setShelfLifeDays] = useState("180");
  const [supplyModel, setSupplyModel] = useState<SupplyModel>("OUTRIGHT");
  const [ean13Barcode, setEan13Barcode] = useState("");
  const [fssaiLicense, setFssaiLicense] = useState("");
  const [blinkitId, setBlinkitId] = useState("");
  const [zeptoId, setZeptoId] = useState("");
  const [instamartId, setInstamartId] = useState("");
  const [bbId,setBbId]=useState("");
  const [minutesId, setMinutesId] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (modelFilter !== "ALL") qs.set("supplyModel", modelFilter);

      const url = `/api/skus?${qs.toString()}`;
      const cached = getCachedApi<SkuListResponse>(url);
      if (cached) setData(cached);
      const skuRes = await cachedApiFetch<SkuListResponse>(url);
      setData(skuRes);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [modelFilter, search, workspaceEpoch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreateModal() {
    setEditingSku(null);
    setInternalSku("");
    setTitle("");
    setMrp("399");
    setBaseCogs("120");
    setHsnCode("21069099");
    setGstSlab(18);
    setShelfLifeDays("180");
    setSupplyModel("OUTRIGHT");
    setEan13Barcode("");
    setFssaiLicense("");
    setBlinkitId("");
    setZeptoId("");
    setInstamartId("");
    setMinutesId("");setBbId("");
    setFormError("");
    setShowSkuModal(true);
  }

  function openEditModal(sku: SkuItem) {
    setEditingSku(sku);
    setInternalSku(sku.internalSku);
    setTitle(sku.title);
    setMrp(String(sku.mrp));
    setBaseCogs(sku.baseCogs !== null ? String(sku.baseCogs) : "0");
    setHsnCode(sku.hsnCode);
    setGstSlab(sku.gstSlab);
    setShelfLifeDays(String(sku.shelfLifeDays));
    setSupplyModel(sku.supplyModel);
    setEan13Barcode(sku.ean13Barcode ?? "");
    setFssaiLicense(sku.fssaiLicense ?? "");
    const findMap = (p: QCommPlatform) =>
      sku.platformMappings.find((m) => m.platform === p)?.platformSkuId ?? "";
    setBlinkitId(findMap("Blinkit"));
    setZeptoId(findMap("Zepto"));
    setInstamartId(findMap("Instamart"));
    setMinutesId(findMap("Minutes"));setBbId(findMap("BigBasket"));
    setFormError("");
    setShowSkuModal(true);
  }

  async function handleSaveSku(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSavingSku(true);

    const platformMappings = (
      [
        ["Blinkit", blinkitId],
        ["Zepto", zeptoId],
        ["Instamart", instamartId],
        ["Minutes", minutesId],["BigBasket",bbId],
      ] as [QCommPlatform, string][]
    )
      .filter(([, id]) => id.trim().length > 0)
      .map(([platform, platformSkuId]) => ({ platform, platformSkuId: platformSkuId.trim() }));

    try {
      const payload = {
        internalSku,
        title,
        mrp: Number(mrp),
        baseCogs: Number(baseCogs),
        hsnCode,
        gstSlab,
        shelfLifeDays: Number(shelfLifeDays),
        supplyModel,
        ...(ean13Barcode.trim() ? { ean13Barcode: ean13Barcode.trim() } : {}),
        ...(fssaiLicense.trim() ? { fssaiLicense: fssaiLicense.trim() } : {}),
        platformMappings,
      };

      if (editingSku) {
        await apiFetch(`/api/skus/${editingSku.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/skus", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setShowSkuModal(false);
      await loadAll();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Could not save SKU.");
    } finally {
      setSavingSku(false);
    }
  }

  async function handleDeleteSku(id: string) {
    try {
      await apiFetch(`/api/skus/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setImportBanner("");
    try {
      const res = await apiFetch<{
        ok: true;
        deduplicated: boolean;
        createdCount: number;
        updatedCount: number;
        batch: ImportBatch;
        job: { id: string; driver: string; status: string };
      }>("/api/skus/import", {
        method: "POST",
        body: JSON.stringify({ fileName: csvFileName, csvText }),
      });
      setImportBanner(
        `Job ${res.job.id} (${res.job.status}) · Created ${res.createdCount}, Updated ${res.updatedCount} · Archived ${res.batch.storageDriver.toUpperCase()} sha256:${res.batch.sha256.slice(0, 8)}...`
      );
      setShowImportModal(false);
      await loadAll();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "CSV import failed.");
    } finally {
      setImporting(false);
    }
  }

  async function handleResolveUnmapped(unmappedId: string) {
    try {
      const skuId = resolveChoice[unmappedId];
      if (!skuId) return;
      await apiFetch(`/api/skus/unmapped/${unmappedId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ skuId }),
      });
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  function downloadTemplate() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pulseshelf_sku_master_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!loading && !data) return <WorkspaceLoadError retry={loadAll} />;
  if ((loading && !data) || !me || !data) {
    return (
      <WorkspacePageFrame
        title="SKU master"
        subtitle="Manage product costs, tax rates and supply models"
      >
        <WorkspaceSectionLoader label="Loading SKU & Supply Master..." />
      </WorkspacePageFrame>
    );
  }

  return (
    <WorkspacePageFrame
      title="SKU master"
      subtitle="Manage product costs, tax rates and supply models"
      actions={
        <div className="flex flex-wrap gap-2">
          <button disabled={!me.rbac?.canExportTally}
            type="button"
            onClick={() => {
              setFormError("");
              setShowImportModal(true);
            }}
            className="btn-ghost inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs"
          >
            <FileUp size={14} className="text-[#047857]" /> Bulk Import CSV
          </button>
          <button disabled={!me.rbac?.canExportTally}
            type="button"
            onClick={openCreateModal}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Plus size={14} /> Add SKU
          </button>
        </div>
      }
    >
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}

      {importBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-[#047857]">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} /> {importBanner}
          </span>
          <button onClick={() => setImportBanner("")} aria-label="Dismiss banner">
            <X size={14} />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-corp relative overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Active SKUs
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14] sm:text-[26px]">
            {data.summary.totalSkus}
          </p>
          <p className="mt-1 text-xs text-slate-500">Scoped to {me.activeOrganization.name}</p>
        </div>
        <div className="card-corp relative overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Dual-Track Split
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-[#0B0F14]">
            <span className="text-[#047857]">{data.summary.outrightCount}</span> Outright ·{" "}
            <span className="text-[#047857]">{data.summary.sorCount}</span> SOR
          </p>
          <p className="mt-1 text-xs text-slate-500">Prevents false SOR overdue alerts</p>
        </div>
        <div className="card-corp relative overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pending Unmapped Alerts
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-amber-700 sm:text-[26px]">
            {data.summary.unmappedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Platform IDs awaiting mapping</p>
        </div>
        <div className="card-gradient-border relative overflow-hidden rounded-2xl p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Immutable Archive Vault
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-[#047857] sm:text-[26px]">
            {data.summary.archivedBatchesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">SHA-256 deduplicated batches</p>
        </div>
      </div>

      {/* Unmapped Platform Items Alert Queue */}
      {data.unmappedItems.length > 0 && (
        <div className="card-corp overflow-hidden rounded-2xl border-amber-200">
          <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-6 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
              <AlertCircle size={16} />
              Unmapped Platform SKUs Detected ({data.unmappedItems.length})
            </div>
            <span className="text-xs text-amber-700">
              Map to internal SKUs so reconciliation &amp; GST slabs stay accurate
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {data.unmappedItems.map((u) => (
              <div
                key={u.id}
                className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#0B0F14]">
                      {u.platform}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#047857]">{u.platformSkuId}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#0B0F14]">{u.platformTitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={resolveChoice[u.id] ?? ""}
                    onChange={(e) =>
                      setResolveChoice((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  >
                    <option value="">Select internal SKU...</option>
                    {data.skus.map((s) => (
                      <option key={s.id} value={s.id} className="bg-white">
                        {s.internalSku} — {s.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={me.rbac?.effectiveRole === "agency" || !resolveChoice[u.id]}
                    onClick={() => handleResolveUnmapped(u.id)}
                    className="btn-primary rounded-xl px-3.5 py-2 text-xs disabled:opacity-40"
                  >
                    Map SKU
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <LookupFilter apply={setSearch} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search internal SKU, title, HSN, or Blinkit/Zepto ID..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-xs text-[#0B0F14] outline-none placeholder:text-slate-400 focus:border-[#059669]"
          />
        </div>
        <div className="flex items-center gap-2">
          {(["ALL", "OUTRIGHT", "SOR"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModelFilter(m)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                modelFilter === m
                  ? "bg-gradient-to-r from-[#0B0F14] to-[#047857] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:text-[#0B0F14]"
              }`}
            >
              {m === "ALL" ? "All Models" : m}
            </button>
          ))}
        </div>
      </div>

      {/* SKU Master Table */}
      <div className="card-corp overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-5 py-3.5 font-semibold">Internal SKU</th>
                <th className="px-5 py-3.5 font-semibold">Product Title</th>
                <th className="px-5 py-3.5 font-semibold">Supply Model</th>
                <th className="px-5 py-3.5 font-semibold">
                  {canShowCostUi(me?.rbac?.effectiveRole ?? me?.user.role) ? "MRP / COGS" : "MRP"}
                </th>
                <th className="px-5 py-3.5 font-semibold">HSN &amp; GST</th>
                <th className="px-5 py-3.5 font-semibold">Channel Mappings</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.skus.map((sku) => (
                <tr key={sku.id} className="transition hover:bg-emerald-50/35">
                  <td className="px-5 py-4 font-mono font-semibold text-[#0B0F14]">
                    {sku.internalSku}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#0B0F14]">{sku.title}</p>
                    <p className="text-[11px] text-slate-500">
                      Shelf life: {sku.shelfLifeDays}d
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        sku.supplyModel === "SOR"
                          ? "bg-emerald-50 text-[#059669]"
                          : "bg-teal-50 text-[#047857]"
                      }`}
                    >
                      {sku.supplyModel}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      ₹{sku.mrp.toLocaleString("en-IN")}
                    </p>
                    {data.canViewCogs && canShowCostUi(me?.rbac?.effectiveRole ?? me?.user.role) ? (
                      sku.baseCogs !== null &&
                      sku.baseCogs !== undefined &&
                      Number.isFinite(sku.baseCogs) ? (
                        <p className="ui-font-mono text-[11px] tabular-nums" style={{ color: "var(--ui-text-muted)" }}>
                          COGS: ₹{sku.baseCogs.toLocaleString("en-IN")}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(sku)}
                          className="text-[11px] font-medium underline underline-offset-2"
                          style={{ color: "var(--ui-brand-text)" }}
                        >
                          Add cost →
                        </button>
                      )
                    ) : null}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-mono text-slate-700">{sku.hsnCode}</p>
                    <p className="text-[11px] font-medium text-[#047857]">{sku.gstSlab}% GST</p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {sku.platformMappings.length === 0 ? (
                        <span className="text-slate-400">Unmapped</span>
                      ) : (
                        sku.platformMappings.map((m) => (
                          <span
                            key={`${m.platform}-${m.platformSkuId}`}
                            className="rounded border border-slate-200 bg-[#F7F8FA] px-2 py-0.5 font-mono text-[10px] text-slate-700"
                          >
                            {m.platform}: {m.platformSkuId}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button disabled={!me.rbac?.canExportTally}
                        type="button"
                        onClick={() => openEditModal(sku)}
                        aria-label={`Edit ${sku.internalSku}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-[#059669]/40 hover:text-[#047857]"
                      >
                        <Pencil size={13} />
                      </button>
                      <button disabled={!me.rbac?.canExportTally}
                        type="button"
                        onClick={() => handleDeleteSku(sku.id)}
                        aria-label={`Delete ${sku.internalSku}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Immutable Archive Batches */}
      {data.recentBatches.length > 0 && (
        <div className="card-corp rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B0F14]">
            <Archive size={16} className="text-[#059669]" /> Immutable Raw Archive History (Module 1 Vault)
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {data.recentBatches.map((b) => (
              <div
                key={b.batchId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-4 py-2.5"
              >
                <span className="font-mono font-semibold text-[#0B0F14]">{b.fileName}</span>
                <span className="font-mono text-slate-500">
                  {b.parserVersion} · sha256:{b.sha256.slice(0, 10)}...
                </span>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                  {b.status} ({b.rowCount} rows)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit SKU Modal */}
      {showSkuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveSku}
            className="card-gradient-border max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="font-display text-xl font-bold text-[#0B0F14]">
                {editingSku ? `Edit ${editingSku.internalSku}` : "Add SKU to Master"}
              </h2>
              <button type="button" onClick={() => setShowSkuModal(false)}>
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Internal SKU *</label>
                <input
                  required
                  value={internalSku}
                  onChange={(e) => setInternalSku(e.target.value)}
                  placeholder="NP-BAR-PRO60"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <Select
                  label="Supply model"
                  ariaLabel="Supply model"
                  value={supplyModel}
                  onChange={(v) => setSupplyModel(v as SupplyModel)}
                  options={[
                    { value: "OUTRIGHT", label: "OUTRIGHT", hint: "PO → GRN → Credit days" },
                    { value: "SOR", label: "SOR", hint: "Sale-or-return inventory" },
                  ]}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">Product Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Protein Crunch Bar 60g (Pack of 6)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">MRP (₹) *</label>
                <input
                  required
                  type="number"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              {canShowCostUi(me?.rbac?.effectiveRole ?? me?.user.role) && (
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: "var(--ui-text-muted)" }}>
                    Base COGS (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    value={baseCogs}
                    onChange={(e) => setBaseCogs(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2.5 text-xs outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">HSN Code *</label>
                <input
                  required
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <Select
                  label="GST slab"
                  ariaLabel="GST slab"
                  value={String(gstSlab)}
                  onChange={(v) => setGstSlab(Number(v) as GstSlab)}
                  options={[0, 5, 12, 18, 28].map((s) => ({
                    value: String(s),
                    label: `${s}% GST`,
                  }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Shelf-Life (Days)</label>
                <input
                  type="number"
                  value={shelfLifeDays}
                  onChange={(e) => setShelfLifeDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Blinkit Item ID</label>
                <input
                  value={blinkitId}
                  onChange={(e) => setBlinkitId(e.target.value)}
                  placeholder="BL-104921"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Zepto Item ID</label>
                <input
                  value={zeptoId}
                  onChange={(e) => setZeptoId(e.target.value)}
                  placeholder="ZP-88310"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Instamart Item ID</label>
                <input
                  value={instamartId}
                  onChange={(e) => setInstamartId(e.target.value)}
                  placeholder="IM-99104"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Flipkart Minutes ID</label>
                <input
                  value={minutesId}
                  onChange={(e) => setMinutesId(e.target.value)}
                  placeholder="FM-33108"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">BigBasket ID</label>
                <input
                  value={bbId}
                  onChange={(e) => setBbId(e.target.value)}
                  placeholder="BB-33108"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">EAN-13 Barcode</label>
                <input
                  value={ean13Barcode}
                  onChange={(e) => setEan13Barcode(e.target.value)}
                  placeholder="8901234567890"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">FSSAI License (14-digit)</label>
                <input
                  value={fssaiLicense}
                  onChange={(e) => setFssaiLicense(e.target.value)}
                  placeholder="10018022000123"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>

            {formError && <p className="mt-4 text-xs text-rose-600">{formError}</p>}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowSkuModal(false)}
                className="btn-ghost rounded-xl px-4 py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={savingSku}
                className="btn-primary rounded-xl px-5 py-2.5 text-xs disabled:opacity-60"
              >
                {savingSku ? "Saving..." : editingSku ? "Update SKU" : "Save SKU"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F14]/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleBulkImport}
            className="card-gradient-border max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B0F14]">
                  Bulk Import SKU Master CSV
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Archives raw CSV with SHA-256 checksum &amp; runs async upsert job.
                </p>
              </div>
              <button type="button" onClick={() => setShowImportModal(false)}>
                <X size={18} className="text-slate-400 hover:text-slate-700" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <label className="btn-ghost inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs">
                <FileUp size={14} className="text-[#047857]" /> Choose `.csv` file
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={async (e) => {
                    try {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setCsvFileName(f.name);
                      setCsvText(await f.text());
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    }
                  }}
                />
              </label>
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
              >
                <Download size={13} /> Download Sample CSV Template
              </button>
            </div>

            <textarea
              rows={8}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-[11px] text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
            />

            {formError && <p className="mt-3 text-xs text-rose-600">{formError}</p>}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="btn-ghost rounded-xl px-4 py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={importing}
                className="btn-primary rounded-xl px-5 py-2.5 text-xs disabled:opacity-60"
              >
                {importing ? "Archiving & Importing..." : "Run Bulk SKU Import"}
              </button>
            </div>
          </form>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
