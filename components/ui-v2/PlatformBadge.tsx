export function PlatformBadge({
  platform,
  showName = true,
  size = "md",
}: {
  platform: string;
  showName?: boolean;
  size?: "sm" | "md";
}) {
  const key = (platform || "").trim().toLowerCase();
  let code = (platform || "?").slice(0, 1).toUpperCase();
  let bg = "var(--ui-brand-wash)";
  let fg = "var(--ui-brand-text)";
  let display = platform;

  if (key.includes("blinkit")) {
    code = "b";
    bg = "var(--ui-plat-blinkit-bg)";
    fg = "var(--ui-plat-blinkit-fg)";
    display = "Blinkit";
  } else if (key.includes("zepto")) {
    code = "Z";
    bg = "var(--ui-plat-zepto-bg)";
    fg = "var(--ui-plat-zepto-fg)";
    display = "Zepto";
  } else if (key.includes("instamart") || key.includes("swiggy")) {
    code = "S";
    bg = "var(--ui-plat-instamart-bg)";
    fg = "var(--ui-plat-instamart-fg)";
    display = platform.includes("Swiggy") ? "Swiggy Instamart" : "Instamart";
  } else if (key.includes("bigbasket") || key.includes("big basket")) {
    code = "bb";
    bg = "var(--ui-plat-bigbasket-bg)";
    fg = "var(--ui-plat-bigbasket-fg)";
    display = "BigBasket";
  } else if (key.includes("minutes") || key.includes("flipkart")) {
    code = "F";
    bg = "var(--ui-plat-minutes-bg)";
    fg = "var(--ui-plat-minutes-fg)";
    display = platform.includes("Flipkart") ? "Flipkart Minutes" : "Minutes";
  }

  const boxCls =
    size === "sm"
      ? "h-5 w-5 rounded text-[10px]"
      : "h-6 w-6 rounded-md text-[11px]";

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center font-extrabold shadow-xs ${boxCls}`}
        style={{ backgroundColor: bg, color: fg }}
      >
        {code}
      </span>
      {showName && (
        <span
          className="truncate font-semibold"
          style={{ color: "var(--ui-text-primary)" }}
        >
          {display}
        </span>
      )}
    </span>
  );
}
