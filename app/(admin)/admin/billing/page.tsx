"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CreditCard, RotateCcw } from "lucide-react";
import AdminShell from "../../../../components/admin/AdminShell";
import ReauthModal, { type ReauthResult } from "../../../../components/admin/ReauthModal";
import { adminApiFetch, AdminApiError } from "../../../../lib/admin-api";

interface BillingSummaryResponse {
  ok: boolean;
  summary: {
    mrrInr: number;
    arrInr: number;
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
    paidUntil: string | null;
    suspended: boolean;
    gstin: string | null;
  }>;
  invoices: Array<{
    id: string;
    organizationId: string;
    organizationName: string;
    invoiceNumber: string;
    plan: string;
    billingCycle: string;
    baseAmountInr: number;
    gstAmountInr: number;
    totalAmountInr: number;
    gstin: string | null;
    status: "PAID" | "PENDING" | "FAILED" | "REFUNDED";
    issuedAt: string;
    paidAt: string | null;
    refundedAt: string | null;
    refundReason: string | null;
  }>;
}

function formatInr(n: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n)}`;
}

export default function PlatformBillingPage() {
  const [data, setData] = useState<BillingSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<
    BillingSummaryResponse["invoices"][number] | null
  >(null);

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

  const handleRefund = async ({ reauthToken, reason }: ReauthResult) => {
    if (!refundTarget) return;
    await adminApiFetch(
      `/api/platform/billing/invoices/${encodeURIComponent(refundTarget.id)}/refund`,
      {
        method: "POST",
        reauthToken,
        body: { reason },
      },
    );
    setFeedback(`Marked GST invoice ${refundTarget.invoiceNumber} as REFUNDED.`);
    setRefundTarget(null);
    await load();
  };

  return (
    <AdminShell
      requiredPath="/admin/billing"
      title="SaaS Billing & GST Ledger"
      subtitle="Aggregate recurring revenue, subscription plans, and GST tax invoice refunds."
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Active SaaS MRR</p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                {formatInr(data.summary.mrrInr)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Annualized ARR</p>
              <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {formatInr(data.summary.arrInr)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Failed Invoices</p>
              <p className="mt-2 font-mono text-2xl font-bold text-rose-300 tabular-nums">
                {data.summary.failedPaymentCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0D141C] p-5">
              <p className="text-xs text-slate-400">Refunded Invoices</p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                {data.summary.refundedCount}
              </p>
            </div>
          </div>

          {/* GST Invoices Table */}
          <section className="rounded-2xl border border-slate-800 bg-[#0D141C]">
            <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
              <CreditCard className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">
                Subscription GST Invoices ({data.invoices.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0A1017] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Plan / Cycle</th>
                    <th className="px-4 py-3">Base</th>
                    <th className="px-4 py-3">GST (18%)</th>
                    <th className="px-4 py-3">Total</th>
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
                            {new Date(inv.issuedAt).toLocaleDateString("en-IN")}
                          </div>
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
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px]">
                          <span
                            className={`rounded-md border px-2 py-0.5 ${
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
                        </td>
                        <td className="px-4 py-3 text-right">
                          {inv.status === "PAID" && (
                            <button
                              type="button"
                              onClick={() => setRefundTarget(inv)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Refund
                            </button>
                          )}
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

      <ReauthModal
        open={refundTarget !== null}
        title="Confirm Subscription Refund"
        description={`Mark invoice ${refundTarget?.invoiceNumber ?? ""} (${refundTarget ? formatInr(refundTarget.totalAmountInr) : ""}) as REFUNDED.`}
        confirmLabel="Verify & Issue Refund"
        onCancel={() => setRefundTarget(null)}
        onVerified={handleRefund}
      />
    </AdminShell>
  );
}
