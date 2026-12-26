import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { StatusPill, type StatusTone } from "./StatusPill";

export interface KpiStripItem {
  label: string;
  value: string;
  fullValue?: string;
  detail?: string;
  badge?: { label: string; tone: StatusTone };
  tone?: "default" | "mint" | "amber" | "coral" | "brand";
  icon?: LucideIcon;
  href?: string;
}

function toneColor(tone?: KpiStripItem["tone"]): string {
  switch (tone) {
    case "mint":
      return "var(--ui-mint-text)";
    case "amber":
      return "var(--ui-amber-text)";
    case "coral":
      return "var(--ui-coral-text)";
    case "brand":
      return "var(--ui-brand-text)";
    default:
      return "var(--ui-text-primary)";
  }
}

export function KpiStrip({
  items,
  className = "",
}: {
  items: KpiStripItem[];
  className?: string;
}) {
  if (items.length === 0) return null;
  const cols =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : items.length === 3
          ? "grid-cols-1 sm:grid-cols-3"
          : "grid-cols-2 lg:grid-cols-4";

  return (
    <section
      aria-label="Key metrics"
      className={`ui-surface-1 grid overflow-hidden ${cols} ${className}`}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const borderClass =
          idx > 0
            ? "border-t sm:border-t-0"
            : "";
        const cellStyle: React.CSSProperties = {
          borderColor: "var(--ui-rule)",
          borderLeftWidth: idx % (items.length >= 4 ? 4 : items.length) !== 0 ? 1 : 0,
        };
        const content = (
          <div className="flex h-full min-w-0 flex-col justify-between gap-2 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-2">
              <span
                className="truncate text-[12px] font-medium"
                style={{ color: "var(--ui-text-muted)" }}
              >
                {item.label}
              </span>
              {Icon && (
                <Icon
                  size={14}
                  className="shrink-0"
                />
              )}
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span
                className="ui-font-mono text-[20px] font-semibold leading-7 tracking-tight tabular-nums sm:text-[23px]"
                style={{ color: toneColor(item.tone) }}
                title={item.fullValue && item.fullValue !== item.value ? item.fullValue : undefined}
              >
                {item.value}
              </span>
              {item.badge && <StatusPill label={item.badge.label} tone={item.badge.tone} />}
            </div>
            {item.detail && (
              <span
                className="truncate text-[11.5px]"
                style={{ color: "var(--ui-text-subtle)" }}
              >
                {item.detail}
              </span>
            )}
          </div>
        );

        return item.href ? (
          <Link
            key={item.label}
            href={item.href}
            style={cellStyle}
            className={`block min-w-0 transition-colors hover:opacity-90 ${borderClass}`}
          >
            {content}
          </Link>
        ) : (
          <div key={item.label} style={cellStyle} className={`min-w-0 ${borderClass}`}>
            {content}
          </div>
        );
      })}
    </section>
  );
}
