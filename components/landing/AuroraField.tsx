/** Slow-drifting blurred colour orbs + film grain. Pure CSS, zero JS. */
export default function AuroraField({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div className="ps-orb ps-orb-a" />
      <div className="ps-orb ps-orb-b" />
      <div className="ps-orb ps-orb-c" />
      <div className="ps-grain" />
    </div>
  );
}
