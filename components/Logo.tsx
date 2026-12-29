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
      <img
        src="/brand/pulseshelf-mark.webp"
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-lg object-cover"
      />
      <span
        className={`font-display text-[17px] font-bold tracking-[-0.02em] ${
          isLight ? "text-slate-950" : "text-white"
        }`}
      >
        Pulse
        <span className={isLight ? "text-[#4F35E0]" : "text-[#B8A8FF]"}>
          Shelf
        </span>
      </span>
    </span>
  );
}
