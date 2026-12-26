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
  className = "",
}: {
  tone?: StatusTone;
  label: string;
  hideIcon?: boolean;
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap ${TONE_CLASS[tone]} ${className}`}
    >
      {!hideIcon && <Icon size={11} className="shrink-0" />}
      <span>{label}</span>
    </span>
  );
}
