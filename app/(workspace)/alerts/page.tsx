"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Filter,
  Mail,
  MessageSquare,
  Paperclip,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Webhook,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch, getStoredToken } from "@/lib/api";

type AlertType =
  | "IMMEDIATE_OOS"
  | "LOW_STOCK_THRESHOLD"
  | "PREDICTED_OOS_6H"
  | "PREDICTED_OOS_12H"
  | "PREDICTED_OOS_24H"
  | "PREDICTED_OOS_48H"
  | "PREDICTED_OOS_72H"
  | "HIGH_DEMAND_SPIKE"
  | "LISTING_DISAPPEARED"
  | "UNSERVICEABLE_LOCATION"
  | "RESTOCK_CONFIRMED"
  | "STALE_DATA";

type AlertSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
type ChannelType = "IN_APP" | "EMAIL" | "WHATSAPP" | "SMS" | "SLACK" | "TEAMS" | "WEBHOOK" | "WEB_PUSH";
type IncidentStatus =
  | "OPEN"
  | "ACKNOWLEDGED"
  | "INVESTIGATING"
  | "REPLENISHMENT_ORDERED"
  | "AWAITING_RESTOCK"
  | "ESCALATED"
  | "CLOSED"
  | "REOPENED";

type AlertItem = {
  alertKey: string;
  dedupKey: string;
  locationKey: string;
  alertType: AlertType;
  severity: AlertSeverity;
  platform: string;
  sku: string;
  productTitle: string;
  city: string;
  pinCode: string;
  darkStoreCode: string;
  onHandUnits: number | null;
  dailyRunRate: number;
  coverHours: number | null;
  estimatedLostSalesInr: number | null;
  recommendedReplenishmentUnits: number;
  assignedOwner: string;
  assignedOwnerEmail: string;
  source: string;
  observedAt: string | null;
  reason: string;
  formattedMessage: string;
};

type EvidenceItem = {
  id: string;
  label: string;
  type: string;
  refOrUrl: string;
  notes?: string;
  sha256: string;
  attachedBy: string;
  attachedAt: string;
};

type Incident = {
  id: string;
  dedupKey: string;
  locationKey: string;
  alertType: AlertType;
  severity: AlertSeverity;
  status: IncidentStatus;
  platform: string;
  sku: string;
  productTitle: string;
  city: string;
  pinCode: string;
  darkStoreCode: string;
  onHandUnits: number | null;
  dailyRunRate: number;
  coverHours: number | null;
  estimatedLostSalesInr: number | null;
  recommendedReplenishmentUnits: number;
  ownerName: string;
  ownerEmail: string;
  openedAt: string;
  lastAlertAt: string;
  dueAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  resolvedByObservationAt: string | null;
  closedReason: string | null;
  reopenCount: number;
  reopenedAt: string | null;
  escalationLevel: number;
  suppressedCount: number;
  overdue: boolean;
  rootCause: { code: string; notes: string; classifiedBy: string; classifiedAt: string } | null;
  evidence: EvidenceItem[];
  timeline: { at: string; actor: string; action: string; status: IncidentStatus; note: string }[];
  formattedMessage: string;
};

type Channel = {
  id: string;
  type: ChannelType;
  label: string;
  enabled: boolean;
  targetMasked: string;
  hasSigningSecret: boolean;
  providerConfigured: boolean;
  alertTypes: AlertType[];
  minSeverity: AlertSeverity;
  escalationOnly: boolean;
  updatedAt: string;
};

type NotificationItem = {
  id: string;
  incidentId?: string;
  alertType: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  platform: string;
  sku: string;
  location: string;
  createdAt: string;
  read: boolean;
};

type DeliveryLog = {
  id: string;
  incidentId?: string;
  dedupKey: string;
  alertType: AlertType;
  severity: AlertSeverity;
  channelType: ChannelType;
  channelLabel: string;
  targetMasked: string;
  status: string;
  externalRef?: string;
  errorMessage?: string;
  sentAt: string;
};

type Rules = {
  intervalMinutes?: number;
  lowStockCoverHours: number;
  highDemandSpikePct: number;
  highDemandMinUnitsPerDay: number;
  staleThresholdMinutes: number;
  suppressionCooldownMinutes: number;
  reopenWindowDays: number;
  autoCreateIncidentForStale: boolean;
  slaHours: { CRITICAL: number; HIGH: number; MEDIUM: number; LOW: number };
  escalationAfterHours: { CRITICAL: number; HIGH: number; MEDIUM: number; LOW: number };
  defaultOwnerName: string;
  defaultOwnerEmail: string;
  escalationContact: string;
  regionOwners: { match: string; ownerName: string; ownerEmail?: string }[];
  updatedAt?: string;
  updatedBy?: string;
};

type EvaluationSummary = {
  id: string;
  ranAt: string;
  actor: string;
  alertsDetected: number;
  incidentsCreated: number;
  incidentsReopened: number;
  incidentsAutoClosed: number;
  incidentsEscalated: number;
  deliveriesSent: number;
  duplicatesSuppressed: number;
  deliveriesFailed: number;
};

type Snapshot = {
  ok: true;
  now: number;
  canConfigure: boolean;
  schedulerEnabled: boolean;
  pushPublicKey: string;
  summary: {
    totalAlerts: number;
    criticalAlerts: number;
    predictedOosAlerts: number;
    immediateOosAlerts: number;
    staleDataAlerts: number;
    restockConfirmedAlerts: number;
    openIncidents: number;
    overdueIncidents: number;
    escalatedIncidents: number;
    reopenedIncidents: number;
    closedIncidents: number;
    suppressedDuplicates: number;
    enabledChannels: number;
    unreadNotifications: number;
    pushSubscriptionCount: number;
    estimatedDailyLossInr: number | null;
    byAlertType: Record<string, number>;
  };
  rules: Rules;
  alerts: AlertItem[];
  incidents: Incident[];
  channels: Channel[];
  notifications: NotificationItem[];
  deliveries: DeliveryLog[];
  evaluations: EvaluationSummary[];
  pushSubscriptions: { id: string; label: string; host: string; userEmail: string; createdAt: string }[];
  taxonomy: {
    alertTypes: AlertType[];
    severities: AlertSeverity[];
    channelTypes: ChannelType[];
    incidentStatuses: IncidentStatus[];
    rootCauseCodes: string[];
    evidenceTypes: string[];
  };
  evaluation?: EvaluationSummary;
};

type Tab = "alerts" | "incidents" | "channels" | "rules" | "inbox" | "deliveries";

const SEVERITY_BADGE: Record<AlertSeverity, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  HIGH: "bg-amber-50 text-amber-800 border-amber-200",
  MEDIUM: "bg-yellow-50 text-yellow-800 border-yellow-200",
  LOW: "bg-sky-50 text-sky-700 border-sky-200",
  INFO: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const STATUS_BADGE: Record<IncidentStatus, string> = {
  OPEN: "bg-rose-50 text-rose-700 border-rose-200",
  ACKNOWLEDGED: "bg-blue-50 text-blue-700 border-blue-200",
  INVESTIGATING: "bg-indigo-50 text-indigo-700 border-indigo-200",
  REPLENISHMENT_ORDERED: "bg-teal-50 text-teal-700 border-teal-200",
  AWAITING_RESTOCK: "bg-amber-50 text-amber-800 border-amber-200",
  ESCALATED: "bg-rose-600 text-white border-rose-700",
  REOPENED: "bg-orange-50 text-orange-800 border-orange-300",
  CLOSED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const CHANNEL_META: Record<ChannelType, { label: string; placeholder: string; hint: string }> = {
  IN_APP: { label: "In-app inbox", placeholder: "", hint: "Always delivered inside PulseShelf." },
  EMAIL: { label: "Email", placeholder: "ops@yourbrand.in", hint: "Uses Resend when configured." },
  WHATSAPP: {
    label: "WhatsApp Business",
    placeholder: "+919876543210",
    hint: "Meta Graph Cloud API when env keys are set.",
  },
  SMS: {
    label: "SMS",
    placeholder: "+919876543210",
    hint: "Dispatches via SMS_API_URL when configured.",
  },
  SLACK: {
    label: "Slack Webhook",
    placeholder: "https://hooks.slack.com/services/...",
    hint: "HTTPS Incoming Webhook (Block Kit payload).",
  },
  TEAMS: {
    label: "Microsoft Teams",
    placeholder: "https://outlook.office.com/webhook/...",
    hint: "HTTPS Incoming Webhook (MessageCard).",
  },
  WEBHOOK: {
    label: "Custom Webhook",
    placeholder: "https://api.yourbrand.in/hooks/stockout",
    hint: "Signed with HMAC-SHA256 X-PulseShelf-Signature.",
  },
  WEB_PUSH: {
    label: "Browser Web Push",
    placeholder: "",
    hint: "Uses WEB_PUSH_RELAY_URL or records browser subscription.",
  },
};

function fmtInr(n: number | null) {
  if (n === null) return "Restricted";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function humanAlertType(t: AlertType) {
  const map: Record<AlertType, string> = {
    IMMEDIATE_OOS: "Immediate OOS",
    LOW_STOCK_THRESHOLD: "Low stock",
    PREDICTED_OOS_6H: "Predicted OOS · 6h",
    PREDICTED_OOS_12H: "Predicted OOS · 12h",
    PREDICTED_OOS_24H: "Predicted OOS · 24h",
    PREDICTED_OOS_48H: "Predicted OOS · 48h",
    PREDICTED_OOS_72H: "Predicted OOS · 72h",
    HIGH_DEMAND_SPIKE: "High-demand spike",
    LISTING_DISAPPEARED: "Listing disappeared",
    UNSERVICEABLE_LOCATION: "Unserviceable",
    RESTOCK_CONFIRMED: "Restock confirmed",
    STALE_DATA: "Stale data",
  };
  return map[t] || t;
}

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const btnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const primaryBtnCls =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50";

export default function StockoutAlertsPage() {
  const { me } = useWorkspace();
  return me ? <AlertDesk key={me.activeOrganization.id} /> : null;
}
function AlertDesk() {
  const [search, setSearch] = useState("");
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("alerts");

  // Filters
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [incidentFilter, setIncidentFilter] = useState<
    "ALL" | "OPEN" | "OVERDUE" | "ESCALATED" | "REOPENED" | "CLOSED"
  >("ALL");
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>("");

  // Incident action forms
  const [assignOwner, setAssignOwner] = useState("");
  const [assignEmail, setAssignEmail] = useState("");
  const [progressStatus, setProgressStatus] = useState<IncidentStatus>("INVESTIGATING");
  const [progressNote, setProgressNote] = useState("");
  const [escalateReason, setEscalateReason] = useState("");
  const [rootCauseCode, setRootCauseCode] = useState("WAREHOUSE_SHORTAGE");
  const [rootCauseNotes, setRootCauseNotes] = useState("");
  const [evidenceLabel, setEvidenceLabel] = useState("");
  const [evidenceType, setEvidenceType] = useState("POD_SCAN");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [reopenReason, setReopenReason] = useState("");

  // Channel creation form
  const [chType, setChType] = useState<ChannelType>("SLACK");
  const [chLabel, setChLabel] = useState("");
  const [chTarget, setChTarget] = useState("");
  const [chSecret, setChSecret] = useState("");
  const [chMinSeverity, setChMinSeverity] = useState<AlertSeverity>("HIGH");
  const [chEscalationOnly, setChEscalationOnly] = useState(false);
  const [chTypes, setChTypes] = useState<AlertType[]>([
    "IMMEDIATE_OOS",
    "PREDICTED_OOS_6H",
    "PREDICTED_OOS_12H",
    "PREDICTED_OOS_24H",
    "LISTING_DISAPPEARED",
    "UNSERVICEABLE_LOCATION",
  ]);

  // Rules form draft
  const [rulesDraft, setRulesDraft] = useState<Rules | null>(null);
  const [newRegionMatch, setNewRegionMatch] = useState("");
  const [newRegionOwner, setNewRegionOwner] = useState("");
  const [newRegionEmail, setNewRegionEmail] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await apiFetch<Snapshot>("/api/operations/stockout-alerts");
      setData(snap);
      setRulesDraft(snap.rules);
      setSelectedIncidentId((prev) => prev || snap.incidents[0]?.id || "");
    } catch (e) {
      setError((e as Error).message || "Failed to load stockout alert center.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runEvaluate = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch<Snapshot>("/api/operations/stockout-alerts/evaluate", {
        method: "POST",
        body: JSON.stringify({ dispatch: true }),
        signal: AbortSignal.timeout(90000),
      });
      setData(res);
      setRulesDraft(res.rules);
      if (res.evaluation) {
        const ev = res.evaluation;
        setNotice(
          `Evaluation complete: ${ev.alertsDetected} alerts · ${ev.incidentsCreated} created · ${ev.incidentsReopened} reopened · ${ev.incidentsAutoClosed} auto-closed · ${ev.incidentsEscalated} escalated · ${ev.deliveriesSent} sent · ${ev.deliveriesFailed} failed or unavailable · ${ev.duplicatesSuppressed} duplicates suppressed.`,
        );
      }
      if (res.evaluation?.deliveriesFailed)
        setError(
          "Some alerts could not be delivered. Check the delivery log and channel configuration.",
        );
      if (!selectedIncidentId && res.incidents[0]?.id) setSelectedIncidentId(res.incidents[0].id);
    } catch (e) {
      setError((e as Error).message || "Alert evaluation failed.");
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = async (type: "alerts" | "incidents" | "deliveries") => {
    setError("");
    try {
      const token = getStoredToken();
      const res = await fetch(`/api/operations/stockout-alerts/export?type=${type}`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error(`Export failed (HTTP ${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pulseshelf-stockout-${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message || "CSV export failed.");
    }
  };

  const filteredAlerts = useMemo(() => {
    if (!data) return [];
    return data.alerts.filter((a) => {
      if (
        search.trim() &&
        ![a.sku, a.city, a.pinCode, a.darkStoreCode, a.productTitle, a.assignedOwner].some((value) =>
          value?.toLowerCase().includes(search.trim().toLowerCase()),
        )
      )
        return false;
      if (typeFilter !== "ALL" && a.alertType !== typeFilter) return false;
      if (severityFilter !== "ALL" && a.severity !== severityFilter) return false;
      if (platformFilter !== "ALL" && a.platform !== platformFilter) return false;
      return true;
    });
  }, [data, typeFilter, severityFilter, platformFilter, search]);

  const filteredIncidents = useMemo(() => {
    if (!data) return [];
    return data.incidents.filter((i) => {
      if (incidentFilter === "OPEN") return i.status !== "CLOSED";
      if (incidentFilter === "OVERDUE") return i.overdue;
      if (incidentFilter === "ESCALATED") return i.escalationLevel > 0 && i.status !== "CLOSED";
      if (incidentFilter === "REOPENED") return i.status !== "CLOSED" && i.reopenCount > 0;
      if (incidentFilter === "CLOSED") return i.status === "CLOSED";
      return true;
    });
  }, [data, incidentFilter]);

  const selectedIncident = useMemo(
    () => filteredIncidents.find((i) => i.id === selectedIncidentId) ?? filteredIncidents[0] ?? null,
    [data, selectedIncidentId, filteredIncidents],
  );

  useEffect(() => {
    if (loading || busy || !["alerts", "inbox", "deliveries"].includes(tab)) return;
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 60000);
    return () => clearInterval(timer);
  }, [busy, loading, tab, load]);
  useEffect(() => {
    setAssignOwner("");
    setAssignEmail("");
    setProgressNote("");
    setProgressStatus("INVESTIGATING");
    setReopenReason("");
    setEvidenceLabel("");
    setEvidenceRef("");
    setRootCauseNotes("");
    setEscalateReason("");
  }, [selectedIncident?.id]);
  const postIncidentAction = async (path: string, body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch<{ delivery?: DeliveryLog }>(path, {
        method: "POST",
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify(body),
      });
      if (
        response.delivery &&
        !["SENT_IN_APP", "SENT_EMAIL", "SENT_PROVIDER", "SENT_CLOUD_API", "SENT_WEBHOOK"].includes(
          response.delivery.status,
        )
      ) {
        await load();
        setError(
          response.delivery.errorMessage ||
            "Delivery unavailable. Check the channel and provider settings.",
        );
        return;
      }
      setNotice(okMsg);
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveChannel = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch("/api/operations/stockout-alerts/channels", {
        method: "POST",
        body: JSON.stringify({
          type: chType,
          label: chLabel.trim() || CHANNEL_META[chType].label,
          enabled: true,
          target: chTarget.trim(),
          signingSecret: chSecret.trim() || undefined,
          minSeverity: chMinSeverity,
          escalationOnly: chEscalationOnly,
          alertTypes: chTypes.length ? chTypes : ["IMMEDIATE_OOS"],
        }),
      });
      setChLabel("");
      setChTarget("");
      setChSecret("");
      setNotice(`Saved ${CHANNEL_META[chType].label} channel.`);
      await load();
    } catch (e) {
      setError((e as Error).message || "Failed to save channel.");
    } finally {
      setBusy(false);
    }
  };

  const subscribeBrowserPush = async () => {
    setError("");
    setNotice("");
    try {
      if (
        !data?.pushPublicKey ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      )
        throw new Error("Browser push is unavailable. Check browser support and relay configuration.");
      setBusy(true);
      if ((await Notification.requestPermission()) !== "granted")
        throw new Error("Browser notifications were denied.");
      const key = Uint8Array.from(
        atob(data.pushPublicKey.replaceAll("-", "+").replaceAll("_", "/")),
        (c) => c.charCodeAt(0),
      );
      const registration = await navigator.serviceWorker.register("/stockout-push.js", {
        scope: "/alerts",
      });
      if (!registration.active)
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Push registration timed out. Try again.")), 15000),
          ),
        ]);
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      const { keys } = sub.toJSON();
      if (!keys?.auth || !keys.p256dh) throw new Error("Subscription keys unavailable");
      await apiFetch("/api/operations/stockout-alerts/push/subscribe", {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          label: "Browser notifications",
          endpoint: sub.endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
        }),
      });
      setNotice("Browser subscribed. Enable a Web Push channel to deliver alerts.");
      await load();
    } catch (e) {
      setError((e as Error).message || "Push registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveRules = async () => {
    if (!rulesDraft) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch("/api/operations/stockout-alerts/rules", {
        method: "POST",
        body: JSON.stringify({
          intervalMinutes: rulesDraft.intervalMinutes ?? 0,
          lowStockCoverHours: Number(rulesDraft.lowStockCoverHours),
          highDemandSpikePct: Number(rulesDraft.highDemandSpikePct),
          highDemandMinUnitsPerDay: Number(rulesDraft.highDemandMinUnitsPerDay),
          staleThresholdMinutes: Number(rulesDraft.staleThresholdMinutes),
          suppressionCooldownMinutes: Number(rulesDraft.suppressionCooldownMinutes),
          reopenWindowDays: Number(rulesDraft.reopenWindowDays),
          autoCreateIncidentForStale: Boolean(rulesDraft.autoCreateIncidentForStale),
          slaHours: {
            CRITICAL: Number(rulesDraft.slaHours.CRITICAL),
            HIGH: Number(rulesDraft.slaHours.HIGH),
            MEDIUM: Number(rulesDraft.slaHours.MEDIUM),
            LOW: Number(rulesDraft.slaHours.LOW),
          },
          escalationAfterHours: {
            CRITICAL: Number(rulesDraft.escalationAfterHours.CRITICAL),
            HIGH: Number(rulesDraft.escalationAfterHours.HIGH),
            MEDIUM: Number(rulesDraft.escalationAfterHours.MEDIUM),
            LOW: Number(rulesDraft.escalationAfterHours.LOW),
          },
          defaultOwnerName: rulesDraft.defaultOwnerName,
          defaultOwnerEmail: rulesDraft.defaultOwnerEmail,
          escalationContact: rulesDraft.escalationContact,
          regionOwners: rulesDraft.regionOwners,
        }),
      });
      setNotice("Alert rules, SLA deadlines, and regional ownership saved.");
      await load();
    } catch (e) {
      setError((e as Error).message || "Failed to save alert rules.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkspacePageFrame
      title="Stockout Prevention & Alert Automation"
      subtitle="Predictive 6–72h stockout detection, 8-channel delivery, duplicate suppression & accountable incident resolution"
    >
      <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
        {/* Obsidian Hero Command Header */}
        <section className="rounded-2xl border border-emerald-950/60 bg-gradient-to-br from-[#061812] via-[#072219] to-[#0B1915] p-5 text-white shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <BellRing className="h-3 w-3" />{" "}
                {data?.rules.intervalMinutes && data.schedulerEnabled
                  ? "Automatic checks every " + data.rules.intervalMinutes + " min"
                  : "Manual checks"}
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">Stockout watchlist</h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-300">
                Run a check to assign incidents and notify enabled channels. A fresh stock reading must
                clear the shortage before closure. Daily exposure uses MRP and sales velocity, counted
                once per store and SKU.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => void downloadCsv("alerts")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" /> Alerts CSV
              </button>
              <button
                onClick={() => void downloadCsv("incidents")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" /> Incidents CSV
              </button>
              <button
                onClick={() => void load()}
                disabled={loading || busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
              <button
                onClick={() => void runEvaluate()}
                disabled={busy || loading || !data}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-[#04140e] shadow-sm hover:bg-emerald-400 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" /> Run Alert Evaluation
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          {data && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "Active alerts",
                  value: data.summary.totalAlerts,
                  sub: `${data.summary.criticalAlerts} critical`,
                },
                {
                  label: "Predicted 6–72h",
                  value: data.summary.predictedOosAlerts,
                  sub: `${data.summary.immediateOosAlerts} immediate OOS`,
                },
                {
                  label: "Open incidents",
                  value: data.summary.openIncidents,
                  sub: `${data.summary.overdueIncidents} overdue SLA`,
                },
                {
                  label: "Escalated / Reopened",
                  value: `${data.summary.escalatedIncidents} / ${data.summary.reopenedIncidents}`,
                  sub: `${data.summary.closedIncidents} verified closed`,
                },
                {
                  label: "Duplicates suppressed",
                  value: data.summary.suppressedDuplicates,
                  sub: `${data.rules.suppressionCooldownMinutes}m cooldown`,
                },
                {
                  label: "Est. daily loss",
                  value: fmtInr(data.summary.estimatedDailyLossInr),
                  sub: `${data.summary.enabledChannels} active channels`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                >
                  <div className="text-[11px] font-medium text-slate-400">{kpi.label}</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                    {kpi.value}
                  </div>
                  <div className="text-[11px] text-emerald-300/90">{kpi.sub}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2">
          {(
            [
              ["alerts", `Live alerts (${data?.summary.totalAlerts ?? 0})`],
              ["incidents", `Incidents (${data?.summary.openIncidents ?? 0} open)`],
              ["channels", `Channels (${data?.channels.length ?? 0})`],
              ["rules", "Rules & SLA"],
              ["inbox", `In-app inbox (${data?.summary.unreadNotifications ?? 0})`],
              ["deliveries", `Delivery log (${data?.deliveries.length ?? 0})`],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* === TAB 1: LIVE ALERTS === */}
        {tab === "alerts" && data && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
              <Filter className="h-4 w-4 text-slate-400" />
              <input
                aria-label="Search alerts"
                placeholder="SKU, PIN, store or owner"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={inputCls + " max-w-xs"}
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="ALL">All alert types</option>
                {data.taxonomy.alertTypes.map((t) => (
                  <option key={t} value={t}>
                    {humanAlertType(t)}
                  </option>
                ))}
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="ALL">All severities</option>
                {data.taxonomy.severities.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="ALL">All platforms</option>
                {["Blinkit", "Zepto", "Instamart", "Minutes", "BigBasket"].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <span className="ml-auto text-xs text-slate-500">
                Showing{" "}
                <span className="font-mono font-semibold text-slate-800">{filteredAlerts.length}</span>{" "}
                intelligent alerts
              </span>
            </div>

            {filteredAlerts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <h3 className="mt-2 text-sm font-semibold text-slate-900">
                  No matching stockout alerts
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add PIN monitors in{" "}
                  <Link href="/availability" className="font-semibold text-emerald-700 hover:underline">
                    PIN availability
                  </Link>{" "}
                  or store reports in{" "}
                  <Link href="/dark-stores" className="font-semibold text-emerald-700 hover:underline">
                    Dark stores
                  </Link>
                  , then click Run Alert Evaluation.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredAlerts.map((a) => (
                  <article
                    key={a.alertKey}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${SEVERITY_BADGE[a.severity]}`}
                        >
                          {a.severity}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {humanAlertType(a.alertType)}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {a.platform}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        {fmtTime(a.observedAt)}
                      </span>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-3 font-mono text-[12px] leading-relaxed text-slate-800">
                      {a.formattedMessage}
                    </pre>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{a.reason}</span>
                      <span className="font-mono text-slate-600">{a.source}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-emerald-800">
                      <Link href="/dark-stores">Review inventory</Link>
                      {data.incidents.some(
                        (i) => i.locationKey === a.locationKey && i.status !== "CLOSED",
                      ) && (
                        <button
                          className={btnCls}
                          onClick={() => {
                            setIncidentFilter("OPEN");
                            setSelectedIncidentId(
                              data.incidents.find(
                                (i) => i.locationKey === a.locationKey && i.status !== "CLOSED",
                              )!.id,
                            );
                            setTab("incidents");
                          }}
                        >
                          Open incident
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === TAB 2: INCIDENTS === */}
        {tab === "incidents" && data && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="flex flex-wrap gap-1">
                {(["ALL", "OPEN", "OVERDUE", "ESCALATED", "REOPENED", "CLOSED"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setIncidentFilter(f)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                      incidentFilter === f
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
                {filteredIncidents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                    No incidents match this filter. Click <strong>Run Alert Evaluation</strong> to
                    generate incidents from live alerts.
                  </div>
                ) : (
                  filteredIncidents.map((inc) => {
                    const active = selectedIncident?.id === inc.id;
                    return (
                      <button
                        key={inc.id}
                        onClick={() => setSelectedIncidentId(inc.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-500/30"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[inc.status]}`}
                          >
                            {inc.status}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">{inc.id}</span>
                        </div>
                        <div className="mt-1.5 text-xs font-semibold text-slate-900">
                          {inc.platform} · {inc.productTitle}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {[inc.city, inc.darkStoreCode].filter(Boolean).join(" · ")}
                          {inc.pinCode ? `, ${inc.pinCode}` : ""} · {humanAlertType(inc.alertType)}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-medium text-slate-500">
                          <span>
                            Owner: <strong className="text-slate-800">{inc.ownerName}</strong>
                          </span>
                          {inc.escalationLevel > 0 && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700">
                              L{inc.escalationLevel}
                            </span>
                          )}
                          {inc.reopenCount > 0 && (
                            <span className="rounded bg-orange-100 px-1.5 py-0.5 font-bold text-orange-800">
                              Reopened ×{inc.reopenCount}
                            </span>
                          )}
                          {inc.overdue && (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 font-bold text-white">
                              OVERDUE
                            </span>
                          )}
                          {inc.suppressedCount > 0 && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                              Suppressed {inc.suppressedCount}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Incident Detail Panel */}
            <div className="lg:col-span-7">
              {selectedIncident ? (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[selectedIncident.status]}`}
                        >
                          {selectedIncident.status}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${SEVERITY_BADGE[selectedIncident.severity]}`}
                        >
                          {selectedIncident.severity}
                        </span>
                        {selectedIncident.overdue && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            <Clock className="h-3 w-3" /> SLA OVERDUE
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {selectedIncident.platform} · {selectedIncident.productTitle} (
                        {selectedIncident.sku})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Opened {fmtTime(selectedIncident.openedAt)} · SLA Due{" "}
                        {fmtTime(selectedIncident.dueAt)} · Owner:{" "}
                        <strong>{selectedIncident.ownerName}</strong>
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <div className="text-slate-500">Est. lost sales/day</div>
                      <div className="text-sm font-bold text-slate-900">
                        {fmtInr(selectedIncident.estimatedLostSalesInr)}
                      </div>
                      <div className="text-[11px] text-emerald-700">
                        Replenish {selectedIncident.recommendedReplenishmentUnits} units
                      </div>
                    </div>
                  </div>

                  {selectedIncident.closedReason && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                      <FileCheck2 className="mr-1.5 inline h-4 w-4" />
                      {selectedIncident.closedReason}
                    </div>
                  )}

                  {/* Quick Actions Grid */}
                  <div className="grid gap-3 md:grid-cols-2">
                    {/* Assign Owner */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="text-xs font-semibold text-slate-800">Assign Owner</div>
                      <input
                        value={assignOwner}
                        onChange={(e) => setAssignOwner(e.target.value)}
                        placeholder={selectedIncident.ownerName}
                        className={inputCls}
                      />
                      <input
                        value={assignEmail}
                        onChange={(e) => setAssignEmail(e.target.value)}
                        placeholder="Owner email (optional)"
                        className={inputCls}
                      />
                      <button
                        disabled={
                          busy || selectedIncident.status === "CLOSED" || assignOwner.trim().length < 2
                        }
                        onClick={() =>
                          void postIncidentAction(
                            `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/assign`,
                            { ownerName: assignOwner.trim(), ownerEmail: assignEmail.trim() || "" },
                            "Incident owner updated.",
                          ).then((saved) => {
                            if (!saved) return;
                            setAssignOwner("");
                            setAssignEmail("");
                          })
                        }
                        className={btnCls + " w-full"}
                      >
                        Assign & acknowledge
                      </button>
                    </div>

                    {/* Update Progress / Verified Closure */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="text-xs font-semibold text-slate-800">Workflow stage</div>
                      <select
                        value={progressStatus}
                        onChange={(e) => setProgressStatus(e.target.value as IncidentStatus)}
                        className={inputCls}
                      >
                        <option value="ACKNOWLEDGED">Acknowledged</option>
                        <option value="INVESTIGATING">Investigating</option>
                        <option value="REPLENISHMENT_ORDERED">Replenishment ordered</option>
                        <option value="AWAITING_RESTOCK">Awaiting restock</option>
                        <option value="ESCALATED">Escalated</option>
                        <option value="CLOSED">Close (verified restock required)</option>
                      </select>
                      <input
                        value={progressNote}
                        onChange={(e) => setProgressNote(e.target.value)}
                        placeholder="Progress note / PO ref..."
                        className={inputCls}
                      />
                      <button
                        disabled={
                          busy || selectedIncident.status === "CLOSED" || progressNote.trim().length < 2
                        }
                        onClick={() =>
                          void postIncidentAction(
                            `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/progress`,
                            { status: progressStatus, note: progressNote.trim() },
                            "Incident stage updated.",
                          ).then((saved) => saved && setProgressNote(""))
                        }
                        className={primaryBtnCls + " w-full"}
                      >
                        Update stage
                      </button>
                    </div>

                    {/* Root Cause */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="text-xs font-semibold text-slate-800">
                        Root-cause classification
                      </div>
                      <select
                        value={rootCauseCode}
                        onChange={(e) => setRootCauseCode(e.target.value)}
                        className={inputCls}
                      >
                        {data.taxonomy.rootCauseCodes.map((c) => (
                          <option key={c} value={c}>
                            {c.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      <input
                        value={rootCauseNotes}
                        onChange={(e) => setRootCauseNotes(e.target.value)}
                        placeholder="Why did this stockout occur?"
                        className={inputCls}
                      />
                      <button
                        disabled={busy || rootCauseNotes.trim().length < 3}
                        onClick={() =>
                          void postIncidentAction(
                            `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/root-cause`,
                            { code: rootCauseCode, notes: rootCauseNotes.trim() },
                            "Root cause classified.",
                          ).then((saved) => saved && setRootCauseNotes(""))
                        }
                        className={btnCls + " w-full"}
                      >
                        Save root cause
                      </button>
                    </div>

                    {/* Evidence Attachment */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex items-center gap-1 text-xs font-semibold text-slate-800">
                        <Paperclip className="h-3.5 w-3.5" /> Attach evidence
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={evidenceType}
                          onChange={(e) => setEvidenceType(e.target.value)}
                          className={inputCls}
                        >
                          {data.taxonomy.evidenceTypes.map((t) => (
                            <option key={t} value={t}>
                              {t.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        value={evidenceLabel}
                        onChange={(e) => setEvidenceLabel(e.target.value)}
                        placeholder="Label (e.g. Signed POD #442)"
                        className={inputCls}
                      />
                      <input
                        value={evidenceRef}
                        onChange={(e) => setEvidenceRef(e.target.value)}
                        placeholder="URL or file ref"
                        className={inputCls}
                      />
                      <button
                        disabled={
                          busy || evidenceLabel.trim().length < 2 || evidenceRef.trim().length < 2
                        }
                        onClick={() =>
                          void postIncidentAction(
                            `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/evidence`,
                            {
                              label: evidenceLabel.trim(),
                              type: evidenceType,
                              refOrUrl: evidenceRef.trim(),
                            },
                            "Evidence attached with SHA-256 hash.",
                          ).then((saved) => {
                            if (!saved) return;
                            setEvidenceLabel("");
                            setEvidenceRef("");
                          })
                        }
                        className={btnCls + " w-full"}
                      >
                        Attach evidence
                      </button>
                    </div>
                  </div>

                  {/* Escalate / Reopen */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    {selectedIncident.status !== "CLOSED" ? (
                      <>
                        <input
                          value={escalateReason}
                          onChange={(e) => setEscalateReason(e.target.value)}
                          placeholder="Escalation reason..."
                          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          disabled={busy || escalateReason.trim().length < 3}
                          onClick={() =>
                            void postIncidentAction(
                              `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/escalate`,
                              { reason: escalateReason.trim() },
                              "Incident escalated.",
                            ).then((saved) => saved && setEscalateReason(""))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Escalate (L
                          {Math.min(3, selectedIncident.escalationLevel + 1)})
                        </button>
                      </>
                    ) : (
                      <>
                        <input
                          value={reopenReason}
                          onChange={(e) => setReopenReason(e.target.value)}
                          placeholder="Reason to reopen closed incident..."
                          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          disabled={busy || reopenReason.trim().length < 3}
                          onClick={() =>
                            void postIncidentAction(
                              `/api/operations/stockout-alerts/incidents/${selectedIncident.id}/reopen`,
                              { reason: reopenReason.trim() },
                              "Incident reopened.",
                            ).then((saved) => saved && setReopenReason(""))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reopen incident
                        </button>
                      </>
                    )}
                  </div>

                  {/* Evidence List */}
                  {selectedIncident.evidence.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-slate-800">
                        Evidence ({selectedIncident.evidence.length})
                      </div>
                      <div className="space-y-1.5">
                        {selectedIncident.evidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-slate-800">{ev.label}</span>{" "}
                              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {ev.type}
                              </span>
                              <div className="font-mono text-[10px] text-slate-500">{ev.refOrUrl}</div>
                            </div>
                            <span className="font-mono text-[10px] text-emerald-700">
                              sha256:{ev.sha256.slice(0, 10)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  <div>
                    <div className="mb-1.5 text-xs font-semibold text-slate-800">Audit timeline</div>
                    <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                      {selectedIncident.timeline.map((t, idx) => (
                        <div key={idx} className="rounded-lg border border-slate-100 px-3 py-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800">{t.action}</span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {fmtTime(t.at)} · {t.actor}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">{t.note}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-500">
                  Select an incident on the left to manage assignment, SLA escalation, root cause, and
                  evidence.
                </div>
              )}
            </div>
          </div>
        )}

        {/* === TAB 3: CHANNELS (ALL 8) === */}
        {tab === "channels" && data && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                {data.channels.length === 0 ? (
                  <div className="col-span-2 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                    No custom channels yet — in-app alert inbox is active by default. Add Email,
                    WhatsApp, SMS, Slack, Teams, Webhook, or Web Push on the right.
                  </div>
                ) : (
                  data.channels.map((ch) => (
                    <div key={ch.id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{ch.label}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              {ch.type}
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-slate-500">
                            {ch.targetMasked}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ch.providerConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
                        >
                          {ch.providerConfigured ? "Configured" : "Setup required"}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-600">
                        <span className="rounded border border-slate-200 px-1.5 py-0.5">
                          Min: {ch.minSeverity}
                        </span>
                        {ch.escalationOnly && (
                          <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                            Escalation only
                          </span>
                        )}
                        {ch.hasSigningSecret && (
                          <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                            HMAC signed
                          </span>
                        )}
                      </div>
                      {data.canConfigure && (
                        <div className="mt-3 flex gap-2">
                          <button
                            disabled={busy}
                            onClick={() =>
                              void postIncidentAction(
                                `/api/operations/stockout-alerts/channels/${ch.id}/test`,
                                {},
                                `Test alert dispatched to ${ch.label}.`,
                              )
                            }
                            className={btnCls + " flex-1"}
                          >
                            <Send className="h-3.5 w-3.5" /> Test
                          </button>
                          <button
                            disabled={busy}
                            onClick={() =>
                              void apiFetch(`/api/operations/stockout-alerts/channels/${ch.id}`, {
                                method: "DELETE",
                              })
                                .then(() => {
                                  setNotice(`Removed ${ch.label}.`);
                                  return load();
                                })
                                .catch((e) => setError((e as Error).message))
                            }
                            className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Browser Push Registration Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Bell className="h-4 w-4 text-emerald-600" /> Browser push subscriptions (
                    {data.pushSubscriptions.length})
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {data.pushPublicKey
                      ? "Subscribe this browser to stockout alerts."
                      : "Configure the push relay and public key to enable subscriptions."}
                  </p>
                </div>
                {data.pushSubscriptions.map((sub) => (
                  <button
                    className={btnCls}
                    key={sub.id}
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await apiFetch("/api/operations/stockout-alerts/push/" + sub.id, {
                          method: "DELETE",
                        });
                        await load();
                      } catch (e) {
                        setError((e as Error).message);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Remove {sub.label} · {fmtTime(sub.createdAt)}
                  </button>
                ))}
                <button
                  disabled={busy || !data.pushPublicKey}
                  onClick={() => void subscribeBrowserPush()}
                  className={btnCls}
                >
                  <Plus className="h-3.5 w-3.5" /> Enable browser push
                </button>
              </div>
            </div>

            {/* Add Channel Form */}
            <div className="lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2">
                  {chType === "EMAIL" ? (
                    <Mail className="h-4 w-4 text-emerald-600" />
                  ) : chType === "WHATSAPP" || chType === "SMS" ? (
                    <Smartphone className="h-4 w-4 text-emerald-600" />
                  ) : chType === "SLACK" || chType === "TEAMS" ? (
                    <MessageSquare className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Webhook className="h-4 w-4 text-emerald-600" />
                  )}
                  <h3 className="text-sm font-semibold text-slate-900">Add notification channel</h3>
                </div>
                {!data.canConfigure ? (
                  <p className="text-xs text-amber-700">
                    Founder or CA role required to configure notification channels.
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Channel type
                      </label>
                      <select
                        value={chType}
                        onChange={(e) => setChType(e.target.value as ChannelType)}
                        className={inputCls}
                      >
                        {data.taxonomy.channelTypes.map((t) => (
                          <option key={t} value={t}>
                            {CHANNEL_META[t].label} ({t})
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[11px] text-slate-500">{CHANNEL_META[chType].hint}</p>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Label
                      </label>
                      <input
                        value={chLabel}
                        onChange={(e) => setChLabel(e.target.value)}
                        placeholder="e.g. Ops Slack #stockout-war-room"
                        className={inputCls}
                      />
                    </div>
                    {chType !== "IN_APP" && chType !== "WEB_PUSH" && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Target (encrypted at rest)
                        </label>
                        <input
                          value={chTarget}
                          onChange={(e) => setChTarget(e.target.value)}
                          placeholder={CHANNEL_META[chType].placeholder}
                          className={inputCls}
                        />
                      </div>
                    )}
                    {chType === "WEBHOOK" && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          HMAC signing secret (optional)
                        </label>
                        <input
                          type="password"
                          value={chSecret}
                          onChange={(e) => setChSecret(e.target.value)}
                          placeholder="Encrypted & never returned on GET"
                          className={inputCls}
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Min severity
                        </label>
                        <select
                          value={chMinSeverity}
                          onChange={(e) => setChMinSeverity(e.target.value as AlertSeverity)}
                          className={inputCls}
                        >
                          {data.taxonomy.severities.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={chEscalationOnly}
                          onChange={(e) => setChEscalationOnly(e.target.checked)}
                        />
                        Escalation only
                      </label>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Alert types
                      </label>
                      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-slate-100 p-2">
                        {data.taxonomy.alertTypes.map((t) => {
                          const checked = chTypes.includes(t);
                          return (
                            <button
                              type="button"
                              key={t}
                              onClick={() =>
                                setChTypes((prev) =>
                                  checked ? prev.filter((x) => x !== t) : [...prev, t],
                                )
                              }
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                checked
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-white text-slate-500"
                              }`}
                            >
                              {humanAlertType(t)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => void saveChannel()}
                      className={primaryBtnCls + " w-full"}
                    >
                      <Plus className="h-3.5 w-3.5" /> Save channel
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === TAB 4: RULES & SLA === */}
        {tab === "rules" && data && rulesDraft && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Alert thresholds, duplicate suppression & SLA deadlines
                </h3>
              </div>
              {data.canConfigure && (
                <button disabled={busy} onClick={() => void saveRules()} className={primaryBtnCls}>
                  Save rules
                </button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-xs font-medium text-slate-700">
                Check interval
                <select
                  aria-label="Check interval"
                  className={inputCls + " mt-1"}
                  disabled={!data.canConfigure}
                  value={rulesDraft.intervalMinutes ?? 0}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, intervalMinutes: Number(e.target.value) })
                  }
                >
                  <option value={0}>Manual only</option>
                  {[15, 30, 60, 180].map((n) => (
                    <option key={n} value={n}>
                      Every {n} minutes
                    </option>
                  ))}
                </select>
                <span className="mt-2 block text-xs font-normal">
                  {data.schedulerEnabled
                    ? "Checks use existing observations and notify enabled channels."
                    : "The server scheduler is off. Run checks manually."}
                </span>
              </label>
              <label className="text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={!data.canConfigure}
                  checked={rulesDraft.autoCreateIncidentForStale}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, autoCreateIncidentForStale: e.target.checked })
                  }
                />{" "}
                Open incidents for stale data
              </label>
              <label className="text-xs font-medium text-slate-700">
                Low-stock cover threshold (hours)
                <input
                  type="number"
                  value={rulesDraft.lowStockCoverHours}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, lowStockCoverHours: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                High-demand spike (% above SKU avg)
                <input
                  type="number"
                  value={rulesDraft.highDemandSpikePct}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, highDemandSpikePct: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Min daily units for spike alert
                <input
                  type="number"
                  value={rulesDraft.highDemandMinUnitsPerDay}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, highDemandMinUnitsPerDay: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Stale data threshold (minutes)
                <input
                  type="number"
                  value={rulesDraft.staleThresholdMinutes}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, staleThresholdMinutes: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Duplicate suppression cooldown (minutes)
                <input
                  type="number"
                  value={rulesDraft.suppressionCooldownMinutes}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, suppressionCooldownMinutes: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Incident auto-reopen window (days)
                <input
                  type="number"
                  value={rulesDraft.reopenWindowDays}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, reopenWindowDays: Number(e.target.value) })
                  }
                  className={inputCls + " mt-1"}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-xs font-medium text-slate-700">
                Default owner name
                <input
                  value={rulesDraft.defaultOwnerName}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, defaultOwnerName: e.target.value })}
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Default owner email
                <input
                  value={rulesDraft.defaultOwnerEmail}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, defaultOwnerEmail: e.target.value })}
                  className={inputCls + " mt-1"}
                />
              </label>
              <label className="text-xs font-medium text-slate-700">
                Escalation contact
                <input
                  value={rulesDraft.escalationContact}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, escalationContact: e.target.value })}
                  placeholder="VP Supply / +91..."
                  className={inputCls + " mt-1"}
                />
              </label>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((sev) => (
                <div key={sev} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="text-[11px] font-bold text-slate-800">{sev} SLA</div>
                  <label className="block text-[11px] text-slate-600">
                    Due (hours)
                    <input
                      type="number"
                      step="0.5"
                      value={rulesDraft.slaHours[sev]}
                      onChange={(e) =>
                        setRulesDraft({
                          ...rulesDraft,
                          slaHours: { ...rulesDraft.slaHours, [sev]: Number(e.target.value) },
                        })
                      }
                      className={inputCls + " mt-0.5"}
                    />
                  </label>
                  <label className="block text-[11px] text-slate-600">
                    Escalate unack (hours)
                    <input
                      type="number"
                      step="0.5"
                      value={rulesDraft.escalationAfterHours[sev]}
                      onChange={(e) =>
                        setRulesDraft({
                          ...rulesDraft,
                          escalationAfterHours: {
                            ...rulesDraft.escalationAfterHours,
                            [sev]: Number(e.target.value),
                          },
                        })
                      }
                      className={inputCls + " mt-0.5"}
                    />
                  </label>
                </div>
              ))}
            </div>

            {/* Region Owner Routing */}
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-900">
                Regional / platform owner routing
              </div>
              <p className="text-[11px] text-slate-500">
                Match city, PIN prefix, store code, or platform (e.g. Gurugram or 122 → North Region
                Manager).
              </p>
              <div className="mt-3 space-y-1.5">
                {rulesDraft.regionOwners.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span>
                      <strong className="font-mono">{r.match}</strong>{" "}
                      <ArrowRight className="mx-1 inline h-3 w-3 text-slate-400" /> {r.ownerName}{" "}
                      {r.ownerEmail ? `(${r.ownerEmail})` : ""}
                    </span>
                    {data.canConfigure && (
                      <button
                        onClick={() =>
                          setRulesDraft({
                            ...rulesDraft,
                            regionOwners: rulesDraft.regionOwners.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {data.canConfigure && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={newRegionMatch}
                    onChange={(e) => setNewRegionMatch(e.target.value)}
                    placeholder="Match (e.g. Gurugram)"
                    className="flex-1 min-w-[140px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <input
                    value={newRegionOwner}
                    onChange={(e) => setNewRegionOwner(e.target.value)}
                    placeholder="Owner (e.g. North Region Manager)"
                    className="flex-1 min-w-[180px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <input
                    value={newRegionEmail}
                    onChange={(e) => setNewRegionEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="flex-1 min-w-[160px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!newRegionMatch.trim() || !newRegionOwner.trim()) return;
                      setRulesDraft({
                        ...rulesDraft,
                        regionOwners: [
                          ...rulesDraft.regionOwners,
                          {
                            match: newRegionMatch.trim(),
                            ownerName: newRegionOwner.trim(),
                            ...(newRegionEmail.trim() ? { ownerEmail: newRegionEmail.trim() } : {}),
                          },
                        ],
                      });
                      setNewRegionMatch("");
                      setNewRegionOwner("");
                      setNewRegionEmail("");
                    }}
                    className={btnCls}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add rule
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* === TAB 5: IN-APP INBOX === */}
        {tab === "inbox" && data && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-700">
                {data.summary.unreadNotifications} unread notifications
              </div>
              <button
                disabled={busy || data.summary.unreadNotifications === 0}
                onClick={() =>
                  void postIncidentAction(
                    "/api/operations/stockout-alerts/notifications/all/read",
                    {},
                    "All notifications marked read.",
                  )
                }
                className={btnCls}
              >
                Mark all read
              </button>
            </div>
            {data.notifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No in-app notifications yet.
              </div>
            ) : (
              data.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-4 ${n.read ? "border-slate-200 bg-white" : "border-emerald-300 bg-emerald-50/40"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${SEVERITY_BADGE[n.severity]}`}
                      >
                        {n.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        {fmtTime(n.createdAt)}
                      </span>
                      {!n.read && (
                        <button
                          onClick={() =>
                            void postIncidentAction(
                              `/api/operations/stockout-alerts/notifications/${n.id}/read`,
                              {},
                              "Marked read.",
                            )
                          }
                          className="text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] text-slate-700">
                    {n.message}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}

        {/* === TAB 6: DELIVERY LOG === */}
        {tab === "deliveries" && data && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Channel delivery & suppression audit log
              </h3>
              <button onClick={() => void downloadCsv("deliveries")} className={btnCls}>
                <Download className="h-3.5 w-3.5" /> Export Deliveries CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Channel</th>
                    <th className="px-3 py-2">Alert</th>
                    <th className="px-3 py-2">Target</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.deliveries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                        No deliveries logged yet.
                      </td>
                    </tr>
                  ) : (
                    data.deliveries.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                          {fmtTime(d.sentAt)}
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-800">
                          {d.channelLabel}{" "}
                          <span className="text-[10px] font-normal text-slate-400">
                            ({d.channelType})
                          </span>
                        </td>
                        <td className="px-3 py-2">{humanAlertType(d.alertType)}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                          {d.targetMasked}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              ["FAILED", "NOT_CONFIGURED", "SENT_SIMULATED"].includes(d.status)
                                ? "bg-rose-50 text-rose-700"
                                : ["SUPPRESSED_DUPLICATE", "PENDING"].includes(d.status)
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                          {d.errorMessage || d.externalRef || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </WorkspacePageFrame>
  );
}
