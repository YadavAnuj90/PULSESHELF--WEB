"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CreditCard,
  Download,
  FileSpreadsheet,
  Landmark,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

interface BillingSummaryResponse {
  ok: boolean;
  summary: {
    mrrInr: number;
    arrInr: number;
    byPlan: Record<string, number>;
    paying: number;
    renewals: number;
    arpu: number;
    trials: number;
    conversion: number;
    churn: number;
    revenueChurn: number;
    discounts: number;
    refunds: number;
    pendingRefunds: number;
    reviewCount: number;
    pendingInr: number;
    planCounts: Record<string, number>;
    failedPaymentCount: number;
    refundedCount: number;
    totalInvoices: number;
  };
  subscriptions: Array<{
    orgId: string;
    orgName: string;
    slug: string;
    plan: string;
    monthlyRateInr: number;
    billingStatus?: string;
    graceDays?: number;
    graceDaysLeft?: number;
    graceEndsAt?: string | null;
    extra?: Record<string, number>;
    linked?: boolean;
    trialEndsAt?: string;
    promo?: {
      code: string;
      type: string;
      value: number;
      plan: string;
      cycle: string;
      uses: number;
      expires: string;
    };
    paidUntil: string | null;
    suspended: boolean;
    gstin: string | null;
  }>;
  invoices: Array<{
    id: string;
    organizationId: string;
    organizationName: string;
    invoiceNumber: string;
    creditNoteNumber?: string | null;
    paymentMethod?: string;
    bankReference?: string | null;
    tdsDeductedInr?: number | null;
    plan: string;
    billingCycle: string;
    baseAmountInr: number;
    gstAmountInr: number;
    totalAmountInr: number;
    gstin: string | null;
    status: "PAID" | "PENDING" | "FAILED" | "REFUNDED" | "EXPIRED";
    issuedAt: string;
    paidAt: string | null;
    refundedAt: string | null;
    refundReason: string | null;
    credits?: number;
    pending?: string;
    pendingPaisa?: number;
    review?: string;
    verified?: boolean;
  }>;
}

function formatInr(n: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n)}`;
}

function safeFileToken(raw: string): string {
  return raw.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "invoice";
}

export default function PlatformBillingPage() {
  const [data, setData] = useState<BillingSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [dunningBusy, setDunningBusy] = useState(false);

  // GSTR-1 export state
  const [gstrMonth, setGstrMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [gstrIncludeTest, setGstrIncludeTest] = useState(false);
  const [gstrExporting, setGstrExporting] = useState(false);

  // Offline NEFT / Wire invoice modal state
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineOrgId, setOfflineOrgId] = useState("");
  const [offlinePlan, setOfflinePlan] = useState<"growth" | "scale" | "partner">("scale");
  const [offlineCycle, setOfflineCycle] = useState<"monthly" | "annual">("annual");
  const [offlineUtr, setOfflineUtr] = useState("");
  const [offlineTds, setOfflineTds] = useState("");
  const [offlineNotes, setOfflineNotes] = useState("");
  const [offlineReauthOpen, setOfflineReauthOpen] = useState(false);

  // Refund flow state
  const [refundConfigTarget, setRefundConfigTarget] = useState<
    BillingSummaryResponse["invoices"][number] | null
  >(null);
  const [refundAmountInr, setRefundAmountInr] = useState("");
  const [refundRequestId, setRefundRequestId] = useState("");
  const [refundReauthOpen, setRefundReauthOpen] = useState(false);

  // Contract / Grace / Promo modal state
  const [contractTarget, setContractTarget] = useState<
    BillingSummaryResponse["subscriptions"][number] | null
  >(null);
  const [graceDaysInput, setGraceDaysInput] = useState("3");
  const [trialDaysInput, setTrialDaysInput] = useState("");
  const [extraSkusInput, setExtraSkusInput] = useState("");
  const [extraSeatsInput, setExtraSeatsInput] = useState("");
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoTypeInput, setPromoTypeInput] = useState<"percent" | "fixed" | "contract">("percent");
  const [promoValueInput, setPromoValueInput] = useState("");
  const [promoPlanInput, setPromoPlanInput] = useState<"growth" | "scale" | "partner">("scale");
  const [promoCycleInput, setPromoCycleInput] = useState<"monthly" | "annual">("monthly");
  const [promoUsesInput, setPromoUsesInput] = useState("1");
  const [promoExpiresInput, setPromoExpiresInput] = useState(
    new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  );
  const [clearPromo, setClearPromo] = useState(false);
  const [contractReauthOpen, setContractReauthOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApiFetch<BillingSummaryResponse>("/api/platform/billing");
      setData(res);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load billing summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRunDunning = async () => {
    setDunningBusy(true);
    setError(null);
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        evaluated: number;
        sentCount: number;
        skippedDuplicateCount: number;
      }>("/api/platform/billing/dunning/run", {
        method: "POST",
      });
      setFeedback(
        `Dunning sweep evaluated ${res.evaluated} orgs: sent ${res.sentCount} reminders (${res.skippedDuplicateCount} duplicates skipped today).`,
      );
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Dunning sweep failed.");
    } finally {
      setDunningBusy(false);
    }
  };

  const downloadInvoicePdf = async (inv: BillingSummaryResponse["invoices"][number]) => {
    setError(null);
    try {
      const res = await fetch(
        `/api/platform/billing/invoices/${encodeURIComponent(inv.id)}/pdf`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      if (!res.ok) {
        setError(`Invoice PDF unavailable (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_GST_Invoice_${safeFileToken(inv.invoiceNumber)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download invoice PDF.");
    }
  };

  const downloadCreditNotePdf = async (inv: BillingSummaryResponse["invoices"][number]) => {
    setError(null);
    try {
      const res = await fetch(
        `/api/platform/billing/invoices/${encodeURIComponent(inv.id)}/credit-note/pdf`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );
      if (!res.ok) {
        setError(`Credit Note PDF unavailable (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_GST_Credit_Note_${safeFileToken(inv.creditNoteNumber || `CN-${inv.invoiceNumber}`)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download Credit Note PDF.");
    }
  };

  const handleExportGstr1 = async () => {
    setGstrExporting(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (gstrMonth) params.set("month", gstrMonth);
      if (gstrIncludeTest) params.set("includeTest", "true");
      const res = await fetch(`/api/platform/billing/gstr1/export?${params.toString()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setError(`GSTR-1 export failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_GSTR1_Sales_Register_${gstrMonth || "ALL"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback(`Exported GSTR-1 sales register (${gstrMonth || "ALL"}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "GSTR-1 export failed.");
    } finally {
      setGstrExporting(false);
    }
  };

  const handleOfflineInvoiceVerified = async ({ reauthToken, reason }: ReauthResult) => {
    const cleanUtr = offlineUtr.trim().toUpperCase();
    if (!offlineOrgId) throw new Error("Select a root billing workspace.");
    if (cleanUtr.length < 6) throw new Error("Enter a valid bank UTR (min 6 chars).");
    const tdsNum = offlineTds.trim() ? Number(offlineTds) : undefined;
    if (tdsNum !== undefined && (!Number.isFinite(tdsNum) || tdsNum < 0)) {
      throw new Error("Enter a valid non-negative TDS amount.");
    }
    const res = await adminApiFetch<{ ok: boolean; invoice: { invoiceNumber: string } }>(
      "/api/platform/billing/offline-invoice",
      {
        method: "POST",
        reauthToken,
        body: {
          organizationId: offlineOrgId,
          plan: offlinePlan,
          billingCycle: offlineCycle,
          utrNumber: cleanUtr,
          ...(tdsNum !== undefined ? { tdsDeductedInr: tdsNum } : {}),
          ...(offlineNotes.trim() ? { notes: offlineNotes.trim() } : {}),
          reason,
        },
      },
    );
    setFeedback(`Recorded NEFT invoice ${res.invoice.invoiceNumber} (UTR ${cleanUtr}) and activated ${offlinePlan.toUpperCase()}.`);
    setOfflineReauthOpen(false);
    setOfflineOpen(false);
    setOfflineUtr("");
    setOfflineTds("");
    setOfflineNotes("");
    await load();
  };

  const openRefundFlow = (inv: BillingSummaryResponse["invoices"][number]) => {
    const remaining = Math.max(0, Math.round((inv.totalAmountInr - (inv.credits ?? 0)) * 100) / 100);
    setRefundConfigTarget(inv);
    setRefundAmountInr(String(inv.pendingPaisa ? inv.pendingPaisa / 100 : remaining));
    setRefundRequestId(inv.pending || crypto.randomUUID());
  };

  const handleRefundVerified = async ({ reauthToken, reason }: ReauthResult) => {
    if (!refundConfigTarget) return;
    const parsedInr = Number(refundAmountInr);
    const remainingInr = Math.max(0, refundConfigTarget.totalAmountInr - (refundConfigTarget.credits ?? 0));
    const amountPaisa = Math.round(parsedInr * 100);
    if (!refundRequestId || !/^\d+(?:\.\d{1,2})?$/.test(refundAmountInr) ||
        amountPaisa < 1 || amountPaisa > Math.round(remainingInr * 100)) {
      throw new Error("Enter a valid amount within the remaining balance.");
    }

    const result = await adminApiFetch<{invoice:{refunds:{key:string;status:string}[]}}>(
      `/api/platform/billing/invoices/${encodeURIComponent(refundConfigTarget.id)}/refund`,
      {
        method: "POST",
        reauthToken,
        body: {
          reason,
          ...(amountPaisa ? { amountPaisa } : {}),
          ...(refundRequestId ? { requestId: refundRequestId } : {}),
        },
      },
    );
    const status = result.invoice.refunds.find(r => r.key === refundRequestId)?.status;
    setFeedback(`Refund ${status || "awaiting confirmation"} for ${refundConfigTarget.invoiceNumber} (${formatInr(parsedInr)}).`);
    setRefundReauthOpen(false);
    setRefundConfigTarget(null);
    await load();
  };

  const openContractModal = (sub: BillingSummaryResponse["subscriptions"][number]) => {
    setContractTarget(sub);
    setGraceDaysInput(String(sub.graceDays ?? 3));
    setTrialDaysInput("");
    setExtraSkusInput(sub.extra?.skus !== undefined ? String(sub.extra.skus) : "");
    setExtraSeatsInput(sub.extra?.seats !== undefined ? String(sub.extra.seats) : "");
    setPromoCodeInput(sub.promo?.code ?? "");
    setPromoTypeInput(
      (sub.promo?.type as "percent" | "fixed" | "contract" | undefined) ?? "percent",
    );
    setPromoValueInput(sub.promo?.value !== undefined ? String(sub.promo.value) : "");
    setPromoPlanInput(
      (sub.promo?.plan as "growth" | "scale" | "partner" | undefined) ?? "scale",
    );
    setPromoCycleInput((sub.promo?.cycle as "monthly" | "annual" | undefined) ?? "monthly");
    setPromoUsesInput(sub.promo?.uses !== undefined ? String(sub.promo.uses) : "1");
    setPromoExpiresInput(
      sub.promo?.expires ??
        new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    );
    setClearPromo(false);
  };

  const handleContractVerified = async ({ reauthToken, reason }: ReauthResult) => {
    if (!contractTarget) return;
    const payload: Record<string, unknown> = { reason };

    if (graceDaysInput.trim() !== "") {
      payload.graceDays = Number(graceDaysInput);
    }
    if (trialDaysInput.trim() !== "") {
      payload.trialDays = Number(trialDaysInput);
    }

    const extra: Record<string, number> = {};
    if (extraSkusInput.trim() !== "") extra.skus = Number(extraSkusInput);
    if (extraSeatsInput.trim() !== "") extra.seats = Number(extraSeatsInput);
    if (Object.keys(extra).length > 0) {
      payload.extra = extra;
    }

    if (clearPromo) {
      payload.promo = null;
    } else if (promoCodeInput.trim() && promoValueInput.trim()) {
      payload.promo = {
        code: promoCodeInput.trim().toUpperCase(),
        type: promoTypeInput,
        value: Number(promoValueInput),
        plan: promoPlanInput,
        cycle: promoCycleInput,
        uses: Number(promoUsesInput) || 1,
        expires: promoExpiresInput,
      };
    }

    await adminApiFetch(
      `/api/platform/billing/accounts/${encodeURIComponent(contractTarget.orgId)}/contract`,
      {
        method: "POST",
        reauthToken,
        body: payload,
      },
    );

    setFeedback(`Updated billing contract, grace window & limits for ${contractTarget.orgName}.`);
    setContractReauthOpen(false);
    setContractTarget(null);
    await load();
  };

  return (
    <AdminShell
      requiredPath="/admin/billing"
      title="SaaS Billing, Grace Windows & GST Ledger"
      subtitle="Verified MRR/ARR, logo & revenue churn, grace extensions, promo contracts, dunning sweeps & partial/full GST refunds."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const firstRoot = data?.subscriptions.find((s) => !s.linked);
              if (!offlineOrgId && firstRoot) setOfflineOrgId(firstRoot.orgId);
              setOfflineOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <Landmark className="h-3.5 w-3.5" />
            Record NEFT Invoice
          </button>
          <button
            type="button"
            disabled={dunningBusy}
            onClick={() => void handleRunDunning()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
          >
            <BellRing className="h-3.5 w-3.5" />
            {dunningBusy ? "Sending..." : "Run Dunning Reminders"}
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {feedback}
        </div>
      )}

      {loading || !data ? (
        <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-[#0D141C]" />
      ) : (
        <div className="space-y-6">
          {/* Executive KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Verified Live MRR / ARR</p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                {formatInr(data.summary.mrrInr)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                ARR {formatInr(data.summary.arrInr)} · ARPU {formatInr(data.summary.arpu)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Paying Orgs &amp; Pilot Trials</p>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {data.summary.paying} / {data.summary.trials}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {data.summary.conversion}% conversion · {data.summary.renewals} renewing in 30d
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">30d Logo &amp; Revenue Churn</p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                {data.summary.churn}% / {data.summary.revenueChurn}%
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                Discounts {formatInr(data.summary.discounts)} · Refunds {formatInr(data.summary.refunds)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Risk &amp; Checkout Queue</p>
              <p className="mt-2 font-mono text-2xl font-bold text-rose-300 tabular-nums">
                {data.summary.failedPaymentCount} failed · {data.summary.reviewCount} review
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {data.summary.pendingRefunds} pending refunds · Open checkout {formatInr(data.summary.pendingInr)}
              </p>
            </div>
          </div>

          {/* Customer Subscriptions & Grace Governance */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C]">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <h2 className="text-sm font-semibold text-white">
                Workspace Subscriptions, Grace Windows &amp; Contracts ({data.subscriptions.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Workspace</th>
                    <th className="px-4 py-3">Plan / Rate</th>
                    <th className="px-4 py-3">Lifecycle Status</th>
                    <th className="px-4 py-3">Grace Window</th>
                    <th className="px-4 py-3">Term Ends</th>
                    <th className="px-4 py-3">Promo / Add-ons</th>
                    <th className="px-4 py-3 text-right">Contract</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.subscriptions.map((sub) => (
                    <tr key={sub.orgId} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{sub.orgName}</div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {sub.orgId} {sub.linked ? "· child-linked" : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] uppercase text-slate-200">
                        {sub.plan} · {formatInr(sub.monthlyRateInr)}/mo
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            sub.billingStatus === "active"
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                              : sub.billingStatus === "grace" ||
                                  sub.billingStatus === "past_due" ||
                                  sub.billingStatus === "trial"
                                ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                                : "border-rose-500/40 bg-rose-500/15 text-rose-200"
                          }`}
                        >
                          {sub.billingStatus ?? (sub.suspended ? "suspended" : "trial")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-300 tabular-nums">
                        {sub.graceDays ?? 3}d{" "}
                        {(sub.graceDaysLeft ?? 0) > 0 && (
                          <span className="text-amber-300">({sub.graceDaysLeft}d left)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-400 tabular-nums">
                        {(sub.paidUntil ?? sub.trialEndsAt ?? "").slice(0, 10) || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-300">
                        {sub.promo ? (
                          <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
                            {sub.promo.code} ({sub.promo.type} {sub.promo.value})
                          </span>
                        ) : (
                          "—"
                        )}
                        {sub.extra?.skus ? ` · +${sub.extra.skus} SKUs` : ""}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!sub.linked && (
                          <button
                            type="button"
                            onClick={() => openContractModal(sub)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Contract
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* GST Invoices Table */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">
                  Subscription GST Invoices ({data.invoices.length})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="month"
                  value={gstrMonth}
                  onChange={(e) => setGstrMonth(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#080D13] px-2.5 py-1 font-mono text-[11px] text-slate-200"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={gstrIncludeTest}
                    onChange={(e) => setGstrIncludeTest(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  Include Test
                </label>
                <button
                  type="button"
                  disabled={gstrExporting}
                  onClick={() => void handleExportGstr1()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  {gstrExporting ? "Exporting..." : "Export GSTR-1 CSV"}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Plan / Cycle</th>
                    <th className="px-4 py-3">Base</th>
                    <th className="px-4 py-3">GST (18%)</th>
                    <th className="px-4 py-3">Total / Credited</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.invoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                        No SaaS subscription invoices recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <div className="font-mono font-medium text-white">
                            {inv.invoiceNumber}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {new Date(inv.issuedAt).toLocaleDateString("en-IN")} ·{" "}
                            {inv.paymentMethod === "NEFT"
                              ? `NEFT${inv.bankReference ? ` · ${inv.bankReference}` : ""}`
                              : inv.verified
                                ? "LIVE CAPTURE"
                                : "SANDBOX"}
                          </div>
                          {inv.creditNoteNumber && (
                            <div className="font-mono text-[10px] text-amber-300">
                              CN: {inv.creditNoteNumber}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-200">{inv.organizationName}</td>
                        <td className="px-4 py-3 font-mono text-[11px] uppercase text-slate-300">
                          {inv.plan} · {inv.billingCycle}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                          {formatInr(inv.baseAmountInr)}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400 tabular-nums">
                          {formatInr(inv.gstAmountInr)}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-white tabular-nums">
                          {formatInr(inv.totalAmountInr)}
                          {(inv.credits ?? 0) > 0 && (
                            <div className="text-[10px] font-normal text-amber-300">
                              Credited: {formatInr(inv.credits ?? 0)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px]">
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex w-fit rounded-md border px-2 py-0.5 ${
                                inv.status === "PAID"
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                  : inv.status === "REFUNDED"
                                    ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                                    : inv.status === "FAILED"
                                      ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                                      : "border-slate-700 bg-slate-900 text-slate-300"
                              }`}
                            >
                              {inv.status}
                            </span>
                            {inv.review && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                                <AlertTriangle className="h-3 w-3" />
                                {inv.review}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {(inv.status === "PAID" || inv.status === "REFUNDED") && (
                              <button
                                type="button"
                                onClick={() => void downloadInvoicePdf(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                              >
                                <Download className="h-3 w-3" />
                                GST PDF
                              </button>
                            )}
                            {(inv.status === "REFUNDED" || (inv.credits ?? 0) > 0) && (
                              <button
                                type="button"
                                onClick={() => void downloadCreditNotePdf(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                              >
                                <Download className="h-3 w-3" />
                                CN PDF
                              </button>
                            )}
                            {inv.status === "PAID" && (
                              <button
                                type="button"
                                onClick={() => openRefundFlow(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                              >
                                <RotateCcw className="h-3 w-3" />
                                {inv.pending ? "Reconcile Refund" : "Refund"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Refund Amount Config Modal */}
      {refundConfigTarget && !refundReauthOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-white">
                Configure Refund · {refundConfigTarget.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setRefundConfigTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p className="text-slate-400">
                Original Total: {formatInr(refundConfigTarget.totalAmountInr)} · Already
                Credited: {formatInr(refundConfigTarget.credits ?? 0)}
              </p>
              <div>
                <label className="mb-1 block text-slate-300">
                  Refund Amount (INR, partial or full)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  readOnly={!!refundConfigTarget.pending}
                  value={refundAmountInr}
                  onChange={(e) => setRefundAmountInr(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Idempotency Request UUID</label>
                <input
                  type="text"
                  readOnly
                  value={refundRequestId}
                  className="w-full rounded-xl border border-slate-800 bg-[#080D13] px-3 py-2 font-mono text-[11px] text-slate-400"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundConfigTarget(null)}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!/^\d+(?:\.\d{1,2})?$/.test(refundAmountInr) || Number(refundAmountInr) <= 0 ||
                    Math.round(Number(refundAmountInr)*100) > Math.round((refundConfigTarget.totalAmountInr - (refundConfigTarget.credits ?? 0))*100)}
                  onClick={() => setRefundReauthOpen(true)}
                  className="rounded-xl bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-500"
                >
                  Continue to Step-Up Auth →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contract / Grace / Promo Config Modal */}
      {contractTarget && !contractReauthOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D141C] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Billing Contract &amp; Grace · {contractTarget.orgName}
                </h3>
                <p className="font-mono text-[10px] text-slate-400">{contractTarget.orgId}</p>
              </div>
              <button
                type="button"
                onClick={() => setContractTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-slate-300">Grace Period (0–30 days)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={graceDaysInput}
                    onChange={(e) => setGraceDaysInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">
                    Extend Unpaid Trial (days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    disabled={Boolean(contractTarget.paidUntil)}
                    placeholder={contractTarget.paidUntil ? "Paid account" : "e.g. 14"}
                    value={trialDaysInput}
                    onChange={(e) => setTrialDaysInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-slate-300">Extra SKU Quota Add-On</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={extraSkusInput}
                    onChange={(e) => setExtraSkusInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">Extra Seat Quota Add-On</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={extraSeatsInput}
                    onChange={(e) => setExtraSeatsInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080D13] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">Promo / Contract Offer</span>
                  <label className="flex items-center gap-1.5 text-[11px] text-rose-300">
                    <input
                      type="checkbox"
                      checked={clearPromo}
                      onChange={(e) => setClearPromo(e.target.checked)}
                    />
                    Clear active promo
                  </label>
                </div>
                {!clearPromo && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      placeholder="CODE (e.g. QCOMM20)"
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-white"
                    />
                    <select
                      value={promoTypeInput}
                      onChange={(e) =>
                        setPromoTypeInput(e.target.value as "percent" | "fixed" | "contract")
                      }
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 text-white"
                    >
                      <option value="percent">Percent Discount (%)</option>
                      <option value="fixed">Fixed Discount (INR)</option>
                      <option value="contract">Fixed Contract Rate (INR)</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Value (% or INR)"
                      value={promoValueInput}
                      onChange={(e) => setPromoValueInput(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-white"
                    />
                    <select
                      value={promoPlanInput}
                      onChange={(e) =>
                        setPromoPlanInput(e.target.value as "growth" | "scale" | "partner")
                      }
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 text-white"
                    >
                      <option value="growth">Growth</option>
                      <option value="scale">Scale</option>
                      <option value="partner">Partner</option>
                    </select>
                    <select
                      value={promoCycleInput}
                      onChange={(e) =>
                        setPromoCycleInput(e.target.value as "monthly" | "annual")
                      }
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 text-white"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                    </select>
                    <input
                      type="date"
                      value={promoExpiresInput}
                      onChange={(e) => setPromoExpiresInput(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      max={60}
                      placeholder="Uses (1-60)"
                      value={promoUsesInput}
                      onChange={(e) => setPromoUsesInput(e.target.value)}
                      className="col-span-2 rounded-lg border border-slate-700 bg-[#0D141C] px-2.5 py-1.5 font-mono text-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContractTarget(null)}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setContractReauthOpen(true)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  Verify &amp; Apply Contract →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReauthModal
        open={refundReauthOpen}
        minReasonLength={8}
        title="Confirm Subscription Refund"
        description={`Issue ${formatInr(Number(refundAmountInr) || 0)} refund on invoice ${refundConfigTarget?.invoiceNumber ?? ""} (Request ID ${refundRequestId.slice(0, 8)}).`}
        confirmLabel="Verify & Process Refund"
        onCancel={() => {
          setRefundReauthOpen(false);
          setRefundConfigTarget(null);
        }}
        onVerified={handleRefundVerified}
      />

      {/* Offline NEFT / Wire Invoice Modal */}
      {offlineOpen && !offlineReauthOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D141C] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-white">
                Record Offline NEFT / Wire Settlement
              </h3>
              <button
                type="button"
                onClick={() => setOfflineOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-slate-300">Root Billing Organization</label>
                <select
                  value={offlineOrgId}
                  onChange={(e) => setOfflineOrgId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-white"
                >
                  <option value="">Select organization...</option>
                  {data?.subscriptions
                    .filter((s) => !s.linked)
                    .map((s) => (
                      <option key={s.orgId} value={s.orgId}>
                        {s.orgName} ({s.orgId})
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-slate-300">Plan</label>
                  <select
                    value={offlinePlan}
                    onChange={(e) => setOfflinePlan(e.target.value as "growth" | "scale" | "partner")}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-white"
                  >
                    <option value="growth">Growth</option>
                    <option value="scale">Scale</option>
                    <option value="partner">Partner</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-slate-300">Cycle</label>
                  <select
                    value={offlineCycle}
                    onChange={(e) => setOfflineCycle(e.target.value as "monthly" | "annual")}
                    className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Bank UTR Reference (unique)</label>
                <input
                  type="text"
                  value={offlineUtr}
                  onChange={(e) => setOfflineUtr(e.target.value.toUpperCase())}
                  placeholder="HDFCN261219123456"
                  className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">TDS Deducted u/s 194J (optional, INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={offlineTds}
                  onChange={(e) => setOfflineTds(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Notes (optional)</label>
                <input
                  type="text"
                  value={offlineNotes}
                  onChange={(e) => setOfflineNotes(e.target.value)}
                  placeholder="Annual PO reference"
                  className="w-full rounded-xl border border-slate-700 bg-[#080D13] px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOfflineOpen(false)}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!offlineOrgId || offlineUtr.trim().length < 6}
                  onClick={() => setOfflineReauthOpen(true)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  Verify &amp; Issue GST Invoice →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReauthModal
        open={offlineReauthOpen}
        minReasonLength={8}
        title="Confirm Offline NEFT / Wire Invoice"
        description={`Issue sequential GST Tax Invoice for UTR ${offlineUtr.trim().toUpperCase()} and activate ${offlinePlan.toUpperCase()} (${offlineCycle}).`}
        confirmLabel="Verify & Issue Invoice"
        onCancel={() => {
          setOfflineReauthOpen(false);
        }}
        onVerified={handleOfflineInvoiceVerified}
      />

      <ReauthModal
        open={contractReauthOpen}
        minReasonLength={8}
        title="Confirm Contract & Grace Governance"
        description={`Apply grace period, quota add-ons, or promotional pricing for ${contractTarget?.orgName ?? ""}.`}
        confirmLabel="Verify & Save Contract"
        onCancel={() => {
          setContractReauthOpen(false);
          setContractTarget(null);
        }}
        onVerified={handleContractVerified}
      />
    </AdminShell>
  );
}
