export default function Logo({
  size = 30,
  theme = "dark",
}: {
  size?: number;
  theme?: "light" | "dark";
}) {
  const isLight = theme === "light";

  return (
    <span className="ps-mark inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4 4H22.5L27.5 9V16.5L22.5 21.5H12V32H4V4ZM12 10.5H20L21.5 12V14.5L20 16H12V10.5Z"
          fill={isLight ? "#059669" : "#34D399"}
        />
        <path
          d="M27.5 4H32V11.5L27.5 7V4Z"
          fill={isLight ? "#10B981" : "#6EE7B7"}
        />
        <path
          d="M15.5 23H32L28.5 26.5H15.5V23Z"
          fill={isLight ? "#0F766E" : "#0D9488"}
        />
        <path
          d="M15.5 28.5H26.5L23.5 32H15.5V28.5Z"
          fill={isLight ? "#047857" : "#10B981"}
        />
      </svg>
      <span
        className={`font-display text-[17px] font-extrabold tracking-[0.06em] uppercase ${
          isLight ? "text-slate-950" : "text-white"
        }`}
      >
        Pulse
        <span className={isLight ? "text-[#059669]" : "text-[#34D399]"}>
          Shelf
        </span>
      </span>
    </span>
  );
}
