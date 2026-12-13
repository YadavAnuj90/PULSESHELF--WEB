export default function Logo({
  size = 28,
  theme = "dark",
}: {
  size?: number;
  theme?: "light" | "dark";
}) {
  const isLight = theme === "light";


  return (
    <span className="ps-mark inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
        <rect width="32" height="32" rx="9" fill={isLight?"#007956":"#17d89f"} />
        <path
          d="M6.5 17.5h4.2l2.8-7.5 4.6 13.5 2.7-8 1.9 2h2.8"
          stroke={isLight ? "#FFFFFF" : "#062c28"}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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
