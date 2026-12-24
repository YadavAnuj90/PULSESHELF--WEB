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
const india: View = { lat: 22.0, lng: 82.6, span: 33.4 };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Official Survey of India external boundary (mainland sovereign frontier
 * including full Jammu & Kashmir / Gilgit-Baltistan / Indira Col 37.09°N,
 * Ladakh / Aksai Chin, Uttarakhand / Lipulekh, Sikkim, full Arunachal Pradesh
 * to Kibithu 97.40°E, Sir Creek 68.12°E, and Kanyakumari 8.08°N).
 */
const SOI_MAINLAND_BOUNDARY: [number, number][] = [
  [35.92, 72.55], [36.35, 73.15], [36.82, 73.85], [37.06, 74.55], [37.09, 75.55],
  [36.65, 76.45], [35.95, 77.55], [35.75, 78.25], [35.96, 79.15], [35.88, 79.92],
  [35.25, 80.38], [34.42, 79.85], [33.75, 79.55], [32.95, 79.42], [32.55, 79.05],
  [31.95, 78.75], [31.42, 79.12], [31.05, 79.85], [30.48, 80.95], [29.95, 80.55],
  [29.15, 80.12], [28.65, 80.62], [27.95, 81.75], [27.48, 83.25], [26.95, 84.85],
  [26.45, 87.25], [26.68, 88.18], [27.25, 88.08], [27.96, 88.18], [28.12, 88.75],
  [27.32, 88.92], [26.85, 89.05], [26.78, 90.45], [26.88, 91.65], [26.92, 92.08],
  [27.78, 91.65], [27.95, 92.55], [28.45, 93.45], [29.12, 94.65], [29.46, 95.35],
  [29.25, 96.25], [28.62, 96.65], [28.22, 97.40], [27.72, 97.12], [27.15, 96.62],
  [26.68, 95.22], [25.75, 94.92], [24.75, 94.72], [23.85, 94.25], [23.15, 93.42],
  [22.02, 93.05], [21.95, 92.62], [23.45, 92.25], [23.02, 91.55], [23.85, 91.18],
  [24.35, 91.85], [25.15, 92.35], [25.18, 91.15], [25.25, 89.88], [26.05, 89.85],
  [26.32, 88.95], [25.22, 88.75], [24.25, 88.55], [22.95, 88.95], [21.65, 89.12],
  [21.58, 87.55], [20.75, 86.98], [19.82, 85.85], [19.15, 84.78], [17.72, 83.32],
  [16.55, 82.25], [15.85, 80.55], [14.45, 80.18], [13.08, 80.29], [11.75, 79.78],
  [10.78, 79.85], [10.28, 79.32], [9.28, 79.32], [8.78, 78.15], [8.08, 77.55],
  [8.52, 76.92], [9.95, 76.24], [11.25, 75.77], [12.88, 74.84], [14.82, 74.12],
  [15.48, 73.78], [16.98, 73.28], [18.95, 72.82], [20.38, 72.82], [21.65, 72.62],
  [20.72, 70.98], [21.65, 69.60], [22.25, 68.96], [22.82, 69.72], [22.85, 69.12],
  [23.28, 68.55], [23.68, 68.12], [24.32, 68.85], [24.38, 71.05], [24.68, 71.12],
  [25.65, 70.25], [26.85, 69.52], [27.95, 70.35], [28.45, 71.85], [29.95, 73.25],
  [30.95, 74.45], [31.75, 74.55], [32.45, 74.85], [32.85, 74.15], [33.65, 73.65],
  [34.38, 73.45], [35.15, 73.15], [35.92, 72.55],
];

const SOI_ISLAND_CHAINS: [number, number][][] = [
  // Andaman & Nicobar Islands (North Andaman down to Indira Point 6.75°N)
  [[13.55, 92.95], [12.95, 92.92], [12.15, 92.82], [11.55, 92.65], [10.65, 92.52]],
  [[9.22, 92.78], [8.15, 93.45], [7.05, 93.85], [6.75, 93.83]],
  // Lakshadweep Islands
  [[11.68, 72.72], [11.12, 72.65], [10.57, 72.64], [10.05, 73.02], [8.29, 73.06]],
];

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
      33.4,
    ),
  };
}

type CityLabelSpec = {
  lat: number;
  lng: number;
  name: string;
  align: "left" | "right";
  dx: number;
  dy: number;
};

/**
 * Explicit city anchors prevent same-latitude collisions (Bengaluru 12.97°N vs
 * Chennai 13.08°N) at default India zoom while keeping labels legible on resize.
 */
const labels: CityLabelSpec[] = [
  { lat: 28.62, lng: 77.21, name: "Delhi", align: "left", dx: 8, dy: 3 },
  { lat: 19.08, lng: 72.88, name: "Mumbai", align: "right", dx: -9, dy: 4 },
  { lat: 12.97, lng: 77.59, name: "Bengaluru", align: "right", dx: -9, dy: 9 },
  { lat: 13.08, lng: 80.27, name: "Chennai", align: "left", dx: 9, dy: -5 },
  { lat: 22.57, lng: 88.36, name: "Kolkata", align: "left", dx: 8, dy: 4 },
  { lat: 17.38, lng: 78.48, name: "Hyderabad", align: "left", dx: 8, dy: -4 },
  { lat: 26.14, lng: 91.74, name: "Guwahati", align: "left", dx: 8, dy: -4 },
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
    ctx.clearRect(0, 0, width, h);

    const projectX = (lng: number) => width / 2 + (lng - view.lng) * k * 0.93;
    const projectY = (lat: number) => h / 2 + (view.lat - lat) * k;

    // 1. Official Survey of India sovereign exterior boundary & frontier stipple
    const mainlandPath = new Path2D();
    SOI_MAINLAND_BOUNDARY.forEach(([lat, lng], idx) => {
      const px = projectX(lng);
      const py = projectY(lat);
      if (idx === 0) mainlandPath.moveTo(px, py);
      else mainlandPath.lineTo(px, py);
    });
    mainlandPath.closePath();

    ctx.fillStyle = "#e4f0ed";
    ctx.fill(mainlandPath);

    const size = clamp(k / 8, 1.6, 4);
    const step = Math.max(4, Math.round(size + 2.5));
    ctx.save();
    ctx.clip(mainlandPath);
    ctx.fillStyle = "#bed5cf";
    for (let gx = 0; gx <= width; gx += step) {
      for (let gy = 0; gy <= h; gy += step) {
        ctx.fillRect(gx, gy, Math.max(1.3, size * 0.78), Math.max(1.3, size * 0.78));
      }
    }
    ctx.restore();

    ctx.strokeStyle = "#7baaa0";
    ctx.lineWidth = 1.15;
    ctx.setLineDash([2.5, 2.5]);
    ctx.stroke(mainlandPath);
    for (const chain of SOI_ISLAND_CHAINS) {
      ctx.beginPath();
      chain.forEach(([lat, lng], idx) => {
        const px = projectX(lng);
        const py = projectY(lat);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.fillStyle = "#9fbfb8";
      for (const [lat, lng] of chain) {
        ctx.fillRect(projectX(lng) - 1, projectY(lat) - 1, 2.2, 2.2);
      }
    }
    ctx.setLineDash([]);

    // 2. Active postal directory PIN dots
    ctx.fillStyle = "#93b7af";
    const grid = new Set<string>();
    for (const [lat, lng] of points) {
      const x = Math.round(projectX(lng) / (size + 1)) * (size + 1);
      const y = Math.round(projectY(lat) / (size + 1)) * (size + 1);
      if (x < 0 || x > width || y < 0 || y > h || grid.has(x + "_" + y)) continue;
      grid.add(x + "_" + y);
      ctx.fillRect(x, y, size, size);
    }

    // 3. Zoom-aware collision-free city reference labels
    ctx.font = "bold 11px system-ui";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f1f7f5";
    type Box = { x0: number; y0: number; x1: number; y1: number };
    const placedBoxes: Box[] = [];
    const overlaps = (a: Box, b: Box) =>
      !(a.x1 + 4 < b.x0 || a.x0 - 4 > b.x1 || a.y1 + 2 < b.y0 || a.y0 - 2 > b.y1);

    for (const spec of labels) {
      const x = projectX(spec.lng);
      const y = projectY(spec.lat);
      if (x < 4 || y < 4 || x > width - 4 || y > h - 4) continue;

      const textW = ctx.measureText(spec.name).width;
      const textH = 12;
      const yOffsets = [spec.dy, spec.dy - 12, spec.dy + 12, spec.dy - 22, spec.dy + 22];
      let chosen: { tx: number; ty: number; align: "left" | "right"; box: Box } | null = null;

      for (const dyCandidate of yOffsets) {
        let align = spec.align;
        let tx = x + (align === "right" ? -Math.abs(spec.dx) : Math.abs(spec.dx));
        if (align === "left" && tx + textW > width - 6) {
          tx = Math.max(6, width - textW - 6);
        } else if (align === "right" && tx - textW < 6) {
          align = "left";
          tx = Math.min(width - textW - 6, x + Math.abs(spec.dx));
        }
        const ty = clamp(y + dyCandidate, 12, h - 6);
        const x0 = align === "right" ? tx - textW : tx;
        const box: Box = { x0, y0: ty - textH + 2, x1: x0 + textW, y1: ty + 2 };
        if (!placedBoxes.some((b) => overlaps(box, b))) {
          chosen = { tx, ty, align, box };
          break;
        }
      }

      // Always draw city anchor dot
      ctx.fillStyle = "#35534d";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (chosen) {
        placedBoxes.push(chosen.box);
        ctx.textAlign = chosen.align;
        ctx.strokeText(spec.name, chosen.tx, chosen.ty);
        ctx.fillStyle = "#3d5c56";
        ctx.fillText(spec.name, chosen.tx, chosen.ty);
      }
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
  const zoom = (by: number) => set((v) => ({ ...v, span: clamp(v.span * by, 0.002, 33.4) }));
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
        Dots show postal coverage within the Survey of India boundary. Colours show the highest-priority
        status per PIN. Select a cluster to zoom in, or a single PIN to filter. Positions are
        approximate.
      </p>
    </div>
  );
}
