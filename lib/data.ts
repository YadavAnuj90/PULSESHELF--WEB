export interface SampleLeakItem {
  id: string;
  platform: "Blinkit" | "Zepto" | "Instamart";
  poNumber: string;
  sku: string;
  model: "OUTRIGHT" | "SOR";
  issueType: string;
  amountInr: number;
  deadlineHours: number;
  parserVersion: string;
}

export const SAMPLE_LEAKS: SampleLeakItem[] = [
  {
    id: "1",
    platform: "Blinkit",
    poNumber: "BL-PO-88412",
    sku: "Protein Crunch Bar 60g (Pack of 6)",
    model: "OUTRIGHT",
    issueType: "Double-Counted RTV Debit Note (DN-4419)",
    amountInr: 148500,
    deadlineHours: 14,
    parserVersion: "blinkit_dn_v1.4",
  },
  {
    id: "2",
    platform: "Zepto",
    poNumber: "ZP-PO-55901",
    sku: "Cold Brew Concentrate 250ml",
    model: "OUTRIGHT",
    issueType: "GRN Short-Receipt vs. Signed POD (84 units)",
    amountInr: 94200,
    deadlineHours: 38,
    parserVersion: "zepto_grn_v2.1",
  },
  {
    id: "3",
    platform: "Blinkit",
    poNumber: "BL-SOR-19204",
    sku: "Matcha Ceremonial Tin 50g",
    model: "SOR",
    issueType: "Unaccounted Closing Stock Shrinkage (31 units)",
    amountInr: 68450,
    deadlineHours: 72,
    parserVersion: "blinkit_sor_v1.2",
  },
  {
    id: "4",
    platform: "Instamart",
    poNumber: "IM-PO-71230",
    sku: "Electrolyte Hydration Fizz (20 Tabs)",
    model: "OUTRIGHT",
    issueType: "Invalid Expiry Gate-Rejection Deduction",
    amountInr: 112600,
    deadlineHours: 22,
    parserVersion: "instamart_dn_v1.1",
  },
  {
    id: "5",
    platform: "Zepto",
    poNumber: "ZP-PO-56118",
    sku: "Baked Millet Chips Sea Salt 90g",
    model: "OUTRIGHT",
    issueType: "Overcharged Platform Margin (+2.4% vs Rate Card)",
    amountInr: 59160,
    deadlineHours: 96,
    parserVersion: "zepto_payout_v1.8",
  },
];

export const TALLY_LEDGER_ROWS = [
  {
    head: "Gross Taxable Sales (12% & 18% GST Slabs)",
    type: "Credit",
    amount: "₹42,80,000",
    note: "Output CGST/SGST/IGST auto-split by state",
  },
  {
    head: "Platform Commission & Dark-Store Fees + 18% ITC",
    type: "Debit",
    amount: "₹8,13,200",
    note: "Ready for GSTR-2B input credit matching",
  },
  {
    head: "Section 52 GST TCS Receivable (0.5%)",
    type: "Debit (Asset)",
    amount: "₹21,400",
    note: "0.25% CGST + 0.25% SGST / 0.5% IGST (GSTR-8)",
  },
  {
    head: "Section 194-O Income Tax TDS Receivable",
    type: "Debit (Asset)",
    amount: "₹4,280",
    note: "Isolated from GST TCS for Form 26AS tie-out",
  },
  {
    head: "Q-Comm Claims Receivable (Suspense)",
    type: "Debit (Suspense)",
    amount: "₹4,82,910",
    note: "Close monthly books without waiting for tickets",
  },
];

export interface CompetitorRow {
  capability: string;
  pillar: "Recon & UTR" | "Supply & QC" | "Margin & Ads" | "Tax & ERP" | "Governance";
  pulseshelf: string;
  legacyOms: string;
  nicheRecon: string;
}

export const COMPETITOR_ROWS: CompetitorRow[] = [
  {
    capability: "Zero ERP / WMS Replacement",
    pillar: "Governance",
    pulseshelf: "2-min CSV/XLSX/PDF, R2 Vault or Email Webhook",
    legacyOms: "4–8 week OMS stack replacement",
    nicheRecon: "Partial (often needs ERP setup)",
  },
  {
    capability: "Blinkit, Zepto, Instamart & Flipkart Minutes",
    pillar: "Recon & UTR",
    pulseshelf: "Native 4-channel adapters (incl. Minutes FSN)",
    legacyOms: "Generic B2B dispatch modules",
    nicheRecon: "Custom fees per portal feed",
  },
  {
    capability: "N-to-M PO/GRN, Credit Note & Bank UTR Match",
    pillar: "Recon & UTR",
    pulseshelf: "Partial GRN + CN netting + UTR bank credit tie-out",
    legacyOms: "No bank UTR remittance check",
    nicheRecon: "Batch scripts without PO-level CN net",
  },
  {
    capability: "1-Click KAM Claims, .EML & D+3/D+7 SLA Nudges",
    pillar: "Recon & UTR",
    pulseshelf: "CLM ticket log, Proof ZIP, .EML draft & WhatsApp",
    legacyOms: "Manual portal ticket tracking",
    nicheRecon: "Managed service / manual follow-ups",
  },
  {
    capability: "Dock QC (EAN-13, FSSAI, MRP) & ASN PDF",
    pillar: "Supply & QC",
    pulseshelf: "Pre-dispatch barcode/FSSAI audit + A4 ASN PDF",
    legacyOms: "Basic dispatch labels only",
    nicheRecon: "No pre-dispatch warehouse QC",
  },
  {
    capability: "Shelf-Life Gatekeeper & DRR Pick-Lists",
    pillar: "Supply & QC",
    pulseshelf: "FEFO 60–75% shelf-life guard + cluster pick-list CSV",
    legacyOms: "Warehouse inventory only, no portal SLA gate",
    nicheRecon: "No replenishment or expiry guard",
  },
  {
    capability: "Breakeven ACOS & Ad-Waste Circuit Breaker",
    pillar: "Margin & Ads",
    pulseshelf: "SKU breakeven guard + halts OOS dark-store ads",
    legacyOms: "Zero ad-margin or OOS bleed telemetry",
    nicheRecon: "Zero performance marketing guardrails",
  },
  {
    capability: "Rate-Card Drift Auditor & What-If Margin Sim",
    pillar: "Margin & Ads",
    pulseshelf: "Auto-flags commission hikes + live margin sandbox",
    legacyOms: "Static master commission fields",
    nicheRecon: "Manual spreadsheet checks",
  },
  {
    capability: "Statutory GSTR-2B / GSTR-8 / Form 26AS Matcher",
    pillar: "Tax & ERP",
    pulseshelf: "3-way CA cash-unlock tie-out + Working Paper CSV",
    legacyOms: "Generic GST sales dump only",
    nicheRecon: "Manual CA VLOOKUP reconciliation",
  },
  {
    capability: "Zoho Books OAuth Push & TallyPrime XML Vouchers",
    pillar: "Tax & ERP",
    pulseshelf: "Direct REST push + 0-paisa Dr/Cr balanced XML",
    legacyOms: "Flat CSV exports without Suspense",
    nicheRecon: "Raw mismatch Excel sheets",
  },
  {
    capability: "1-to-20 Multi-Brand Agency HQ (COGS Hidden)",
    pillar: "Governance",
    pulseshelf: "Consolidated Portfolio HQ + RBAC COGS privacy",
    legacyOms: "Single-tenant per paid license",
    nicheRecon: "Not built for agencies or CA firms",
  },
  {
    capability: "Transparent INR Pricing (+ 18% GST ITC)",
    pillar: "Governance",
    pulseshelf: "₹14,999 – ₹39,999 / mo · Self-serve 14-day pilot",
    legacyOms: "Opaque custom enterprise contracts",
    nicheRecon: "$149–$749/mo or custom % cut",
  },
];

export const PRICING_TIERS = [
  {
    name: "Growth Brand",
    badge: "₹30L – ₹1.5 Cr/mo Q-Comm",
    monthly: 14999,
    annual: 11999,
    desc: "For fast-growing D2C brands recovering Blinkit, Zepto & Minutes leakage without hiring extra finance ops.",
    features: [
      "Up to 2 Q-Comm channels + Flipkart Minutes Adapter",
      "Dual-Track Outright, SOR & Bank UTR 3-Way Match",
      "Immutable R2 Raw File Vault + @ingest Webhook",
      "1-Click KAM Claim Packs (.EML + Proof ZIP) & SLA Nudges",
      "TallyPrime XML + Sec 52 TCS / 194-O TDS Vouchers",
    ],
    cta: "Start 14-Day Free Pilot",
    highlighted: false,
  },
  {
    name: "Scale Command",
    badge: "Most Popular · ₹1.5 Cr – ₹10 Cr/mo",
    monthly: 24999,
    annual: 19999,
    desc: "Full margin intelligence, statutory tax tie-out, Dock QC, DRR pick-lists, and Zoho Books OAuth sync.",
    features: [
      "All 4 channels (Blinkit, Zepto, Instamart, Minutes)",
      "True SKU P&L, Breakeven ACOS & Ad-Waste Circuit Breaker",
      "Dock QC (EAN/FSSAI/MRP), Shelf-Life Guard & DRR Pick-Lists",
      "GSTR-2B / GSTR-8 / Form 26AS CA Statutory Matcher",
      "Direct Zoho Books Push + Monday 9 AM WhatsApp Brief",
    ],
    cta: "Claim ₹50k Leakage Guarantee",
    highlighted: true,
  },
  {
    name: "Agency & CA Partner",
    badge: "Up to 20 Brand Workspaces",
    monthly: 39999,
    annual: 31999,
    desc: "Built for Q-Comm growth agencies & D2C CA firms managing multiple storefronts from one login.",
    features: [
      "Consolidated Portfolio HQ Cockpit (1-to-20 brands)",
      "Strict 4-Role RBAC hiding COGS & Margin from Media Buyers",
      "White-label Client Executive Audit PDF & Teardown Packs",
      "Rate-Card Drift Auditor + Cross-Brand Tally/Zoho Batch Push",
      "Dedicated Onboarding Checklist & Webhook Priority SLA",
    ],
    cta: "Apply for Partner Seat",
    highlighted: false,
  },
];
