"use client";

import { useRef, type ReactNode } from "react";

/**
 * Cursor-tracking spotlight card: a soft emerald glow follows the pointer
 * and a hairline border lights up under it. Pure CSS variables + rAF-free
 * (only writes two custom properties), so it stays at 60fps.
 */
export default function SpotlightCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={`ps-spot ${className}`}>
      {children}
    </div>
  );
}
