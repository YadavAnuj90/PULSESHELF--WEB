export default function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
      style={{ backgroundColor: "var(--v2-solid)", color: "var(--v2-on-solid)" }}
    >
      Skip to main content
    </a>
  );
}
