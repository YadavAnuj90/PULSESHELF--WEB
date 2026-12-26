import { StatusPill, type StatusTone } from "@/components/ui-v2/StatusPill";

const STATUS_TONES: Record<string, StatusTone> = {
  RECOVERED: "mint",
  MATCHED: "mint",
  IN_STOCK: "mint",
  LIVE: "mint",
  ACTIVE: "mint",
  DOCK_READY: "mint",
  DISPUTE_SUBMITTED: "sky",
  DISPUTE_READY: "brand",
  PARTIAL_RECOVERED: "sky",
  CLAIMS_SUSPENSE: "amber",
  UNMATCHED: "amber",
  LOW_STOCK: "amber",
  SANDBOX: "amber",
  OPEN: "coral",
  SHORT_SETTLED: "coral",
  OOS: "coral",
  PAUSED_BY_GUARDRAIL: "coral",
  QC_HOLD_RISK: "coral",
  AUTO_WRITTEN_OFF: "neutral",
};

export function StatusBadge({
  status,
  label,
  className = "",
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const key = status.toUpperCase();
  const tone = STATUS_TONES[key] ?? "neutral";
  const readable =
    label ??
    status
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase());

  return <StatusPill tone={tone} label={readable} className={className} />;
}
