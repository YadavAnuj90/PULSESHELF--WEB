"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, LocateFixed } from "lucide-react";

export type Location = {
  pin: string;
  state: string;
  district: string;
  area: string;
  lat: number | null;
  lng: number | null;
  offices: string[];
};
export type Marker = { pin: string; lat: number; lng: number; label: string; color: string };
type View = { lat: number; lng: number; span: number };
const india = { lat: 21.3, lng: 82.8, span: 32 };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export function focus(points: Marker[]): View {
  if (!points.length) return india;
  const lat = points.map((p) => p.lat),
    lng = points.map((p) => p.lng);
  return {
    lat: (Math.min(...lat) + Math.max(...lat)) / 2,
    lng: (Math.min(...lng) + Math.max(...lng)) / 2,
    span: clamp(
      Math.max(Math.max(...lat) - Math.min(...lat), Math.max(...lng) - Math.min(...lng)) * 1.45,
      0.12,
      32,
    ),
  };
}
const labels: [number, number, string][] = [
  [28.62, 77.21, "Delhi"],
  [19.08, 72.88, "Mumbai"],
  [12.97, 77.59, "Bengaluru"],
  [22.57, 88.36, "Kolkata"],
  [17.38, 78.48, "Hyderabad"],
  [26.14, 91.74, "Guwahati"],
  [13.08, 80.27, "Chennai"],
];
export default function PinMap({
  points,
  markers,
  choose,
  auto,
}: {
  auto: boolean;
  points: number[][];
  markers: Marker[];
  choose: (pin: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(480),
    [view, set] = useState(() => (auto ? focus(markers) : india)),
    [mode, heat] = useState(false);
  const drag = useRef<{ x: number; y: number; start: View } | null>(null);
  useEffect(() => {
    const el = canvas.current!;
    const observer = new ResizeObserver(() => setWidth(Math.max(1, el.clientWidth)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const h = 440,
    k = Math.min(width, h) / view.span;
  const xy = (a: number, b: number) => [
    width / 2 + (b - view.lng) * k * 0.93,
    h / 2 + (view.lat - a) * k,
  ];
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    const ratio = Math.min(2, devicePixelRatio);
    c.width = width * ratio;
    c.height = h * ratio;
    ctx.scale(ratio, ratio);
    const size = clamp(k / 8, 1.6, 4);
    ctx.fillStyle = "#9fbfb8";
    const grid = new Set<string>();
    for (const [lat, lng] of points) {
      const x = Math.round((width / 2 + (lng - view.lng) * k * 0.93) / (size + 1)) * (size + 1);
      const y = Math.round((h / 2 + (view.lat - lat) * k) / (size + 1)) * (size + 1);
      if (x < 0 || x > width || y < 0 || y > h || grid.has(x + "_" + y)) continue;
      grid.add(x + "_" + y);
      ctx.fillRect(x, y, size, size);
    }
    ctx.font = "bold 11px system-ui";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f1f7f5";
    ctx.fillStyle = "#45655f";
    for (const [lat, lng, name] of labels) {
      const x = width / 2 + (lng - view.lng) * k * 0.93,
        y = h / 2 + (view.lat - lat) * k;
      if (x < 0 || y < 0 || x > width || y > h) continue;
      ctx.textAlign = name === "Bengaluru" || name === "Mumbai" || x > width - 68 ? "right" : "left";
      const dx = ctx.textAlign === "right" ? -12 : 12;
      ctx.strokeText(name, x + dx, y + 3);
      ctx.fillText(name, x + dx, y + 3);
    }
    if (mode)
      for (const m of markers) {
        const x = width / 2 + (m.lng - view.lng) * k * 0.93,
          y = h / 2 + (view.lat - m.lat) * k;
        const ink = ctx.createRadialGradient(x, y, 1, x, y, 44);
        ink.addColorStop(0, m.color + "aa");
        ink.addColorStop(1, m.color + "00");
        ctx.fillStyle = ink;
        ctx.fillRect(x - 44, y - 44, 88, 88);
      }
  }, [width, view, k, points, markers, mode]);
  const bins = new Map<string, { x: number; y: number; items: Marker[] }>();
  for (const m of markers) {
    const [x, y] = xy(m.lat, m.lng);
    if (x < 0 || y < 0 || x > width || y > h) continue;
    const id = Math.round(x / 36) + "_" + Math.round(y / 36);
    if (!bins.has(id)) bins.set(id, { x, y, items: [] });
    bins.get(id)!.items.push(m);
  }
  const zoom = (by: number) => set((v) => ({ ...v, span: clamp(v.span * by, 0.002, 32) }));
  return (
    <div className="overflow-hidden rounded-xl border border-[#d8e7e2] bg-[#f1f7f5]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 text-xs font-semibold">
        <button
          className="rounded-md border border-slate-200 bg-white px-3 py-2"
          aria-pressed={mode}
          onClick={() => heat(!mode)}
        >
          {mode ? "Show clusters" : "Show heatmap"}
        </button>
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border border-slate-200 bg-white px-2 py-2"
            onClick={() => set(focus(markers))}
          >
            Fit selection
          </button>
          <button title="India view" aria-label="India view" onClick={() => set(india)}>
            <LocateFixed size={17} />
          </button>
          <button aria-label="Zoom out" onClick={() => zoom(2)}>
            <Minus size={18} />
          </button>
          <button aria-label="Zoom in" onClick={() => zoom(0.5)}>
            <Plus size={18} />
          </button>
        </div>
      </div>
      <div className="relative overflow-hidden">
        <canvas
          aria-label="India postal coverage. Drag to pan, double click to zoom."
          className="block w-full touch-none cursor-grab"
          style={{ height: h }}
          ref={canvas}
          onDoubleClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            set({
              lat: view.lat - (e.clientY - r.top - h / 2) / k,
              lng: view.lng + (e.clientX - r.left - width / 2) / (0.93 * k),
              span: Math.max(0.002, view.span / 3),
            });
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, start: view };
          }}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d)
              set({
                ...d.start,
                lat: clamp(d.start.lat + (e.clientY - d.y) / k, 6, 38),
                lng: clamp(d.start.lng - (e.clientX - d.x) / (0.93 * k), 67, 99),
              });
          }}
        />
        {[...bins.entries()].map(([id, { x, y, items }]) => {
          const m = items[0],
            multi = items.length > 1;
          const title = multi ? items.length + " PINs · zoom in" : m.pin + " · " + m.label;
          return (
            <button
              key={id}
              title={title}
              aria-label={title}
              style={{
                top: clamp(y, 16, h - 16),
                left: clamp(x, 16, width - 16),
                backgroundColor: m.color,
              }}
              className={
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white text-xs font-bold text-white shadow-md " +
                (multi ? "h-8 min-w-8 px-1" : "h-4 w-4")
              }
              onClick={() => {
                if (multi && view.span > 0.002) {
                  const target = focus(items);
                  set({ ...target, span: Math.max(0.002, Math.min(target.span, view.span / 3)) });
                } else choose(m.pin);
              }}
            >
              {multi ? items.length : ""}
            </button>
          );
        })}
      </div>
      <p className="px-4 pb-3 text-[11px] leading-4 text-slate-600">
        Dots show postal coverage. Colours show the highest priority status per PIN. Select a cluster to
        zoom or a single PIN to filter. Positions are approximate.
      </p>
    </div>
  );
}
