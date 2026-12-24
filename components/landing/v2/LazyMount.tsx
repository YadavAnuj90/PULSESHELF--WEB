"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Defers mounting below-the-fold interactive islands until near the viewport.
 * Reserves height with `minHeight` to avoid layout shift (CLS = 0).
 */
export default function LazyMount({
  minHeight = 320,
  rootMargin = "320px 0px",
  children,
}: {
  minHeight?: number;
  rootMargin?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true);
          obs.disconnect();
        }
      },
      { rootMargin },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [mounted, rootMargin]);

  return (
    <div ref={ref} style={mounted ? undefined : { minHeight }}>
      {mounted ? children : null}
    </div>
  );
}
