import Link from "next/link";
import { Lock } from "lucide-react";

type KpiTone = "default" | "recovery" | "danger" | "warn" | "brand";

const TONE_ACCENT: Record<KpiTone, string> = {
  default: "from-[#0B0F14] to-slate-600",
  recovery: "from-[#047857] to-[#10B981]",
  danger: "from-[#BE123C] to-rose-500",
  warn: "from-[#B45309] to-amber-500",
  brand: "from-[#0B0F14] via-[#047857] to-[#10B981]",
};

const TONE_VALUE: Record<KpiTone, string> = {
  default: "text-[#0B0F14]",
  recovery: "text-[#047857]",
  danger: "text-[#BE123C]",
  warn: "text-[#B45309]",
  brand: "text-[#0B0F14]",
};

export function KpiCard({
  label,
  value,
  subtitle,
  tone = "default",
  locked = false,
  href,
}: {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  tone?: KpiTone;
  locked?: boolean;
  href?: string;
}) {
  const inner = (
    <div className="card-corp relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${TONE_ACCENT[tone]}`} />
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <div className="mt-2">
        {locked ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            <Lock size={12} /> Restricted by Role
          </span>
        ) : (
          <p className={`font-mono text-2xl font-extrabold tabular-nums sm:text-3xl ${TONE_VALUE[tone]}`}>
            {value}
          </p>
        )}
      </div>
      {subtitle && <p className="mt-1.5 text-[11px] text-slate-500">{subtitle}</p>}
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full transition hover:-translate-y-0.5">
      {inner}
    </Link>
  ) : (
    inner
  );
}
