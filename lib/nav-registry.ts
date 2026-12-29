import {
  BadgeIndianRupee,
  BellRing,
  Building2,
  CalendarRange,
  CalendarCheck2,
  ChartSpline,
  ClipboardList,
  Compass,
  Database,
  FileSearch,
  FileSpreadsheet,
  FolderCheck,
  GitCompareArrows,
  Globe,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Megaphone,
  Network,
  Package,
  PackageCheck,
  PieChart,
  RefreshCw,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Target,
  TrendingUp,
  Truck,
  Wallet,
  Warehouse,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CanonicalRole } from "./rbac";

export interface NavChildTab {
  tab: string;
  label: string;
  href: string;
  allowedRoles: readonly CanonicalRole[];
}

export interface NavItemConfig {
  href: string;
  label: string;
  purpose: string;
  guide: string;
  icon: LucideIcon;
  allowedRoles: readonly CanonicalRole[];
  children?: readonly NavChildTab[];
  nextHref?: string;
  hiddenFromMainList?: boolean;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  defaultOpenForRoles: readonly CanonicalRole[];
  items: readonly NavItemConfig[];
}

const ALL_ROLES: readonly CanonicalRole[] = ["founder", "ca", "ops", "agency"];
const FINANCE_OPS: readonly CanonicalRole[] = ["founder", "ca", "ops"];
const FINANCE_ONLY: readonly CanonicalRole[] = ["founder", "ca"];
const FINANCE_AGENCY: readonly CanonicalRole[] = ["founder", "ca", "agency"];

const groups: readonly NavGroupConfig[] = [
  {
    id: "overview",
    label: "Overview",
    defaultOpenForRoles: ALL_ROLES,
    items: [
      {
        href: "/dashboard",
        label: "Growth overview",
        purpose: "Brand health, stockouts, shelf share, price changes and daily actions.",
        guide: "Start with brand setup, compare your marketplaces and assign the most urgent actions.",
        icon: LayoutDashboard,
        allowedRoles: ALL_ROLES,
        nextHref: "/growth/search-rank",
      },
      {
        href: "/financial-overview",
        label: "Financial overview",
        purpose: "Open claims, payout mismatches, and nearest recorded deadlines.",
        guide:
          "Review open claims and the nearest recorded deadlines. Pick a channel to narrow the queue. Use the IST date range control to slice across this workspace.",
        icon: Wallet,
        allowedRoles: ALL_ROLES,
        nextHref: "/reconciliation",
      },
    ],
  },
  {
    id: "recover",
    label: "Recover",
    defaultOpenForRoles: FINANCE_ONLY,
    items: [
      {
        href: "/reconciliation",
        label: "Revenue assurance",
        purpose: "Match POs, GRNs, deductions, credit notes, and bank UTR credits.",
        guide:
          "Match the PO and SKU, compare expected versus actual payouts, and inspect evidence references before updating a claim stage or exporting Tally XML.",
        icon: GitCompareArrows,
        allowedRoles: ALL_ROLES,
        nextHref: "/claims",
        children: [
          { tab: "claims", label: "Disputes & claims", href: "/reconciliation?tab=claims", allowedRoles: ALL_ROLES },
          { tab: "bank-utr", label: "Bank UTR match", href: "/reconciliation?tab=bank-utr", allowedRoles: FINANCE_OPS },
          { tab: "cn-lifecycle", label: "Credit notes", href: "/reconciliation?tab=cn-lifecycle", allowedRoles: FINANCE_OPS },
        ],
      },
      {
        href: "/reconciliation/investigate",
        label: "Investigations",
        purpose: "Source timelines, agreement clauses, and signed proof inspection.",
        guide:
          "Read the source timeline and verify agreement clauses alongside the goods receipt before deciding how to handle a deduction.",
        icon: FileSearch,
        allowedRoles: FINANCE_OPS,
        nextHref: "/reconciliation",
        hiddenFromMainList: true,
      },
      {
        href: "/revenue",
        label: "Recovery summary",
        purpose: "Executive snapshot of verified recoveries and open exposure.",
        guide:
          "Compare bank-verified recovered cash against open claims and write-offs across marketplaces before reporting monthly recovery.",
        icon: BadgeIndianRupee,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/reconciliation",
      },
      {
        href: "/claims",
        label: "Claims desk",
        purpose: "Claim pipeline, SLA countdowns, owners, and SHA-256 proof packs.",
        guide:
          "Select a case, check required evidence attachments, and assign an owner. Verify the recorded dispute deadline before submission.",
        icon: FolderCheck,
        allowedRoles: FINANCE_OPS,
        nextHref: "/reconciliation",
      },
      {
        href: "/actions",
        label: "Finance automation",
        purpose: "Human-approved recovery drafts, follow-ups, and escalations.",
        guide:
          "Review the source calculation before assigning a task. Outgoing messages and claim drafts require human approval before dispatch.",
        icon: Zap,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/claims",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance and tax",
    defaultOpenForRoles: ["ca"],
    items: [
      {
        href: "/finance",
        label: "Finance desk",
        purpose: "Invoice balances, allocations, and bank UTR tie-outs.",
        guide:
          "Review invoice balances and allocation references against bank UTR credits before recording settlements.",
        icon: Landmark,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/tax",
      },
      {
        href: "/tax",
        label: "GST & 26AS tax",
        purpose: "GSTR-2B ITC, GSTR-8 Sec 52 TCS, Form 26AS, and period locks.",
        guide:
          "Select the tax period and reconcile imported statutory filings against ledger entries before locking the period or downloading the audit workbook.",
        icon: Scale,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/finance",
      },
      {
        href: "/margins",
        label: "Profit intelligence",
        purpose: "Monthly board P&L, SKU contribution, and scenario review.",
        guide:
          "Verify the reporting month and resolve any missing SKU costs before comparing net contribution or exporting the board PDF.",
        icon: ChartSpline,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/profitability",
      },
      {
        href: "/profitability",
        label: "Margin & ads",
        purpose: "SKU P&L waterfall, rate-card drift, what-if simulator, and promos.",
        guide:
          "Choose a product and confirm cost coverage before interpreting contribution, breakeven ACOS, or promo scenarios.",
        icon: PieChart,
        allowedRoles: ALL_ROLES,
        nextHref: "/margins",
        children: [
          { tab: "pnl", label: "SKU P&L", href: "/profitability?tab=pnl", allowedRoles: ALL_ROLES },
          { tab: "drift", label: "Rate drift", href: "/profitability?tab=drift", allowedRoles: FINANCE_ONLY },
          { tab: "whatif", label: "What-if sim", href: "/profitability?tab=whatif", allowedRoles: ALL_ROLES },
          { tab: "promos", label: "Promo ROI", href: "/profitability?tab=promos", allowedRoles: ALL_ROLES },
          { tab: "adguard", label: "Ad guardrails", href: "/profitability?tab=adguard", allowedRoles: ALL_ROLES },
        ],
      },
      {
        href: "/intelligence",
        label: "AI intelligence",
        purpose: "Cited finance copilot, predictive radar, and agreement review.",
        guide:
          "Ask grounded questions referencing workspace records, review predictive leakage warnings, and approve automated evidence drafts manually.",
        icon: Sparkles,
        allowedRoles: ALL_ROLES,
        nextHref: "/actions",
        children: [
          { tab: "copilot", label: "Finance copilot", href: "/intelligence?tab=copilot", allowedRoles: ALL_ROLES },
          { tab: "predictive", label: "Predictive radar", href: "/intelligence?tab=predictive", allowedRoles: ALL_ROLES },
          { tab: "agreements", label: "Agreements", href: "/intelligence?tab=agreements", allowedRoles: FINANCE_ONLY },
          { tab: "automation", label: "Automation", href: "/intelligence?tab=automation", allowedRoles: ALL_ROLES },
        ],
      },
    ],
  },
  {
    id: "operate",
    label: "Operate",
    defaultOpenForRoles: ["ops"],
    items: [
      {
        href: "/supply",
        label: "Supply desk",
        purpose: "Batch quantities, dispatches, and shelf-life planning estimates.",
        guide:
          "Review batch quantities, dispatch dates, and remaining shelf life. Treat replenishment figures as planning guidance.",
        icon: Truck,
        allowedRoles: FINANCE_OPS,
        nextHref: "/skus",
      },
      {
        href: "/operations",
        label: "Fulfilment desk",
        purpose: "Purchase order decisions, PIN alerts, warehouse checks, and returns.",
        guide:
          "Triage PO exceptions, verify warehouse stock holds, and track reverse logistics settlements from one operational console.",
        icon: ClipboardList,
        allowedRoles: FINANCE_OPS,
        nextHref: "/oms",
      },
      {
        href: "/oms",
        label: "Order management",
        purpose: "Full marketplace PO lifecycle from ingestion to closure.",
        guide:
          "Track PO acceptance, appointments, barcode verification, short supply, and proof of delivery without external spreadsheets.",
        icon: ShoppingCart,
        allowedRoles: FINANCE_OPS,
        nextHref: "/wms",
      },
      {
        href: "/wms",
        label: "Warehouse WMS",
        purpose: "Zones, bins, immutable movement ledger, cycle counts, and transfers.",
        guide:
          "Maintain traceable unit balances across warehouses with FEFO/FIFO picking, barcode scans, and approved stock adjustments.",
        icon: Warehouse,
        allowedRoles: FINANCE_OPS,
        nextHref: "/stockouts",
      },
      {
        href: "/dark-stores",
        label: "Dark stores",
        purpose: "Store master, PIN coverage, SKU velocity, and imbalance transfers.",
        guide:
          "Inspect verified versus inferred store-to-PIN mappings and prioritize transfers from excess stores to repeated stockout locations.",
        icon: Store,
        allowedRoles: FINANCE_OPS,
        nextHref: "/replenishment",
      },
      {
        href: "/replenishment",
        label: "Replenishment",
        purpose: "Demand forecasts, safety stock, and approval-based PO proposals.",
        guide:
          "Compare forecast bias and WAPE backtests before approving replenishment PO proposals or applying manual overrides.",
        icon: RefreshCw,
        allowedRoles: FINANCE_OPS,
        nextHref: "/planning",
      },
      {
        href: "/planning",
        label: "Inventory planning",
        purpose: "Dynamic safety stock, reorder points, and EOQ parameters.",
        guide:
          "Review supplier lead times, pack sizes, and shelf-life constraints to balance working capital against stockout risk.",
        icon: CalendarRange,
        allowedRoles: FINANCE_OPS,
        nextHref: "/supply",
      },
      {
        href: "/stockouts",
        label: "Shelf-life & dock QC",
        purpose: "FEFO batch allocation, expiry gates, dock QC, and PIN monitors.",
        guide:
          "Check batch availability, expiry days, and 60–75% shelf-life receiving gates before preparing a marketplace dispatch.",
        icon: PackageCheck,
        allowedRoles: ALL_ROLES,
        nextHref: "/supply",
        children: [
          { tab: "allocator", label: "FEFO allocator", href: "/stockouts?tab=allocator", allowedRoles: ALL_ROLES },
          { tab: "batches", label: "Batch lots", href: "/stockouts?tab=batches", allowedRoles: ALL_ROLES },
          { tab: "radar", label: "Expiry radar", href: "/stockouts?tab=radar", allowedRoles: ALL_ROLES },
          { tab: "replenish", label: "Pick list", href: "/stockouts?tab=replenish", allowedRoles: ALL_ROLES },
          { tab: "dockqc", label: "Dock QC", href: "/stockouts?tab=dockqc", allowedRoles: ALL_ROLES },
          { tab: "pincodes", label: "PIN monitors", href: "/stockouts?tab=pincodes", allowedRoles: ALL_ROLES },
        ],
      },
      {
        href: "/skus",
        label: "SKU master",
        purpose: "Internal SKUs, HSN/GST slabs, supply models, and portal mappings.",
        guide:
          "Link each internal SKU to its marketplace identifiers and verify supply models before importing PO or settlement files.",
        icon: Package,
        allowedRoles: ALL_ROLES,
        nextHref: "/imports",
      },
    ],
  },
  {
    id: "grow",
    label: "Grow",
    defaultOpenForRoles: ALL_ROLES,
    items: [
      {
        href: "/growth/search-rank",
        label: "Share of shelf & rank",
        purpose: "Organic vs sponsored positions, Top-10 shelf share, and rank drops.",
        guide:
          "Track a keyword and upload observed search results. Include competing brands to measure share of the observed shelf.",
        icon: TrendingUp,
        allowedRoles: ALL_ROLES,
        nextHref: "/growth/pricing",
      },
      {
        href: "/growth/pricing",
        label: "Price & discount monitor",
        purpose: "MRP, selling price, unit parity, undercuts, and city dispersion.",
        guide:
          "Match comparable pack sizes and verify promotion dates before responding to competitor price differences.",
        icon: Tag,
        allowedRoles: ALL_ROLES,
        nextHref: "/growth/ads",
      },
      {
        href: "/growth/ads",
        label: "Ads and ROAS",
        purpose: "Campaign performance, OOS bleed detection, and ROAS actions.",
        guide:
          "Upload marketplace campaign reports, review explainable cut/pause/scale recommendations, then apply approved edits in the ad console.",
        icon: Megaphone,
        allowedRoles: ALL_ROLES,
        nextHref: "/dashboard",
        children: [
          { tab: "performance", label: "Performance", href: "/growth/ads?tab=performance", allowedRoles: ALL_ROLES },
          { tab: "targets", label: "Keywords & SKUs", href: "/growth/ads?tab=targets", allowedRoles: ALL_ROLES },
          { tab: "actions", label: "Recommendations", href: "/growth/ads?tab=actions", allowedRoles: ALL_ROLES },
          { tab: "managed", label: "Managed ads", href: "/growth/ads?tab=managed", allowedRoles: FINANCE_AGENCY },
        ],
      },
      {
        href: "/growth/weekly",
        label: "Weekly growth report",
        purpose: "Compare the last two completed weeks and assign follow-ups.",
        guide: "Review coverage and priorities, save a snapshot, then assign actions. Monday delivery sends the previous completed week.",
        icon: CalendarCheck2,
        allowedRoles: FINANCE_OPS,
        nextHref: "/growth/collection",
      },
      {
        href: "/growth/collection",
        label: "Data collection",
        purpose: "Observation schedules, source freshness, and coverage targets.",
        guide:
          "Configure authorized portal exports, email feeds, and licensed partner syncs. Monitor stale or failed datasets here.",
        icon: Database,
        allowedRoles: FINANCE_OPS,
        nextHref: "/dashboard",
      },
      {
        href: "/availability",
        label: "PIN availability",
        purpose: "Interactive PIN map, dark-store coverage, and outage directory.",
        guide:
          "Select a city cluster to zoom in or inspect individual PIN outages and link SKU pricing to estimate lost daily sales.",
        icon: MapPin,
        allowedRoles: FINANCE_OPS,
        nextHref: "/alerts",
      },
      {
        href: "/alerts",
        label: "Stockout alerts",
        purpose: "Predicted 6–72h alerts, incident owners, and verified restock.",
        guide:
          "Assign owners, track SLA deadlines, configure notification channels, and let incidents close automatically after verified restock.",
        icon: BellRing,
        allowedRoles: FINANCE_OPS,
        nextHref: "/dark-stores",
      },
      {
        href: "/market",
        label: "Market intelligence",
        purpose: "Store observations, campaign snapshots, and local variance notes.",
        guide:
          "Review the source, store, and observation window. Missing readings are kept explicit to prevent distorted comparisons.",
        icon: Compass,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/supply",
      },
      {
        href: "/commerce",
        label: "India commerce",
        purpose: "State, city, and channel breakdown across quick-commerce.",
        guide:
          "Compare regional mix and marketplace growth metrics across verified Indian city clusters and fulfillment models.",
        icon: Globe,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/market",
      },
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    defaultOpenForRoles: [],
    items: [
      {
        href: "/imports",
        label: "Imports & vault",
        purpose: "Upload CSV/XLSX/PDF files, map columns, and replay failed rows.",
        guide:
          "Choose a channel and file type, confirm column mappings cleanly, inspect rejected rows, and review immutable SHA-256 archive history.",
        icon: FileSpreadsheet,
        allowedRoles: ALL_ROLES,
        nextHref: "/skus",
      },
      {
        href: "/portfolio",
        label: "Portfolio",
        purpose: "Multi-brand cockpit for agencies and CA firms (up to 20 brands).",
        guide:
          "Compare client balances side by side and switch into the active brand before inspecting or mutating its records.",
        icon: Building2,
        allowedRoles: ALL_ROLES,
        nextHref: "/enterprise",
      },
      {
        href: "/benchmarks",
        label: "Benchmarks",
        purpose: "Internal period-over-period comparisons across channels.",
        guide:
          "Compare your own channel performance, recovery rates, and fill rates across quarters using consistent integer-paise baselines.",
        icon: Target,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/financial-overview",
      },
      {
        href: "/platform",
        label: "Enterprise hub",
        purpose: "Group-level API access, webhooks, and multi-entity controls.",
        guide:
          "Manage developer API tokens, group reporting scopes, and enterprise automation integrations for your organization.",
        icon: Network,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/enterprise",
      },
      {
        href: "/success",
        label: "Customer success",
        purpose: "Onboarding milestones, workspace health, and support tracking.",
        guide:
          "Track workspace activation readiness, data connection completion, and open onboarding requests.",
        icon: LifeBuoy,
        allowedRoles: FINANCE_ONLY,
        nextHref: "/settings",
      },
      {
        href: "/enterprise",
        label: "Security and preferences",
        purpose: "MFA setup, saved filters, independent checks, and preferences.",
        guide:
          "Configure two-factor authentication, review saved filter presets, and complete independent check sign-offs.",
        icon: ShieldCheck,
        allowedRoles: ALL_ROLES,
        nextHref: "/settings",
      },
      {
        href: "/settings",
        label: "Settings",
        purpose: "Team access, rate cards, connectors, alerts, billing, and audit chain.",
        guide:
          "Confirm the active organization before inviting members, updating rate cards, configuring connectors, or managing billing.",
        icon: Settings,
        allowedRoles: ALL_ROLES,
        nextHref: "/enterprise",
        children: [
          { tab: "team", label: "Team", href: "/settings?tab=team", allowedRoles: FINANCE_ONLY },
          { tab: "ratecards", label: "Rate cards", href: "/settings?tab=ratecards", allowedRoles: ALL_ROLES },
          { tab: "connectors", label: "Connectors", href: "/settings?tab=connectors", allowedRoles: FINANCE_OPS },
          { tab: "alerts", label: "Alerts", href: "/settings?tab=alerts", allowedRoles: ALL_ROLES },
          { tab: "billing", label: "Billing & GST", href: "/settings?tab=billing", allowedRoles: FINANCE_ONLY },
          { tab: "audit", label: "Audit log", href: "/settings?tab=audit", allowedRoles: FINANCE_ONLY },
        ],
      },
    ],
  },
];

const sequence = ["overview","grow","operate","recover","finance","workspace"];
export const UI_NAV_GROUPS: readonly NavGroupConfig[] = [...groups].sort((a,b)=>sequence.indexOf(a.id)-sequence.indexOf(b.id));
export const UI_NAV_REGISTRY: readonly NavItemConfig[] = UI_NAV_GROUPS.flatMap((g) => g.items);

export function findNavItemByPath(pathname: string): NavItemConfig | undefined {
  const clean = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const exact = UI_NAV_REGISTRY.find((item) => item.href === clean);
  if (exact) return exact;
  return [...UI_NAV_REGISTRY]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => clean.startsWith(item.href + "/"));
}

export function findGroupByPath(pathname: string): NavGroupConfig | undefined {
  const item = findNavItemByPath(pathname);
  if (!item) return undefined;
  return UI_NAV_GROUPS.find((g) => g.items.some((i) => i.href === item.href));
}
