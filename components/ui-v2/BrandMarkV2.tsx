import Logo from "../Logo";

export function BrandMarkV2({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
  subtitle?: string;
}) {
  return (
    <Logo
      compact={compact}
      theme={inverted ? "dark" : undefined}
      size={compact ? 30 : 32}
    />
  );
}
