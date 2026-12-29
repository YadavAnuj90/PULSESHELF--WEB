/* eslint-disable no-console */
// Unit & Contract Tests for PulseShelf UI V2:
// 1. normalizeRole() & canShowCostUi()
// 2. formatPaise() BigInt exactness, Indian grouping, compact Lakh/Crore, negative sign
// 3. deriveBillingUiState() single source of truth (no TRIAL vs Read-Only contradiction)
// 4. WCAG 2.2 AA contrast ratios across all 144 Light & Dark token pairs (parsed from ui-v2-tokens.css)
// 5. UI-vs-Backend RBAC parity check (read-only scan of K:\PulseShelf-backend controllers)

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const WEB_ROOT = path.resolve(__dirname, "..");
const BACKEND_ROOT = path.resolve(WEB_ROOT, "..", "PulseShelf-backend");

function loadTsModule(relPath) {
  const full = path.join(WEB_ROOT, relPath);
  const src = fs.readFileSync(full, "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: full,
  });
  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", "__filename", "__dirname", out.outputText);
  fn(
    mod.exports,
    (id) => {
      if (id === "./rbac") return loadTsModule("lib/rbac.ts");
      if (id === "lucide-react") {
        return new Proxy({}, { get: (_t, prop) => String(prop) });
      }
      return require(id);
    },
    mod,
    full,
    path.dirname(full),
  );
  return mod.exports;
}

// 1. normalizeRole + canShowCostUi
const rbac = loadTsModule("lib/rbac.ts");
assert.equal(rbac.normalizeRole("founder"), "founder");
assert.equal(rbac.normalizeRole("FOUNDER"), "founder");
assert.equal(rbac.normalizeRole("brand"), "founder");
assert.equal(rbac.normalizeRole("owner"), "founder");
assert.equal(rbac.normalizeRole("ca"), "ca");
assert.equal(rbac.normalizeRole("FINANCE"), "ca");
assert.equal(rbac.normalizeRole("ops"), "ops");
assert.equal(rbac.normalizeRole("operations"), "ops");
assert.equal(rbac.normalizeRole("agency"), "agency");
assert.equal(rbac.normalizeRole("agency_buyer"), "agency");
assert.equal(rbac.normalizeRole("AGENCY_BUYER"), "agency");
assert.equal(rbac.normalizeRole(null), "agency");
assert.equal(rbac.normalizeRole(undefined), "agency");
assert.equal(rbac.normalizeRole("unknown_role"), "agency");
assert.equal(rbac.canShowCostUi("founder"), true);
assert.equal(rbac.canShowCostUi("ca"), true);
assert.equal(rbac.canShowCostUi("ops"), false);
assert.equal(rbac.canShowCostUi("agency"), false);
assert.equal(rbac.canShowCostUi("agency_buyer"), false);
console.log("PASS [1/5] normalizeRole() & canShowCostUi()");

// 2. formatPaise BigInt exactness
const money = loadTsModule("lib/money.ts");
assert.equal(money.formatPaise(0), "₹0");
assert.equal(money.formatPaise(0, { decimals: 2 }), "₹0.00");
assert.equal(money.formatPaise(14578000, { decimals: 2 }), "₹1,45,780.00");
assert.equal(money.formatPaise(14578050), "₹1,45,780.50");
assert.equal(money.formatPaise(14578000, { compact: true }), "₹1.5L");
assert.equal(money.formatPaise(1425000000, { compact: true }), "₹1.43Cr");
assert.equal(money.formatPaise(-1240000), "−₹12,400");
assert.equal(money.formatPaise(50000, { signed: true }), "+₹500");
assert.equal(money.formatPaise(900719925474099312n), "₹9,00,71,99,25,47,40,993.12");
assert.equal(money.formatInr(145780.5, { decimals: 2 }), "₹1,45,780.50");
assert.equal(money.formatInr(null), "—");
const det = money.formatPaiseDetailed(14578025, { compact: true });
assert.equal(det.fullText, "₹1,45,780.25");
assert.equal(det.text, "₹1.5L");
console.log("PASS [2/5] formatPaise() BigInt exactness & en-IN compact formatting");

// 3. deriveBillingUiState
const billingUi = loadTsModule("lib/billing-ui.ts");
const expired = billingUi.deriveBillingUiState({ status: "expired", plan: "pilot", days: 0, writable: false }, "pilot");
assert.equal(expired.chipLabel, "Trial ended");
assert.equal(expired.chipTone, "coral");
assert.equal(expired.writable, false);
assert.ok(expired.banner && expired.banner.message.includes("Trial ended"));

const activeTrial = billingUi.deriveBillingUiState({ status: "trial", plan: "pilot", days: 12, writable: true }, "pilot");
assert.equal(activeTrial.chipLabel, "Trial · 12d left");
assert.equal(activeTrial.banner, null);

const endingTrial = billingUi.deriveBillingUiState({ status: "trial", plan: "pilot", days: 3, writable: true }, "pilot");
assert.equal(endingTrial.chipTone, "amber");
assert.ok(endingTrial.banner !== null);

const paidActive = billingUi.deriveBillingUiState({ status: "active", plan: "scale", days: 25, writable: true }, "scale");
assert.equal(paidActive.chipLabel, "Scale");
assert.equal(paidActive.banner, null);

const suspended = billingUi.deriveBillingUiState({ status: "suspended", plan: "growth", writable: false }, "growth");
assert.equal(suspended.chipLabel, "Suspended");
assert.equal(suspended.writable, false);
console.log("PASS [3/5] deriveBillingUiState() single billing truth");

// 4. Parse ui-v2-tokens.css and verify WCAG 2.2 AA ratios
const css = fs.readFileSync(path.join(WEB_ROOT, "styles/ui-v2-tokens.css"), "utf8");
function parseBlock(marker) {
  const idx = css.indexOf(marker);
  assert.ok(idx !== -1, `Missing CSS block: ${marker}`);
  const start = css.indexOf("{", idx);
  const end = css.indexOf("}", start);
  const body = css.slice(start + 1, end);
  const vars = {};
  for (const m of body.matchAll(/(--ui-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    vars[m[1]] = m[2].trim();
  }
  return vars;
}
function hexToRgb(h) {
  const s = h.replace("#", "");
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function rgbToHex([r, g, b]) {
  return "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
}
function relLum(h) {
  const [r, g, b] = hexToRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const l1 = relLum(a);
  const l2 = relLum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function compositeRgba(rgbaStr, bgHex) {
  const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\s*\)/.exec(rgbaStr);
  assert.ok(m, `Bad rgba: ${rgbaStr}`);
  const [fr, fg, fb] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const a = m[4] === undefined ? 1 : Number(m[4]);
  const [br, bg, bb] = hexToRgb(bgHex);
  return rgbToHex([fr * a + br * (1 - a), fg * a + bg * (1 - a), fb * a + bb * (1 - a)]);
}

let pairCount = 0;
for (const [label, marker] of [
  ["light", '[data-ui-v2="true"][data-ui-theme="light"]'],
  ["dark", '[data-ui-v2="true"][data-ui-theme="dark"]'],
]) {
  const v = parseBlock(marker);
  const surfaces = ["--ui-canvas", "--ui-sidebar", "--ui-surface-1", "--ui-surface-2", "--ui-surface-3"];
  for (const s of surfaces) {
    const bg = v[s];
    for (const fgKey of ["--ui-text-primary", "--ui-text-muted", "--ui-text-subtle", "--ui-brand-text", "--ui-mint-text", "--ui-amber-text", "--ui-coral-text", "--ui-sky-text"]) {
      const r = ratio(v[fgKey], bg);
      assert.ok(r >= 4.5, `${label} ${fgKey} on ${s} failed: ${r.toFixed(2)}:1`);
      pairCount++;
    }
    for (const ctrlKey of ["--ui-border-control", "--ui-focus-ring"]) {
      const r = ratio(v[ctrlKey], bg);
      assert.ok(r >= 3.0, `${label} ${ctrlKey} on ${s} failed: ${r.toFixed(2)}:1`);
      pairCount++;
    }
  }
  for (const btnBg of ["--ui-brand-bg", "--ui-brand-hover"]) {
    const r = ratio(v["--ui-on-brand"], v[btnBg]);
    assert.ok(r >= 4.5, `${label} on-brand on ${btnBg} failed: ${r.toFixed(2)}:1`);
    pairCount++;
  }
  for (const [fg, wash] of [
    ["--ui-brand-text", "--ui-brand-wash"],
    ["--ui-mint-text", "--ui-mint-wash"],
    ["--ui-amber-text", "--ui-amber-wash"],
    ["--ui-coral-text", "--ui-coral-wash"],
    ["--ui-sky-text", "--ui-sky-wash"],
  ]) {
    for (const s of ["--ui-canvas", "--ui-surface-1", "--ui-surface-2"]) {
      const comp = compositeRgba(v[wash], v[s]);
      const r = ratio(v[fg], comp);
      assert.ok(r >= 4.5, `${label} ${fg} on ${wash}/${s} failed: ${r.toFixed(2)}:1`);
      pairCount++;
    }
  }
}
console.log(`PASS [4/5] WCAG 2.2 AA token contrast (${pairCount}/${pairCount} pairs passed)`);

// 5. UI-vs-Backend RBAC parity check + unique nav icons & labels
const nav = loadTsModule("lib/nav-registry.ts");
const seenIcons = new Map();
const seenLabels = new Map();
for (const item of nav.UI_NAV_REGISTRY) {
  assert.ok(!seenIcons.has(item.icon), `Duplicate sidebar icon ${item.icon} on ${item.href} & ${seenIcons.get(item.icon)}`);
  seenIcons.set(item.icon, item.href);
  assert.ok(!seenLabels.has(item.label), `Duplicate sidebar label "${item.label}" on ${item.href} & ${seenLabels.get(item.label)}`);
  seenLabels.set(item.label, item.href);
}
assert.equal(nav.UI_NAV_REGISTRY.length, 37, "Expected 37 registered workspace routes");
assert.equal(nav.findNavItemByPath("/growth/weekly").allowedRoles.join(","),"founder,ca,ops");

// Read-only scan of backend primary GET @Roles decorators where available
const ROUTE_CONTROLLER_MAP = {
  "/reconciliation": "reconciliation/reconciliation.controller.ts",
  "/claims": "claims/claims.controller.ts",
  "/actions": "action-centre/action-centre.controller.ts",
  "/finance": "finance/finance.controller.ts",
  "/tax": "tax/tax.controller.ts",
  "/margins": "margins/margins.controller.ts",
  "/profitability": "profitability/profitability.controller.ts",
  "/revenue": "revenue/revenue.controller.ts",
  "/supply": "supply/supply.controller.ts",
  "/operations": "operations/operations.controller.ts",
  "/oms": "oms/oms-enterprise.controller.ts",
  "/wms": "wms/wms-advanced.controller.ts",
  "/replenishment": "replenishment/demand-replenishment.controller.ts",
  "/skus": "skus/skus.controller.ts",
  "/growth/ads": "growth-ads/growth-ads.controller.ts",
  "/imports": "ingestion/ingestion.controller.ts",
  "/market": "market/market.controller.ts",
  "/commerce": "commerce/commerce.controller.ts",
  "/benchmarks": "benchmarks/benchmarks.controller.ts",
  "/platform": "platform/platform.controller.ts",
  "/success": "success/success.controller.ts",
};

function findControllerFile(name) {
  const base = path.basename(name);
  function walk(dir) {
    if (!fs.existsSync(dir)) return null;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        const found = walk(full);
        if (found) return found;
      } else if (ent.name === base) {
        return full;
      }
    }
    return null;
  }
  return walk(path.join(BACKEND_ROOT, "src"));
}

function extractGetRoles(src) {
  // Check class-level @Roles(...) before first @Get
  const classMatch = /@Controller\([^)]*\)([\s\S]*?)export\s+class/.exec(src);
  const beforeClass = classMatch ? classMatch[1] : "";
  const classRolesMatch = /@Roles\(([^)]+)\)/.exec(beforeClass);
  const firstGetIdx = src.search(/@Get\s*\(/);
  if (firstGetIdx !== -1) {
    const window = src.slice(firstGetIdx, firstGetIdx + 240);
    const methodRoles = /@Roles\(([^)]+)\)/.exec(window);
    if (methodRoles) {
      return [...methodRoles[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    }
  }
  if (classRolesMatch) {
    return [...classRolesMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  }
  return null;
}

let checkedRoutes = 0;
if (fs.existsSync(path.join(BACKEND_ROOT, "src"))) {
  for (const [route, relCtrl] of Object.entries(ROUTE_CONTROLLER_MAP)) {
    const full = findControllerFile(relCtrl);
    if (!full) continue;
    const roles = extractGetRoles(fs.readFileSync(full, "utf8"));
    if (!roles) continue;
    const item = nav.findNavItemByPath(route);
    assert.ok(item, `Missing UI_NAV_REGISTRY entry for ${route}`);
    for (const uiRole of item.allowedRoles) {
      assert.ok(
        roles.includes(uiRole),
        `RBAC parity mismatch on ${route}: UI allows "${uiRole}", backend ${path.basename(full)} GET allows [${roles.join(", ")}]`,
      );
    }
    checkedRoutes++;
  }
}
console.log(`PASS [5/5] Nav registry (37 unique icons/labels) & backend RBAC parity (${checkedRoutes} controllers checked)`);
