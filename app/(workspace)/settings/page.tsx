"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import MarketplaceFeeds from "./MarketplaceFeeds";
import { triggerCsvDownload } from "@/lib/sample-csv";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Database,
  Download,
  History,
  Loader2,
  MessageSquareText,
  Percent,
  Plug,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Zap,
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
  expiresAt?: string;
}

interface BriefLog {
  id: string;
  channel: string;
  recipient: string;
  status: string;
  sentAt: string;
}

const billingTime=(iso:string)=>new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true}).format(new Date(iso))+" IST";
interface InvoiceRecord {
  paidAt?:string;
  liveCapture?:boolean;
  razorpayPaymentId?:string;
  razorpayOrderId:string;
  terms?:{start:string;end:string;expires:string;credit:number;discount:number};
  id: string;
  plan: string;
  billingCycle: string;
  baseAmountInr: number;
  gstAmountInr: number;
  totalAmountInr: number;
  gstin?: string;
  invoiceNumber: string;
  draftReference?: string;
  creditNoteNumber?: string;
  paymentMethod?: "RAZORPAY" | "AUTOPAY" | "NEFT" | "SANDBOX";
  utrNumber?: string;
  tdsDeductedInr?: number;
  status: string;
  issuedAt: string;
  review?: string;
  refunds?: Array<{
    key: string;
    amount: number;
    tax: number;
    reason: string;
    status: string;
  }>;
}

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
function safeFileToken(raw: string): string {
  return raw.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "invoice";
}

function exportPayments(invoices: InvoiceRecord[]) {
  const rows = [["Invoice", "Status", "Mode", "Plan", "Cycle", "Payment ID", "Order ID", "Paid IST", "Service start IST", "Service end IST", "Taxable INR", "GST INR", "Total INR", "Refunded INR", "Net INR"]];
  for (const i of invoices) {
    if (!i.paidAt) continue;
    const refunds = (i.refunds ?? []).reduce((n, r) => n + (r.status === "processed" ? r.amount : 0), 0);
    const term = !i.review && i.terms;
    rows.push([i.invoiceNumber, i.review ? "Review" : i.status,
      i.liveCapture === undefined ? "Legacy" : i.liveCapture ? "Live" : "Test",
      i.plan, i.billingCycle, i.razorpayPaymentId ?? "", i.razorpayOrderId, billingTime(i.paidAt),
      term ? billingTime(term.start) : "", term ? billingTime(term.end) : "",
      i.baseAmountInr.toFixed(2), i.gstAmountInr.toFixed(2), i.totalAmountInr.toFixed(2),
      (refunds / 100).toFixed(2), ((Math.round(i.totalAmountInr * 100) - refunds) / 100).toFixed(2)]);
  }
  const cell = (s: string) => '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  triggerCsvDownload("PulseShelf_Payments.csv", rows.map(row => row.map(cell).join(",")).join("\r\n"));
}

interface BillingPlanCatalogItem {
  monthly: number;
  annual: number;
  label: string;
  maxBrands: number;
  maxSkus: number;
}

interface BillingQuoteResponse {
  plan: "growth" | "scale" | "partner";
  cycle: "monthly" | "annual";
  baseAmountInr: number;
  gstAmountInr: number;
  totalAmountInr: number;
  terms: {
    discount: number;
    credit: number;
    list: number;
    coupon?: string;
    quoteId: string;
    start: string;
    end: string;
  };
}

const INDIA_GST_STATES = [
  ["07", "07 · Delhi"],
  ["06", "06 · Haryana"],
  ["09", "09 · Uttar Pradesh"],
  ["19", "19 · West Bengal"],
  ["24", "24 · Gujarat"],
  ["27", "27 · Maharashtra"],
  ["29", "29 · Karnataka"],
  ["32", "32 · Kerala"],
  ["33", "33 · Tamil Nadu"],
  ["36", "36 · Telangana"],
  ["08", "08 · Rajasthan"],
  ["03", "03 · Punjab"],
] as const;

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
  const isFounder = role === "founder";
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
  const [billingOwner, setBillingOwner] = useState(true);
  const [billingLinked, setBillingLinked] = useState(false);
  const [billingRecurring, setBillingRecurring] = useState<string | undefined>(undefined);
  const [billingState, setBillingState] = useState<{
    end: string;
    status: string;
    days: number;
    graceDays?: number;
    graceEndsAt?: string | null;
    graceDaysLeft?: number;
    writable: boolean;
    plan: string;
  } | null>(null);
  const [billingCap, setBillingCap] = useState<Record<string, number> | null>(null);
  const [billingUsage, setBillingUsage] = useState<Record<string, number> | null>(null);
  const [billingPlans, setBillingPlans] = useState<
    Record<"growth" | "scale" | "partner", BillingPlanCatalogItem>
  >({
    growth: { monthly: 14999, annual: 11999, label: "Growth Brand", maxBrands: 1, maxSkus: 100 },
    scale: { monthly: 24999, annual: 19999, label: "Scale Command", maxBrands: 1, maxSkus: 500 },
    partner: { monthly: 39999, annual: 31999, label: "Agency & CA Partner", maxBrands: 20, maxSkus: 2500 },
  });
  const [billEmail, setBillEmail] = useState("");
  const [billAddress, setBillAddress] = useState("");
  const [billStateCode, setBillStateCode] = useState("27");
  const [billProfileNext, setBillProfileNext] = useState<{ plan: string; cycle: string } | undefined>(
    undefined,
  );
  const [billCancelling, setBillCancelling] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [quotePreview, setQuotePreview] = useState<BillingQuoteResponse | null>(null);
  const [schedulePlan, setSchedulePlan] = useState<"growth" | "scale" | "partner">("growth");
  const [scheduleCycle, setScheduleCycle] = useState<"monthly" | "annual">("monthly");
  const [cancelReasonInput, setCancelReasonInput] = useState("");
  const [managingBilling, setManagingBilling] = useState(false);
  const [highlightedPlan, setHighlightedPlan] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState<"all" | "paid" | "open">("all");
  const [exportFy, setExportFy] = useState("2026-27");
  const [exportingZip, setExportingZip] = useState(false);
  const [lastPaidInvoice, setLastPaidInvoice] = useState<{ id: string; invoiceNumber: string } | null>(null);
  const [syncingInvoiceId, setSyncingInvoiceId] = useState<string | null>(null);
  const [emailingInvoiceId, setEmailingInvoiceId] = useState<string | null>(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [billingTestMode, setBillingTestMode] = useState(false);
  const [autoPayInTestMode, setAutoPayInTestMode] = useState(true);
  const [showAllMeters, setShowAllMeters] = useState(false);
  const [testCheckoutModal, setTestCheckoutModal] = useState<{
    invoiceId: string;
    plan: string;
    cycle: string;
    totalInr: number;
    step: "creating" | "authorizing" | "issuing" | "done";
    invoiceNumber?: string;
  } | null>(null);
  const [whatsappCloudConfigured, setWhatsappCloudConfigured] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [purgeSlug, setPurgeSlug] = useState("");
  const [purging, setPurging] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search).get("plan")?.toLowerCase() ?? "";
    if (["growth", "scale", "partner"].includes(p)) {
      setHighlightedPlan(p);
    }
  }, []);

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
          finance
            ? cachedApiFetch<{ ok: true; members: TeamMember[]; invites: TeamInvite[] }>("/api/team")
            : null,
          canConnect
            ? cachedApiFetch<{
                ok: true;
                whatsappNumber: string;
                mondayBriefEnabled: boolean;
                whatsappCloudConfigured?: boolean;
                previewText: string;
                logs: BriefLog[];
              }>("/api/notifications/brief-preview")
            : null,
          finance ? apiFetch<{
            ok: true;
            currentPlan: string;
            owner?: boolean;
            linked?: boolean;
            recurring?: string;
            state?: {
              end: string;
              status: string;
              days: number;
              graceDays?: number;
              graceEndsAt?: string | null;
              graceDaysLeft?: number;
              writable: boolean;
              plan: string;
            };
            cap?: Record<string, number>;
            usage?: Record<string, number>;
            profile?: {
              email?: string;
              address?: string;
              state?: string;
              next?: { plan: string; cycle: string };
              cancelling?: boolean;
            };
            plans?: Record<"growth" | "scale" | "partner", BillingPlanCatalogItem>;
            gstin: string;
            quotas?: { maxBrands: number; usedBrands: number; maxSkus: number; usedSkus: number };
            razorpayConfigured?: boolean;
            isTestMode?: boolean;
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
      if (teamRes) {
        setMembers(teamRes.members);
        setInvites(teamRes.invites);
      }
      if (briefRes) {
        setWhatsappNumber(briefRes.whatsappNumber);
        setMondayBriefEnabled(briefRes.mondayBriefEnabled);
        setWhatsappCloudConfigured(Boolean(briefRes.whatsappCloudConfigured));
        setBriefPreview(briefRes.previewText);
        setBriefLogs(briefRes.logs);
      }
      if (billRes) {
        setCurrentPlan(billRes.currentPlan);
        setGstin(billRes.gstin);
        setQuotas(billRes.quotas ?? null);
        setBillingOwner(billRes.owner ?? true);
        setBillingLinked(Boolean(billRes.linked));
        setBillingRecurring(billRes.recurring);
        setBillingState(billRes.state ?? null);
        setBillingCap(billRes.cap ?? null);
        setBillingUsage(billRes.usage ?? null);
        if (billRes.plans) setBillingPlans(billRes.plans);
        if (billRes.profile) {
          setBillEmail(billRes.profile.email ?? "");
          setBillAddress(billRes.profile.address ?? "");
          if (billRes.profile.state) setBillStateCode(billRes.profile.state);
          setBillProfileNext(billRes.profile.next);
          setBillCancelling(Boolean(billRes.profile.cancelling));
        }
        setRazorpayConfigured(Boolean(billRes.razorpayConfigured));
        setBillingTestMode(Boolean(billRes.isTestMode));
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
      setBanner(res.log.status==="FAILED"?"Test delivery failed. Check the provider settings.":res.log.status==="SENT_SIMULATED"?"Simulation recorded. No test message was sent.":"Test message accepted by the provider.");
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setSendingTest(false);
    }
  }

  async function downloadBillingPdf(urlPath: string, fileName: string) {
    try {
      const token = getStoredToken();
      const res = await fetch(urlPath, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        let msg = "PDF unavailable. Check payment status and supplier settings.";
        try {
          const data = (await res.json()) as { error?: string; message?: string };
          if (data.error || data.message) msg = data.error || data.message || msg;
        } catch {
          // keep default message
        }
        setActionError(msg);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "PDF download failed.");
    }
  }

  async function downloadFyZip() {
    setExportingZip(true);
    setActionError("");
    try {
      const token = getStoredToken();
      const urlPath = `/api/billing/invoices/export-zip?fy=${encodeURIComponent(exportFy)}`;
      const res = await fetch(urlPath, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        let msg = "No paid invoices available for this Financial Year.";
        try {
          const data = (await res.json()) as { error?: string; message?: string };
          if (data.error || data.message) msg = data.error || data.message || msg;
        } catch {
          // keep default
        }
        setActionError(msg);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PulseShelf_GST_Invoices_${exportFy === "ALL" ? "ALL" : `FY_${safeFileToken(exportFy)}`}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setBanner(`Downloaded bulk GST invoice archive (${exportFy === "ALL" ? "All Paid" : `FY ${exportFy}`}).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "ZIP export failed.");
    } finally {
      setExportingZip(false);
    }
  }

  async function syncInvoiceStatus(inv: InvoiceRecord) {
    setSyncingInvoiceId(inv.id);
    setActionError("");
    try {
      const res = await apiFetch<{
        ok: boolean;
        synced: boolean;
        alreadyPaid?: boolean;
        message?: string;
        invoice?: InvoiceRecord;
      }>(`/api/billing/invoices/${inv.id}/sync`, { method: "POST" });
      if (res.synced || res.alreadyPaid) {
        setLastPaidInvoice({ id: inv.id, invoiceNumber: inv.invoiceNumber });
        setBanner(`Payment confirmed! GST Invoice ${inv.invoiceNumber} is now ready to download.`);
        await reloadMe();
        await loadAll();
      } else {
        setBanner(res.message || "Payment is still awaiting capture from Razorpay.");
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not check payment status.");
    } finally {
      setSyncingInvoiceId(null);
    }
  }

  async function emailInvoicePdf(inv: InvoiceRecord) {
    setEmailingInvoiceId(inv.id);
    setActionError("");
    try {
      const res = await apiFetch<{
        ok: boolean;
        recipient: string;
        driver: string;
      }>(`/api/billing/invoices/${inv.id}/email`, {
        method: "POST",
        body: JSON.stringify(billEmail.trim() ? { email: billEmail.trim() } : {}),
      });
      setBanner(
        `GST Invoice ${inv.invoiceNumber} queued to ${res.recipient} (${res.driver === "resend" ? "sent via Resend" : "simulated dev mode"}).`,
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not email invoice PDF.");
    } finally {
      setEmailingInvoiceId(null);
    }
  }

  async function previewPlanQuote(plan: "growth" | "scale" | "partner") {
    setActionError("");
    try {
      const q = await apiFetch<Omit<BillingQuoteResponse, "plan" | "cycle">>(
        "/api/billing/quote",
        {
          method: "POST",
          body: JSON.stringify({
            plan,
            billingCycle,
            gstin,
            ...(couponCode.trim() ? { coupon: couponCode.trim().toUpperCase() } : {}),
          }),
        },
      );
      setQuotePreview({ ...q, plan, cycle: billingCycle });
      setBanner(`Quoted ${plan.toUpperCase()} (${billingCycle}): ₹${q.totalAmountInr.toLocaleString("en-IN")} incl. 18% GST.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not generate quote.");
    }
  }

  async function manageBillingAction(payload: Record<string, unknown>, successText: string) {
    setManagingBilling(true);
    setActionError("");
    try {
      await apiFetch("/api/billing/manage", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setBanner(successText);
      await reloadMe();
      await loadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Billing update failed.");
    } finally {
      setManagingBilling(false);
    }
  }

  async function runTestAutoComplete(
    invoiceId: string,
    meta: { plan: string; cycle: string; totalInr: number },
  ) {
    setTestCheckoutModal({
      invoiceId,
      plan: meta.plan,
      cycle: meta.cycle,
      totalInr: meta.totalInr,
      step: "authorizing",
    });
    try {
      await new Promise((r) => setTimeout(r, 450));
      setTestCheckoutModal((prev) => (prev ? { ...prev, step: "issuing" } : null));
      const res = await apiFetch<{
        ok: true;
        invoice: InvoiceRecord;
        currentPlan: string;
      }>(`/api/billing/invoices/${encodeURIComponent(invoiceId)}/test-complete`, {
        method: "POST",
      });
      setTestCheckoutModal((prev) =>
        prev
          ? { ...prev, step: "done", invoiceNumber: res.invoice.invoiceNumber }
          : null,
      );
      setLastPaidInvoice({
        id: res.invoice.id,
        invoiceNumber: res.invoice.invoiceNumber,
      });
      setBanner(
        `Test payment auto-completed! Activated ${meta.plan.toUpperCase()} · GST Invoice ${res.invoice.invoiceNumber}.`,
      );
      await new Promise((r) => setTimeout(r, 900));
      setTestCheckoutModal(null);
      setQuotePreview(null);
      await reloadMe();
      await loadAll();
    } catch (err) {
      setTestCheckoutModal(null);
      setActionError(err instanceof Error ? err.message : "Test payment auto-completion failed.");
    }
  }

  async function completePendingTestInvoice(inv: InvoiceRecord) {
    setSyncingInvoiceId(inv.id);
    setActionError("");
    try {
      await runTestAutoComplete(inv.id, {
        plan: inv.plan,
        cycle: inv.billingCycle,
        totalInr: inv.totalAmountInr,
      });
    } finally {
      setSyncingInvoiceId(null);
    }
  }

  async function subscribePlan(plan: "growth" | "scale" | "partner") {
    setSubscribing(true);
    setActionError("");
    try {
      const matchingQuoteId =
        quotePreview && quotePreview.plan === plan && quotePreview.cycle === billingCycle
          ? quotePreview.terms.quoteId
          : undefined;
      if (!matchingQuoteId) {
        await previewPlanQuote(plan);
        return;
      }
      const checkout = await apiFetch<{
        ok: true;
        mode: "razorpay" | "sandbox";
        isTestMode?: boolean;
        razorpayKeyId: string | null;
        orderId: string;
        amountPaisa: number;
        invoice: InvoiceRecord;
      }>("/api/billing/checkout", {
        method: "POST",
        body: JSON.stringify({
          plan,
          billingCycle,
          gstin,
          ...(couponCode.trim() ? { coupon: couponCode.trim().toUpperCase() } : {}),
          ...(matchingQuoteId ? { quoteId: matchingQuoteId } : {}),
        }),
      });

      const shouldAutoComplete =
        checkout.mode === "sandbox" || (Boolean(checkout.isTestMode) && autoPayInTestMode);

      if (shouldAutoComplete) {
        await runTestAutoComplete(checkout.invoice.id, {
          plan,
          cycle: billingCycle,
          totalInr: checkout.invoice.totalAmountInr,
        });
        return;
      }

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
              image: new URL("/brand/pulseshelf-mark-128.png", window.location.origin).href,
              description: `${plan.toUpperCase()} (${billingCycle}) incl. 18% GST`,
              order_id: checkout.orderId,
              prefill: {
                name: me?.user?.name || "",
                email: billEmail || me?.user?.email || "",
              },
              theme: { color: "#059669" },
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
                  setLastPaidInvoice({
                    id: verified.invoice.id,
                    invoiceNumber: verified.invoice.invoiceNumber,
                  });
                  setBanner(
                    `Payment verified! Activated ${plan.toUpperCase()} · GST Invoice ${verified.invoice.invoiceNumber}.`,
                  );
                  resolve();
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => {
                  void loadAll();
                  resolve();
                },
              },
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
      }

      setQuotePreview(null);
      await reloadMe();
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
      title: "Marketplace & ERP connections",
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
                <input disabled={!isFounder}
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
                  <select disabled={!isFounder}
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
                    <span className="text-[11px] font-medium text-slate-500">
                      Link shown once at creation
                      {inv.expiresAt
                        ? ` · Exp ${new Date(inv.expiresAt).toLocaleDateString("en-IN")}`
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={sendInvite} className="card-corp space-y-4 rounded-2xl p-6 lg:col-span-5">
            <fieldset className="contents" disabled={!isFounder}>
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
                <button disabled={!isFounder}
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
              <button disabled={!isFounder}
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
                className="btn-primary rounded-xl px-4 py-2 text-xs disabled:opacity-40"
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
                  disabled={!isFounder}
                  value={tolMinInr}
                  onChange={(e) => setTolMinInr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Rounding Tolerance (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  disabled={!isFounder}
                  value={tolPct}
                  onChange={(e) => setTolPct(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white disabled:opacity-50"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-5 font-medium text-[#0B0F14]">
                <input
                  type="checkbox"
                  disabled={!isFounder}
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
                Monday growth brief · 9:00 AM IST
              </h2>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                {whatsappCloudConfigured
                  ? "WhatsApp Cloud API Live"
                  : "WhatsApp not configured"}
              </span>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#0B0F14]">
              <input
                type="checkbox"
                disabled={!isFounder || me?.activeOrganization.workspaceMode==="SANDBOX"}
                checked={mondayBriefEnabled}
                onChange={(e) => setMondayBriefEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#059669]"
              />
              Send the completed week’s report on Mondays at 9 AM IST
            </label>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                WhatsApp number · leave blank for owner email
              </label>
              <input
                disabled={!isFounder || me?.activeOrganization.workspaceMode==="SANDBOX"}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white disabled:opacity-50"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button disabled={!isFounder || me?.activeOrganization.workspaceMode==="SANDBOX"}
                type="button"
                onClick={() => saveGovernance()}
                className="btn-ghost rounded-xl px-4 py-2.5 text-xs disabled:opacity-40"
              >
                Save Settings
              </button>
              <button
                type="button"
                disabled={!finance || sendingTest || me?.activeOrganization.workspaceMode==="SANDBOX"}
                onClick={sendTestBrief}
                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
              >
                <Send size={13} /> {sendingTest ? "Sending..." : "Send live overview test"}
              </button>
              <a className="ui-btn-secondary px-3 text-xs" href="/growth/weekly">Open weekly report</a>
            </div>
          </div>

          <div className="card-corp space-y-4 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#0B0F14]">
              Live overview · test message
            </h2>
            <pre
              className="ui-surface-2 ui-font-mono whitespace-pre-wrap p-4 text-xs leading-relaxed"
              style={{ color: "var(--ui-text-primary)" }}
            >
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

      {/* TAB 3: Razorpay Billing, Grace Period, Quotas & 18% GST */}
      {tab === "billing" && (
        <div className="space-y-6">
          {/* Subscription Card */}
          <div className="ui-surface-1 overflow-hidden">
            <div
              className="border-b px-6 py-4"
              style={{
                backgroundColor: "var(--ui-surface-2)",
                borderColor: "var(--ui-rule)",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-medium" style={{ color: "var(--ui-brand-text)" }}>
                      Subscription &amp; billing control
                    </span>
                    {billingTestMode ? (
                      <span className="ui-pill-amber ui-font-mono inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                        <Zap size={10} /> Test mode
                      </span>
                    ) : (
                      <span className="ui-pill-mint ui-font-mono inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                        <ShieldCheck size={10} /> {razorpayConfigured ? "Live Razorpay" : "Sandbox"}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <h2 className="ui-font-display text-2xl font-semibold capitalize tracking-tight" style={{ color: "var(--ui-text-primary)" }}>
                      {currentPlan} workspace
                    </h2>
                    {billingState && (
                      <span
                        className={`ui-font-mono rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          billingState.status === "active"
                            ? "ui-pill-mint"
                            : billingState.status === "grace" ||
                                billingState.status === "past_due" ||
                                billingState.status === "trial"
                              ? "ui-pill-amber"
                              : "ui-pill-coral"
                        }`}
                      >
                        {billingState.status.replace("_", " ")} ·{" "}
                        {billingState.status === "grace"
                          ? `${billingState.graceDaysLeft ?? 1}d grace left`
                          : `${billingState.days}d left`}
                      </span>
                    )}
                  </div>
                  {billingState && (
                    <p className="ui-font-mono mt-1.5 text-[11px] tabular-nums" style={{ color: "var(--ui-text-muted)" }}>
                      {currentPlan === "pilot" ? "Trial ends" : "Paid through"}{" "}
                      {billingTime(billingState.end)}
                      {billingState.graceEndsAt
                        ? ` · Grace ends ${billingTime(billingState.graceEndsAt)} (${billingState.graceDays ?? 3}d)`
                        : ""}
                      {billingRecurring ? ` · AutoPay: ${billingRecurring}` : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2.5">
                  <div
                    className="inline-flex rounded-xl border p-1 text-xs font-semibold"
                    style={{
                      borderColor: "var(--ui-rule)",
                      backgroundColor: "var(--ui-surface-1)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuotePreview(null);
                        setBillingCycle("monthly");
                      }}
                      className="rounded-lg px-3 py-1.5 transition"
                      style={{
                        backgroundColor: billingCycle === "monthly" ? "var(--ui-brand-bg)" : "transparent",
                        color: billingCycle === "monthly" ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                      }}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuotePreview(null);
                        setBillingCycle("annual");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition"
                      style={{
                        backgroundColor: billingCycle === "annual" ? "var(--ui-brand-bg)" : "transparent",
                        color: billingCycle === "annual" ? "var(--ui-on-brand)" : "var(--ui-text-muted)",
                      }}
                    >
                      Annual
                      <span
                        className="ui-font-mono rounded px-1 py-0.5 text-[9.5px] font-bold"
                        style={{
                          backgroundColor:
                            billingCycle === "annual" ? "var(--ui-surface-1)" : "var(--ui-mint-wash)",
                          color: billingCycle === "annual" ? "var(--ui-brand-text)" : "var(--ui-mint-text)",
                        }}
                      >
                        -20%
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {billingTestMode && (
                      <button
                        type="button"
                        onClick={() => setAutoPayInTestMode((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                          autoPayInTestMode
                            ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                            : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                        title="When enabled in dev/test mode, checkout auto-settles and auto-closes instead of holding on a Razorpay QR timer."
                      >
                        <Zap size={10} />
                        Auto-Pay (Test): {autoPayInTestMode ? "ON" : "OFF"}
                      </button>
                    )}
                    <Link
                      href="/success"
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      AutoPay Mandates →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {billingUsage && billingCap && (() => {
              const allMeters = [
                ["Brands", billingUsage.brands ?? quotas?.usedBrands ?? 1, billingCap.brands ?? quotas?.maxBrands ?? 1],
                ["SKUs", billingUsage.skus ?? quotas?.usedSkus ?? 0, billingCap.skus ?? quotas?.maxSkus ?? 100],
                ["Team Seats", billingUsage.seats ?? 1, billingCap.seats ?? 5],
                ["Orders / mo", billingUsage.orders ?? 0, billingCap.orders ?? 500],
                ["PIN Monitors", billingUsage.pins ?? 0, billingCap.pins],
                ["Connections", billingUsage.integrations ?? 0, billingCap.integrations],
                ["Records / mo", billingUsage.records ?? 0, billingCap.records],
                ["API Calls / mo", billingUsage.api ?? 0, billingCap.api],
                ["AI Requests / mo", billingUsage.ai ?? 0, billingCap.ai],
                ["Syncs / mo", billingUsage.automations ?? 0, billingCap.automations],
                ["Imports (MB)", Math.ceil((billingUsage.storage ?? 0) / 1000000), billingCap.storage / 1000000],
              ] as const;
              const visibleMeters = showAllMeters ? allMeters : allMeters.slice(0, 4);
              return (
                <div className="px-6 py-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {visibleMeters.map(([label, used, max]) => {
                      const pct =
                        max >= Number.MAX_SAFE_INTEGER
                          ? 8
                          : Math.min(100, Math.round((used / Math.max(1, max)) * 100));
                      return (
                        <div
                          key={label}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                            <span>{label}</span>
                            <span className="font-mono font-semibold text-[#0B0F14] tabular-nums">
                              {used.toLocaleString("en-IN")}/
                              {max >= Number.MAX_SAFE_INTEGER ? "∞" : max.toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-[#059669]"
                              }`}
                              style={{ width: `${Math.max(pct, used > 0 ? 4 : 0)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">
                      {billingTestMode && autoPayInTestMode
                        ? "Test Mode Auto-Pay is ON — plan checkouts settle automatically and close in ~1s."
                        : "All prices exclude 18% GST (100% ITC claimable with valid GSTIN)."}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllMeters((v) => !v)}
                      className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                    >
                      {showAllMeters ? (
                        <>
                          Show fewer meters <ChevronUp size={13} />
                        </>
                      ) : (
                        <>
                          Show all {allMeters.length} usage meters <ChevronDown size={13} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Streamlined GSTIN & Promo Strip */}
          {billingOwner && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs shadow-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-semibold text-[#0B0F14]">Checkout Details</span>
                <input
                  value={gstin}
                  maxLength={15}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="Company GSTIN (for 18% ITC)"
                  className="w-56 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
                {GSTIN_REGEX.test(gstin.trim().toUpperCase()) ? (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                    B2B ITC Ready
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                    Optional · B2C without GSTIN
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Promo</span>
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="PROMO CODE"
                  className="w-36 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
              </div>
            </div>
          )}

          {billingLinked && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
              This brand workspace is billed under its parent organization account. Switch to the primary billing workspace to modify plans.
            </div>
          )}

          {quotePreview && (
            <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-teal-50/70 p-5 text-xs text-emerald-950 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles size={14} className="text-[#059669]" />
                    <span className="font-bold uppercase tracking-wide text-[#047857]">
                      Order Quote Ready · {quotePreview.plan} ({quotePreview.cycle})
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200">
                      {billingTime(quotePreview.terms.start).slice(0, 12)} →{" "}
                      {billingTime(quotePreview.terms.end).slice(0, 12)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-slate-700">
                    <span>List: ₹{(quotePreview.terms.list / 100).toLocaleString("en-IN")}</span>
                    {quotePreview.terms.credit > 0 && (
                      <span className="text-emerald-700">
                        Proration: -₹{(quotePreview.terms.credit / 100).toLocaleString("en-IN")}
                      </span>
                    )}
                    {quotePreview.terms.discount > 0 && (
                      <span className="text-emerald-700">
                        Coupon: -₹{(quotePreview.terms.discount / 100).toLocaleString("en-IN")}
                      </span>
                    )}
                    <span>GST (18%): ₹{quotePreview.gstAmountInr.toLocaleString("en-IN")}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Net Payable
                    </p>
                    <p className="font-display text-xl font-bold text-[#0B0F14] tabular-nums">
                      ₹{quotePreview.totalAmountInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!billingOwner || subscribing}
                    onClick={() => void subscribePlan(quotePreview.plan)}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-sm disabled:opacity-50"
                  >
                    {subscribing ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Processing...
                      </>
                    ) : billingTestMode && autoPayInTestMode ? (
                      <>
                        <Zap size={13} /> Confirm &amp; Auto-Pay (Test)
                      </>
                    ) : (
                      <>Confirm &amp; Pay →</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                [
                  "growth",
                  billingPlans.growth.label,
                  billingPlans.growth.monthly,
                  billingPlans.growth.annual,
                  `${billingPlans.growth.maxBrands} brand · Up to ${billingPlans.growth.maxSkus} SKUs`,
                  ["3-way PO / GRN / Payout match", "Rule 46 GST invoices & CSV exports", "Unmapped SKU quarantine desk", "1-click KAM Claim Proof ZIPs"],
                ],
                [
                  "scale",
                  billingPlans.scale.label,
                  billingPlans.scale.monthly,
                  billingPlans.scale.annual,
                  `1 brand · Up to ${billingPlans.scale.maxSkus} SKUs · All modules`,
                  ["Everything in Growth Brand", "GSTR-2B / 8 / 26AS statutory tie-out", "True SKU margin & Ad-Waste breaker", "TallyPrime XML & Zoho Books sync"],
                ],
                [
                  "partner",
                  billingPlans.partner.label,
                  billingPlans.partner.monthly,
                  billingPlans.partner.annual,
                  `Up to ${billingPlans.partner.maxBrands} brands · ${billingPlans.partner.maxSkus} SKUs`,
                  ["Everything in Scale Command", "1-to-20 Multi-Brand Portfolio HQ", "Strict server-side COGS RBAC masking", "Enterprise API & priority support"],
                ],
              ] as const
            ).map(([key, name, monthlyPrice, annualPrice, desc, features]) => {
              const displayPrice = billingCycle === "annual" ? annualPrice : monthlyPrice;
              const isPopular = key === "scale";
              const isSelected = highlightedPlan === key || (quotePreview?.plan === key && quotePreview.cycle === billingCycle);
              const isExactCurrentActive =
                currentPlan === key &&
                billingState?.status === "active" &&
                billingCycle === "monthly";
              const annualSavings = (monthlyPrice - annualPrice) * 12;
              return (
                <div
                  key={key}
                  className={`relative flex flex-col justify-between rounded-2xl p-6 transition ${
                    isSelected
                      ? "border-2 border-emerald-500 bg-white shadow-md ring-4 ring-emerald-500/10"
                      : isPopular
                        ? "border-2 border-emerald-400/70 bg-white shadow-sm"
                        : "border border-slate-200 bg-white shadow-sm hover:border-slate-300"
                  }`}
                >
                  {isPopular && (
                    <span className="absolute -top-2.5 right-5 rounded-full bg-[#059669] px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white shadow-sm">
                      Most Popular
                    </span>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#0B0F14]">{name}</h3>
                      {currentPlan === key && billingState?.status === "active" && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-800">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{desc}</p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold tracking-tight text-[#0B0F14] tabular-nums">
                        ₹{displayPrice.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-slate-500">/mo + 18% GST</span>
                    </div>
                    {billingCycle === "annual" ? (
                      <p className="mt-1 font-mono text-[10px] font-semibold text-emerald-700 tabular-nums">
                        Save ₹{annualSavings.toLocaleString("en-IN")}/yr billed annually
                      </p>
                    ) : (
                      <p className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                        ₹{annualPrice.toLocaleString("en-IN")}/mo on annual billing
                      </p>
                    )}

                    <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                      {features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#059669]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex gap-2">
                    <button
                      type="button"
                      disabled={!billingOwner || subscribing}
                      onClick={() => previewPlanQuote(key)}
                      className="btn-ghost rounded-xl px-3 py-2.5 text-xs disabled:opacity-50"
                    >
                      Quote
                    </button>
                    <button
                      type="button"
                      disabled={!billingOwner || subscribing}
                      onClick={() => subscribePlan(key)}
                      className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                        isPopular || isSelected
                          ? "btn-primary shadow-sm"
                          : "border border-slate-900 bg-[#0B1220] text-white hover:bg-slate-800"
                      }`}
                    >
                      {quotePreview?.plan !== key || quotePreview.cycle !== billingCycle
                        ? "Review price"
                        : isExactCurrentActive
                          ? "Renew early"
                          : currentPlan === key
                            ? `Renew (${billingCycle})`
                            : billingTestMode && autoPayInTestMode
                              ? `Auto-Pay ${name}`
                              : `Activate ${name}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {billingOwner && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card-corp space-y-3 rounded-2xl p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                    GST Tax Invoice Billing Profile
                  </h3>
                  {GSTIN_REGEX.test(gstin.trim().toUpperCase()) ? (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      B2B ITC Ready · {gstin.trim().slice(0, 2)}
                    </span>
                  ) : (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                      B2C · Add GSTIN for 18% ITC
                    </span>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    value={billEmail}
                    onChange={(e) => setBillEmail(e.target.value)}
                    placeholder="accounts@company.in"
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  />
                  <select
                    value={billStateCode}
                    onChange={(e) => setBillStateCode(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                  >
                    {INDIA_GST_STATES.map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setGstin(next);
                    if (/^\d{2}/.test(next)) setBillStateCode(next.slice(0, 2));
                  }}
                  placeholder="15-char GSTIN (e.g. 27AAACP1234A1Z5) to claim 18% ITC"
                  className={`w-full rounded-xl border px-3 py-2 font-mono text-[#0B0F14] outline-none focus:bg-white ${
                    gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase())
                      ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                      : "border-slate-300 bg-slate-50 focus:border-[#059669]"
                  }`}
                />
                {gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase()) && (
                  <p className="text-[11px] font-medium text-rose-700">
                    Enter a valid 15-character Indian GSTIN (format: 27AAACP1234A1Z5) or leave blank for B2C.
                  </p>
                )}
                <input
                  type="text"
                  value={billAddress}
                  onChange={(e) => setBillAddress(e.target.value)}
                  placeholder="Registered billing address (required for production GST invoice)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14] outline-none focus:border-[#059669] focus:bg-white"
                />
                <button
                  type="button"
                  disabled={
                    managingBilling ||
                    !billEmail.trim() ||
                    billAddress.trim().length < 3 ||
                    Boolean(gstin.trim() && !GSTIN_REGEX.test(gstin.trim().toUpperCase()))
                  }
                  onClick={() =>
                    manageBillingAction(
                      {
                        action: "details",
                        email: billEmail.trim(),
                        address: billAddress.trim(),
                        state: billStateCode,
                        gstin: gstin.trim().toUpperCase(),
                      },
                      "Saved GST billing profile & GSTIN details.",
                    )
                  }
                  className="btn-ghost rounded-xl px-4 py-2 font-semibold text-[#047857] disabled:opacity-50"
                >
                  Save Billing Profile
                </button>
              </div>

              <div className="card-corp space-y-3 rounded-2xl p-5 text-xs">
                <h3 className="font-display text-sm font-bold text-[#0B0F14]">
                  Prepaid Term Renewal Controls
                </h3>
                {billProfileNext && (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-sky-900">
                    Payment required for the next term · <strong className="uppercase">{billProfileNext.plan}</strong> ({billProfileNext.cycle})
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={schedulePlan}
                    onChange={(e) => setSchedulePlan(e.target.value as "growth" | "scale" | "partner")}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14]"
                  >
                    <option value="growth">Growth</option>
                    <option value="scale">Scale</option>
                    <option value="partner">Partner</option>
                  </select>
                  <select
                    value={scheduleCycle}
                    onChange={(e) => setScheduleCycle(e.target.value as "monthly" | "annual")}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14]"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                  <button
                    type="button"
                    disabled={managingBilling}
                    onClick={() =>
                      manageBillingAction(
                        { action: "schedule", plan: schedulePlan, cycle: scheduleCycle },
                        `Saved ${schedulePlan.toUpperCase()} (${scheduleCycle}). Complete payment to renew.`,
                      )
                    }
                    className="btn-ghost rounded-xl px-3 py-2 font-semibold text-[#047857] disabled:opacity-50"
                  >
                    Save Next Term
                  </button>
                </div>

                {billCancelling ? (
                  <button
                    type="button"
                    disabled={managingBilling}
                    onClick={() =>
                      manageBillingAction({ action: "resume" }, "Cancellation removed. Renew by making a payment.")
                    }
                    className="btn-primary rounded-xl px-4 py-2 font-semibold disabled:opacity-50"
                  >
                    Resume Cancelled Term
                  </button>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      value={cancelReasonInput}
                      onChange={(e) => setCancelReasonInput(e.target.value)}
                      placeholder="Cancellation reason (min 3 chars)"
                      className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[#0B0F14]"
                    />
                    <button
                      type="button"
                      disabled={managingBilling || cancelReasonInput.trim().length < 3}
                      onClick={() =>
                        manageBillingAction(
                          { action: "cancel", reason: cancelReasonInput.trim() },
                          "Scheduled cancellation at end of current billing period.",
                        )
                      }
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Cancel at Period End
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {invoices.length > 0 && (() => {
            const paidInvoicesCount = invoices.filter(
              (i) => i.status === "PAID" || i.status === "REFUNDED",
            ).length;
            const visibleInvoices = invoices.filter((i) => {
              if (invoiceFilter === "paid") return i.status === "PAID" || i.status === "REFUNDED";
              if (invoiceFilter === "open")
                return i.status === "PENDING" || i.status === "FAILED" || i.status === "EXPIRED";
              return true;
            });
            return (
              <div className="card-corp overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3.5 text-sm font-bold text-[#0B0F14]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span>Payments, invoices &amp; credit notes</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      {paidInvoicesCount} PAID
                    </span>
                    {paidInvoicesCount > 0 && (
                      <>
                        <button
                          type="button"
                          className="text-xs font-semibold text-emerald-800 underline"
                          onClick={() => exportPayments(invoices)}
                        >
                          Export CSV
                        </button>
                        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                          <select
                            value={exportFy}
                            onChange={(e) => setExportFy(e.target.value)}
                            className="rounded-md bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-slate-700 outline-none"
                          >
                            <option value="2026-27">FY 2026-27</option>
                            <option value="2025-26">FY 2025-26</option>
                            <option value="ALL">All Paid</option>
                          </select>
                          <button
                            type="button"
                            disabled={exportingZip}
                            onClick={() => void downloadFyZip()}
                            className="inline-flex items-center gap-1 rounded-md bg-[#059669] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                          >
                            <Download size={10} />
                            {exportingZip ? "Zipping..." : "FY ZIP"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    {(
                      [
                        ["all", `All (${invoices.length})`],
                        ["paid", `Paid (${paidInvoicesCount})`],
                        ["open", `Open / Failed (${invoices.length - paidInvoicesCount})`],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setInvoiceFilter(key)}
                        className={`rounded-lg px-2.5 py-1 transition ${
                          invoiceFilter === key
                            ? "bg-[#0B0F14] text-white"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {lastPaidInvoice && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/70 px-6 py-3 text-xs text-emerald-900">
                    <span>
                      Latest invoice ready: <strong className="font-mono">{lastPaidInvoice.invoiceNumber}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadBillingPdf(
                          `/api/billing/invoices/${lastPaidInvoice.id}/pdf`,
                          `PulseShelf_GST_Invoice_${safeFileToken(lastPaidInvoice.invoiceNumber)}.pdf`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-[#047857]"
                    >
                      <Download size={12} /> Download GST Invoice PDF
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-100 text-xs">
                  {visibleInvoices.length === 0 ? (
                    <div className="px-6 py-8 text-center text-slate-500">
                      No invoices match this filter.
                    </div>
                  ) : (
                    visibleInvoices.map((inv) => {
                      const isDownloadable = inv.status === "PAID" || inv.status === "REFUNDED";
                      const canSyncPending =
                        inv.status === "PENDING" &&
                        inv.razorpayOrderId &&
                        !inv.razorpayOrderId.startsWith("order_rzp_") &&
                        !inv.razorpayOrderId.startsWith("creating_");
                      const canRetry = inv.status === "FAILED" || inv.status === "EXPIRED";
                      const hasCreditNote =
                        inv.status === "REFUNDED" ||
                        Boolean(inv.refunds?.some((r) => r.status === "processed"));
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-mono font-semibold ${
                                  isDownloadable
                                    ? "text-[#047857]"
                                    : inv.status === "FAILED"
                                      ? "text-rose-700"
                                      : inv.status === "EXPIRED"
                                        ? "text-slate-500"
                                        : "text-amber-700"
                                }`}
                              >
                                {inv.invoiceNumber} ·{" "}
                                {inv.status === "PENDING" &&
                                inv.terms &&
                                Date.parse(inv.terms.expires) <= Date.now()
                                  ? "Checkout expired"
                                  : inv.status}
                                {inv.paidAt && inv.liveCapture === false && " · Test payment"}
                              </span>
                              {inv.paymentMethod === "NEFT" && (
                                <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800">
                                  NEFT{inv.utrNumber ? ` · ${inv.utrNumber}` : ""}
                                </span>
                              )}
                              {inv.creditNoteNumber && (
                                <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                                  CN: {inv.creditNoteNumber}
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 grid gap-0.5 text-[11px] text-slate-600 break-all">
                              <p>
                                {inv.paidAt ? "Paid" : "Created"}{" "}
                                {billingTime(inv.paidAt || inv.issuedAt)}
                              </p>
                              {inv.utrNumber ? (
                                <p>Bank UTR {inv.utrNumber}</p>
                              ) : inv.razorpayPaymentId ? (
                                <p>Payment ID {inv.razorpayPaymentId}</p>
                              ) : null}
                              <p>Order ID {inv.razorpayOrderId}</p>
                              {inv.terms && inv.paidAt && !inv.review && (
                                <p className="font-medium text-slate-800">
                                  Service from {billingTime(inv.terms.start)} to{" "}
                                  {billingTime(inv.terms.end)}
                                </p>
                              )}
                              {inv.terms && !!(inv.terms.credit || inv.terms.discount) && (
                                <p>
                                  Unused term credit ₹{(inv.terms.credit / 100).toFixed(2)} ·
                                  Discount ₹{(inv.terms.discount / 100).toFixed(2)}
                                </p>
                              )}
                              {inv.tdsDeductedInr ? (
                                <p className="text-teal-700">
                                  TDS u/s 194J/194C reported: ₹{inv.tdsDeductedInr.toLocaleString("en-IN")}
                                </p>
                              ) : null}
                              {inv.refunds?.map((r) => (
                                <p key={r.key}>
                                  Refund ₹{(r.amount / 100).toFixed(2)} · {r.status}
                                </p>
                              ))}
                            </div>
                            {inv.review && (
                              <p className="mt-0.5 text-[11px] text-amber-700">{inv.review}</p>
                            )}
                          </div>
                          <span className="capitalize text-[#0B0F14]">
                            {inv.plan} ({inv.billingCycle}){" "}
                            {inv.gstin ? `· GSTIN: ${inv.gstin}` : ""}
                          </span>
                          <span className="font-mono font-semibold text-[#0B0F14] tabular-nums">
                            ₹{inv.totalAmountInr.toLocaleString("en-IN")} (incl. ₹
                            {inv.gstAmountInr.toLocaleString("en-IN")} GST)
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {isDownloadable ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void downloadBillingPdf(
                                      `/api/billing/invoices/${inv.id}/pdf`,
                                      `PulseShelf_GST_Invoice_${safeFileToken(inv.invoiceNumber)}.pdf`,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#047857] hover:bg-emerald-100"
                                >
                                  <Download size={12} /> Tax Invoice PDF
                                </button>
                                <button
                                  type="button"
                                  disabled={emailingInvoiceId === inv.id}
                                  onClick={() => void emailInvoicePdf(inv)}
                                  className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 disabled:opacity-50"
                                >
                                  <Send size={11} />{" "}
                                  {emailingInvoiceId === inv.id ? "Sending..." : "Email PDF"}
                                </button>
                              </>
                            ) : inv.status === "PENDING" && billingTestMode ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={syncingInvoiceId === inv.id}
                                  onClick={() => void completePendingTestInvoice(inv)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                                >
                                  <Zap size={11} />{" "}
                                  {syncingInvoiceId === inv.id ? "Paying..." : "Auto-Pay (Test)"}
                                </button>
                                {canSyncPending && (
                                  <button
                                    type="button"
                                    disabled={syncingInvoiceId === inv.id}
                                    onClick={() => void syncInvoiceStatus(inv)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                                  >
                                    <RefreshCw size={11} /> Check Status
                                  </button>
                                )}
                              </div>
                            ) : canSyncPending ? (
                              <button
                                type="button"
                                disabled={syncingInvoiceId === inv.id}
                                onClick={() => void syncInvoiceStatus(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                              >
                                <RefreshCw size={11} />{" "}
                                {syncingInvoiceId === inv.id
                                  ? "Checking..."
                                  : "Check Payment Status"}
                              </button>
                            ) : canRetry && billingOwner ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextCycle = inv.billingCycle === "annual" ? "annual" : "monthly";
                                  setBillingCycle(nextCycle);
                                  if (inv.plan === "growth" || inv.plan === "scale" || inv.plan === "partner") {
                                    setHighlightedPlan(inv.plan);
                                    void previewPlanQuote(inv.plan);
                                  }
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#047857] hover:bg-emerald-100"
                              >
                                <RefreshCw size={11} /> Retry Payment
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                {inv.status === "FAILED"
                                  ? "Payment incomplete"
                                  : "Complete payment to unlock GST PDF"}
                              </span>
                            )}
                            {hasCreditNote && (
                              <button
                                type="button"
                                onClick={() =>
                                  void downloadBillingPdf(
                                    `/api/billing/invoices/${inv.id}/credit-note/pdf`,
                                    `PulseShelf_GST_Credit_Note_${safeFileToken(inv.creditNoteNumber || `CN-${inv.invoiceNumber}`)}.pdf`,
                                  )
                                }
                                className="btn-ghost inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800"
                              >
                                <Download size={12} /> Credit Note PDF
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

          {testCheckoutModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="bg-[#0B1220] px-6 py-5 text-white">
                  <div className="flex items-center justify-between">
                    <Logo size={24} />
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                      <Zap size={9} /> TEST MODE AUTO-PAY
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-[11px] uppercase text-slate-400">
                    {testCheckoutModal.plan} ({testCheckoutModal.cycle})
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-bold tabular-nums">
                    ₹{testCheckoutModal.totalInr.toLocaleString("en-IN")}
                    <span className="ml-1.5 text-xs font-normal text-slate-400">incl. 18% GST</span>
                  </p>
                </div>
                <div className="space-y-3 px-6 py-5 text-xs">
                  {(
                    [
                      ["authorizing", "Authorizing test payment gateway capture"],
                      ["issuing", "Generating sequential Rule 46 GST Tax Invoice"],
                      ["done", testCheckoutModal.invoiceNumber ? `Paid · ${testCheckoutModal.invoiceNumber} issued!` : "Completed! Closing window..."],
                    ] as const
                  ).map(([stage, label], idx) => {
                    const order = ["creating", "authorizing", "issuing", "done"];
                    const curIdx = order.indexOf(testCheckoutModal.step);
                    const stageIdx = order.indexOf(stage);
                    const isDone = curIdx > stageIdx || testCheckoutModal.step === "done";
                    const isActive = curIdx === stageIdx && testCheckoutModal.step !== "done";
                    return (
                      <div key={idx} className="flex items-center gap-2.5">
                        {isDone ? (
                          <CheckCircle2 size={16} className="shrink-0 text-[#059669]" />
                        ) : isActive ? (
                          <Loader2 size={16} className="shrink-0 animate-spin text-[#059669]" />
                        ) : (
                          <div className="h-4 w-4 shrink-0 rounded-full border border-slate-300" />
                        )}
                        <span className={isDone ? "font-semibold text-[#0B0F14]" : isActive ? "font-medium text-[#047857]" : "text-slate-400"}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                  <p className="pt-2 text-center font-mono text-[10px] text-slate-400">
                    {testCheckoutModal.step === "done"
                      ? "Auto-closing window..."
                      : "Dev/Test mode skips the manual UPI QR timer."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {/* TAB 6: ERP & OMS Zero-Touch Connectors */}
      {tab === "connectors" && (
        <div className="space-y-6">
          <MarketplaceFeeds key={workspaceEpoch}/>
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
            <fieldset className="contents" disabled={!isFounder}>
              <div className="absolute inset-x-0 top-0 h-1 bg-[#059669]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#0B0F14]">
                  Connect ERP / OMS (AES-256-GCM Vault)
                </h2>
                <p className="text-xs text-slate-500">
                  Push Zoho Books journals, export TallyPrime XML, or pull master SKUs from Unicommerce / Shopify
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
                        setErpLabel("TallyPrime Desktop XML Export");
                        setErpEndpoint("");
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
                    <option value="TALLY_PRIME">TallyPrime (XML File Export — Desktop)</option>
                    <option value="UNICOMMERCE">Unicommerce (OMS Catalog Sync)</option>
                    <option value="SHOPIFY">Shopify (D2C SKU &amp; COGS Pull)</option>
                  </select>
                </div>
                {erpProvider === "TALLY_PRIME" ? (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-slate-700">
                    <p className="font-semibold text-[#0B0F14]">
                      TallyPrime runs locally — use XML Export instead of cloud push
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      Desktop/LAN TallyPrime cannot receive direct HTTP pushes from our hosted
                      server (and localhost bridges are blocked for security). Download a balanced
                      XML file and import it in TallyPrime via <strong>Alt+O → Import → Vouchers</strong>.
                      Customize ledger heads under Rate Cards &amp; GSTIN.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!finance}
                        onClick={async () => {
                          try {
                            const token = getStoredToken();
                            const res = await fetch("/api/reconciliation/export/tally-xml", {
                              credentials: "include",
                              headers: token ? { Authorization: `Bearer ${token}` } : {},
                            });
                            if (!res.ok) throw new Error(`Export failed (${res.status}).`);
                            const blob = await res.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `PulseShelf_TallyPrime_${me.activeOrganization.slug}.xml`;
                            a.click();
                            URL.revokeObjectURL(url);
                            setBanner("Downloaded TallyPrime Settlement XML.");
                          } catch (err) {
                            setActionError(err instanceof Error ? err.message : "Export failed.");
                          }
                        }}
                        className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] disabled:opacity-40"
                      >
                        <Download size={12} /> Download Tally XML
                      </button>
                      <button
                        type="button"
                        disabled={!finance}
                        onClick={async () => {
                          try {
                            const token = getStoredToken();
                            const res = await fetch("/api/reconciliation/export/recovery-xml", {
                              credentials: "include",
                              headers: token ? { Authorization: `Bearer ${token}` } : {},
                            });
                            if (!res.ok) throw new Error(`Export failed (${res.status}).`);
                            const blob = await res.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `PulseShelf_Recovery_Reversal_${me.activeOrganization.slug}.xml`;
                            a.click();
                            URL.revokeObjectURL(url);
                            setBanner("Downloaded TallyPrime Recovery Reversal XML.");
                          } catch (err) {
                            setActionError(err instanceof Error ? err.message : "Export failed.");
                          }
                        }}
                        className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] text-[#047857] disabled:opacity-40"
                      >
                        <Download size={12} /> Recovery XML
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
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
                      Org / Company ID
                    </label>
                    <input
                      aria-label="Accounting company"
                      required={[
                        "ZOHO_BOOKS",
                        "BUSY",
                        "ERP_NEXT_JOURNAL",
                        "SAP_JOURNAL",
                      ].includes(erpProvider)}
                      value={erpOrgId}
                      onChange={(e) => setErpOrgId(e.target.value)}
                      placeholder="60012345"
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
                  ) : ["BUSY", "ERP_NEXT_JOURNAL", "SAP_JOURNAL"].includes(erpProvider) ? (
                    <p className="mt-2">
                      Requires an approved partner endpoint implementing the PulseShelf journal
                      contract.
                    </p>
                  ) : null}
                </div>
                  </>
                )}
              </div>
              {erpProvider !== "TALLY_PRIME" && (
                <button
                  disabled={savingErp}
                  className="btn-primary w-full rounded-xl py-2.5 text-xs disabled:opacity-50"
                >
                  {savingErp ? "Encrypting & Saving..." : "Save Encrypted Connector"}
                </button>
              )}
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
                          {c.provider === "TALLY_PRIME" ? (
                            <>
                              <button
                                type="button"
                                disabled={!finance}
                                onClick={async () => {
                                  try {
                                    const token = getStoredToken();
                                    const res = await fetch("/api/reconciliation/export/tally-xml", {
                                      credentials: "include",
                                      headers: token ? { Authorization: `Bearer ${token}` } : {},
                                    });
                                    if (!res.ok) throw new Error(`Export failed (${res.status}).`);
                                    const blob = await res.blob();
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement("a");
                                    a.href = url;
                                    a.download = `PulseShelf_TallyPrime_${me.activeOrganization.slug}.xml`;
                                    a.click();
                                    URL.revokeObjectURL(url);
                                    setBanner("Downloaded TallyPrime Settlement XML.");
                                  } catch (err) {
                                    setActionError(err instanceof Error ? err.message : "Export failed.");
                                  }
                                }}
                                className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] disabled:opacity-40"
                              >
                                <Download size={12} /> Download Tally XML
                              </button>
                              <button
                                type="button"
                                disabled={!finance}
                                onClick={async () => {
                                  try {
                                    const token = getStoredToken();
                                    const res = await fetch("/api/reconciliation/export/recovery-xml", {
                                      credentials: "include",
                                      headers: token ? { Authorization: `Bearer ${token}` } : {},
                                    });
                                    if (!res.ok) throw new Error(`Export failed (${res.status}).`);
                                    const blob = await res.blob();
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement("a");
                                    a.href = url;
                                    a.download = `PulseShelf_Recovery_Reversal_${me.activeOrganization.slug}.xml`;
                                    a.click();
                                    URL.revokeObjectURL(url);
                                    setBanner("Downloaded TallyPrime Recovery Reversal XML.");
                                  } catch (err) {
                                    setActionError(err instanceof Error ? err.message : "Export failed.");
                                  }
                                }}
                                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] text-[#047857] disabled:opacity-40"
                              >
                                <Download size={12} /> Recovery XML
                              </button>
                            </>
                          ) : (
                            <>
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
                            </>
                          )}
                          <button disabled={!isFounder}
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/api/connectors/${c.id}`, { method: "DELETE" });
                                await loadAll();
                              } catch (err) {
                                setActionError(err instanceof Error ? err.message : "Action failed. Please try again.");
                              }
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-300 hover:text-[#E11D48] disabled:opacity-40"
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
