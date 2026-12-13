"use client";
import { useState } from "react";
export default function ValueCalculator() {
  const [v, set] = useState(["", "", "", ""]);
  const [cash, hours, rate, cost] = v.map(Number);
  const net = cash + hours * rate - cost;
  return (
    <section className="space-y-4 rounded-2xl bg-emerald-950 p-6 text-white">
      <h2 className="text-xl font-semibold">Estimate monthly ROI</h2>
      <p>
        Enter incremental recoveries and time saved. Use a monthly cost including subscription and
        implementation. Estimates depend on your inputs.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {["Recovered ₹", "Hours saved", "Hourly cost ₹", "Monthly cost ₹"].map((label, i) => (
          <label key={i} className="grid gap-1">
            {label}
            <input
              className="min-w-0 rounded-lg bg-white p-2 text-slate-900"
              type="number"
              min="0"
              step="any"
              value={v[i]}
              onChange={(e) => set(v.map((x, j) => (i === j ? e.target.value : x)))}
            />
          </label>
        ))}
      </div>
      <output aria-live="polite">
        {v.every((x) => x !== "" && +x >= 0 && +x <= 1e10) && cost > 0
          ? "Net benefit ₹" +
            net.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
            " · ROI " +
            ((100 * net) / cost).toFixed(1) +
            "%"
          : "Enter four nonnegative values and a positive monthly cost."}
      </output>
      <p className="text-sm">
        Net benefit equals recoveries plus saved hours × hourly cost less monthly cost. ROI divides
        that benefit by monthly cost.
      </p>
    </section>
  );
}
