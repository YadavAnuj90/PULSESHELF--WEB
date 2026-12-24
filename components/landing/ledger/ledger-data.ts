export function appUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (!base) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export interface SampleLedgerRow {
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

export interface SamplePlatformLedger {
  id: "blinkit" | "zepto" | "instamart";
  label: string;
  period: string;
  totalGapInr: number;
  gapCount: number;
  rows: readonly SampleLedgerRow[];
}

export const HERO_SAMPLE_LEDGERS: readonly SamplePlatformLedger[] = [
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
        reason: "Wrong RTV deduction",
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
        reason: "Missing credit note",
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
        reason: "Excess commission",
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
        reason: "Promo overcharge",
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
        reason: "TCS / GST mismatch",
      },
    ],
  },
];

export const LEAK_TYPES = [
  {
    name: "Short GRN receipts",
    detail:
      "Dark stores and mother hubs record fewer units than your invoice; payouts quietly settle on the lower count.",
  },
  {
    name: "Wrong deductions",
    detail:
      "Commission slabs, handling charges, promo co-ops, and RTV debit notes exceed what your rate card allows.",
  },
  {
    name: "Missing credit notes",
    detail:
      "A KAM accepts your dispute on email, yet no credit note is issued and the adjustment never lands in a payout.",
  },
  {
    name: "Unmatched bank UTRs",
    detail:
      "The portal payout sheet marks an invoice settled, while your HDFC, ICICI, Axis, or Kotak statement shows no matching credit.",
  },
  {
    name: "Delayed settlements",
    detail:
      "Outright and sale-or-return payouts slip past agreed payment terms with no invoice-level ageing view.",
  },
  {
    name: "TDS, TCS and GST gaps",
    detail:
      "GSTR-2B input tax credit, GSTR-8 Section 52 TCS, and Form 26AS Section 194-O TDS fail to tie out at month-end close.",
  },
] as const;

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

export const WHO_IT_IS_FOR = [
  {
    role: "Founders",
    job: "See true cash owed, bank-verified recoveries, and net SKU margin after every deduction and ad rupee.",
    access: "Full workspace control, billing, tax period unlocks, and DPDP data export or purge.",
    cogs: "Visible",
  },
  {
    role: "Finance & CA firms",
    job: "Close GSTR-2B, GSTR-8, and Form 26AS faster, lock tax periods, export balanced TallyPrime XML or Zoho entries, and oversee up to 20 client brands from one login.",
    access: "Full financial, cost, audit, and independent approval controls (cannot purge workspace or unlock closed periods).",
    cogs: "Visible",
  },
  {
    role: "Operations teams",
    job: "Run daily PO fulfilment, FEFO batch allocation, dock QC, dark-store availability checks, and claim evidence uploads.",
    access: "Supply, warehouse, and claims desk only—cost and margin data is stripped server-side.",
    cogs: "Hidden",
  },
  {
    role: "Quick-commerce agencies",
    job: "Monitor shelf visibility, availability, and ad ROAS across client brands without seeing factory costs.",
    access: "Scoped brand views with no access to tax, billing, team settings, or audit logs.",
    cogs: "Hidden by default",
  },
] as const;

export const SECURITY_CONTROLS = [
  "Four workspace roles (founder, CA, ops, agency) verified from the database on every request.",
  "Server-side field stripping hides COGS, landed costs, net margin, and breakeven ACOS from ops and agency users across JSON and exports.",
  "Append-only, SHA-256 hash-chained audit log records claims, role changes, period locks, and exports.",
  "Connector credentials are encrypted at rest; DPDP workspace data export and cascade purge are available to founders.",
  "Platform administration runs on a separate, isolated admin portal with mandatory MFA—never mixed into customer accounts.",
] as const;

export const PLAN_TIERS = [
  {
    id: "growth",
    name: "Growth",
    monthlyInr: 14_999,
    annualInr: 11_999,
    limits: "1 brand workspace · Up to 100 SKUs · 3 seats",
    summary:
      "For emerging D2C brands replacing payout spreadsheets with a permanent reconciliation and claims ledger.",
    includes: [
      "Outright PO & SOR consignment reconciliation in integer paise",
      "1-click SHA-256 proof pack ZIPs & claim email drafts",
      "PIN availability, search rank, competitor price & ad ROAS tracking",
      "Standard TallyPrime & Zoho CSV export + @ingest email inbox",
    ],
    ctaLabel: "Create account",
    ctaHref: "/signup?plan=growth",
    isAppRoute: true,
  },
  {
    id: "scale",
    name: "Scale",
    monthlyInr: 24_999,
    annualInr: 19_999,
    limits: "1 brand workspace · Up to 500 SKUs · 10 seats",
    summary:
      "For scaling brands closing books with bank UTR verification, GST/TDS tie-outs, and true SKU margins.",
    includes: [
      "Everything in Growth, plus HDFC, ICICI, Axis & Kotak bank UTR matcher",
      "Rate-card drift audit, GSTR-2B / GSTR-8 / Form 26AS & period locks",
      "Balanced TallyPrime XML, Zoho Books sync & 5-sheet CA audit workbook",
      "True SKU profitability, FEFO shelf-life gate (60–75%) & dock QC",
    ],
    ctaLabel: "Create account",
    ctaHref: "/signup?plan=scale",
    isAppRoute: true,
    featured: true,
  },
  {
    id: "agency",
    name: "Agency & CA Partner",
    monthlyInr: 39_999,
    annualInr: 31_999,
    limits: "Up to 20 brand workspaces · Up to 2,500 SKUs · Unlimited seats",
    summary:
      "For CA practices, quick-commerce agencies, and house-of-brands managing multiple storefronts from one login.",
    includes: [
      "Everything in Scale across up to 20 isolated brand workspaces",
      "Consolidated Portfolio HQ for claims ageing, UTRs & tax close",
      "Strict server-side COGS masking for agency buyer & ops seats",
      "Maker-checker approvals, CFO board PDFs & priority onboarding",
    ],
    ctaLabel: "Talk to us",
    ctaHref: "/contact?plan=agency",
    isAppRoute: false,
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: "Do we need official API access from Blinkit, Zepto, or Instamart?",
    a: "No. Every reconciliation, bank UTR, claims, and tax workflow runs on the standard CSV, XLSX, and PDF reports you already download from seller portals—or forward to your workspace @ingest address. Shelf and competitor modules work from brand exports or licensed feeds where data is available.",
  },
  {
    q: "How do you keep our bank statements and COGS safe?",
    a: "Workspaces are strictly tenant-isolated. Connector credentials are encrypted at rest, every sensitive change is written to a SHA-256 hash-chained audit log, and server-side field stripping hides COGS and margins from ops and agency users even in raw API responses and exports.",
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
    a: "Plans are priced monthly or annually in INR (plus 18% GST) based on brand workspaces, active SKU count, and seats—not a percentage of your revenue. Subscriptions run on Razorpay with downloadable GST tax invoices.",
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
