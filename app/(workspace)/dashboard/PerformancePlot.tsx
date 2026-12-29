"use client";
import { useId, useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { formatPaise } from "@/lib/money";
import type { ChannelStat } from "./types";
import x from "./executive.module.css";

export type Point = { label: string; date?: string; a: number | null; b: number | null };
const colors = ["var(--ui-chart-gmv)", "var(--ui-chart-net)"];
const short = (n: number): string =>
  n < 0
    ? "−" + short(-n)
    : n >= 10000000
      ? (n / 10000000).toFixed(1) + "Cr"
      : n >= 100000
        ? (n / 100000).toFixed(1) + "L"
        : n >= 1000
          ? Number((n / 1000).toFixed(1)) + "K"
          : Number(n.toFixed(2)).toString();
const read = (n: number | null, rank: boolean) =>
  n == null ? "—" : rank ? "#" + Number(n.toFixed(1)) : formatPaise(n, { compact: true });
export function hasActivity(channel: ChannelStat) {
  return Boolean(
    channel.grossSalesInr ||
    channel.netMarginInr ||
    channel.adSpendInr ||
    channel.leakageInr ||
    channel.commissionInr,
  );
}

export function financePoints(channels: ChannelStat[], costKnown: boolean): Point[] {
  return channels.filter(hasActivity).map((c) => ({
    label: c.platform,
    a: Math.round(c.grossSalesInr * 100),
    b: !costKnown || c.netMarginInr == null ? null : Math.round(c.netMarginInr * 100),
  }));
}

export function Plot({
  points,
  labels,
  mode,
  empty,
  action,
  rates,
}: {
  points: Point[];
  labels: [string, string];
  mode: "sales" | "rank" | "market" | "rates";
  rates?: [number | null, number | null];
  empty: string;
  action?: React.ReactNode;
}) {
  const id = useId().replaceAll(":", ""),
    [hover, setHover] = useState<number | null>(null);
  const rank = mode === "rank",
    bar = mode === "market" || mode === "rates";
  const display = (n: number | null) =>
    rates && n !== null ? Number(n.toFixed(1)) + "%" : read(n, rank);
  const list = points.filter((p) => p.a !== null || p.b !== null);
  const values = list.flatMap((p) => [p.a, p.b].filter((n): n is number => n !== null));
  if (!values.length)
    return (
      <div className={x.empty}>
        <ChartNoAxesCombined size={25} />
        <strong>{empty}</strong>
        {action}
      </div>
    );
  const max = Math.max(0, ...values),
    min = Math.min(0, ...values);
  const step = rank
    ? Math.max(1, Math.ceil((max - 1) / 4))
    : Math.pow(10, Math.floor(Math.log10(Math.max(1, max - min) / 4)));
  const unit = rates ? 25 : rank ? step : step * Math.max(1, Math.ceil((max - min) / 4 / step));
  const lo = rank ? 1 : Math.floor(min / unit) * unit,
    hi = rank ? 1 + 4 * unit : Math.max(lo + unit * 4, Math.ceil(max / unit) * unit);
  const W = 520,
    H = 160;
  const pos = (i: number) =>
    bar || list.length === 1 ? (W * (i + 0.5)) / list.length : (W * i) / (list.length - 1);
  const y = (n: number) => (rank ? (H * (n - 1)) / (hi - 1) : (H * (hi - n)) / (hi - lo));
  const fmt = (n: number) => (rates ? n + "%" : rank ? String(n) : "₹" + short(n / 100));
  const dates = list.map((p) => p.label);
  const index = hover === null ? null : Math.min(list.length - 1, hover);
  const ticks = Array.from({ length: 1 + Math.round((hi - lo) / unit) }, (_, i) => lo + i * unit);
  const axis = Array.from(
    new Set(
      Array.from({ length: Math.min(6, list.length) }, (_, i) =>
        Math.round((i * (list.length - 1)) / Math.max(1, Math.min(5, list.length - 1))),
      ),
    ),
  );
  const series = (["a", "b"] as const).map((key, j) => {
    const lines: { v: number; i: number }[][] = [];
    list.forEach((p, i) => {
      const v = p[key];
      if (v == null) return;
      const days =
        i && p.date && list[i - 1].date
          ? (Date.parse(p.date) - Date.parse(list[i - 1].date!)) / 86400000
          : 1;
      if (!i || list[i - 1][key] == null || days > 1) lines.push([]);
      lines[lines.length - 1].push({ v, i });
    });
    const available = lines.flat();
    const total = rates
      ? rates[j]
      : available.length
        ? rank
          ? available.at(-1)!.v
          : available.reduce((n, r) => n + r.v, 0)
        : null;
    return { key, lines, total, color: colors[j], label: labels[j] };
  });
  return (
    <div className={x.plot}>
      <div className={x.legend}>
        {series.map((r) => (
          <span key={r.key}>
            <i style={{ background: r.color }} />
            {r.label}
            <strong
              title={
                r.total == null
                  ? undefined
                  : rates
                    ? "Across observed records"
                    : rank
                      ? "Latest available rank"
                      : formatPaise(r.total, { decimals: 2 })
              }
            >
              {display(r.total)}
            </strong>
          </span>
        ))}
      </div>
      <div className={x.graph}>
        <div className={x.scale} aria-hidden>
          {ticks.map((n) => (
            <span key={n} style={{ top: (y(n) / H) * 100 + "%" }}>
              {fmt(n)}
            </span>
          ))}
        </div>
        <div
          className={x.canvas}
          tabIndex={0}
          role="slider"
          aria-label={labels.join(" and ") + " by " + (bar ? "marketplace" : "report date")}
          aria-valuemin={1}
          aria-valuemax={list.length}
          aria-valuenow={(index ?? list.length - 1) + 1}
          aria-valuetext={
            dates[index ?? list.length - 1] +
            " " +
            series
              .map((s) => s.label + " " + display(list[index ?? list.length - 1][s.key]))
              .join(", ")
          }
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            setHover(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? list.length - 1
                  : Math.min(
                      list.length - 1,
                      Math.max(0, (index ?? list.length - 1) + (e.key === "ArrowLeft" ? -1 : 1)),
                    ),
            );
          }}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const f = (e.clientX - box.left) / box.width;
            setHover(
              Math.max(
                0,
                Math.min(
                  list.length - 1,
                  bar ? Math.floor(f * list.length) : Math.round(f * (list.length - 1)),
                ),
              ),
            );
          }}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(list.length - 1)}
          onBlur={() => setHover(null)}
        >
          <svg viewBox={"0 0 " + W + " " + H} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              {series.map((r, j) => (
                <linearGradient key={j} id={id + j} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor={r.color} stopOpacity=".27" />
                  <stop offset="1" stopColor={r.color} stopOpacity=".015" />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((n) => (
              <line
                key={n}
                x1="0"
                x2={W}
                y1={y(n)}
                y2={y(n)}
                stroke="var(--ui-chart-grid)"
                strokeWidth={n === 0 ? 1.6 : 1}
              />
            ))}
            {series.map((r, j) =>
              r.lines.map((line, k) => {
                if (bar) {
                  const width = Math.min(36, (W / list.length) * 0.26);
                  return (
                    <g key={j + "-" + k}>
                      {line.map(({ v, i }) => (
                        <rect
                          key={i}
                          rx="4"
                          x={pos(i) + (j ? 2 : -width - 2)}
                          y={Math.min(y(v), y(0))}
                          width={width}
                          height={Math.abs(y(v) - y(0))}
                          fill={r.color}
                          opacity={index === null || index === i ? 1 : 0.4}
                        />
                      ))}
                    </g>
                  );
                }
                const path = line
                  .map(({ v, i }, p) => {
                    if (p === 0) return "M" + pos(i) + " " + y(v);
                    const last = line[p - 1],
                      dx = (pos(i) - pos(last.i)) * 0.35;
                    return (
                      "C" +
                      (pos(last.i) + dx) +
                      " " +
                      y(last.v) +
                      " " +
                      (pos(i) - dx) +
                      " " +
                      y(v) +
                      " " +
                      pos(i) +
                      " " +
                      y(v)
                    );
                  })
                  .join(" ");
                return (
                  <g key={j + "-" + k}>
                    <path
                      d={
                        path +
                        " L" +
                        pos(line.at(-1)!.i) +
                        " " +
                        H +
                        " L" +
                        pos(line[0].i) +
                        " " +
                        H +
                        " Z"
                      }
                      fill={"url(#" + id + j + ")"}
                    />
                    <path
                      d={path}
                      stroke={r.color}
                      strokeWidth="2.5"
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                    />
                  </g>
                );
              }),
            )}
            {index !== null && (
              <line
                x1={pos(index)}
                x2={pos(index)}
                y2={H}
                stroke="var(--ui-text-subtle)"
                strokeDasharray="3 4"
              />
            )}
          </svg>
          {!bar &&
            series.map((r) =>
              r.lines.map((line) => {
                const dot =
                  line.length === 1
                    ? line[0]
                    : line.find((p) => p.i === (index ?? list.length - 1));
                return dot ? (
                  <i
                    key={r.key + dot.i}
                    aria-hidden
                    className={x.marker}
                    style={{
                      left: (pos(dot.i) / W) * 100 + "%",
                      top: (y(dot.v) / H) * 100 + "%",
                      background: r.color,
                    }}
                  />
                ) : null;
              }),
            )}
          <div className={x.axis} data-bar={bar} aria-hidden>
            {axis.map((i, n) => (
              <span
                key={i}
                style={{
                  left: (pos(i) / W) * 100 + "%",
                  transform:
                    bar || list.length === 1
                      ? "translateX(-50%)"
                      : n === 0
                        ? "none"
                        : n === axis.length - 1
                          ? "translateX(-100%)"
                          : "translateX(-50%)",
                }}
              >
                {dates[i]}
              </span>
            ))}
          </div>
          {index !== null && (
            <div
              className={x.tip}
              style={{
                left:
                  "clamp(0px, calc(" +
                  (pos(index) / W) * 100 +
                  (pos(index) > W / 2 ? "% - 180px" : "% + 12px") +
                  "), max(0px, 100% - 168px))",
              }}
            >
              <b>{dates[index]}</b>
              {series.map((r) => (
                <span key={r.key}>
                  <i style={{ background: r.color }} />
                  {r.label}{" "}
                  <strong>
                    {rates || rank ? display(list[index][r.key]) : formatPaise(list[index][r.key])}
                  </strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
