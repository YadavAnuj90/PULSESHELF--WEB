"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Database,
  Download,
  History,
  MessageSquareText,
  Percent,
  Plug,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  useWorkspace,
  WorkspaceActionError,
  WorkspacePageFrame,
  WorkspaceSectionLoader,
  WorkspaceLoadError,
} from "@/components/WorkspaceProvider";
import {
  ApiClientError,
  apiFetch,
  cachedApiFetch,
  getCachedApi,
  getStoredToken,
  saveToken,
} from "@/lib/api";
import { useTabSync } from "@/lib/use-tab-sync";

const SETTINGS_TABS = ["team", "ratecards", "connectors", "alerts", "billing", "audit"] as const;

interface TeamMember {
  userId: string;
  name: string;
  email: string;
  role: "founder" | "ca" | "ops" | "agency_buyer";
}

interface TeamInvite {
  id: string;
  email: string;
  role: string;
  token: string;
}

interface BriefLog {
  id: string;
  channel: string;
  recipient: string;
  status: string;
  sentAt: string;
}

interface InvoiceRecord {
  id: string;
  plan: string;
  billingCycle: string;
  baseAmountInr: number;
  gstAmountInr: number;
  totalAmountInr: number;
  gstin?: string;
  invoiceNumber: string;
  status: string;
  issuedAt: string;
}

interface AuditLogRecord {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

interface InboundStatusResponse {
  ok: true;
  ingestEmail: string;
  hmacVerificationEnabled: boolean;
  endpoints: {
    generic: string;
    postmark: string;
    sendgrid: string;
  };
  recentEvents: AuditLogRecord[];
}

interface ErpConnectionRecord {
  id: string;
  provider:
    | "ZOHO_BOOKS"
    | "TALLY_PRIME"
    | "BUSY"
    | "ERP_NEXT_JOURNAL"
    | "SAP_JOURNAL"
    | "UNICOMMERCE"
    | "SHOPIFY";
  label: string;
  endpointUrl?: string;
  externalOrgId?: string;
  maskedSecret: string;
  status: string;
  lastSyncedAt?: string;
}

interface ErpSyncLogRecord {
  id: string;
  provider: string;
  syncType: string;
  recordsAffected: number;
  status: string;
  externalRef?: string;
  createdAt: string;
}

interface RateCardRecord {
  id: string;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  categoryOrSku: string;
  commissionPct: number;
  handlingFeePerUnitInr: number;
  creditDays: number;
  fillRateSlaPct: number;
  dispatchSlaHours: number;
  disputeWindowDays: number;
  damageExpiryCapPct: number;
  minShelfLifePct?: number;
  brandStateGstin?: string;
  platformStateGstin?: string;
  taxRule?: {
    supplyType: string;
  };
}

export default function SettingsPage() {
  const { me, workspaceEpoch, reloadMe } = useWorkspace();
  const [actionError, setActionError] = useState("");
  const role = me?.rbac?.effectiveRole;
  const finance = Boolean(me?.rbac?.canExportTally);
  const canConnect = finance || role === "ops";
  const [tab, setTab] = useState<
    "team" | "ratecards" | "connectors" | "alerts" | "billing" | "audit"
  >("team");
  useTabSync("/settings", SETTINGS_TABS, setTab);
  const [erpConnections, setErpConnections] = useState<ErpConnectionRecord[]>([]);
  const [erpSyncLogs, setErpSyncLogs] = useState<ErpSyncLogRecord[]>([]);
  const [erpProvider, setErpProvider] = useState<
    | "ZOHO_BOOKS"
    | "TALLY_PRIME"
    | "BUSY"
    | "ERP_NEXT_JOURNAL"
    | "SAP_JOURNAL"
    | "UNICOMMERCE"
    | "SHOPIFY"
  >("ZOHO_BOOKS");
  const [erpLabel, setErpLabel] = useState("Primary Zoho Books IN");
  const [erpEndpoint, setErpEndpoint] = useState("https://www.zohoapis.in/books/v3/journals");
  const [erpOrgId, setErpOrgId] = useState("");
  const [erpRefresh, setErpRefresh] = useState("");
  const [erpSecret, setErpSecret] = useState("");
  const [savingErp, setSavingErp] = useState(false);
  const [syncingErpId, setSyncingErpId] = useState<string | null>(null);
  const [testingErpId, setTestingErpId] = useState<string | null>(null);
  const [connectorHealth, setConnectorHealth] = useState<{
    summary: {
      totalServices: number;
      liveCount: number;
      sandboxCount: number;
      disconnectedCount: number;
    };
    services: Array<{
      key: string;
      label: string;
      status: "LIVE" | "SANDBOX" | "DISCONNECTED";
      hmacSecured: boolean;
      detail: string;
    }>;
    checkedAt: string;
  } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState<boolean>(() => !getCachedApi("/api/team"));
  const [banner, setBanner] = useState("");
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(
    () =>
      getCachedApi<{ ok: true; logs: AuditLogRecord[] }>("/api/audit-logs?limit=50")?.logs ?? [],
  );
  const [auditSearch, setAuditSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("ALL");
  const [auditActionSummary, setAuditActionSummary] = useState<
    Array<{ action: string; count: number }>
  >([]);
  const [inboundStatus, setInboundStatus] = useState<InboundStatusResponse | null>(null);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [rateCards, setRateCards] = useState<RateCardRecord[]>(
    () =>
      getCachedApi<{ ok: true; rateCards: RateCardRecord[] }>("/api/rate-cards")?.rateCards ?? [],
  );
  const [rcPlatform, setRcPlatform] = useState<
    "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket"
  >("Blinkit");
  const [rcCategory, setRcCategory] = useState("DEFAULT");
  const [rcCommission, setRcCommission] = useState("19");
  const [rcCreditDays, setRcCreditDays] = useState("15");
  const [rcDisputeDays, setRcDisputeDays] = useState("15");
  const [rcMinShelfPct, setRcMinShelfPct] = useState("70");
  const [rcBrandGstin, setRcBrandGstin] = useState("");
  const [rcPlatformGstin, setRcPlatformGstin] = useState("");
  const [ledgerClaims, setLedgerClaims] = useState("Q-Comm Claims Receivable (Suspense)");
  const [ledgerTcs, setLedgerTcs] = useState("Section 52 GST TCS Receivable (GSTR-8)");
  const [ledgerTds, setLedgerTds] = useState("Section 194-O Income Tax TDS Receivable (26AS)");
  const [ledgerBank, setLedgerBank] = useState("Q-Comm Settlement Bank Clearing");
  const [tolMinInr, setTolMinInr] = useState("150");
  const [tolPct, setTolPct] = useState("0.5");
  const [tolAutoWriteOff, setTolAutoWriteOff] = useState(true);
  const [sandboxBusy, setSandboxBusy] = useState(false);

  // Team & RBAC state
  const [cogsHidden, setCogsHidden] = useState(true);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ca" | "ops" | "agency_buyer" | "founder">("ca");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Brief state
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [mondayBriefEnabled, setMondayBriefEnabled] = useState(true);
  const [briefPreview, setBriefPreview] = useState("");
  const [briefLogs, setBriefLogs] = useState<BriefLog[]>([]);
  const [sendingTest, setSendingTest] = useState(false);

  // Billing state
  const [currentPlan, setCurrentPlan] = useState("pilot");
  const [gstin, setGstin] = useState("");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [quotas, setQuotas] = useState<{
    maxBrands: number;
    usedBrands: number;
    maxSkus: number;
    usedSkus: number;
  } | null>(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [whatsappCloudConfigured, setWhatsappCloudConfigured] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [purgeSlug, setPurgeSlug] = useState("");
  const [purging, setPurging] = useState(false);

  useEffect(() => {
    if (!me?.activeOrganization) return;
    setCogsHidden(me.activeOrganization.cogsHiddenForAgency ?? true);
    if (me.activeOrganization.tallyLedgers) {
      setLedgerClaims(
        me.activeOrganization.tallyLedgers.claimsSuspenseLedger ||
          "Q-Comm Claims Receivable (Suspense)",
      );
      setLedgerTcs(
        me.activeOrganization.tallyLedgers.sec52TcsLedger ||
          "Section 52 GST TCS Receivable (GSTR-8)",
      );
      setLedgerTds(
        me.activeOrganization.tallyLedgers.tds194OLedger ||
          "Section 194-O Income Tax TDS Receivable (26AS)",
      );
      setLedgerBank(
        me.activeOrganization.tallyLedgers.bankClearingLedger || "Q-Comm Settlement Bank Clearing",
      );
    }
    if (me.activeOrganization.toleranceRules) {
      setTolMinInr(String(me.activeOrganization.toleranceRules.minClaimInr));
      setTolPct(String(me.activeOrganization.toleranceRules.roundingTolerancePct));
      setTolAutoWriteOff(me.activeOrganization.toleranceRules.autoWriteOffWithinTolerance);
    }
  }, [me]);

  const loadAll = useCallback(async () => {
    setLoadFailed(false);
    setLoading(true);
    try {
      const [teamRes, briefRes, billRes, auditRes, inboundRes, rcRes, connRes, healthRes] =
        await Promise.all([
          cachedApiFetch<{ ok: true; members: TeamMember[]; invites: TeamInvite[] }>("/api/team"),
          cachedApiFetch<{
            ok: true;
            whatsappNumber: string;
            mondayBriefEnabled: boolean;
            whatsappCloudConfigured?: boolean;
            previewText: string;
            logs: BriefLog[];
          }>("/api/notifications/brief-preview"),
          finance ? cachedApiFetch<{
            ok: true;
            currentPlan: string;
            gstin: string;
            quotas?: { maxBrands: number; usedBrands: number; maxSkus: number; usedSkus: number };
            razorpayConfigured?: boolean;
            invoices: InvoiceRecord[];
          }>("/api/billing") : null,
          finance ? cachedApiFetch<{
            ok: true;
            logs: AuditLogRecord[];
            actionSummary?: Array<{ action: string; count: number }>;
          }>("/api/audit-logs?limit=100") : null,
          cachedApiFetch<InboundStatusResponse>("/api/webhooks/inbound-status").catch(() => null),
          cachedApiFetch<{ ok: true; rateCards: RateCardRecord[] }>("/api/rate-cards").catch(
            () => ({
              ok: true as const,
              rateCards: [],
            }),
          ),
          canConnect ? cachedApiFetch<{
            ok: true;
            connections: ErpConnectionRecord[];
            syncLogs: ErpSyncLogRecord[];
          }>("/api/connectors") : null,
          canConnect ? cachedApiFetch<{
            ok: true;
            summary: {
              totalServices: number;
              liveCount: number;
              sandboxCount: number;
              disconnectedCount: number;
            };
            services: Array<{
              key: string;
              label: string;
              status: "LIVE" | "SANDBOX" | "DISCONNECTED";
              hmacSecured: boolean;
              detail: string;
            }>;
            checkedAt: string;
          }>("/api/connectors/health") : null,
        ]);
      setMembers(teamRes.members);
      setInvites(teamRes.invites);
      setWhatsappNumber(briefRes.whatsappNumber);
      setMondayBriefEnabled(briefRes.mondayBriefEnabled);
      setWhatsappCloudConfigured(Boolean(briefRes.whatsappCloudConfigured));
      setBriefPreview(briefRes.previewText);
      setBriefLogs(briefRes.logs);
      if (billRes) {
        setCurrentPlan(billRes.currentPlan);
        setGstin(billRes.gstin);
        setQuotas(billRes.quotas ?? null);
        setRazorpayConfigured(Boolean(billRes.razorpayConfigured));
        setInvoices(billRes.invoices);
      }
      if (auditRes) {
        setAuditLogs(auditRes.logs);
        setAuditActionSummary(auditRes.actionSummary ?? []);
      }
      setInboundStatus(inboundRes);
      setRateCards(rcRes.rateCards);
      if (connRes) {
        setErpConnections(connRes.connections);
        setErpSyncLogs(connRes.syncLogs);
      }
      setConnectorHealth(healthRes);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [workspaceEpoch, finance, canConnect]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveGovernance(nextCogsHidden = cogsHidden) {
    try {
      await apiFetch("/api/workspace/settings", {
        method: "PATCH",
        body: JSON.stringify({
          cogsHiddenForAgency: nextCogsHidden,
          whatsappNumber,
          mondayBriefEnabled,
        }),
      });
      setBanner("Workspace RBAC & alert settings saved.");
      await reloadMe();
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function sendInvite(e: React.FormEvent) {
    try {
      e.preventDefault();
      const res = await apiFetch<{ ok: true; invitePath: string }>("/api/team/invite", {
        method: "POST",
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      setInviteEmail("");
      setBanner(`Invite created! Share link: ${window.location.origin}${res.invitePath}`);
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    }
  }

  async function sendTestBrief() {
    setSendingTest(true);
    try {
      const res = await apiFetch<{ ok: true; log: BriefLog }>("/api/notifications/test-brief", {
        method: "POST",
        body: JSON.stringify({ recipient: whatsappNumber || undefined }),
      });
      setBanner(`Test Monday Brief dispatched (${res.log.status}) to ${res.log.recipient}.`);
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setSendingTest(false);
    }
  }

  async function subscribePlan(plan: "growth" | "scale" | "partner") {
    setSubscribing(true);
    try {
      const checkout = await apiFetch<{
        ok: true;
        mode: "razorpay" | "sandbox";
        razorpayKeyId: string | null;
        orderId: string;
        amountPaisa: number;
        invoice: InvoiceRecord;
      }>("/api/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ plan, billingCycle, gstin }),
      });

      if (checkout.mode === "razorpay" && checkout.razorpayKeyId) {
        await new Promise<void>((resolve, reject) => {
          const w = window as unknown as {
            Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
          };
          const openModal = () => {
            if (!w.Razorpay) {
              reject(new Error("Razorpay Checkout SDK unavailable."));
              return;
            }
            const rzp = new w.Razorpay({
              key: checkout.razorpayKeyId,
              amount: checkout.amountPaisa,
              currency: "INR",
              name: "PulseShelf",
              description: `${plan.toUpperCase()} (${billingCycle}) incl. 18% GST`,
              order_id: checkout.orderId,
              handler: async (resp: {
                razorpay_order_id: string;
                razorpay_payment_id: string;
                razorpay_signature: string;
              }) => {
                try {
                  const verified = await apiFetch<{ ok: true; invoice: InvoiceRecord }>(
                    "/api/billing/verify-payment",
                    {
                      method: "POST",
                      body: JSON.stringify({
                        invoiceId: checkout.invoice.id,
                        razorpayOrderId: resp.razorpay_order_id,
                        razorpayPaymentId: resp.razorpay_payment_id,
                        razorpaySignature: resp.razorpay_signature,
                      }),
                    },
                  );
                  setBanner(
                    `Payment verified! Activated ${plan.toUpperCase()} · GST Invoice ${verified.invoice.invoiceNumber}.`,
                  );
                  resolve();
                } catch (err) {
                  reject(err);
                }
              },
              modal: { ondismiss: () => resolve() },
            });
            rzp.open();
          };

          if (w.Razorpay) {
            openModal();
            return;
          }
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = openModal;
          script.onerror = () => reject(new Error("Failed to load Razorpay Checkout."));
          document.body.appendChild(script);
        });
      } else {
        const res = await apiFetch<{ ok: true; invoice: InvoiceRecord }>("/api/billing/subscribe", {
          method: "POST",
          body: JSON.stringify({ plan, billingCycle, gstin }),
        });
        setBanner(
          `Activated ${plan.toUpperCase()} plan · GST Invoice ${res.invoice.invoiceNumber} (₹${res.invoice.totalAmountInr.toLocaleString("en-IN")} incl. 18% GST).`,
        );
      }

      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setSubscribing(false);
    }
  }

  const pageMeta = {
    team: {
      title: "Team & permissions",
      subtitle: "Manage Founder, CA, Ops & Agency seats with strict COGS & margin masking",
    },
    ratecards: {
      title: "Rate Cards & GSTIN",
      subtitle:
        "Configure Blinkit, Zepto, Instamart & Minutes commission slabs, SLA windows & GSTIN",
    },
    connectors: {
      title: "ERP & Inbox Auto-Sync",
      subtitle: "Connect Zoho Books, TallyPrime, EasyEcom/Unicommerce & OAuth Ops Inbox auto-pull",
    },
    alerts: {
      title: "Alerts & Monday Briefs",
      subtitle: "Configure Monday 9 AM WhatsApp/Email founder summaries & <24h SLA breach alerts",
    },
    billing: {
      title: "Billing & 18% GST Invoices",
      subtitle:
        "Manage INR subscription plans, Razorpay billing & GST invoice history",
    },
    audit: {
      title: "Immutable Audit Trail",
      subtitle:
        "Tamper-evident log of claim dispatches, RBAC edits, file imports & ERP voucher pushes",
    },
  }[tab];

  if ((!finance && (tab === "billing" || tab === "audit")) || (!canConnect && tab === "connectors")) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        <p role="status">Your workspace role does not include this tab. Ask the workspace owner for access.</p>
      </WorkspacePageFrame>
    );
  }

  if (!loading && loadFailed) return <WorkspaceLoadError retry={loadAll} />;
  if ((loading && members.length === 0) || !me) {
    return (
      <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
        <WorkspaceSectionLoader label="Loading Governance & Billing..." />
      </WorkspacePageFrame>
    );
  }

  return (
    <WorkspacePageFrame title={pageMeta.title} subtitle={pageMeta.subtitle}>
      {actionError && <WorkspaceActionError message={actionError} dismiss={() => setActionError("")} />}
      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-[#047857]">
          <CheckCircle2 size={15} /> <span className="break-all">{banner}</span>
        </div>
      )}

      {/* TAB 1: Team & RBAC */}
      {tab === "team" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="card-corp space-y-5 rounded-2xl p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Workspace Members ({members.length})
              </h2>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input disabled={!finance}
                  type="checkbox"
                  checked={cogsHidden}
                  onChange={(e) => {
                    setCogsHidden(e.target.checked);
                    saveGovernance(e.target.checked);
                  }}
                  className="h-4 w-4 accent-[#059669]"
                />
                Hide COGS from Agencies
              </label>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F7F8FA]">
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs [overflow-wrap:anywhere]"
                >
                  <div>
                    <p className="font-semibold text-[#0B0F14]">{m.name}</p>
                    <p className="text-slate-500">{m.email}</p>
                  </div>
                  <select disabled={!finance}
                    aria-label={"Workspace role for " + m.name}
                    value={m.role}
                    onChange={async (e) => {
                      try {
                        if (!window.confirm("Change the workspace role for " + m.name + "?")) return;
                        await apiFetch(`/api/team/members/${m.userId}/role`, {
                          method: "PATCH",
                          body: JSON.stringify({ role: e.target.value }),
                        });
                        await loadAll();
                      } catch (err) {
                        setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                      }
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B0F14] outline-none focus:border-[#059669]"
                  >
                    <option value="founder">Founder / Admin</option>
                    <option value="ca">Finance / CA Lead</option>
                    <option value="ops">Q-Comm Ops (No COGS)</option>
                    <option value="agency_buyer">Agency Buyer (ROAS Only)</option>
                  </select>
                </div>
              ))}
            </div>

            {invites.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-slate-700">Pending Invites</p>
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[#0B0F14]">
                      {inv.email} ·{" "}
                      <span className="font-semibold uppercase text-[#047857]">{inv.role}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `${window.location.origin}/invite/${inv.token}`,
                        );
                        setCopiedToken(inv.id);
                        setTimeout(() => setCopiedToken(null), 1500);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                    >
                      {copiedToken === inv.id ? <Check size={12} /> : <Copy size={12} />} Copy Link
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={sendInvite} className="card-corp space-y-4 rounded-2xl p-6 lg:col-span-5">
            <fieldset className="contents" disabled={!finance}>
            <div className="flex items-center gap-2 text-[#059669]">
              <UserPlus size={18} />
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Invite Team Member or CA
              </h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Work Email</label>
              <input
                required
                type="email"
                aria-label="Invite email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="ca@firm.in"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">RBAC Role</label>
              <select
                aria-label="Invite role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              >
                <option value="ca">Finance / CA Lead (Full Tally &amp; COGS)</option>
                <option value="ops">Q-Comm Ops Manager (PO Sim, No COGS)</option>
                <option value="agency_buyer">Agency / Media Buyer (ROAS Only)</option>
                <option value="founder">Founder / Admin</option>
              </select>
            </div>
            <button className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs">
              <ShieldCheck size={14} /> Generate Invite Link
            </button>

            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-semibold text-[#0B0F14]">
                Workspace Mode:{" "}
                <span className="text-[#047857]">
                  {me.activeOrganization.workspaceMode === "SANDBOX"
                    ? "SANDBOX DEMO"
                    : "CLEAN LIVE"}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Load sample FMCG SKUs &amp; Blinkit/Zepto claims for evaluation, or clear sample
                rows back to clean live data.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={role === "ops" || sandboxBusy}
                  onClick={async () => {
                    setSandboxBusy(true);
                    try {
                      const nextAction =
                        me.activeOrganization.workspaceMode === "SANDBOX" ? "clear" : "load";
                      await apiFetch("/api/workspace/sandbox", {
                        method: "POST",
                        body: JSON.stringify({ action: nextAction }),
                      });
                      setBanner(
                        nextAction === "load"
                          ? "Loaded sample FMCG dataset into Sandbox mode."
                          : "Cleared sample rows. Workspace returned to clean LIVE mode.",
                      );
                      await reloadMe();
                      await loadAll();
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    } finally {
                      setSandboxBusy(false);
                    }
                  }}
                  className="btn-ghost rounded-xl px-3.5 py-2 text-xs"
                >
                  {me.activeOrganization.workspaceMode === "SANDBOX"
                    ? "Clear Sample Data → Clean LIVE Mode"
                    : "Load Sample Brand Sandbox"}
                </button>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#0B0F14]">
                    DPDP Portability &amp; Purge
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Export complete tenant archive or wipe workspace permanently
                  </p>
                </div>
                <button disabled={!finance}
                  type="button"
                  onClick={async () => {
                    try {
                      const token = getStoredToken();
                      const res = await fetch("/api/workspace/export", {
                        credentials: "include",
                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                      });
                      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `PulseShelf_DPDP_Export_${me.activeOrganization.slug}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    }
                  }}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] text-[#047857]"
                >
                  <Download size={12} /> Export Full JSON
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input disabled={role !== "founder"}
                  value={purgeSlug}
                  onChange={(e) => setPurgeSlug(e.target.value)}
                  placeholder={`Type "${me.activeOrganization.slug}" to purge`}
                  className="flex-1 rounded-xl border border-rose-300 bg-rose-50/40 px-3 py-1.5 font-mono text-[11px] text-[#0B0F14] outline-none"
                />
                <button
                  type="button"
                  disabled={role !== "founder" || purging || purgeSlug !== me.activeOrganization.slug}
                  onClick={async () => {
                    setPurging(true);
                    try {
                      const res = await apiFetch<{ ok: true; token: string }>(
                        "/api/workspace/purge",
                        {
                          method: "DELETE",
                          body: JSON.stringify({ confirmSlug: purgeSlug }),
                        },
                      );
                      saveToken(res.token);
                      setPurgeSlug("");
                      setBanner("Workspace permanently purged per DPDP policy.");
                      await reloadMe();
                      await loadAll();
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    } finally {
                      setPurging(false);
                    }
                  }}
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 disabled:opacity-40"
                >
                  {purging ? "Purging..." : "Purge Data"}
                </button>
              </div>
            </div>
          </fieldset>
          </form>
        </div>
      )}

      {/* TAB 1B: Rate Cards & GSTIN SLA */}
      {tab === "ratecards" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="card-corp space-y-4 rounded-2xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Contracted Platform Rate Cards ({rateCards.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Detects commission overcharges, overdue credit windows &amp; IGST vs CGST/SGST
                  rules
                </p>
              </div>
              <button disabled={!finance}
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch("/api/rate-cards/seed-defaults", { method: "POST" });
                    setBanner("Loaded standard Blinkit, Zepto, Instamart & Minutes rate cards.");
                    await loadAll();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                  }
                }}
                className="btn-ghost rounded-xl px-3.5 py-2 text-xs text-[#047857]"
              >
                Load Standard Slabs
              </button>
            </div>

            {rateCards.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-6 text-center text-xs text-slate-500">
                No Rate Cards configured yet. Click &ldquo;Load Standard Slabs&rdquo; or create one
                on the right.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F7F8FA] text-xs">
                {rateCards.map((rc) => (
                  <div
                    key={rc.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0B0F14]">{rc.platform}</span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#047857] shadow-2xs">
                          {rc.categoryOrSku}
                        </span>
                        {rc.taxRule && rc.taxRule.supplyType !== "UNSPECIFIED" && (
                          <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                            {rc.taxRule.supplyType === "INTER_STATE_IGST" ? "IGST" : "CGST+SGST"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Commission: <strong className="text-[#0B0F14]">{rc.commissionPct}%</strong>{" "}
                        · Credit: <strong className="text-[#0B0F14]">{rc.creditDays}d</strong> ·
                        Dispute SLA:{" "}
                        <strong className="text-[#0B0F14]">{rc.disputeWindowDays}d</strong> ·
                        Fill-Rate SLA: {rc.fillRateSlaPct}% · Shelf-Life Gate:{" "}
                        <strong className="text-[#047857]">{rc.minShelfLifePct ?? 65}%</strong>
                      </p>
                    </div>
                    <button disabled={!finance}
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/rate-cards/${rc.id}`, { method: "DELETE" });
                          setBanner(`Deleted ${rc.platform} Rate Card.`);
                          await loadAll();
                        } catch (err) {
                          setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                        }
                      }}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={async (e) => {
              try {
                e.preventDefault();
                await apiFetch("/api/rate-cards", {
                  method: "POST",
                  body: JSON.stringify({
                    platform: rcPlatform,
                    categoryOrSku: rcCategory,
                    commissionPct: Number(rcCommission),
                    creditDays: Number(rcCreditDays),
                    disputeWindowDays: Number(rcDisputeDays),
                    minShelfLifePct: Number(rcMinShelfPct),
                    brandStateGstin: rcBrandGstin || undefined,
                    platformStateGstin: rcPlatformGstin || undefined,
                  }),
                });
                setBanner(`Created Rate Card for ${rcPlatform} (${rcCategory}).`);
                await loadAll();
              } catch (err) {
                setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
              }
            }}
            className="card-corp space-y-3.5 rounded-2xl p-6 lg:col-span-5"
          >
            <fieldset className="contents" disabled={!finance}>
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Add / Override Rate Card
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-600">Platform</label>
                <select
                  value={rcPlatform}
                  onChange={(e) => setRcPlatform(e.target.value as typeof rcPlatform)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                >
                  <option value="Blinkit">Blinkit</option>
                  <option value="Zepto">Zepto</option>
                  <option value="Instamart">Instamart</option>
                  <option value="Minutes">Minutes</option>
                  <option value="BigBasket">BigBasket</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">SKU or DEFAULT</label>
                <input
                  required
                  value={rcCategory}
                  onChange={(e) => setRcCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-medium text-slate-600">Comm %</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={rcCommission}
                  onChange={(e) => setRcCommission(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Credit Days</label>
                <input
                  type="number"
                  required
                  value={rcCreditDays}
                  onChange={(e) => setRcCreditDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Dispute SLA (d)</label>
                <input
                  type="number"
                  required
                  value={rcDisputeDays}
                  onChange={(e) => setRcDisputeDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Min Shelf-Life %</label>
                <input
                  type="number"
                  min={10}
                  max={95}
                  required
                  value={rcMinShelfPct}
                  onChange={(e) => setRcMinShelfPct(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono font-semibold text-[#047857] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Brand GSTIN (optional)
                </label>
                <input
                  value={rcBrandGstin}
                  onChange={(e) => setRcBrandGstin(e.target.value.toUpperCase())}
                  placeholder="27AABCN1234F1Z5"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Platform GSTIN (optional)
                </label>
                <input
                  value={rcPlatformGstin}
                  onChange={(e) => setRcPlatformGstin(e.target.value.toUpperCase())}
                  placeholder="06AAACH1122K1Z8"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>
            <button className="btn-primary w-full rounded-xl px-4 py-2.5 text-xs">
              Save Rate Card
            </button>
          </fieldset>
          </form>

          {/* CA TallyPrime Ledger Mapping */}
          <div className="card-corp rounded-2xl p-6 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  CA TallyPrime / Zoho Ledger Head Mapping
                </h2>
                <p className="text-xs text-slate-500">
                  Customize exact Tally ledger names emitted in multi-slab GST XML &amp; CSV
                  vouchers
                </p>
              </div>
              <button disabled={!finance}
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch("/api/workspace/settings", {
                      method: "PATCH",
                      body: JSON.stringify({
                        tallyLedgers: {
                          claimsSuspenseLedger: ledgerClaims,
                          sec52TcsLedger: ledgerTcs,
                          tds194OLedger: ledgerTds,
                          bankClearingLedger: ledgerBank,
                        },
                      }),
                    });
                    setBanner("Saved CA TallyPrime ledger head mappings.");
                    await reloadMe();
                    await loadAll();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                  }
                }}
                className="btn-primary rounded-xl px-4 py-2 text-xs"
              >
                Save Tally Ledgers
              </button>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Claims Suspense Ledger
                </label>
                <input
                  value={ledgerClaims}
                  onChange={(e) => setLedgerClaims(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Section 52 TCS Ledger
                </label>
                <input
                  value={ledgerTcs}
                  onChange={(e) => setLedgerTcs(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Section 194-O TDS Ledger
                </label>
                <input
                  value={ledgerTds}
                  onChange={(e) => setLedgerTds(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Bank Clearing Ledger
                </label>
                <input
                  value={ledgerBank}
                  onChange={(e) => setLedgerBank(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Materiality & Tolerance Rules */}
          <div className="card-corp rounded-2xl p-6 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Reconciliation Materiality &amp; Tolerance Rules
                </h2>
                <p className="text-xs text-slate-500">
                  Auto-close negligible GST rounding or sub-threshold variance without creating
                  ticket noise
                </p>
              </div>
              <button disabled={!finance}
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch("/api/workspace/settings", {
                      method: "PATCH",
                      body: JSON.stringify({
                        toleranceRules: {
                          minClaimInr: Number(tolMinInr) || 0,
                          roundingTolerancePct: Number(tolPct) || 0,
                          autoWriteOffWithinTolerance: tolAutoWriteOff,
                        },
                      }),
                    });
                    setBanner("Saved materiality & rounding tolerance rules.");
                    await reloadMe();
                    await loadAll();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                  }
                }}
                className="btn-primary rounded-xl px-4 py-2 text-xs"
              >
                Save Tolerance Rules
              </button>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Minimum Claim Threshold (₹)
                </label>
                <input
                  type="number"
                  value={tolMinInr}
                  onChange={(e) => setTolMinInr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Rounding Tolerance (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={tolPct}
                  onChange={(e) => setTolPct(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-5 font-medium text-[#0B0F14]">
                <input
                  type="checkbox"
                  checked={tolAutoWriteOff}
                  onChange={(e) => setTolAutoWriteOff(e.target.checked)}
                  className="h-4 w-4 accent-[#059669]"
                />
                Auto-write-off sub-threshold variance
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Monday Brief */}
      {tab === "alerts" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card-corp space-y-4 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Monday 9:00 AM WhatsApp Executive Brief
              </h2>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                {whatsappCloudConfigured
                  ? "WhatsApp Cloud API Live"
                  : "Simulated Dev / Email Fallback"}
              </span>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#0B0F14]">
              <input
                type="checkbox"
                checked={mondayBriefEnabled}
                onChange={(e) => setMondayBriefEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#059669]"
              />
              Enable weekly Monday 9:00 AM automated brief
            </label>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                WhatsApp Number
              </label>
              <input
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button disabled={!finance}
                type="button"
                onClick={() => saveGovernance()}
                className="btn-ghost rounded-xl px-4 py-2.5 text-xs"
              >
                Save Settings
              </button>
              <button
                type="button"
                disabled={!canConnect || sendingTest}
                onClick={sendTestBrief}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
              >
                <Send size={13} /> {sendingTest ? "Sending..." : "Send Test Brief Now"}
              </button>
              <button disabled={!finance}
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiFetch<{ ok: true; dispatchedCount: number }>(
                      "/api/notifications/run-scheduled",
                      { method: "POST" },
                    );
                    setBanner(
                      `Dispatched ${res.dispatchedCount} scheduled SLA & executive brief alert(s).`,
                    );
                    await loadAll();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                  }
                }}
                className="btn-ghost rounded-xl px-3.5 py-2.5 text-xs text-[#047857]"
              >
                Run SLA Sweep Now
              </button>
            </div>
          </div>

          <div className="card-corp space-y-4 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Live Brief Payload Preview
            </h2>
            <pre className="band-navy-aurora whitespace-pre-wrap rounded-xl border border-slate-800 p-4 font-mono text-xs leading-relaxed text-[#34D399]">
              {briefPreview}
            </pre>
            {briefLogs.length > 0 && (
              <div className="space-y-1.5 text-[11px] text-slate-600">
                <p className="font-semibold text-[#0B0F14]">Recent Dispatches</p>
                {briefLogs.slice(0, 4).map((l) => (
                  <div key={l.id} className="flex justify-between">
                    <span>{l.recipient}</span>
                    <span className="font-semibold text-[#047857]">{l.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Razorpay Billing & 18% GST */}
      {tab === "billing" && (
        <div className="space-y-5">
          <div className="card-corp flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Subscription</p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <p className="font-display text-2xl font-bold capitalize text-[#0B0F14]">
                  {currentPlan} Workspace
                </p>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                  {razorpayConfigured ? "Razorpay Checkout Active" : "Instant Sandbox Billing"}
                </span>
              </div>
              {quotas && (
                <p className="mt-1.5 font-mono text-[11px] text-slate-600">
                  Quotas: {quotas.usedBrands}/{quotas.maxBrands} Brands · {quotas.usedSkus}/
                  {quotas.maxSkus} SKUs
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="Company GSTIN"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setBillingCycle((c) => (c === "monthly" ? "annual" : "monthly"))}
                className="btn-ghost rounded-xl px-3.5 py-2 text-xs"
              >
                Cycle: {billingCycle === "annual" ? "Annual (20% Off)" : "Monthly"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                ["growth", "Growth Brand", 14999, "Up to 2 channels · Sec 52 TCS export"],
                ["scale", "Scale Command", 24999, "All 4 channels · SKU P&L & PO Sim"],
                ["partner", "Agency & CA Partner", 39999, "Up to 20 brand workspaces · COGS RBAC"],
              ] as const
            ).map(([key, name, price, desc]) => (
              <div
                key={key}
                className={`flex flex-col justify-between rounded-2xl p-5 ${
                  key === "scale" ? "card-gradient-border bg-white" : "card-corp"
                }`}
              >
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B0F14]">{name}</h3>
                  <p className="mt-1 text-xs text-slate-500">{desc}</p>
                  <p className="font-display mt-4 text-2xl font-bold text-[#0B0F14]">
                    ₹
                    {(billingCycle === "annual" ? Math.round(price * 0.8) : price).toLocaleString(
                      "en-IN",
                    )}
                    <span className="text-xs font-normal text-slate-500"> /mo + 18% GST</span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={subscribing || currentPlan === key}
                  onClick={() => subscribePlan(key)}
                  className="btn-primary mt-5 rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
                >
                  {currentPlan === key ? "Current Plan" : `Activate ${name}`}
                </button>
              </div>
            ))}
          </div>

          {invoices.length > 0 && (
            <div className="card-corp overflow-hidden rounded-2xl">
              <div className="border-b border-slate-200 bg-slate-50 px-6 py-3.5 text-sm font-bold text-[#0B0F14]">
                Subscription invoices
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5"
                  >
                    <span className="font-mono font-semibold text-[#047857]">
                      {inv.invoiceNumber} · {inv.status}
                    </span>
                    <span className="capitalize text-[#0B0F14]">
                      {inv.plan} ({inv.billingCycle}) {inv.gstin ? `· GSTIN: ${inv.gstin}` : ""}
                    </span>
                    <span className="font-mono font-semibold text-[#0B0F14]">
                      ₹{inv.totalAmountInr.toLocaleString("en-IN")} (incl. ₹
                      {inv.gstAmountInr.toLocaleString("en-IN")} GST)
                    </span>
                    <button
                      type="button" disabled={inv.status!=="PAID"}
                      onClick={async () => {
                        try {
                          const token = getStoredToken();
                          const res = await fetch(`/api/billing/invoices/${inv.id}/pdf`, {
                            credentials: "include",
                            headers: token ? { Authorization: `Bearer ${token}` } : {},
                          });
                          if (!res.ok) {setBanner("Invoice unavailable. Check payment status and supplier settings.");return;}
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `PulseShelf_GST_Invoice_${inv.invoiceNumber}.pdf`;
                          a.click();
                          URL.revokeObjectURL(url);
                        } catch (err) {
                          setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                        }
                      }}
                      className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] text-[#047857]"
                    >
                      <Download size={12} /> GST PDF
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {/* TAB 6: ERP & OMS Zero-Touch Connectors */}
      {tab === "connectors" && (
        <div className="space-y-6">
          {/* System Health & Connector Diagnostics */}
          {connectorHealth && (
            <div className="card-gradient-border rounded-2xl bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-[#0B0F14]">
                      Production Connector &amp; Webhook Diagnostics
                    </h2>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#047857]">
                      {connectorHealth.summary.liveCount} LIVE ·{" "}
                      {connectorHealth.summary.sandboxCount} SANDBOX
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Real-time adapter status for Razorpay HMAC webhooks, Zoho/Tally ERP, WhatsApp
                    Cloud API, Ops Inbox OAuth &amp; R2 Vault
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const fresh = await apiFetch<typeof connectorHealth>("/api/connectors/health");
                      setConnectorHealth(fresh);
                      setBanner("Refreshed live connector & webhook diagnostics.");
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    }
                  }}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-[#047857]"
                >
                  <RefreshCw size={12} /> Re-check Health
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {connectorHealth.services.map((svc) => (
                  <div
                    key={svc.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B0F14]">{svc.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          svc.status === "LIVE"
                            ? "bg-emerald-100 text-[#047857]"
                            : svc.status === "SANDBOX"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {svc.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                      {svc.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-12">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingErp(true);
                try {
                  await apiFetch("/api/connectors", {
                    method: "POST",
                    body: JSON.stringify({
                      provider: erpProvider,
                      label: erpLabel,
                      endpointUrl: erpEndpoint || undefined,
                      externalOrgId: erpOrgId || undefined,
                      secretToken: erpSecret,
                      refreshToken:
                        erpProvider === "ZOHO_BOOKS" && erpRefresh ? erpRefresh : undefined,
                    }),
                  });
                  setErpSecret("");
                  setErpRefresh("");
                  setBanner(`Encrypted & saved ${erpProvider} integration.`);
                  await loadAll();
                } catch (err) {
                  setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                } finally {
                  setSavingErp(false);
                }
              }}
              className="card-corp relative space-y-4 overflow-hidden rounded-2xl p-6 lg:col-span-5"
            >
            <fieldset className="contents" disabled={!finance}>
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Connect ERP / OMS (AES-256-GCM Vault)
                </h2>
                <p className="text-xs text-slate-500">
                  Push Zoho Books / TallyPrime journals or pull master SKUs from Unicommerce /
                  Shopify
                </p>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Provider</label>
                  <select
                    value={erpProvider}
                    onChange={(e) => {
                      const p = e.target.value as typeof erpProvider;
                      setErpProvider(p);
                      setErpOrgId("");
                      setErpSecret("");
                      setErpRefresh("");
                      if (p === "ZOHO_BOOKS") {
                        setErpLabel("Zoho Books India");
                        setErpEndpoint("https://www.zohoapis.in/books/v3/journals");
                      } else if (p === "TALLY_PRIME") {
                        setErpLabel("TallyPrime XML Server");
                        setErpEndpoint("http://localhost:9000");
                      } else if (["BUSY", "ERP_NEXT_JOURNAL", "SAP_JOURNAL"].includes(p)) {
                        setErpLabel(p + " journal bridge");
                        setErpEndpoint("");
                      } else if (p === "UNICOMMERCE") {
                        setErpLabel("Unicommerce OMS");
                        setErpEndpoint("https://tenant.unicommerce.com");
                      } else {
                        setErpLabel("Shopify D2C Store");
                        setErpEndpoint("https://yourbrand.myshopify.com");
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0B0F14]"
                  >
                    <option value="ZOHO_BOOKS">Zoho Books (Accounting Journal API)</option>
                    <option value="BUSY">BUSY · partner journal bridge</option>
                    <option value="ERP_NEXT_JOURNAL">ERPNext · partner journal bridge</option>
                    <option value="SAP_JOURNAL">SAP · partner journal bridge</option>
                    <option value="TALLY_PRIME">TallyPrime (HTTP XML Bridge)</option>
                    <option value="UNICOMMERCE">Unicommerce (OMS Catalog Sync)</option>
                    <option value="SHOPIFY">Shopify (D2C SKU &amp; COGS Pull)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Display Label</label>
                  <input
                    required
                    value={erpLabel}
                    onChange={(e) => setErpLabel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0B0F14]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Endpoint / Gateway URL
                    </label>
                    <input
                      value={erpEndpoint}
                      onChange={(e) => setErpEndpoint(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] text-[#0B0F14]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      {erpProvider === "TALLY_PRIME"
                        ? "Exact Tally company name"
                        : "Org / Company ID"}
                    </label>
                    <input
                      aria-label="Accounting company"
                      required={[
                        "ZOHO_BOOKS",
                        "BUSY",
                        "TALLY_PRIME",
                        "ERP_NEXT_JOURNAL",
                        "SAP_JOURNAL",
                      ].includes(erpProvider)}
                      value={erpOrgId}
                      onChange={(e) => setErpOrgId(e.target.value)}
                      placeholder={
                        erpProvider === "TALLY_PRIME" ? "As opened in TallyPrime" : "60012345"
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] text-[#0B0F14]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    OAuth Token / API Secret / Bridge Key
                  </label>
                  <input
                    required
                    type="password"
                    aria-label="Connector token"
                    value={erpSecret}
                    onChange={(e) => setErpSecret(e.target.value)}
                    placeholder="Access token or bridge key"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0B0F14]"
                  />
                  {erpProvider === "ZOHO_BOOKS" ? (
                    <label className="block mt-3">
                      Optional Zoho India refresh token
                      <input
                        type="password"
                        autoComplete="off"
                        minLength={8}
                        value={erpRefresh}
                        onChange={(e) => setErpRefresh(e.target.value)}
                        placeholder="Requires configured OAuth client"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </label>
                  ) : erpProvider === "TALLY_PRIME" ? (
                    <p className="mt-2">
                      Use a private XML bridge. Localhost refers to the API server. Verify postings
                      under Imports → Data Centre.
                    </p>
                  ) : ["BUSY", "ERP_NEXT_JOURNAL", "SAP_JOURNAL"].includes(erpProvider) ? (
                    <p className="mt-2">
                      Requires an approved partner endpoint implementing the PulseShelf journal
                      contract.
                    </p>
                  ) : null}
                </div>
              </div>
              <button
                disabled={savingErp}
                className="btn-primary w-full rounded-xl py-2.5 text-xs disabled:opacity-50"
              >
                {savingErp ? "Encrypting & Saving..." : "Save Encrypted Connector"}
              </button>
            </fieldset>
          </form>

            <div className="card-corp relative overflow-hidden rounded-2xl p-6 lg:col-span-7">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#047857]" />
              <h2 className="font-display text-base font-bold text-[#0B0F14]">
                Active Connections ({erpConnections.length})
              </h2>
              <p className="text-xs text-slate-500">
                Review accounting connections here. Manage automated imports in the Data Centre on
                Imports.
              </p>

              <div className="mt-4 space-y-3">
                {erpConnections.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No ERP/OMS connectors configured yet. Add one on the left to enable 1-click
                    ledger sync.
                  </p>
                ) : (
                  erpConnections.map((c) => {
                    const isAccounting = [
                      "ZOHO_BOOKS",
                      "TALLY_PRIME",
                      "BUSY",
                      "ERP_NEXT_JOURNAL",
                      "SAP_JOURNAL",
                    ].includes(c.provider);
                    return (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0B0F14]">{c.label}</span>
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#047857]">
                              {c.provider}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              Key {c.maskedSecret}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-slate-500">
                            {c.endpointUrl || "Cloud Default"} ·{" "}
                            {c.lastSyncedAt
                              ? `Last synced ${new Date(c.lastSyncedAt).toLocaleString("en-IN")}`
                              : "Never synced"}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={testingErpId === c.id}
                            onClick={async () => {
                              setTestingErpId(c.id);
                              try {
                                const res = await apiFetch<{
                                  ok: true;
                                  reachable: boolean;
                                  latencyMs: number;
                                  message: string;
                                }>(`/api/connectors/${c.id}/test`, { method: "POST" });
                                setBanner(`${c.label} Test (${res.latencyMs}ms): ${res.message}`);
                              } catch (err) {
                                setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                              } finally {
                                setTestingErpId(null);
                              }
                            }}
                            className="btn-ghost inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] text-[#047857] disabled:opacity-50"
                          >
                            {testingErpId === c.id ? "Testing..." : "Test"}
                          </button>
                          <button
                            type="button"
                            disabled={!finance || syncingErpId === c.id}
                            onClick={async () => {
                              setSyncingErpId(c.id);
                              try {
                                if (isAccounting) {
                                  if (
                                    !confirm(
                                      "Send the full settlement journal to " +
                                        c.label +
                                        " now? Check previous postings first. Repeating a posting may duplicate entries.",
                                    )
                                  )
                                    return;
                                  const res = await apiFetch<{
                                    ok: true;
                                    syncLog: ErpSyncLogRecord;
                                  }>(`/api/connectors/${c.id}/push-vouchers`, {
                                    method: "POST",
                                    body: JSON.stringify({
                                      voucherMode: "SETTLEMENT_JOURNAL",
                                      livePush: true,
                                    }),
                                  });
                                  setBanner(
                                    `${c.provider}: Pushed ${res.syncLog.recordsAffected} journal line(s) (${res.syncLog.status} · Ref ${res.syncLog.externalRef}).`,
                                  );
                                } else {
                                  const res = await apiFetch<{
                                    ok: true;
                                    ingestedCount: number;
                                  }>(`/api/connectors/${c.id}/run`, { method: "POST", body: "{}" });
                                  setBanner(
                                    `${c.provider}: Sync complete. ${res.ingestedCount} new batches or catalog updates.`,
                                  );
                                }
                                await loadAll();
                              } catch (e) {
                                setBanner(e instanceof Error ? e.message : "Sync failed");
                              } finally {
                                setSyncingErpId(null);
                              }
                            }}
                            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] disabled:opacity-50"
                          >
                            {isAccounting ? <Database size={12} /> : <RefreshCw size={12} />}
                            {syncingErpId === c.id
                              ? "Syncing..."
                              : isAccounting
                                ? "Push Vouchers"
                                : "Sync now"}
                          </button>
                          <button disabled={!finance}
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/api/connectors/${c.id}`, { method: "DELETE" });
                                await loadAll();
                              } catch (err) {
                                setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                              }
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-300 hover:text-[#E11D48]"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {erpSyncLogs.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Recent Sync Receipts ({erpSyncLogs.length})
                  </h3>
                  <div className="mt-2.5 divide-y divide-slate-100 text-xs">
                    {erpSyncLogs.slice(0, 6).map((s) => (
                      <div key={s.id} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0B0F14]">{s.provider}</span>
                          <span className="text-slate-500">{s.syncType}</span>
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                            {s.recordsAffected} records
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[#047857]">
                          {s.status} · {s.externalRef}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Searchable Immutable Audit Trail & Zero-Touch Inbound Webhooks */}
      {tab === "audit" && (
        <div className="space-y-6">
          {/* Zero-Touch Inbound Email Webhook Status Card */}
          <div className="card-gradient-border rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-[#0B0F14]">
                    Zero-Touch Inbound Email Webhooks
                  </h2>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-[#047857]">
                    {inboundStatus?.hmacVerificationEnabled
                      ? "HMAC-SHA256 Signed"
                      : "Adapter Active"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Route forwarded channel emails directly into PulseShelf Vault via Postmark,
                  SendGrid, or custom HMAC webhooks.
                </p>
              </div>
              <button
                type="button"
                disabled={testingWebhook}
                onClick={async () => {
                  setTestingWebhook(true);
                  try {
                    await apiFetch("/api/imports/simulate-email", { method: "POST" });
                    setBanner(
                      "Simulated signed inbound email webhook and archived batch in Vault.",
                    );
                    await loadAll();
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                  } finally {
                    setTestingWebhook(false);
                  }
                }}
                className="btn-primary rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                {testingWebhook ? "Ingesting..." : "Test Inbound Webhook"}
              </button>
            </div>

            {inboundStatus && (
              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Workspace Auto-Forward Address
                  </p>
                  <p className="mt-1 truncate font-mono font-bold text-[#047857]">
                    {inboundStatus.ingestEmail}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Postmark Inbound URL
                  </p>
                  <p className="mt-1 truncate font-mono font-semibold text-[#047857]">
                    {inboundStatus.endpoints.postmark}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    SendGrid Inbound Parse URL
                  </p>
                  <p className="mt-1 truncate font-mono font-semibold text-[#059669]">
                    {inboundStatus.endpoints.sendgrid}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="card-corp overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Compliance Audit Trail Explorer ({auditLogs.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Searchable immutable record of logins, COGS/Rate-Card changes, Claims, Tax &amp;
                  Tally exports
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search email, PO, batch, action..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0B0F14]"
                />
                <select
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0B0F14]"
                >
                  <option value="ALL">All Actions</option>
                  {auditActionSummary.map((a) => (
                    <option key={a.action} value={a.action}>
                      {a.action} ({a.count})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const token = getStoredToken();
                      const res = await fetch("/api/audit-logs/export", {
                        credentials: "include",
                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                      });
                      if (!res.ok) throw new Error(`Download failed (${res.status}). Check access and available records.`);
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `PulseShelf_Audit_Trail_${me.activeOrganization.slug}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    } catch (err) {
                      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                    }
                  }}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-[#047857]"
                >
                  <Download size={13} /> Export Audit CSV
                </button>
              </div>
            </div>
            {(() => {
              const filteredLogs = auditLogs.filter((log) => {
                if (auditActionFilter !== "ALL" && log.action !== auditActionFilter) {
                  return false;
                }
                const q = auditSearch.trim().toLowerCase();
                if (!q) return true;
                return `${log.action} ${log.actorEmail} ${log.resourceType} ${log.resourceId ?? ""}`
                  .toLowerCase()
                  .includes(q);
              });
              if (filteredLogs.length === 0) {
                return (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No matching audit events recorded (or Audit Log is restricted to Founder / CA
                    roles).
                  </div>
                );
              }
              return (
                <div className="divide-y divide-slate-100 text-xs">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 hover:bg-emerald-50/35"
                    >
                      <div className="flex items-center gap-3">
                        <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                          {log.action}
                        </span>
                        <span className="font-medium text-[#0B0F14]">{log.actorEmail}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {log.actorRole}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                        <span>
                          {log.resourceType}
                          {log.resourceId ? ` · ${log.resourceId}` : ""}
                        </span>
                        <span>{new Date(log.createdAt).toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
