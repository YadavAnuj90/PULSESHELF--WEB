import { formatInr, formatInrDetailed } from "@/lib/money";

export function formatInrCompact(value: number, showDecimals = false): string {
  return formatInr(value, { decimals: showDecimals ? 2 : 0 });
}

export function CurrencyText({
  amount,
  decimals = false,
  masked = false,
  signed = false,
  compact = false,
  className = "",
}: {
  amount: number | null | undefined;
  decimals?: boolean;
  masked?: boolean;
  signed?: boolean;
  compact?: boolean;
  className?: string;
}) {
  // Absent cost/margin UI for masked roles (ops / agency): never render "Restricted" badge
  if (masked) return null;

  if (amount === null || amount === undefined) {
    return (
      <span className={`ui-font-mono tabular-nums ${className}`} style={{ color: "var(--ui-text-subtle)" }}>
        —
      </span>
    );
  }

  const detailed = formatInrDetailed(amount, {
    decimals: decimals ? 2 : 0,
    signed,
    compact,
  });

  return (
    <span
      className={`ui-font-mono tabular-nums ${className}`}
      title={compact && detailed.fullText !== detailed.text ? detailed.fullText : undefined}
      style={detailed.isNegative ? { color: "var(--ui-coral-text)" } : undefined}
    >
      {detailed.text}
    </span>
  );
}
