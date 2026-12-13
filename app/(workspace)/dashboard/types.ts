import type { ShellOrganization, ShellUser } from "@/components/AppShell";
export interface ReconciliationRow {
  id: string;
  batchId: string;
  sourceRowNumber: number;
  platform: "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";
  poNumber: string;
  debitNoteNumber?: string;
  sku: string;
  internalSku: string;
  model: "OUTRIGHT" | "SOR";
  issueType: string;
  poQty: number;
  invoicedQty: number;
  grnAcceptedQty: number;
  soldUnits?: number;
  closingStock?: number;
  expectedPayoutInr: number;
  actualPayoutInr: number;
  amountInr: number;
  outstandingInr?: number;
  deadlineHours: number;
  parserVersion: string;
  status: "OPEN" | "DISPUTE_READY" | "DISPUTE_SUBMITTED" | "CLAIMS_SUSPENSE" | "RECOVERED";
}

export interface ChannelStat {
  platform: ReconciliationRow["platform"];
  grossSalesInr: number;
  commissionInr: number;
  adSpendInr: number;
  leakageInr: number;
  netMarginInr: number | null;
}

export interface WorkspaceOverview {
  user: ShellUser;
  activeOrganization: ShellOrganization;
  organizations: ShellOrganization[];
  rbac: {
    effectiveRole?: string;
    canViewCogs: boolean;
    canExportTally: boolean;
    canSwitchBrands: boolean;
  };
  kpis: {
    recoverableInr: number;
    missingCosts?:string[];
    openDisputes: number;
    urgentDeadlines: number;
    section52TcsInr: number;
    section194OTdsInr: number;
    claimsSuspenseInr: number;
    netContributionPct?: number | null;
    netContributionInr?: number | null;
    skuCount?: number;
    outrightCount?: number;
    sorCount?: number;
    unmappedCount?: number;
    archivedBatchesCount?: number;
    adWasteBleedDailyInr?: number;
    oosClustersCount?: number;
    adSavingsDailyInr?: number;
    pausedCampaignsCount?: number;
    bankUtrShortfallInr?: number;
    bankUtrMatchedCount?: number;
    cnPendingInr?: number;
    cnTiedGstr2bInr?: number;
    pinCodeOosCount?: number;
  };
  onboardingChecklist?: {
    completedCount: number;
    totalSteps: number;
    progressPct: number;
    steps: Array<{
      key: "gstin" | "rate_cards" | "skus" | "imports" | "recovery_or_erp";
      title: string;
      description: string;
      completed: boolean;
      href: string;
    }>;
  };
  channelBreakdown?: ChannelStat[];
  exceptions: ReconciliationRow[];
}
