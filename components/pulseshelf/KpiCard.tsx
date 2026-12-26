import Link from "next/link";

type KpiTone = "default" | "recovery" | "danger" | "warn" | "brand";

function toneStyle(tone: KpiTone): string {
  switch (tone) {
    case "recovery":
      return "var(--ui-mint-text)";
    case "danger":
      return "var(--ui-coral-text)";
    case "warn":
      return "var(--ui-amber-text)";
    case "brand":
      return "var(--ui-brand-text)";
    default:
      return "var(--ui-text-primary)";
  }
}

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
  // Cost/margin KPIs withheld by RBAC are absent, never rendered as "Restricted" pills
  if (locked) return null;

  const inner = (
    <div className="ui-surface-1 flex h-full flex-col justify-between p-4 sm:p-5">
      <p className="text-[12px] font-medium" style={{ color: "var(--ui-text-muted)" }}>
        {label}
      </p>
      <p
        className="ui-font-mono mt-2 text-[22px] font-semibold tabular-nums sm:text-[25px]"
        style={{ color: toneStyle(tone) }}
      >
        {value}
      </p>
      {subtitle && (
        <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
          {subtitle}
        </p>
      )}
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {inner}
    </Link>
  ) : (
    inner
  );
}
