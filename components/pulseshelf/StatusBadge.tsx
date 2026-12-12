const STATUS_STYLES: Record<string, string> = {
  RECOVERED: "border-emerald-200 bg-emerald-50 text-[#047857]",
  MATCHED: "border-emerald-200 bg-emerald-50 text-[#047857]",
  IN_STOCK: "border-emerald-200 bg-emerald-50 text-[#047857]",
  LIVE: "border-emerald-200 bg-emerald-50 text-[#047857]",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-[#047857]",
  DOCK_READY: "border-emerald-200 bg-emerald-50 text-[#047857]",
  DISPUTE_SUBMITTED: "border-teal-200 bg-teal-50 text-[#047857]",
  DISPUTE_READY: "border-slate-300 bg-slate-100 text-[#0B0F14]",
  PARTIAL_RECOVERED: "border-teal-200 bg-teal-50 text-[#047857]",
  CLAIMS_SUSPENSE: "border-amber-200 bg-amber-50 text-amber-800",
  UNMATCHED: "border-amber-200 bg-amber-50 text-amber-800",
  LOW_STOCK: "border-amber-200 bg-amber-50 text-amber-800",
  SANDBOX: "border-amber-300 bg-amber-50 text-amber-800",
  OPEN: "border-rose-200 bg-rose-50 text-[#BE123C]",
  SHORT_SETTLED: "border-rose-200 bg-rose-50 text-[#BE123C]",
  OOS: "border-rose-200 bg-rose-50 text-[#BE123C]",
  PAUSED_BY_GUARDRAIL: "border-rose-200 bg-rose-50 text-[#BE123C]",
  QC_HOLD_RISK: "border-rose-200 bg-rose-50 text-[#BE123C]",
  AUTO_WRITTEN_OFF: "border-slate-200 bg-slate-100 text-slate-500",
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
  const tone =
    STATUS_STYLES[key] ?? "border-slate-200 bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide ${tone} ${className}`}
    >
      {label ?? status.replaceAll("_", " ")}
    </span>
  );
}
