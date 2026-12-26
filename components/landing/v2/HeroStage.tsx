"use client";

import { useRef, type ReactNode } from "react";

/** Hero shell: aurora fields, ledger grid and a cursor-following spotlight. */
export default function HeroStage({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const raf = useRef(0);

  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${clientX - r.left}px`);
      el.style.setProperty("--my", `${clientY - r.top}px`);
    });
  }

  return (
    <section ref={ref} onPointerMove={onPointerMove} className={`relative overflow-hidden ${className}`}>
      <div className="aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="ledger-grid" aria-hidden="true" />
      <div className="spot" aria-hidden="true" />
      {children}
    </section>
  );
}
