"use client";

import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal";

const STATS = [
  { to: 4, suffix: "", label: "Bank statement formats", detail: "HDFC · ICICI · Axis · Kotak" },
  { to: 5, suffix: "", label: "Platforms, via your files", detail: "Blinkit · Zepto · Instamart · Minutes · BigBasket" },
  { to: 6, suffix: "", label: "Leak types flagged", detail: "Short GRN to unmatched UTR" },
  { to: 2, suffix: " min", label: "To a first scan", detail: "Free scanner, no signup" },
] as const;

function CountUp({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const dur = 1100;
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 3);
          setValue(Math.max(1, Math.round(eased * to)));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

export default function StatsBand() {
  return (
    <section aria-label="What PulseShelf covers" className="py-14 lg:py-16">
      <div className="wrap">
        <ul className="grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-4" style={{ borderColor: "var(--v2-rule)", backgroundColor: "var(--v2-rule)" }}>
          {STATS.map((s, i) => (
            <li key={s.label} style={{ backgroundColor: "var(--v2-surface)" }}>
              <Reveal delay={i * 90} className="h-full">
                <div className="h-full p-6 lg:p-7">
                  <p className="f-display grad text-5xl font-bold leading-none lg:text-[3.4rem]">
                    <CountUp to={s.to} suffix={s.suffix} />
                  </p>
                  <p className="mt-3 text-sm font-semibold t-text">{s.label}</p>
                  <p className="f-mono mt-1 text-[11px] leading-relaxed t-muted">{s.detail}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
