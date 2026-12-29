import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Minus,
  Sparkles,
  XCircle,
} from "lucide-react";

export type StatusTone = "mint" | "amber" | "coral" | "sky" | "brand" | "neutral";

const TONE_CLASS: Record<StatusTone, string> = {
  mint: "ui-pill-mint",
  amber: "ui-pill-amber",
  coral: "ui-pill-coral",
  sky: "ui-pill-sky",
  brand: "ui-pill-brand",
  neutral: "ui-pill-neutral",
};

const TONE_ICON: Record<StatusTone, React.ComponentType<{ size?: number; className?: string }>> = {
  mint: CheckCircle2,
  amber: AlertTriangle,
  coral: XCircle,
  sky: Info,
  brand: Sparkles,
  neutral: Minus,
};

export function StatusPill({
  tone = "neutral",
  label,
  hideIcon = false,
  size = "md",
  className = "",
}: {
  tone?: StatusTone;
  label: string;
  hideIcon?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  const sizeCls =
    size === "sm"
      ? "px-1.5 py-0.5 text-[10.5px] leading-3.5"
      : "px-2 py-0.5 text-[11px] leading-4";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold whitespace-nowrap ${sizeCls} ${TONE_CLASS[tone]} ${className}`}
    >
      {!hideIcon && <Icon size={size === "sm" ? 10 : 11} className="shrink-0" />}
      <span>{label}</span>
    </span>
  );
}
