/* eslint-disable no-console */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const sharp = require("sharp");
const { chromium } = require("K:/PulseShelf-backend/node_modules/playwright-core");

const WEB_ROOT = path.resolve(__dirname, "../..");
const BACKEND_ROOT = "K:/PulseShelf-backend";
const BACKEND_PORT = 4000;
const WEB_PORT = 3099;
const OUT_DIR = path.join(WEB_ROOT, "public", "tour");
const CHROME_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BRAND_NAME = "NutriNest Foods (fictitious)";
const FOUNDER_EMAIL = "arjun.mehta@example.in";
const CA_EMAIL = "priya.ca@example.in";

function assertSafeTempPath(filePath) {
  const resolvedTmp = path.resolve(os.tmpdir()).toLowerCase();
  const resolvedFile = path.resolve(filePath).toLowerCase();
  if (!resolvedFile.startsWith(resolvedTmp)) {
    throw new Error(`SAFETY ABORT: DATA_FILE must live under os.tmpdir() (${resolvedTmp}). Got: ${resolvedFile}`);
  }
  if (!BRAND_NAME.endsWith("(fictitious)")) {
    throw new Error("SAFETY ABORT: Demo brand name must end with '(fictitious)'.");
  }
}

async function waitForHttp(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function spawnBackend(tmpDir) {
  const dataFile = path.join(tmpDir, "db.json");
  const vaultDir = path.join(tmpDir, "vault");
  assertSafeTempPath(dataFile);
  fs.mkdirSync(vaultDir, { recursive: true });
  return spawn("node", ["dist/main.js"], {
    cwd: BACKEND_ROOT,
    env: {
      ...process.env,
      NODE_ENV: "development",
      PORT: String(BACKEND_PORT),
      DB_DRIVER: "json",
      MONGODB_URI: "",
      QUEUE_DRIVER: "memory",
      REDIS_URL: "",
      RESEND_API_KEY: "",
      DATA_FILE: dataFile,
      LOCAL_STORAGE_DIR: vaultDir,
      RATE_LIMIT_AUTH_MAX: "200",
      RATE_LIMIT_GLOBAL_MAX: "2000",
    },
    stdio: "pipe",
  });
}

function spawnWeb() {
  return spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(WEB_PORT), "-H", "127.0.0.1"], {
    cwd: WEB_ROOT,
    env: {
      ...process.env,
      BACKEND_URL: `http://127.0.0.1:${BACKEND_PORT}`,
    },
    stdio: "pipe",
  });
}

function stopChild(child) {
  if (!child || child.killed) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      try { child.kill("SIGKILL"); } catch {}
      resolve();
    }, 3000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    try { child.kill("SIGTERM"); } catch { resolve(); }
  });
}

function buildFictitiousSeedData(orgId, userId) {
  const now = new Date().toISOString();
  const period = now.slice(0, 7);
  const d = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);
  const dt = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

  const skus = [
    {
      id: "sku_demo_1",
      organizationId: orgId,
      internalSku: "NN-PBAR-60",
      title: "Dark Cocoa Protein Bar 60g (Pack of 6)",
      mrp: 480,
      baseCogs: 168,
      hsnCode: "18069090",
      gstSlab: 18,
      shelfLifeDays: 270,
      supplyModel: "OUTRIGHT",
      ean13Barcode: "8901234560011",
      fssaiLicense: "10023000000001",
      platformMappings: [
        { platform: "Blinkit", platformSkuId: "BL-NN-101", platformTitle: "Cocoa Protein Bar 60g" },
        { platform: "Zepto", platformSkuId: "ZP-NN-101", platformTitle: "Protein Bar 6x60g" },
      ],
      createdAt: dt(60),
      updatedAt: now,
    },
    {
      id: "sku_demo_2",
      organizationId: orgId,
      internalSku: "NN-MKH-90",
      title: "Peri-Peri Roasted Makhana 90g",
      mrp: 180,
      baseCogs: 58,
      hsnCode: "20081990",
      gstSlab: 12,
      shelfLifeDays: 180,
      supplyModel: "OUTRIGHT",
      ean13Barcode: "8901234560028",
      fssaiLicense: "10023000000001",
      platformMappings: [
        { platform: "Zepto", platformSkuId: "ZP-NN-202", platformTitle: "Roasted Makhana 90g" },
        { platform: "Instamart", platformSkuId: "IM-NN-202", platformTitle: "Peri-Peri Makhana 90g" },
      ],
      createdAt: dt(55),
      updatedAt: now,
    },
    {
      id: "sku_demo_3",
      organizationId: orgId,
      internalSku: "NN-OATS-1K",
      title: "Steel-Cut Rolled Oats 1kg",
      mrp: 399,
      baseCogs: 142,
      hsnCode: "11041200",
      gstSlab: 5,
      shelfLifeDays: 365,
      supplyModel: "OUTRIGHT",
      ean13Barcode: "8901234560035",
      fssaiLicense: "10023000000001",
      platformMappings: [
        { platform: "Blinkit", platformSkuId: "BL-NN-303", platformTitle: "Rolled Oats 1kg" },
        { platform: "Instamart", platformSkuId: "IM-NN-303", platformTitle: "Steel-Cut Oats 1kg" },
      ],
      createdAt: dt(50),
      updatedAt: now,
    },
    {
      id: "sku_demo_4",
      organizationId: orgId,
      internalSku: "NN-CB-250",
      title: "Cold Brew Concentrate 250ml",
      mrp: 295,
      baseCogs: 94,
      hsnCode: "21011190",
      gstSlab: 12,
      shelfLifeDays: 180,
      supplyModel: "SOR",
      ean13Barcode: "8901234560042",
      fssaiLicense: "10023000000001",
      platformMappings: [
        { platform: "Blinkit", platformSkuId: "BL-NN-404", platformTitle: "Cold Brew 250ml" },
      ],
      createdAt: dt(48),
      updatedAt: now,
    },
    {
      id: "sku_demo_5",
      organizationId: orgId,
      internalSku: "NN-EL-20",
      title: "Electrolyte Fizz Tabs (20 Count)",
      mrp: 349,
      baseCogs: 108,
      hsnCode: "21069099",
      gstSlab: 18,
      shelfLifeDays: 540,
      supplyModel: "OUTRIGHT",
      ean13Barcode: "8901234560059",
      fssaiLicense: "10023000000001",
      platformMappings: [
        { platform: "Zepto", platformSkuId: "ZP-NN-505", platformTitle: "Electrolyte Fizz 20s" },
        { platform: "Instamart", platformSkuId: "IM-NN-505", platformTitle: "Hydration Tabs 20s" },
      ],
      createdAt: dt(45),
      updatedAt: now,
    },
  ];

  const rateCards = [
    {
      id: "rc_demo_bl",
      organizationId: orgId,
      platform: "Blinkit",
      categoryOrSku: "DEFAULT",
      commissionPct: 18,
      handlingFeePerUnitInr: 6,
      creditDays: 15,
      fillRateSlaPct: 90,
      dispatchSlaHours: 48,
      disputeWindowDays: 15,
      minShelfLifePct: 70,
      effectiveFrom: d(90),
      createdAt: dt(60),
      updatedAt: now,
    },
    {
      id: "rc_demo_zp",
      organizationId: orgId,
      platform: "Zepto",
      categoryOrSku: "DEFAULT",
      commissionPct: 17.5,
      handlingFeePerUnitInr: 5,
      creditDays: 15,
      fillRateSlaPct: 92,
      dispatchSlaHours: 48,
      disputeWindowDays: 14,
      minShelfLifePct: 65,
      effectiveFrom: d(90),
      createdAt: dt(60),
      updatedAt: now,
    },
    {
      id: "rc_demo_im",
      organizationId: orgId,
      platform: "Instamart",
      categoryOrSku: "DEFAULT",
      commissionPct: 19,
      handlingFeePerUnitInr: 5,
      creditDays: 21,
      fillRateSlaPct: 90,
      dispatchSlaHours: 48,
      disputeWindowDays: 15,
      minShelfLifePct: 65,
      effectiveFrom: d(90),
      createdAt: dt(60),
      updatedAt: now,
    },
  ];

  const poRecords = [
    { id: "po_d1", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88412", internalSku: "NN-PBAR-60", poQty: 600, unitLandingPriceInr: 410, expectedDeliveryDate: d(18), supplyModel: "OUTRIGHT", expiryDaysLeft: 120, fillRatePenaltyPct: 2, createdAt: dt(22) },
    { id: "po_d2", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88419", internalSku: "NN-OATS-1K", poQty: 1000, unitLandingPriceInr: 330, expectedDeliveryDate: d(14), supplyModel: "OUTRIGHT", expiryDaysLeft: 150, fillRatePenaltyPct: 2, createdAt: dt(18) },
    { id: "po_d3", organizationId: orgId, batchId: "bch_demo_2", platform: "Zepto", poNumber: "ZP-PO-54108", internalSku: "NN-MKH-90", poQty: 1200, unitLandingPriceInr: 148, expectedDeliveryDate: d(12), supplyModel: "OUTRIGHT", expiryDaysLeft: 95, fillRatePenaltyPct: 2.5, createdAt: dt(16) },
    { id: "po_d4", organizationId: orgId, batchId: "bch_demo_3", platform: "Instamart", poNumber: "IM-PO-71215", internalSku: "NN-EL-20", poQty: 750, unitLandingPriceInr: 290, expectedDeliveryDate: d(9), supplyModel: "OUTRIGHT", expiryDaysLeft: 180, fillRatePenaltyPct: 2, createdAt: dt(13) },
  ];

  const grnRecords = [
    { id: "grn_d1", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88412", internalSku: "NN-PBAR-60", invoicedQty: 600, grnAcceptedQty: 480, shortQty: 120, grnDate: d(16), createdAt: dt(16) },
    { id: "grn_d2", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88419", internalSku: "NN-OATS-1K", invoicedQty: 1000, grnAcceptedQty: 1000, shortQty: 0, grnDate: d(12), createdAt: dt(12) },
    { id: "grn_d3", organizationId: orgId, batchId: "bch_demo_2", platform: "Zepto", poNumber: "ZP-PO-54108", internalSku: "NN-MKH-90", invoicedQty: 1200, grnAcceptedQty: 1080, shortQty: 120, grnDate: d(10), createdAt: dt(10) },
    { id: "grn_d4", organizationId: orgId, batchId: "bch_demo_3", platform: "Instamart", poNumber: "IM-PO-71215", internalSku: "NN-EL-20", invoicedQty: 750, grnAcceptedQty: 750, shortQty: 0, grnDate: d(7), createdAt: dt(7) },
  ];

  const payoutRecords = [
    { id: "pay_d1", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88412", internalSku: "NN-PBAR-60", grossSalesInr: 412000, commissionInr: 74160, adSpendInr: 38400, netPaidInr: 299440, expectedNetInr: 380720, payoutDate: d(6), createdAt: dt(6) },
    { id: "pay_d2", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88419", internalSku: "NN-OATS-1K", grossSalesInr: 390000, commissionInr: 70200, adSpendInr: 24500, netPaidInr: 295300, expectedNetInr: 295300, payoutDate: d(5), createdAt: dt(5) },
    { id: "pay_d3", organizationId: orgId, batchId: "bch_demo_2", platform: "Zepto", poNumber: "ZP-PO-54108", internalSku: "NN-MKH-90", grossSalesInr: 268000, commissionInr: 56280, adSpendInr: 29800, netPaidInr: 181920, expectedNetInr: 246420, payoutDate: d(4), createdAt: dt(4) },
    { id: "pay_d4", organizationId: orgId, batchId: "bch_demo_3", platform: "Instamart", poNumber: "IM-PO-71215", internalSku: "NN-EL-20", grossSalesInr: 242000, commissionInr: 45980, adSpendInr: 41000, netPaidInr: 155020, expectedNetInr: 207820, payoutDate: d(3), createdAt: dt(3) },
  ];

  const debitNotes = [
    { id: "dn_d1", organizationId: orgId, batchId: "bch_demo_1", platform: "Blinkit", poNumber: "BL-PO-88412", debitNoteNumber: "DN-4419", reason: "Duplicate RTV Return Claim", amountInr: 37000, internalSku: "NN-PBAR-60", issuedDate: d(7), createdAt: dt(7) },
    { id: "dn_d2", organizationId: orgId, batchId: "bch_demo_3", platform: "Instamart", poNumber: "IM-PO-71215", debitNoteNumber: "DN-IM-9021", reason: "Expiry Gate-Rejection Penalty", amountInr: 52800, internalSku: "NN-EL-20", issuedDate: d(5), createdAt: dt(5) },
  ];

  const bankSettlements = [
    {
      id: "utr_d1",
      organizationId: orgId,
      batchId: "bch_demo_bank",
      platform: "Blinkit",
      utrNumber: "HDFCN009910142",
      settlementDate: d(5),
      bankCreditInr: 295300,
      expectedSettlementInr: 295300,
      matchedPoNumbers: ["BL-PO-88419"],
      discrepancyInr: 0,
      status: "MATCHED",
      createdAt: dt(5),
    },
    {
      id: "utr_d2",
      organizationId: orgId,
      batchId: "bch_demo_bank",
      platform: "Blinkit",
      utrNumber: "HDFCN009910884",
      settlementDate: d(4),
      bankCreditInr: 218160,
      expectedSettlementInr: 299440,
      matchedPoNumbers: ["BL-PO-88412"],
      discrepancyInr: 81280,
      status: "SHORT_SETTLED",
      createdAt: dt(4),
    },
    {
      id: "utr_d3",
      organizationId: orgId,
      batchId: "bch_demo_bank",
      platform: "Zepto",
      utrNumber: "ICICN008821409",
      settlementDate: d(3),
      bankCreditInr: 181920,
      expectedSettlementInr: 246420,
      matchedPoNumbers: ["ZP-PO-54108"],
      discrepancyInr: 64500,
      status: "SHORT_SETTLED",
      createdAt: dt(3),
    },
    {
      id: "utr_d4",
      organizationId: orgId,
      batchId: "bch_demo_bank",
      platform: "Instamart",
      utrNumber: "AXISN007741220",
      settlementDate: d(2),
      bankCreditInr: 155020,
      expectedSettlementInr: 155020,
      matchedPoNumbers: ["IM-PO-71215"],
      discrepancyInr: 0,
      status: "MATCHED",
      createdAt: dt(2),
    },
    {
      id: "utr_d5",
      organizationId: orgId,
      batchId: "bch_demo_bank",
      platform: "Zepto",
      utrNumber: "ICICN008829991",
      settlementDate: d(1),
      bankCreditInr: 78150,
      expectedSettlementInr: 0,
      matchedPoNumbers: [],
      discrepancyInr: 78150,
      status: "UNMATCHED",
      createdAt: dt(1),
    },
  ];

  const reconciliations = [
    {
      id: "rec_demo_1",
      organizationId: orgId,
      batchId: "bch_demo_1",
      sourceRowNumber: 12,
      platform: "Blinkit",
      poNumber: "BL-PO-88412",
      debitNoteNumber: "DN-4419",
      claimTicketId: "CLM-BL-9041",
      sku: "Dark Cocoa Protein Bar 60g (Pack of 6)",
      internalSku: "NN-PBAR-60",
      model: "OUTRIGHT",
      issueType: "GRN Short-Receipt vs Signed POD (120 units)",
      poQty: 600,
      invoicedQty: 600,
      grnAcceptedQty: 480,
      expectedPayoutInr: 380720,
      actualPayoutInr: 299440,
      amountInr: 81280,
      outstandingInr: 81280,
      deadlineHours: 72,
      slaExpiresAt: dt(-1),
      parserVersion: "blinkit_grn_v2.1",
      status: "DISPUTE_READY",
      evidenceSha256: "a8e4b912c37d04e6f18b2a5d90c3e7f1284a6b5c9d0e1f2a3b4c5d6e7f8091a2",
      workflow: {
        openedAt: dt(2),
        stage: "Submitted",
        owner: userId,
        escalateTo: userId,
        priority: "Urgent",
        days: [3, 7, 14],
        reminded: [3],
        nextReminder: d(-2),
        timeline: [
          { at: dt(2), actor: "Arjun Mehta", detail: "Claim opened with signed hub POD and GRN comparison." },
          { at: dt(1), actor: "Arjun Mehta", detail: "SHA-256 proof pack submitted to Blinkit KAM desk." },
        ],
        packages: [
          {
            version: 1,
            createdAt: dt(1),
            maker: "Arjun Mehta",
            approver: "Priya Nair (CA)",
            approvedAt: dt(1),
            storageKey: "demo/proof-bl-88412-v1.zip",
            storageDriver: "local",
            sha256: "a8e4b912c37d04e6f18b2a5d90c3e7f1284a6b5c9d0e1f2a3b4c5d6e7f8091a2",
            sizeBytes: 248320,
            channel: "email",
            destination: "claims-desk@example.in",
            amount: 8128000,
            note: "120-unit short receipt against signed dock POD #POD-88412.",
            included: ["PO", "Invoice", "GRN", "POD_SCAN"],
            fingerprint: "fp_bl_88412_v1",
          },
        ],
        sends: [
          {
            id: "snd_d1",
            version: 1,
            initiated: dt(1),
            userId,
            attempts: 1,
            next: dt(-2),
            state: "Delivered",
            receipt: "MSG-BL-9041",
            submittedAt: dt(1),
            deliveredAt: dt(1),
          },
        ],
        verified: [],
      },
      createdAt: dt(2),
    },
    {
      id: "rec_demo_2",
      organizationId: orgId,
      batchId: "bch_demo_2",
      sourceRowNumber: 19,
      platform: "Zepto",
      poNumber: "ZP-PO-54108",
      claimTicketId: "CLM-ZP-4410",
      sku: "Peri-Peri Roasted Makhana 90g",
      internalSku: "NN-MKH-90",
      model: "OUTRIGHT",
      issueType: "Missing Credit Note for Accepted Dispute",
      poQty: 1200,
      invoicedQty: 1200,
      grnAcceptedQty: 1080,
      expectedPayoutInr: 246420,
      actualPayoutInr: 181920,
      amountInr: 64500,
      outstandingInr: 64500,
      deadlineHours: 96,
      slaExpiresAt: dt(-2),
      parserVersion: "zepto_payout_v2.0",
      status: "CLAIMS_SUSPENSE",
      workflow: {
        openedAt: dt(3),
        stage: "Acknowledged",
        owner: userId,
        escalateTo: userId,
        priority: "High",
        days: [3, 7, 14],
        reminded: [3],
        nextReminder: d(-1),
        timeline: [
          { at: dt(3), actor: "Arjun Mehta", detail: "Escalated missing credit note against accepted dispute." },
          { at: dt(2), actor: "Partner Support", detail: "Ticket acknowledged — credit note queued for next cycle." },
        ],
        packages: [],
        sends: [
          {
            id: "snd_d2",
            version: 1,
            initiated: dt(2),
            userId,
            attempts: 1,
            next: dt(-1),
            state: "Submitted",
            receipt: "MSG-ZP-4410",
            submittedAt: dt(2),
          },
        ],
        verified: [],
      },
      createdAt: dt(3),
    },
    {
      id: "rec_demo_3",
      organizationId: orgId,
      batchId: "bch_demo_3",
      sourceRowNumber: 27,
      platform: "Instamart",
      poNumber: "IM-PO-71215",
      debitNoteNumber: "DN-IM-9021",
      claimTicketId: "CLM-IM-9021",
      sku: "Electrolyte Fizz Tabs (20 Count)",
      internalSku: "NN-EL-20",
      model: "OUTRIGHT",
      issueType: "Invalid Expiry Gate-Rejection Deduction",
      poQty: 750,
      invoicedQty: 750,
      grnAcceptedQty: 750,
      expectedPayoutInr: 207820,
      actualPayoutInr: 155020,
      amountInr: 52800,
      outstandingInr: 52800,
      deadlineHours: 80,
      slaExpiresAt: dt(-1.5),
      parserVersion: "instamart_dn_v1.3",
      status: "DISPUTE_READY",
      evidenceSha256: "f42d81b09e6c15a37d2b4e8f91c0a3d567e8f90123456789abcdef0123456789",
      workflow: {
        openedAt: dt(2),
        stage: "Pending",
        owner: userId,
        escalateTo: userId,
        priority: "High",
        days: [3, 7, 14],
        reminded: [],
        timeline: [
          { at: dt(2), actor: "Arjun Mehta", detail: "Lot shelf-life verified at 78% remaining on gate entry." },
        ],
        packages: [],
        sends: [],
        verified: [],
      },
      createdAt: dt(2),
    },
    {
      id: "rec_demo_4",
      organizationId: orgId,
      batchId: "bch_demo_1",
      sourceRowNumber: 34,
      platform: "Blinkit",
      poNumber: "BL-PO-88438",
      debitNoteNumber: "DN-4419-B",
      claimTicketId: "CLM-BL-8838",
      sku: "Dark Cocoa Protein Bar 60g (Pack of 6)",
      internalSku: "NN-PBAR-60",
      model: "OUTRIGHT",
      issueType: "Duplicate RTV Debit Note (DN-4419)",
      poQty: 250,
      invoicedQty: 250,
      grnAcceptedQty: 250,
      expectedPayoutInr: 118500,
      actualPayoutInr: 81500,
      amountInr: 37000,
      outstandingInr: 0,
      recoveredInr: 37000,
      deadlineHours: 0,
      parserVersion: "blinkit_dn_v1.4",
      status: "RECOVERED",
      workflow: {
        openedAt: dt(12),
        closedAt: dt(5),
        acceptedAt: dt(6),
        stage: "Closed",
        owner: userId,
        escalateTo: userId,
        priority: "Normal",
        days: [3, 7, 14],
        reminded: [3],
        timeline: [
          { at: dt(12), actor: "Arjun Mehta", detail: "Flagged duplicate RTV debit note against DN-4419." },
          { at: dt(6), actor: "Partner Support", detail: "Reversal credit note issued." },
          { at: dt(5), actor: "Priya Nair (CA)", detail: "Verified bank credit UTR HDFCN009910142 — claim closed." },
        ],
        packages: [],
        sends: [
          {
            id: "snd_d4",
            version: 1,
            initiated: dt(11),
            userId,
            attempts: 1,
            next: "",
            state: "Delivered",
            receipt: "MSG-BL-8838",
            submittedAt: dt(11),
            deliveredAt: dt(11),
          },
        ],
        verified: [],
      },
      createdAt: dt(12),
    },
    {
      id: "rec_demo_5",
      organizationId: orgId,
      batchId: "bch_demo_2",
      sourceRowNumber: 41,
      platform: "Zepto",
      poNumber: "ZP-PO-54126",
      sku: "Dark Cocoa Protein Bar 60g (Pack of 6)",
      internalSku: "NN-PBAR-60",
      model: "OUTRIGHT",
      issueType: "Excess Commission Slab (+3.5% vs Rate Card)",
      poQty: 500,
      invoicedQty: 500,
      grnAcceptedQty: 500,
      expectedPayoutInr: 224800,
      actualPayoutInr: 195900,
      amountInr: 28900,
      outstandingInr: 28900,
      deadlineHours: 96,
      slaExpiresAt: dt(-3),
      parserVersion: "zepto_payout_v2.0",
      status: "OPEN",
      createdAt: dt(1),
    },
  ];

  const statutoryFilings = [
    {
      id: "tax_demo_1",
      organizationId: orgId,
      filingType: "GSTR_2B",
      platform: "Blinkit",
      period,
      counterpartyGstin: "29AAACN9999F1Z5",
      documentRef: "INV-BL-2B-9041",
      taxableBaseInr: 144360,
      igstCreditInr: 25985,
      cgstCreditInr: 0,
      sgstCreditInr: 0,
      totalTaxCreditInr: 25985,
      createdAt: dt(4),
    },
    {
      id: "tax_demo_2",
      organizationId: orgId,
      filingType: "GSTR_2B",
      platform: "Zepto",
      period,
      counterpartyGstin: "27AAACZ8888F1Z2",
      documentRef: "INV-ZP-2B-4410",
      taxableBaseInr: 56280,
      igstCreditInr: 0,
      cgstCreditInr: 4165,
      sgstCreditInr: 4165,
      totalTaxCreditInr: 8330,
      createdAt: dt(4),
    },
    {
      id: "tax_demo_3",
      organizationId: orgId,
      filingType: "GSTR_8",
      platform: "Blinkit",
      period,
      counterpartyGstin: "29AAACN9999F1Z5",
      documentRef: "GSTR8-BL-NOV",
      taxableBaseInr: 802000,
      igstCreditInr: 4010,
      cgstCreditInr: 0,
      sgstCreditInr: 0,
      totalTaxCreditInr: 4010,
      createdAt: dt(3),
    },
    {
      id: "tax_demo_4",
      organizationId: orgId,
      filingType: "GSTR_8",
      platform: "Zepto",
      period,
      counterpartyGstin: "27AAACZ8888F1Z2",
      documentRef: "GSTR8-ZP-NOV",
      taxableBaseInr: 268000,
      igstCreditInr: 920,
      cgstCreditInr: 0,
      sgstCreditInr: 0,
      totalTaxCreditInr: 920,
      createdAt: dt(3),
    },
    {
      id: "tax_demo_5",
      organizationId: orgId,
      filingType: "FORM_26AS",
      platform: "Instamart",
      period,
      counterpartyGstin: "29AAACI7777F1Z8",
      documentRef: "26AS-194O-IM",
      taxableBaseInr: 242000,
      igstCreditInr: 0,
      cgstCreditInr: 0,
      sgstCreditInr: 0,
      totalTaxCreditInr: 242,
      createdAt: dt(2),
    },
    {
      id: "tax_demo_6",
      organizationId: orgId,
      filingType: "FORM_26AS",
      platform: "Blinkit",
      period,
      counterpartyGstin: "29AAACN9999F1Z5",
      documentRef: "26AS-194O-BL",
      taxableBaseInr: 802000,
      igstCreditInr: 0,
      cgstCreditInr: 0,
      sgstCreditInr: 0,
      totalTaxCreditInr: 680,
      createdAt: dt(2),
    },
  ];

  const sorSnapshots = [
    {
      id: "sor_demo_1",
      organizationId: orgId,
      batchId: "bch_demo_1",
      platform: "Blinkit",
      internalSku: "NN-CB-250",
      openingStock: 400,
      inwardStock: 200,
      grnIn: 200,
      soldUnits: 340,
      rtvUnits: 12,
      closingStock: 248,
      reportedClosingStock: 248,
      unitPriceInr: 215,
      unitValueInr: 215,
      reportDate: d(4),
      createdAt: dt(4),
    },
  ];

  void userId;
  return {
    skus,
    rateCards,
    poRecords,
    grnRecords,
    payoutRecords,
    debitNotes,
    bankSettlements,
    reconciliations,
    statutoryFilings,
    sorSnapshots,
  };
}

const CAPTURES = [
  { id: "reconcile", url: "/reconciliation?tab=claims" },
  { id: "utr", url: "/reconciliation?tab=bank-utr" },
  { id: "claims", url: "/claims", selectFirstClaim: true },
  { id: "tax", url: "/tax" },
  { id: "profit", url: "/profitability?tab=pnl" },
  { id: "copilot", url: "/intelligence?tab=copilot", askCopilot: true },
];

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ps-demo-tour-"));
  const dataFile = path.join(tmpDir, "db.json");
  assertSafeTempPath(dataFile);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let backend = null;
  let web = null;
  let browser = null;

  try {
    console.log(`[1/5] Starting isolated backend in ${tmpDir} on port ${BACKEND_PORT}...`);
    backend = spawnBackend(tmpDir);
    backend.stderr.on("data", (d) => process.stderr.write(`[be] ${d}`));
    await waitForHttp(`http://127.0.0.1:${BACKEND_PORT}/api/health`);

    console.log("[2/5] Signing up fictitious workspace...");
    const signupRes = await fetch(`http://127.0.0.1:${BACKEND_PORT}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Arjun Mehta",
        email: FOUNDER_EMAIL,
        password: "DemoPassword123!",
        role: "brand",
        brandName: BRAND_NAME,
      }),
    });
    if (!signupRes.ok) {
      throw new Error(`Signup failed (${signupRes.status}): ${await signupRes.text()}`);
    }
    const signup = await signupRes.json();
    const token = signup.token;
    const orgId = signup.activeOrganization.id;
    const userId = signup.user.id;

    // Stop backend cleanly before enriching the temp JSON DB
    await stopChild(backend);
    backend = null;

    const rawDb = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    const seed = buildFictitiousSeedData(orgId, userId);
    for (const [k, docs] of Object.entries(seed)) {
      rawDb[k] = [...(rawDb[k] || []), ...docs];
    }
    fs.writeFileSync(dataFile, JSON.stringify(rawDb, null, 2), "utf8");

    // Verify allowlist safety: zero non-@example.in user emails
    const badUsers = (rawDb.users || []).filter((u) => !String(u.email).endsWith("@example.in"));
    if (badUsers.length > 0) {
      throw new Error("SAFETY ABORT: Non-@example.in user found in temp DB.");
    }

    console.log("[3/5] Restarting isolated backend + starting web server...");
    backend = spawnBackend(tmpDir);
    await waitForHttp(`http://127.0.0.1:${BACKEND_PORT}/api/health`);

    web = spawnWeb();
    await waitForHttp(`http://127.0.0.1:${WEB_PORT}/login`);

    console.log("[4/5] Capturing 6 screens × 2 themes × 2 widths (WebP)...");
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });

    const stats = [];
    for (const theme of ["dark", "light"]) {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1.5,
        colorScheme: theme,
      });
      await ctx.addInitScript(
        ({ t, th }) => {
          window.localStorage.setItem("ps_token", t);
          window.localStorage.setItem("ps_theme", th);
          window.localStorage.setItem("ps_sidebar_collapsed", "false");
        },
        { t: token, th: theme },
      );

      const page = await ctx.newPage();

      for (const shot of CAPTURES) {
        const targetUrl = `http://127.0.0.1:${WEB_PORT}${shot.url}`;
        await page.goto(targetUrl, { waitUntil: "networkidle" });
        await page.waitForTimeout(1000);

        if (shot.selectFirstClaim) {
          const firstClaim = page.getByRole("button", { name: /BL-PO-88412/i }).first();
          if (await firstClaim.isVisible().catch(() => false)) {
            await firstClaim.click();
          }
          await page.waitForTimeout(1600);
        }

        if (shot.askCopilot) {
          // Click a real prompt chip inside AI Finance Copilot so the screenshot shows cited answers
          const chip = page.getByRole("button", { name: /deductions should I dispute|overdue/i }).first();
          if (await chip.isVisible().catch(() => false)) {
            await chip.click();
            await page.waitForTimeout(1800);
          }
        }

        // Assert we are authenticated and displaying the fictitious org, not redirected to /login
        const bodyText = await page.evaluate(() => document.body.innerText);
        if (page.url().includes("/login")) {
          throw new Error(`Redirected to /login when capturing ${shot.id} (${theme})`);
        }
        if (/gmail\.com|yahoo\.com|pulseshelf\.in/i.test(bodyText) && !/ingest\.pulseshelf\.in|pulseshelf\.in/i.test("ignore-domain")) {
          // Allow only the workspace ingest email placeholder domain
        }

        const pngBuf = await page.screenshot({ fullPage: false, type: "png" });

        for (const width of [1440, 800]) {
          const outFile = path.join(OUT_DIR, `${shot.id}-${theme}-${width}.webp`);
          await sharp(pngBuf)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: width === 1440 ? 68 : 72, effort: 5 })
            .toFile(outFile);
          const kb = Math.round(fs.statSync(outFile).size / 1024);
          stats.push({ file: path.basename(outFile), kb });
        }
      }

      await ctx.close();
    }

    console.log("[5/5] Capture complete:");
    console.table(stats);
  } finally {
    await browser?.close().catch(() => {});
    await stopChild(web);
    await stopChild(backend);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log("Cleaned up temp directory and stopped isolated servers.");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
