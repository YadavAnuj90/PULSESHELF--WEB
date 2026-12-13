export type ImportDocType =
  | "PO"
  | "GRN"
  | "DEBIT_NOTE"
  | "CREDIT_NOTE"
  | "PAYOUT"
  | "BANK_UTR"
  | "SOR_STOCK";

export type ImportPlatform = "Blinkit" | "Zepto" | "Instamart" | "Minutes" | "BigBasket";

export function triggerCsvDownload(fileName: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const PLATFORM_PO_PREFIX: Record<ImportPlatform, string> = {
  Blinkit: "BL-PO",
  Zepto: "ZP-PO",
  Instamart: "SW-PO",
  Minutes: "FM-PO",BigBasket:"BB-PO",
};

export function buildImportSampleCsv(
  platform: ImportPlatform,
  docType: ImportDocType
): { fileName: string; csv: string } {
  const po1 = `${PLATFORM_PO_PREFIX[platform]}-90412`;
  const po2 = `${PLATFORM_PO_PREFIX[platform]}-90418`;
  const isMinutes = platform === "Minutes";
  const poCol = isMinutes ? "Flipkart PO ID" : "PO Number";
  const skuCol = isMinutes ? "FSN" : "Internal SKU";
  const titleCol = isMinutes ? "Product Title" : "Product Description";
  const slug = `${platform.toLowerCase()}_${docType.toLowerCase()}_sample.csv`;

  let csv = "";
  switch (docType) {
    case "PO":
      csv = [
        `${poCol},${skuCol},${titleCol},PO Qty,Expected Payout,Supply Model`,
        `${po1},NP-BAR-PRO60,Protein Crunch Bar 60g (Pack of 6),400,192000,OUTRIGHT`,
        `${po2},NP-CB-250ML,Cold Brew Concentrate 250ml,300,138000,OUTRIGHT`,
      ].join("\n");
      break;
    case "GRN":
      csv = [
        `${poCol},${skuCol},${titleCol},PO Qty,Invoiced Qty,${isMinutes ? "Received Qty" : "GRN Accepted Qty"},${isMinutes ? "Claim Amt" : "Variance INR"}`,
        `${po1},NP-BAR-PRO60,Protein Crunch Bar 60g (Pack of 6),400,400,350,24000`,
        `${po2},NP-CB-250ML,Cold Brew Concentrate 250ml,300,300,300,0`,
      ].join("\n");
      break;
    case "DEBIT_NOTE":
      csv = [
        `${poCol},Debit Note Number,${skuCol},${titleCol},Deduction Reason,${isMinutes ? "Claim Amt" : "Deduction Amount"}`,
        `${po1},DN-${platform.slice(0, 2).toUpperCase()}-4410,NP-BAR-PRO60,Protein Crunch Bar 60g (Pack of 6),RTV,18500`,
        `${po2},DN-${platform.slice(0, 2).toUpperCase()}-4411,NP-CB-250ML,Cold Brew Concentrate 250ml,MARGIN_DIFF,6200`,
      ].join("\n");
      break;
    case "CREDIT_NOTE":
      csv = [
        `${poCol},Debit Note Number,${skuCol},${titleCol},Amount`,
        `${po1},CN-${platform.slice(0, 2).toUpperCase()}-881,NP-BAR-PRO60,Protein Crunch Bar 60g (Pack of 6),18500`,
      ].join("\n");
      break;
    case "PAYOUT":
      csv = [
        `${poCol},${skuCol},${titleCol},Expected Payout,Actual Payout,Commission Fee,Ad Spend`,
        `${po1},NP-BAR-PRO60,Protein Crunch Bar 60g (Pack of 6),192000,148500,34200,9300`,
        `${po2},NP-CB-250ML,Cold Brew Concentrate 250ml,138000,138000,26220,7500`,
      ].join("\n");
      break;
    case "BANK_UTR":
      csv = [
        `${poCol},Debit Note Number,${skuCol},${titleCol},Expected Payout,Actual Payout,${isMinutes ? "Claim Amt" : "Variance INR"}`,
        `${po1},UTR-HDFCN261209881,NP-BAR-PRO60,Bank Batch Credit (NEFT),192000,168000,24000`,
        `${po2},UTR-HDFCN261209904,NP-CB-250ML,Bank Batch Credit (NEFT),138000,138000,0`,
      ].join("\n");
      break;
    case "SOR_STOCK":
      csv = [
        `${poCol},${skuCol},${titleCol},PO Qty,Sold Units,Closing Stock,${isMinutes ? "Claim Amt" : "Variance INR"},Supply Model`,
        `${po1},NP-MAT-TIN50,Matcha Ceremonial Tin 50g,320,180,95,27000,SOR`,
      ].join("\n");
      break;
  }

  return { fileName: slug, csv };
}

export const SAMPLE_TAX_FILINGS_CSV = [
  "filingType,platform,period,taxableBaseInr,totalTaxCreditInr,counterpartyGstin,documentRef",
  "GSTR_2B,Blinkit,2026-12,480000,86400,06AABCB1234F1Z2,GSTR2B-DEC26",
  "GSTR_8,Zepto,2026-12,1850000,9250,27AABCZ9876M1Z9,GSTR8-DEC26",
  "FORM_26AS,Instamart,2026-12,920000,9200,29AABCB4567K1Z5,26AS-DEC26",
].join("\n");

export const SAMPLE_DARK_STORE_CSV = [
  "platform,city,darkStoreCode,internalSku,onHandUnits,dailyRunRate,safetyStockDays,dailyAdSpendInr",
  "Blinkit,Mumbai,BL-MUM-AND04,NP-BAR-PRO60,42,24,4,2200",
  "Zepto,Bengaluru,ZP-BLR-IND02,NP-CB-250ML,18,16,5,1500",
  "Minutes,Delhi NCR,MN-DEL-GGN01,NP-EL-FIZZ20,12,15,4,950",
].join("\n");
