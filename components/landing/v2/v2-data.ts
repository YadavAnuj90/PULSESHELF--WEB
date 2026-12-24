export function appUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (!base) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export interface HeroLedgerRow {
  id: string;
  poRef: string;
  sku: string;
  expectedInr: number;
  creditedInr: number | null;
  utrRef: string;
  status: "matched" | "gap";
  gapInr: number;
  reason: string;
}

export interface HeroPlatformLedger {
  id: "blinkit" | "zepto" | "instamart";
  label: string;
  period: string;
  totalGapInr: number;
  gapCount: number;
  rows: readonly HeroLedgerRow[];
}

export const HERO_LEDGERS: readonly HeroPlatformLedger[] = [
  {
    id: "blinkit",
    label: "Blinkit",
    period: "Nov settlement batch",
    totalGapInr: 214_680,
    gapCount: 3,
    rows: [
      {
        id: "bl-1",
        poRef: "BL-PO-88412",
        sku: "OATS-1KG",
        expectedInr: 412_000,
        creditedInr: 412_000,
        utrRef: "HDFCN26318401",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
      {
        id: "bl-2",
        poRef: "BL-PO-88419",
        sku: "PBAR-60G",
        expectedInr: 285_400,
        creditedInr: 204_120,
        utrRef: "HDFCN26319214",
        status: "gap",
        gapInr: 81_280,
        reason: "Short GRN",
      },
      {
        id: "bl-3",
        poRef: "BL-PO-88427",
        sku: "MKH-90G",
        expectedInr: 194_000,
        creditedInr: 97_600,
        utrRef: "UTR missing",
        status: "gap",
        gapInr: 96_400,
        reason: "Unmatched UTR",
      },
      {
        id: "bl-4",
        poRef: "BL-PO-88431",
        sku: "VITC-30ML",
        expectedInr: 340_000,
        creditedInr: 340_000,
        utrRef: "HDFCN26321890",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
      {
        id: "bl-5",
        poRef: "BL-PO-88438",
        sku: "PBAR-60G",
        expectedInr: 118_500,
        creditedInr: 81_500,
        utrRef: "DN-4419 RTV",
        status: "gap",
        gapInr: 37_000,
        reason: "Wrong RTV",
      },
    ],
  },
  {
    id: "zepto",
    label: "Zepto",
    period: "Nov settlement batch",
    totalGapInr: 134_600,
    gapCount: 3,
    rows: [
      {
        id: "zp-1",
        poRef: "ZP-PO-54108",
        sku: "MKH-90G",
        expectedInr: 268_000,
        creditedInr: 203_500,
        utrRef: "CN pending",
        status: "gap",
        gapInr: 64_500,
        reason: "Missing CN",
      },
      {
        id: "zp-2",
        poRef: "ZP-PO-54119",
        sku: "OATS-1KG",
        expectedInr: 315_000,
        creditedInr: 315_000,
        utrRef: "ICICN26314908",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
      {
        id: "zp-3",
        poRef: "ZP-PO-54126",
        sku: "PBAR-60G",
        expectedInr: 224_800,
        creditedInr: 195_900,
        utrRef: "ICICN26316112",
        status: "gap",
        gapInr: 28_900,
        reason: "Rate drift",
      },
      {
        id: "zp-4",
        poRef: "ZP-PO-54134",
        sku: "VITC-30ML",
        expectedInr: 198_000,
        creditedInr: 156_800,
        utrRef: "ICICN26317740",
        status: "gap",
        gapInr: 41_200,
        reason: "Short GRN",
      },
      {
        id: "zp-5",
        poRef: "ZP-PO-54141",
        sku: "OATS-1KG",
        expectedInr: 290_000,
        creditedInr: 290_000,
        utrRef: "ICICN26319503",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
    ],
  },
  {
    id: "instamart",
    label: "Instamart",
    period: "Nov settlement batch",
    totalGapInr: 142_400,
    gapCount: 3,
    rows: [
      {
        id: "im-1",
        poRef: "IM-PO-71204",
        sku: "PBAR-60G",
        expectedInr: 356_000,
        creditedInr: 356_000,
        utrRef: "AXISN26311042",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
      {
        id: "im-2",
        poRef: "IM-PO-71215",
        sku: "MKH-90G",
        expectedInr: 242_000,
        creditedInr: 189_200,
        utrRef: "AXISN26312881",
        status: "gap",
        gapInr: 52_800,
        reason: "Promo drift",
      },
      {
        id: "im-3",
        poRef: "IM-PO-71229",
        sku: "OATS-1KG",
        expectedInr: 278_150,
        creditedInr: 200_000,
        utrRef: "UTR missing",
        status: "gap",
        gapInr: 78_150,
        reason: "Unmatched UTR",
      },
      {
        id: "im-4",
        poRef: "IM-PO-71238",
        sku: "VITC-30ML",
        expectedInr: 184_500,
        creditedInr: 184_500,
        utrRef: "AXISN26315910",
        status: "matched",
        gapInr: 0,
        reason: "UTR matched",
      },
      {
        id: "im-5",
        poRef: "IM-PO-71246",
        sku: "PBAR-60G",
        expectedInr: 164_450,
        creditedInr: 153_000,
        utrRef: "GSTR-8 diff",
        status: "gap",
        gapInr: 11_450,
        reason: "TCS mismatch",
      },
    ],
  },
];

export interface JourneyScenario {
  id: "short_grn" | "wrong_deduction" | "missing_cn" | "unmatched_utr";
  label: string;
  breakIndex: 1 | 2 | 3;
  breakFraction: number;
  shortfallInr: number;
  headline: string;
  evidenceLine: string;
  nodes: readonly {
    stage: string;
    docRef: string;
    amountLabel: string;
    ok: boolean;
  }[];
}

export const JOURNEY_SCENARIOS: readonly JourneyScenario[] = [
  {
    id: "short_grn",
    label: "Short GRN",
    breakIndex: 1,
    breakFraction: 0.33,
    shortfallInr: 81_600,
    headline: "120 dispatched units missing from mother-hub GRN",
    evidenceLine:
      "PO BL-88419 dispatched 600 units (signed POD on file), GRN-4491 accepted 480 units at ₹680 landing.",
    nodes: [
      { stage: "Purchase Order", docRef: "BL-PO-88419 · 600u", amountLabel: "₹4,08,000", ok: true },
      { stage: "Hub GRN", docRef: "GRN-4491 · 480u", amountLabel: "₹3,26,400", ok: false },
      { stage: "Payout Advice", docRef: "SET-Nov-19", amountLabel: "₹3,26,400", ok: false },
      { stage: "Bank UTR", docRef: "HDFCN26319214", amountLabel: "₹3,26,400", ok: false },
    ],
  },
  {
    id: "wrong_deduction",
    label: "Wrong deduction",
    breakIndex: 2,
    breakFraction: 0.66,
    shortfallInr: 46_500,
    headline: "Commission and RTV debit note exceed contracted rate card",
    evidenceLine:
      "GRN matched ₹4,08,000 in full, but payout deducted 21% margin vs contracted 18% slab plus duplicate DN-4419.",
    nodes: [
      { stage: "Purchase Order", docRef: "ZP-PO-54126 · 600u", amountLabel: "₹4,08,000", ok: true },
      { stage: "Hub GRN", docRef: "GRN-7812 · 600u", amountLabel: "₹4,08,000", ok: true },
      { stage: "Payout Advice", docRef: "DN-4419 + 3% drift", amountLabel: "₹3,61,500", ok: false },
      { stage: "Bank UTR", docRef: "ICICN26316112", amountLabel: "₹3,61,500", ok: false },
    ],
  },
  {
    id: "missing_cn",
    label: "Missing credit note",
    breakIndex: 2,
    breakFraction: 0.66,
    shortfallInr: 64_500,
    headline: "Dispute approved on email, credit note never applied",
    evidenceLine:
      "Ticket #KAM-9082 marked 'Approved' 24 days ago, yet zero CN reversal linked against ZP-PO-54108 in payouts.",
    nodes: [
      { stage: "Purchase Order", docRef: "ZP-PO-54108 · 400u", amountLabel: "₹2,68,000", ok: true },
      { stage: "Hub GRN", docRef: "GRN-7740 · 400u", amountLabel: "₹2,68,000", ok: true },
      { stage: "Payout Advice", docRef: "CN reversal ₹0", amountLabel: "₹2,03,500", ok: false },
      { stage: "Bank UTR", docRef: "ICICN26314002", amountLabel: "₹2,03,500", ok: false },
    ],
  },
  {
    id: "unmatched_utr",
    label: "Unmatched UTR",
    breakIndex: 3,
    breakFraction: 0.96,
    shortfallInr: 96_400,
    headline: "Portal says 'Paid', bank statement shows zero NEFT credit",
    evidenceLine:
      "Payout sheet lists UTR99182041 for ₹96,400, but HDFC/ICICI statement import contains no matching credit.",
    nodes: [
      { stage: "Purchase Order", docRef: "IM-PO-71229 · 320u", amountLabel: "₹1,94,000", ok: true },
      { stage: "Hub GRN", docRef: "GRN-9104 · 320u", amountLabel: "₹1,94,000", ok: true },
      { stage: "Payout Advice", docRef: "Marked Settled", amountLabel: "₹1,94,000", ok: true },
      { stage: "Bank UTR", docRef: "Only ₹97,600 in HDFC", amountLabel: "₹97,600", ok: false },
    ],
  },
];

export interface TangibleLeak {
  id: string;
  name: string;
  oneLiner: string;
  platformSample: string;
  poRef: string;
  fields: readonly { label: string; value: string; tone?: "amber" | "mint" }[];
  flagMessage: string;
  nextAction: string;
}

export const SIX_TANGIBLE_LEAKS: readonly TangibleLeak[] = [
  {
    id: "short-grn",
    name: "Short GRN receipts",
    oneLiner:
      "Dark stores and mother hubs record fewer units than your invoice; payouts quietly settle on the lower count.",
    platformSample: "Blinkit · Kundli Mother Hub",
    poRef: "BL-PO-88419 · SKU PBAR-60G",
    fields: [
      { label: "Invoiced & POD signed", value: "600 units · ₹4,08,000" },
      { label: "Portal GRN accepted", value: "480 units · ₹3,26,400", tone: "amber" },
      { label: "Unpaid quantity gap", value: "120 units · −₹81,600", tone: "amber" },
    ],
    flagMessage: "GRN_SHORT_RECEIPT · 20.0% short vs signed gate-in POD",
    nextAction: "Bundles Tax Invoice + signed POD + Dock QC photo into a SHA-256 Proof Pack ZIP.",
  },
  {
    id: "wrong-deductions",
    name: "Wrong deductions",
    oneLiner:
      "Commission slabs, handling charges, promo co-ops, and RTV debit notes exceed what your rate card allows.",
    platformSample: "Zepto · Bhiwandi Hub",
    poRef: "ZP-PO-54126 · Effective slab Oct–Dec",
    fields: [
      { label: "Contracted commission slab", value: "18.0% · ₹40,464", tone: "mint" },
      { label: "Deducted on payout sheet", value: "21.5% + DN-4419 · ₹69,364", tone: "amber" },
      { label: "Excess deduction", value: "−₹28,900", tone: "amber" },
    ],
    flagMessage: "RATE_CARD_DRIFT (+3.5%) & DUPLICATE_RTV_DEBIT_NOTE",
    nextAction: "Cites effective-dated rate card slab and drafts a KAM dispute email (.eml).",
  },
  {
    id: "missing-cn",
    name: "Missing credit notes",
    oneLiner:
      "A KAM accepts your dispute on email, yet no credit note is issued and the adjustment never lands in a payout.",
    platformSample: "Zepto · Bengaluru Cluster",
    poRef: "Claim CLM-2041 · ZP-PO-54108",
    fields: [
      { label: "Claim status on email", value: "Approved · 24 days elapsed" },
      { label: "Linked Credit Note", value: "None found in portal exports", tone: "amber" },
      { label: "Unrecovered balance", value: "−₹64,500", tone: "amber" },
    ],
    flagMessage: "CN_REVERSAL_OVERDUE · Accepted claim has ₹0 settled cash",
    nextAction: "Keeps claim OPEN in suspense ledger until a Credit Note + Bank UTR clear.",
  },
  {
    id: "unmatched-utr",
    name: "Unmatched bank UTRs",
    oneLiner:
      "The portal payout sheet marks an invoice settled, while your HDFC, ICICI, Axis, or Kotak statement shows no matching credit.",
    platformSample: "Swiggy Instamart · Delhi NCR",
    poRef: "Settlement ADV-9921 · IM-PO-71229",
    fields: [
      { label: "Portal advice net paid", value: "₹2,78,150 · Marked Settled" },
      { label: "Axis Bank statement credit", value: "₹2,00,000 · AXISN26312881", tone: "amber" },
      { label: "Cash missing in bank", value: "−₹78,150", tone: "amber" },
    ],
    flagMessage: "BANK_UTR_VARIANCE · Advice exceeds actual NEFT credit by ₹78,150",
    nextAction: "Separates 'portal settled' from 'bank verified' in integer paise.",
  },
  {
    id: "delayed-settlement",
    name: "Delayed settlements",
    oneLiner:
      "Outright and sale-or-return payouts slip past agreed payment terms with no invoice-level ageing view.",
    platformSample: "BigBasket · SOR Consignment",
    poRef: "BB-SOR-3310 · Net-21 cycle",
    fields: [
      { label: "SOR sold units reported", value: "1,140 units · ₹1,71,000" },
      { label: "Contracted payout due", value: "21 days (19 days overdue)", tone: "amber" },
      { label: "Settled so far", value: "₹0 · Overdue bucket 31–45d", tone: "amber" },
    ],
    flagMessage: "SETTLEMENT_SLA_BREACH · 40 days since SOR sell-through",
    nextAction: "Tracks invoice ageing by 0–15, 16–30, and 31–60+ day buckets per platform.",
  },
  {
    id: "tax-gaps",
    name: "TDS, TCS and GST gaps",
    oneLiner:
      "GSTR-2B input tax credit, GSTR-8 Section 52 TCS, and Form 26AS Section 194-O TDS fail to tie out at month-end close.",
    platformSample: "Blinkit & Instamart · FY 2026-27",
    poRef: "Commission Inv #BL-FEE-1108",
    fields: [
      { label: "18% GST charged on fee invoice", value: "₹34,200 IGST in books" },
      { label: "GSTR-2B portal reflection", value: "₹0 (missing in 2B) · 26AS short ₹4,120", tone: "amber" },
      { label: "Blocked statutory credit", value: "−₹38,320", tone: "amber" },
    ],
    flagMessage: "MISSING_IN_GSTR_2B & TDS_194O_SHORT_DEPOSIT",
    nextAction: "Flags exact GSTIN/invoice gaps in the 5-sheet CA Audit Workbook before period lock.",
  },
];

export const RICH_SAMPLE_CSV = [
  "Platform,PO Number,SKU,Expected,Actual",
  "Blinkit,BL-PO-88419,PBAR-60G,285400,204120",
  "Zepto,ZP-PO-54108,MKH-90G,268000,203500",
  "Instamart,IM-PO-71215,OATS-1KG,242000,189200",
  "Blinkit,BL-PO-88412,OATS-1KG,412000,412000",
  "Minutes,MN-PO-30914,VITC-30ML,164000,149230",
  "BigBasket,BB-PO-11902,TEA-250G,195000,176800",
  "Zepto,ZP-PO-54119,OATS-1KG,315000,315000",
  "Instamart,IM-PO-71246,PBAR-60G,164450,151150",
].join("\n");

export const SAMPLE_PREVIEW_DATA = {
  fileName: "PulseShelf-sample-payouts.csv",
  batchId: "bch_preview_sample",
  sha256: "e8f3c91d4a72e60b1c549d8e23f1049a6b7c8e11204d9a3b5c6e7f80192a3b4c",
  totalRecoverableInr: 244_850,
  exceptions: [
    {
      id: "s1",
      platform: "Blinkit",
      poNumber: "BL-PO-88419",
      sku: "PBAR-60G",
      issueType: "Expected 285400.00 less paid 204120.00 INR",
      amountInr: 81_280,
    },
    {
      id: "s2",
      platform: "Zepto",
      poNumber: "ZP-PO-54108",
      sku: "MKH-90G",
      issueType: "Expected 268000.00 less paid 203500.00 INR",
      amountInr: 64_500,
    },
    {
      id: "s3",
      platform: "Instamart",
      poNumber: "IM-PO-71215",
      sku: "OATS-1KG",
      issueType: "Expected 242000.00 less paid 189200.00 INR",
      amountInr: 52_800,
    },
    {
      id: "s4",
      platform: "BigBasket",
      poNumber: "BB-PO-11902",
      sku: "TEA-250G",
      issueType: "Expected 195000.00 less paid 176800.00 INR",
      amountInr: 18_200,
    },
    {
      id: "s5",
      platform: "Minutes",
      poNumber: "MN-PO-30914",
      sku: "VITC-30ML",
      issueType: "Expected 164000.00 less paid 149230.00 INR",
      amountInr: 14_770,
    },
    {
      id: "s6",
      platform: "Instamart",
      poNumber: "IM-PO-71246",
      sku: "PBAR-60G",
      issueType: "Expected 164450.00 less paid 151150.00 INR",
      amountInr: 13_300,
    },
  ],
} as const;

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Upload your files",
    detail:
      "Drop POs, GRNs, payout sheets, debit notes, and bank statements (CSV, XLSX, or PDF) or forward reports to your workspace @ingest inbox. No marketplace API access required.",
  },
  {
    step: "02",
    title: "Match in integer paise",
    detail:
      "PulseShelf links PO to GRN to payout, credit notes, and bank UTRs across outright and sale-or-return models, flagging every shortfall and rate-card drift.",
  },
  {
    step: "03",
    title: "Review with maker-checker controls",
    detail:
      "Finance or ops inspects flagged variances alongside SKU margin impact, GST/TDS tie-outs, and cited answers from the AI finance copilot.",
  },
  {
    step: "04",
    title: "Raise claims and track to bank credit",
    detail:
      "Bundle invoices, PODs, and QC photos into a SHA-256 proof pack ZIP and email draft, then close the claim only when the bank UTR clears.",
  },
] as const;

export const OPERATE_AND_GROW_ROWS = [
  {
    id: "operate",
    name: "Operate",
    promise: "Prevent short GRNs and expiry rejections before trucks leave your dock.",
    points: [
      "Order management from PO intake to delivery, GRN, and settlement closure",
      "Multi-warehouse zones, bins, immutable stock ledger & mobile barcode scanning",
      "60–75% FEFO shelf-life gatekeeper and dock QC (EAN-13, FSSAI, MRP)",
      "Dark-store & PIN-code availability radar with replenishment forecasting",
    ],
    sampleRows: [
      { label: "Lot B26-114 · PBAR-60G", status: "74% life · FEFO pass", ok: true },
      { label: "PIN 560038 · Zepto", status: "0u reported · Restock 80", ok: false },
      { label: "Dock QC · PO-9108", status: "EAN + FSSAI verified", ok: true },
    ],
  },
  {
    id: "grow",
    name: "Grow",
    promise: "Connect shelf rank, prices, and ads to live stock and margins—where data is available.",
    points: [
      "Keyword watchlist comparing organic vs. sponsored rank and Top-10 shelf share",
      "Competitor price, promo tag, and per-100g/ml unit-parity monitor by city",
      "Unified ad report ingestion across Blinkit, Zepto, Instamart, and BigBasket",
      "Explainable Pause / Cut / Scale action sheets requiring human approval",
    ],
    sampleRows: [
      { label: "“protein bar” · Blinkit", status: "Org #2 → #6 · Defend", ok: false },
      { label: "Instamart Delhi · MKH-90G", status: "5.4× ROAS · 96% stock", ok: true },
      { label: "Zepto Mumbai · PBAR-60G", status: "3/4 stores OOS · Pause", ok: false },
    ],
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: "Do we need official API access from Blinkit, Zepto, or Instamart?",
    a: "No. Every reconciliation, bank UTR, claims, and tax workflow runs on the standard CSV, XLSX, and PDF reports you already download from seller portals—or forward to your workspace @ingest address. Shelf and competitor modules work from brand exports or licensed feeds where data is available.",
  },
  {
    q: "How do you keep our bank statements and COGS safe?",
    a: "Workspaces are strictly tenant-isolated. Connector credentials are encrypted at rest, every sensitive change is written to a SHA-256 hash-chained audit log, and server-side field stripping sets COGS and margin fields to null for ops and agency users across API responses and exports.",
  },
  {
    q: "Can our Chartered Accountant use PulseShelf—or manage multiple client brands?",
    a: "Yes. Invite your CA with the CA role for GSTR-2B/8 and 26AS tie-outs, period locks, and TallyPrime or Zoho exports. CA firms and agencies can also oversee up to 20 independent brand workspaces from one login on the Partner plan.",
  },
  {
    q: "How long does setup take?",
    a: "You can check a single payout CSV in the free scanner in under two minutes without creating an account. Setting up a live workspace with your SKU master, rate cards, and first month of PO, GRN, and payout reports takes an afternoon—no ERP overhaul needed.",
  },
  {
    q: "Which files and bank statement formats are supported?",
    a: "The free public scanner accepts UTF-8 payout CSVs up to 1.5 MB. Inside a workspace, PulseShelf ingests CSV, XLSX, and PDF portal reports alongside bank statement CSVs from HDFC, ICICI, Axis, Kotak, and generic formats, plus GSTR-2B, GSTR-8, and Form 26AS files.",
  },
  {
    q: "Who owns the data, and can we delete it?",
    a: "You own every file and ledger record you upload. Workspace founders can export their data and trigger an atomic DPDP workspace purge that deletes database records and vaulted files cleanly.",
  },
  {
    q: "How is pricing structured?",
    a: "Plans are priced monthly or billed annually in INR (plus 18% GST) based on brand workspaces, active SKU count, and seats—never a percentage cut of your revenue. Subscriptions run on Razorpay with downloadable GST tax invoices.",
  },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Free Leakage Scanner", href: "/scanner" },
      { label: "Features", href: "/product" },
      { label: "Integrations", href: "/integrations" },
      { label: "ROI Calculator", href: "/calculator" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Services", href: "/services" },
      { label: "Research", href: "/research" },
      { label: "Contact", href: "/contact" },
      { label: "Book walkthrough", href: "/demo" },
    ],
  },
  {
    heading: "Trust",
    links: [
      { label: "Security & Controls", href: "/trust" },
      { label: "System Status", href: "/status" },
      { label: "Help", href: "/help" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
] as const;
