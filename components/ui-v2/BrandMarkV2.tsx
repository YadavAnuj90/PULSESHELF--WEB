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
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4 4H22.5L27.5 9V16.5L22.5 21.5H12V32H4V4ZM12 10.5H20L21.5 12V14.5L20 16H12V10.5Z"
          style={{ fill: inverted ? "var(--ui-donut-blinkit)" : "var(--ui-brand-bg)" }}
        />
        <path
          d="M27.5 4H32V11.5L27.5 7V4Z"
          style={{ fill: inverted ? "var(--ui-donut-bigbasket)" : "var(--ui-mint-text)" }}
        />
        <path
          d="M15.5 23H32L28.5 26.5H15.5V23Z"
          style={{ fill: inverted ? "var(--ui-donut-bigbasket)" : "var(--ui-mint-text)" }}
        />
        <path
          d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z"
          style={{ fill: inverted ? "var(--ui-donut-instamart)" : "var(--ui-amber-text)" }}
        />
      </svg>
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
