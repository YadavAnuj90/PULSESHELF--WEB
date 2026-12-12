export default function Logo({
  size = 28,
  theme = "dark",
}: {
  size?: number;
  theme?: "light" | "dark";
}) {
  const isLight = theme === "light";
  const gradId = isLight ? "psLogoLight" : "psLogoDark";

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
        <rect width="32" height="32" rx="9" fill={`url(#${gradId})`} />
        <path
          d="M6.5 17.5h4.2l2.8-7.5 4.6 13.5 2.7-8 1.9 2h2.8"
          stroke={isLight ? "#2DD4BF" : "#FFFFFF"}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="psLogoLight" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0B0F14" />
            <stop offset="1" stopColor="#065F46" />
          </linearGradient>
          <linearGradient id="psLogoDark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#059669" />
            <stop offset="1" stopColor="#10B981" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          isLight ? "text-slate-950" : "text-white"
        }`}
      >
        Pulse
        <span className={isLight ? "text-gradient" : "text-gradient-on-dark"}>Shelf</span>
      </span>
    </span>
  );
}
