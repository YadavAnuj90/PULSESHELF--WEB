import { Lock } from "lucide-react";

export function formatInrCompact(value: number, showDecimals = false): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: showDecimals ? 2 : 0,
    minimumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

export function CurrencyText({
  amount,
  decimals = false,
  masked = false,
  signed = false,
  className = "",
}: {
  amount: number | null | undefined;
  decimals?: boolean;
  masked?: boolean;
  signed?: boolean;
  className?: string;
}) {
  if (masked || amount === null || amount === undefined) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}
        title="Masked by workspace COGS RBAC policy"
      >
        <Lock size={11} /> Restricted
      </span>
    );
  }

  const prefix = signed && amount > 0 ? "+" : "";
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}
      {formatInrCompact(amount, decimals)}
    </span>
  );
}
