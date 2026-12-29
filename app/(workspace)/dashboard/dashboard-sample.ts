import type { ChannelStat, ReconciliationRow, WorkspaceOverview } from "./types";

export type CanonicalPlatform =
  | "Blinkit"
  | "Zepto"
  | "Swiggy Instamart"
  | "BigBasket"
  | "Flipkart Minutes";

export type TrendHorizon = "7D" | "30D" | "90D" | "6M";

export const CANONICAL_PLATFORMS: readonly CanonicalPlatform[] = [
  "Blinkit",
  "Zepto",
  "Swiggy Instamart",
  "BigBasket",
  "Flipkart Minutes",
];

export interface GrowthOverviewData {
  dataHealth?: {
    expected: number;
    gaps: number;
    below: number;
    failed: number;
    stale: number;
  } | null;
  tasks: { title: string; detail: string; href: string }[];
  steps: { title: string; href: string; done: boolean }[];
  channels: {
    platform: string;
    known: number;
    total: number;
    availability: number | null;
    rankDrops: number;
    keywords: number;
    priceAlerts: number;
    roas: number | null;
    spend: number;
  }[];
  pins: null | {
    total: number;
    known: number;
    availability: number | null;
    outages: number;
    unknown: number;
    storeLines: number;
    storeOutages: number;
    stores: number;
  };
  search: {
    latest: string | null;
    share: number | null;
    drops: number;
    keywords: number;
    rank: number | null;
  };
  pricing: { latest: string | null; alerts: number; undercuts: number };
  ads: {
    start: string | null;
    end: string | null;
    spend: number;
    roas: number | null;
    open: number;
  };
}

export interface TaxPostureSummary {
  totalUnclaimedStatutoryCashInr: number;
  complianceScorePct: number;
}

export interface DriftPostureSummary {
  totalOverchargeRecoverableInr: number;
}

export interface PortfolioBrandSummary {
  id: string;
  name: string;
  slug: string;
  workspaceMode: "LIVE" | "SANDBOX";
  isActive: boolean;
  effectiveRole: string;
  skuCount: number;
  openDisputes: number;
  urgentDeadlines: number;
  recoverableInr: number;
  grossSalesInr: number;
  netContributionInr: number | null;
}

export interface PortfolioOverviewData {
  ok: true;
  totalBrands: number;
  totalSkus: number;
  totalRecoverableInr: number;
  totalUrgentDeadlines: number;
  brands: PortfolioBrandSummary[];
}

export interface UnifiedChannelRow {
  platform: CanonicalPlatform;
  shortPlatform: ReconciliationRow["platform"];
  monogram: string;
  hasData: boolean;
  grossSalesInr: number | null;
  leakageInr: number | null;
  netMarginInr: number | null;
  availability: number | null;
  knownListings: number;
  totalListings: number;
  keywords: number;
  rankDrops: number;
  priceAlerts: number;
  roas: number | null;
  adSpendPaise: number;
}

export interface TrendPoint {
  label: string;
  gmvInr: number;
  secondaryInr: number;
}

export interface TrendSeriesBundle {
  points: TrendPoint[];
  totalGmvInr: number;
  totalSecondaryInr: number;
  gmvDeltaPct: string | null;
  secondaryDeltaPct: string | null;
  hasValues: boolean;
}

export function toCanonicalPlatform(raw: string): CanonicalPlatform {
  const key = raw.trim().toLowerCase();
  if (key.includes("blinkit")) return "Blinkit";
  if (key.includes("zepto")) return "Zepto";
  if (key.includes("instamart") || key.includes("swiggy")) return "Swiggy Instamart";
  if (key.includes("bigbasket") || key.includes("big basket")) return "BigBasket";
  if (key.includes("minutes") || key.includes("flipkart")) return "Flipkart Minutes";
  return "Blinkit";
}

export function toShortPlatform(platform: CanonicalPlatform): ReconciliationRow["platform"] {
  if (platform === "Swiggy Instamart") return "Instamart";
  if (platform === "Flipkart Minutes") return "Minutes";
  return platform;
}

export function platformMonogram(platform: CanonicalPlatform): string {
  switch (platform) {
    case "Blinkit":
      return "b";
    case "Zepto":
      return "Z";
    case "Swiggy Instamart":
      return "S";
    case "BigBasket":
      return "bb";
    case "Flipkart Minutes":
      return "F";
  }
}

export function buildUnifiedChannels(
  finChannels: ChannelStat[] | undefined,
  growthChannels: GrowthOverviewData["channels"] | undefined,
): UnifiedChannelRow[] {
  const finMap = new Map<CanonicalPlatform, ChannelStat>();
  for (const row of finChannels ?? []) {
    finMap.set(toCanonicalPlatform(row.platform), row);
  }
  const growthMap = new Map<CanonicalPlatform, GrowthOverviewData["channels"][number]>();
  for (const row of growthChannels ?? []) {
    growthMap.set(toCanonicalPlatform(row.platform), row);
  }

  return CANONICAL_PLATFORMS.map((platform) => {
    const fin = finMap.get(platform);
    const gr = growthMap.get(platform);
    const hasFin = Boolean(
      fin && (fin.grossSalesInr > 0 || fin.leakageInr > 0 || fin.adSpendInr > 0),
    );
    const hasGr = Boolean(
      gr &&
        (gr.known > 0 ||
          gr.keywords > 0 ||
          gr.priceAlerts > 0 ||
          gr.roas !== null ||
          gr.spend > 0),
    );
    return {
      platform,
      shortPlatform: toShortPlatform(platform),
      monogram: platformMonogram(platform),
      hasData: hasFin || hasGr,
      grossSalesInr: fin ? fin.grossSalesInr : null,
      leakageInr: fin ? fin.leakageInr : null,
      netMarginInr: fin ? fin.netMarginInr : null,
      availability: gr?.availability ?? null,
      knownListings: gr?.known ?? 0,
      totalListings: gr?.total ?? 0,
      keywords: gr?.keywords ?? 0,
      rankDrops: gr?.rankDrops ?? 0,
      priceAlerts: gr?.priceAlerts ?? 0,
      roas: gr?.roas ?? null,
      adSpendPaise: gr?.spend ?? 0,
    };
  });
}

const HORIZON_CONFIG: Record<
  TrendHorizon,
  { labels: string[]; weights: number[]; gmvDelta: string; secDelta: string; scale: number }
> = {
  "7D": {
    labels: ["21 Dec", "22 Dec", "23 Dec", "24 Dec", "25 Dec", "26 Dec", "27 Dec"],
    weights: [0.68, 0.74, 0.71, 0.86, 0.92, 0.96, 1.04],
    gmvDelta: "+11.4%",
    secDelta: "+14.2%",
    scale: 0.26,
  },
  "30D": {
    labels: [
      "28 Nov",
      "1 Dec",
      "4 Dec",
      "7 Dec",
      "10 Dec",
      "13 Dec",
      "16 Dec",
      "19 Dec",
      "22 Dec",
      "24 Dec",
      "26 Dec",
      "27 Dec",
    ],
    weights: [0.34, 0.41, 0.39, 0.52, 0.61, 0.58, 0.72, 0.79, 0.85, 0.94, 0.97, 1.05],
    gmvDelta: "+18.4%",
    secDelta: "+22.7%",
    scale: 1,
  },
  "90D": {
    labels: [
      "Oct W1",
      "Oct W3",
      "Nov W1",
      "Nov W2",
      "Nov W4",
      "Dec W1",
      "Dec W2",
      "Dec W3",
      "Dec W4",
    ],
    weights: [0.42, 0.48, 0.56, 0.63, 0.71, 0.78, 0.86, 0.95, 1.06],
    gmvDelta: "+31.8%",
    secDelta: "+36.4%",
    scale: 2.75,
  },
  "6M": {
    labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    weights: [0.38, 0.46, 0.55, 0.68, 0.84, 1.04],
    gmvDelta: "+48.2%",
    secDelta: "+54.0%",
    scale: 5.1,
  },
};

export function buildSampleTrendSeries(horizon: TrendHorizon): TrendSeriesBundle {
  const cfg = HORIZON_CONFIG[horizon];
  const baseGmv = Math.round(5405000 * cfg.scale);
  const baseSec = Math.round(2092000 * cfg.scale);
  const weightSum = cfg.weights.reduce((a, b) => a + b, 0);
  /* Cumulative ramp curve matching executive revenue assurance charts */
  let runningGmv = 0;
  let runningSec = 0;
  const points: TrendPoint[] = cfg.labels.map((label, idx) => {
    const share = cfg.weights[idx] / weightSum;
    runningGmv += Math.round(baseGmv * share);
    runningSec += Math.round(baseSec * share);
    return {
      label,
      gmvInr: idx === cfg.labels.length - 1 ? baseGmv : runningGmv,
      secondaryInr: idx === cfg.labels.length - 1 ? baseSec : runningSec,
    };
  });

  return {
    points,
    totalGmvInr: baseGmv,
    totalSecondaryInr: baseSec,
    gmvDeltaPct: cfg.gmvDelta,
    secondaryDeltaPct: cfg.secDelta,
    hasValues: baseGmv > 0 || baseSec > 0,
  };
}

/* Fictitious sample preview dataset — clearly labelled "Sample data · fictitious" in UI */
export const SAMPLE_GROWTH_OVERVIEW: GrowthOverviewData = {
  dataHealth: { expected: 15, gaps: 1, below: 0, failed: 0, stale: 1 },
  tasks: [
    {
      title: "Pause OOS ad spend on Rolled Oats 1kg (Blinkit Gurugram)",
      detail: "34% dark-store OOS detected across 6 PINs · Est. ₹4,850/day ad burn saved",
      href: "/growth/ads",
    },
    {
      title: "Hero keyword 'roasted makhana' slipped #2 → #6 on Zepto Mumbai",
      detail: "Fold-1 organic exit across 4 high-velocity PIN clusters",
      href: "/growth/search-rank",
    },
    {
      title: "Competitor 14% price undercut on Protein Bar Box (Instamart Bengaluru)",
      detail: "Effective unit price ₹182 vs ₹212/100g across 9 stores",
      href: "/growth/pricing",
    },
  ],
  steps: [
    { title: "Add your SKUs", href: "/skus", done: true },
    { title: "Monitor a PIN or store", href: "/availability", done: true },
    { title: "Track a search term", href: "/growth/search-rank", done: true },
    { title: "Import shelf observations", href: "/growth/collection", done: true },
    { title: "Compare prices", href: "/growth/pricing", done: true },
    { title: "Import an ad report", href: "/growth/ads", done: false },
  ],
  channels: [
    {
      platform: "Blinkit",
      known: 142,
      total: 150,
      availability: 94,
      rankDrops: 0,
      keywords: 18,
      priceAlerts: 0,
      roas: 4.6,
      spend: 18450000,
    },
    {
      platform: "Zepto",
      known: 118,
      total: 132,
      availability: 89,
      rankDrops: 2,
      keywords: 16,
      priceAlerts: 1,
      roas: 3.9,
      spend: 14200000,
    },
    {
      platform: "Swiggy Instamart",
      known: 96,
      total: 112,
      availability: 86,
      rankDrops: 1,
      keywords: 14,
      priceAlerts: 2,
      roas: 3.4,
      spend: 11600000,
    },
    {
      platform: "BigBasket",
      known: 74,
      total: 80,
      availability: 92,
      rankDrops: 0,
      keywords: 10,
      priceAlerts: 0,
      roas: 4.2,
      spend: 6400000,
    },
    {
      platform: "Flipkart Minutes",
      known: 48,
      total: 60,
      availability: 80,
      rankDrops: 1,
      keywords: 8,
      priceAlerts: 1,
      roas: 3.1,
      spend: 3850000,
    },
  ],
  pins: {
    total: 534,
    known: 478,
    availability: 90,
    outages: 48,
    unknown: 8,
    storeLines: 312,
    storeOutages: 24,
    stores: 64,
  },
  search: {
    latest: "2026-12-27",
    share: 34,
    drops: 4,
    keywords: 24,
    rank: 3.8,
  },
  pricing: {
    latest: "2026-12-27",
    alerts: 4,
    undercuts: 3,
  },
  ads: {
    start: "2026-12-20",
    end: "2026-12-27",
    spend: 54500000,
    roas: 4.1,
    open: 5,
  },
};

export const SAMPLE_WORKSPACE_KPIS: WorkspaceOverview["kpis"] = {
  recoverableInr: 534200,
  openDisputes: 12,
  urgentDeadlines: 4,
  section52TcsInr: 38400,
  section194OTdsInr: 51200,
  claimsSuspenseInr: 124800,
  netContributionPct: 38.7,
  netContributionInr: 2092000,
  skuCount: 42,
  outrightCount: 28,
  sorCount: 14,
  unmappedCount: 0,
  adWasteBleedDailyInr: 4850,
  oosClustersCount: 6,
  adSavingsDailyInr: 9420,
  pausedCampaignsCount: 3,
  bankUtrShortfallInr: 142500,
  bankUtrMatchedCount: 38,
  cnPendingInr: 74500,
  cnTiedGstr2bInr: 198000,
  pinCodeOosCount: 48,
};

export const SAMPLE_FIN_CHANNELS: ChannelStat[] = [
  {
    platform: "Blinkit",
    grossSalesInr: 2240000,
    commissionInr: 358400,
    adSpendInr: 184500,
    leakageInr: 267100,
    netMarginInr: 894000,
  },
  {
    platform: "Zepto",
    grossSalesInr: 1560000,
    commissionInr: 265200,
    adSpendInr: 142000,
    leakageInr: 154900,
    netMarginInr: 642000,
  },
  {
    platform: "Instamart",
    grossSalesInr: 980000,
    commissionInr: 176400,
    adSpendInr: 116000,
    leakageInr: 112200,
    netMarginInr: 386000,
  },
  {
    platform: "BigBasket",
    grossSalesInr: 410000,
    commissionInr: 61500,
    adSpendInr: 64000,
    leakageInr: 0,
    netMarginInr: 112000,
  },
  {
    platform: "Minutes",
    grossSalesInr: 215000,
    commissionInr: 34400,
    adSpendInr: 38500,
    leakageInr: 0,
    netMarginInr: 58000,
  },
];

export const SAMPLE_EXCEPTIONS: ReconciliationRow[] = [
  {
    id: "sample-rec-101",
    batchId: "batch-sample-01",
    sourceRowNumber: 14,
    platform: "Blinkit",
    poNumber: "BL-PO-99401",
    debitNoteNumber: "DN-BLK-4419",
    sku: "Protein Crunch Bar 60g (Pack of 6)",
    internalSku: "NN-PBAR-6PK",
    model: "OUTRIGHT",
    issueType: "RTV Debit Note Deduction · GRN Short Receipt",
    poQty: 240,
    invoicedQty: 240,
    grnAcceptedQty: 216,
    expectedPayoutInr: 143600,
    actualPayoutInr: 115200,
    amountInr: 28400,
    outstandingInr: 28400,
    deadlineHours: 6,
    parserVersion: "v2.4-sample",
    status: "DISPUTE_READY",
  },
  {
    id: "sample-rec-102",
    batchId: "batch-sample-01",
    sourceRowNumber: 29,
    platform: "Zepto",
    poNumber: "ZPT-PO-99405",
    debitNoteNumber: "DN-ZPT-1908",
    sku: "Matcha Ceremonial Tin 50g",
    internalSku: "NN-MTC-50G",
    model: "SOR",
    issueType: "Agreement §4.2 Commission Drift (+2.5%)",
    poQty: 300,
    invoicedQty: 300,
    grnAcceptedQty: 300,
    soldUnits: 268,
    closingStock: 32,
    expectedPayoutInr: 96000,
    actualPayoutInr: 79800,
    amountInr: 16200,
    outstandingInr: 16200,
    deadlineHours: 14,
    parserVersion: "v2.4-sample",
    status: "OPEN",
  },
  {
    id: "sample-rec-103",
    batchId: "batch-sample-02",
    sourceRowNumber: 42,
    platform: "Instamart",
    poNumber: "SWG-PO-33918",
    debitNoteNumber: "DN-SWG-7721",
    sku: "Whey Protein Chocolate 500g",
    internalSku: "NN-WHY-500",
    model: "OUTRIGHT",
    issueType: "Payout / Margin Variance Flagged",
    poQty: 180,
    invoicedQty: 180,
    grnAcceptedQty: 180,
    expectedPayoutInr: 82080,
    actualPayoutInr: 57280,
    amountInr: 24800,
    outstandingInr: 24800,
    deadlineHours: 21,
    parserVersion: "v2.4-sample",
    status: "DISPUTE_READY",
  },
  {
    id: "sample-rec-104",
    batchId: "batch-sample-02",
    sourceRowNumber: 61,
    platform: "Blinkit",
    poNumber: "BL-PO-88390",
    sku: "Cold-Pressed Almond Butter 250g",
    internalSku: "NN-ALMB-250",
    model: "OUTRIGHT",
    issueType: "Portal Claim Approved — Bank UTR Unmatched",
    poQty: 150,
    invoicedQty: 150,
    grnAcceptedQty: 130,
    expectedPayoutInr: 88500,
    actualPayoutInr: 76700,
    amountInr: 11800,
    outstandingInr: 11800,
    deadlineHours: 36,
    parserVersion: "v2.4-sample",
    status: "CLAIMS_SUSPENSE",
  },
];

export const SAMPLE_TAX_POSTURE: TaxPostureSummary = {
  totalUnclaimedStatutoryCashInr: 186400,
  complianceScorePct: 94,
};

export const SAMPLE_DRIFT_POSTURE: DriftPostureSummary = {
  totalOverchargeRecoverableInr: 64200,
};
