import type { LucideIcon } from "lucide-react";

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ui-surface-1 flex flex-col items-center justify-center px-6 py-10 text-center">
      <span
        className="flex h-11 w-11 items-center justify-center rounded-xl"
        style={{ backgroundColor: "var(--ui-brand-wash)", color: "var(--ui-brand-text)" }}
      >
        <Icon size={20} />
      </span>
      <h3 className="ui-font-display mt-3.5 text-[16px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
        {title}
      </h3>
      <p className="mt-1 max-w-md text-[12.5px] leading-5" style={{ color: "var(--ui-text-muted)" }}>
        {description}
      </p>
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
