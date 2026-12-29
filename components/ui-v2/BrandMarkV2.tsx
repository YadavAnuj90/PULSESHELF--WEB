export function BrandMarkV2({
  compact = false,
  inverted = false,
  subtitle,
}: {
  compact?: boolean;
  inverted?: boolean;
  subtitle?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/brand/pulseshelf-mark.webp"
        alt=""
        width={28}
        height={28}
        className="h-7 w-7 shrink-0 rounded-lg object-cover"
      />
      {!compact && (
        <span className="flex flex-col">
          <span
            className="ui-font-display text-[17px] font-semibold leading-5 tracking-tight"
            style={{ color: inverted ? "var(--ui-rail-text)" : "var(--ui-text-primary)" }}
          >
            PulseShelf
          </span>
          {subtitle && (
            <span
              className="text-[10.5px] font-medium leading-3.5"
              style={{ color: inverted ? "var(--ui-rail-subtle)" : "var(--ui-text-subtle)" }}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
