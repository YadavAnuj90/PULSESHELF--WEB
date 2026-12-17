"use client";
import { useEffect, useState } from "react";
import { BenchTable, measure, labels, type Observation } from "@/components/BenchmarkGuide";
export default function Research() {
  const [rows, set] = useState<Observation[]>(),
    [error, fail] = useState(false),
    [quarter, select] = useState(""),
    [category, choose] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/research", { cache: "no-store", credentials: "omit" })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((x) => {
        if (live) set(x.reports);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, []);
  if (error) return <p role="alert">Research is temporarily unavailable.</p>;
  if (!rows) return <p role="status">Loading quarterly releases…</p>;
  if (!rows.length)
    return (
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
        <h2 className="text-xl font-semibold">No approved releases yet</h2>
        <p className="mt-2 max-w-2xl text-slate-600">
          Reports appear after independent review and contribution checks. Each published figure
          needs data from at least ten independent groups.
        </p>
      </section>
    );
  const periods = [...new Set(rows.map((x) => x.quarter))].sort().reverse();
  const filtered = rows.filter(
    (x) => x.quarter === (quarter || periods[0]) && (!category || category === x.category),
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <select
          className="rounded-lg border p-3"
          aria-label="Quarter"
          value={quarter || periods[0]}
          onChange={(e) => select(e.target.value)}
        >
          {periods.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="rounded-lg border p-3"
          aria-label="Category"
          value={category}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All categories</option>
          {[...new Set(rows.map((x) => x.category))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {[
        [
          "Marketplace performance",
          "commission",
          "deductions",
          "settlementDays",
          "recovery",
          "leakage",
        ],
        ["Supply and advertising", "returns", "rejection", "onTime", "roas"],
        ["Growth and seasonality", "growth", "firstMonth", "secondMonth", "thirdMonth"],
        ["City availability", "availability"],
      ].map(([title, ...keys]) => (
        <section className="space-y-3 rounded-xl border p-4" key={title}>
          <h2 className="font-semibold">{title}</h2>
          <BenchTable
            head={["Category", "Marketplace", ...keys.map((k) => labels[k])]}
            rows={filtered
              .filter((x) => keys.some((k) => x.values[k] != null))
              .map((x) => [
                x.category,
                [x.platform, x.city].filter(Boolean).join(" · "),
                ...keys.map((k) => measure(k, x.values[k])),
              ])}
          />
        </section>
      ))}
    </div>
  );
}
