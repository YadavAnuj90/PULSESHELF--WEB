export default function Logo({
  size = 32,
  theme,
  compact = false,
}: {
  size?: number;
  theme?: "light" | "dark";
  compact?: boolean;
}) {
  const width = compact ? size : Math.round(size * 5);
  const height = compact ? width : Math.round((width * 216) / 780);
  const imgClass = "ps-mark inline-block max-w-full select-none align-middle";

  if (compact) {
    return (
      <img
        src="/brand/pulseshelf-mark-128.png"
        alt="PulseShelf"
        width={width}
        height={height}
        className={imgClass}
        style={{ width, height: "auto" }}
      />
    );
  }

  if (theme === "dark" || theme === "light") {
    return (
      <img
        src={theme === "dark" ? "/brand/pulseshelf-logo-dark.png" : "/brand/pulseshelf-logo.png"}
        alt="PulseShelf"
        width={width}
        height={height}
        className={imgClass}
        style={{ width, height: "auto" }}
      />
    );
  }

  return (
    <span className="ps-logo-auto inline-flex items-center align-middle">
      <img
        src="/brand/pulseshelf-logo.png"
        alt="PulseShelf"
        width={width}
        height={height}
        className={`${imgClass} ps-logo-light`}
        style={{ width, height: "auto" }}
      />
      <img
        src="/brand/pulseshelf-logo-dark.png"
        alt="PulseShelf"
        width={width}
        height={height}
        className={`${imgClass} ps-logo-dark`}
        style={{ width, height: "auto" }}
      />
    </span>
  );
}
