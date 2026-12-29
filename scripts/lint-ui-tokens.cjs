/* eslint-disable no-console */
// Anti-regression lint rule for PulseShelf UI V2 code.
// Bans raw hex colors, bg-white, bg-black, slate/emerald utilities, native <select>,
// native <input type="date">, location.reload(, and float `/ 100` money math in V2 modules.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SCAN_TARGETS = [
  "components/ui-v2",
  "lib/ui-v2.ts",
  "lib/rbac.ts",
  "lib/money.ts",
  "lib/billing-ui.ts",
  "lib/nav-registry.ts",
  "app/dev/design-system",
  "app/(workspace)/dashboard/page.tsx",
  "app/(workspace)/dashboard/CommandHome.tsx",
  "app/(workspace)/dashboard/dashboard-sample.ts",
  "app/(workspace)/intelligence/page.tsx",
  "app/(workspace)/reconciliation/page.tsx",
  "app/(workspace)/revenue/page.tsx",
  "app/(workspace)/claims/page.tsx",
  "app/(workspace)/actions/page.tsx",
  "app/(workspace)/finance/page.tsx",
  "app/(workspace)/tax/page.tsx",
  "app/(workspace)/margins/page.tsx",
  "app/(workspace)/profitability/page.tsx",
];

const RULES = [
  { name: "raw-hex", re: /#[0-9a-fA-F]{3,8}\b/g },
  { name: "bg-white-or-black", re: /\b(?:bg-white|bg-black|text-white|text-black)\b/g },
  { name: "legacy-palette", re: /\b(?:bg|text|border|ring|from|via|to)-(?:slate|gray|zinc|neutral|emerald|green|teal|rose|red|amber|sky|blue|indigo)-\d{2,3}\b/g },
  { name: "native-select", re: /<select\b/g },
  { name: "native-date-input", re: /type\s*=\s*["']date["']/g },
  { name: "location-reload", re: /location\.reload\s*\(/g },
  { name: "float-div-100", re: /(?:paise|paisa|inr|amount|cogs|spend|sales|payout|price)\w*\s*\/\s*100\b/gi },
];

function collectFiles(relTarget) {
  const full = path.join(ROOT, relTarget);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];
  const out = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const child = path.join(relTarget, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(child));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) out.push(path.join(ROOT, child));
  }
  return out;
}

const files = SCAN_TARGETS.flatMap(collectFiles);
const violations = [];

for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
    if (rel === "lib/money.ts" && /100n/.test(line)) return;
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      const m = rule.re.exec(line);
      if (m) {
        violations.push(`${rel}:${idx + 1} [${rule.name}] matched "${m[0]}"`);
      }
    }
  });
}

if (violations.length) {
  console.error(`UI V2 token lint FAILED (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}

console.log(`UI V2 token lint PASSED (${files.length} files scanned, 0 violations).`);
