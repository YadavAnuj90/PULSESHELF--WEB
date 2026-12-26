const INR_INT_FORMAT = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

function formatBigIntInr(rupees: bigint): string {
  const abs = rupees < 0n ? -rupees : rupees;
  return INR_INT_FORMAT.format(abs);
}

function toBigIntPaise(input: number | bigint | string | null | undefined): bigint | null {
  if (input === null || input === undefined || input === "") return null;
  if (typeof input === "bigint") return input;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (/^-?\d+$/.test(trimmed)) return BigInt(trimmed);
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return null;
    return BigInt(Math.round(num));
  }
  if (!Number.isFinite(input)) return null;
  return BigInt(Math.round(input));
}

function inrStringToPaise(input: number | string | null | undefined): bigint | null {
  if (input === null || input === undefined || input === "") return null;
  const raw = typeof input === "number" ? (Number.isFinite(input) ? input.toFixed(2) : "") : input.trim();
  if (!raw) return null;
  const neg = raw.startsWith("-");
  const clean = neg ? raw.slice(1) : raw;
  const match = /^(\d+)(?:\.(\d+))?$/.exec(clean);
  if (!match) return null;
  const whole = BigInt(match[1]);
  const fracRaw = (match[2] ?? "").padEnd(3, "0");
  let frac = BigInt(fracRaw.slice(0, 2));
  if (Number(fracRaw[2] ?? "0") >= 5) {
    frac += 1n;
  }
  const total = whole * 100n + frac;
  return neg ? -total : total;
}

export interface FormatMoneyOptions {
  decimals?: 0 | 2;
  signed?: boolean;
  compact?: boolean;
  fallback?: string;
}

export interface DetailedMoney {
  text: string;
  fullText: string;
  isNegative: boolean;
}

function buildCompactRupees(absPaise: bigint): string {
  const absRupees = absPaise / 100n;
  const crore = 10_000_000n;
  const lakh = 100_000n;
  if (absRupees >= crore) {
    const scaled = (absRupees * 100n + crore / 2n) / crore;
    const whole = scaled / 100n;
    const frac = scaled % 100n;
    if (whole >= 100n) return `${whole.toString()}Cr`;
    return `${whole.toString()}.${frac.toString().padStart(2, "0").replace(/0$/, "")}Cr`;
  }
  if (absRupees >= lakh) {
    const scaled = (absRupees * 10n + lakh / 2n) / lakh;
    const whole = scaled / 10n;
    const frac = scaled % 10n;
    return frac === 0n ? `${whole.toString()}L` : `${whole.toString()}.${frac.toString()}L`;
  }
  return formatBigIntInr(absRupees);
}

export function formatPaiseDetailed(
  paiseInput: number | bigint | string | null | undefined,
  opts: FormatMoneyOptions = {},
): DetailedMoney {
  const fallback = opts.fallback ?? "—";
  const value = toBigIntPaise(paiseInput);
  if (value === null) return { text: fallback, fullText: fallback, isNegative: false };

  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const rupees = abs / 100n;
  const paise = abs % 100n;

  const signPrefix = isNegative ? "−" : opts.signed && value > 0n ? "+" : "";
  const fullDecimals = opts.decimals === 0 ? "" : `.${paise.toString().padStart(2, "0")}`;
  const fullText = `${signPrefix}₹${formatBigIntInr(rupees)}${fullDecimals}`;

  if (opts.compact && rupees >= 100_000n) {
    return {
      text: `${signPrefix}₹${buildCompactRupees(abs)}`,
      fullText,
      isNegative,
    };
  }

  const showDecimals = opts.decimals === 2 || (opts.decimals === undefined && paise !== 0n);
  const textDecimals = showDecimals ? `.${paise.toString().padStart(2, "0")}` : "";
  return {
    text: `${signPrefix}₹${formatBigIntInr(rupees)}${textDecimals}`,
    fullText,
    isNegative,
  };
}

export function formatPaise(
  paiseInput: number | bigint | string | null | undefined,
  opts: FormatMoneyOptions = {},
): string {
  return formatPaiseDetailed(paiseInput, opts).text;
}

export function formatInrDetailed(
  inrInput: number | string | null | undefined,
  opts: FormatMoneyOptions = {},
): DetailedMoney {
  const fallback = opts.fallback ?? "—";
  const paise = inrStringToPaise(inrInput);
  if (paise === null) return { text: fallback, fullText: fallback, isNegative: false };
  return formatPaiseDetailed(paise, opts);
}

export function formatInr(
  inrInput: number | string | null | undefined,
  opts: FormatMoneyOptions = {},
): string {
  return formatInrDetailed(inrInput, opts).text;
}
