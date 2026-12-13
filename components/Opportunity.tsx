"use client";
import { useState } from "react";
const money = (v: number) =>
  v.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export default function Opportunity({ solo = false }: { solo?: boolean }) {
  const [values, set] = useState(["2500000", "1.5", "40", "24", "500", "25"]);
  const [payout, gap, share, hours, cost, time] = values.map(Number);
  const discrepancy = (payout * gap) / 100,
    recovery = (discrepancy * share) / 100,
    saved = (hours * time) / 100;
  const valid = values.every(
    (x, i) =>
      x.trim() && Number.isFinite(+x) && +x >= 0 && +x <= ([1, 2, 5].includes(i) ? 100 : 1e10),
  );
  const Title = solo ? "h1" : "h2";
  return (
    <section className="blockSpace tint">
      <div className="wrap">
        <div className="kicker">Opportunity calculator</div>
        <Title className="headline">
          What could you <em>recover?</em>
        </Title>
        <div className="opportunity">
          <div className="fields">
            {[
              "Monthly payouts (₹)",
              "Estimated discrepancy (%)",
              "Recoverable share (%)",
              "Monthly review hours",
              "Hourly cost (₹)",
              "Time saved (%)",
            ].map((x, i) => (
              <label key={x}>
                {x}
                <input
                  type="number"
                  min={0}
                  max={[1, 2, 5].includes(i) ? 100 : 1e10}
                  step="any"
                  value={values[i]}
                  onChange={(e) => set(values.map((n, j) => (i === j ? e.target.value : n)))}
                />
              </label>
            ))}
          </div>
          <output aria-live="polite">
            {valid ? (
              <>
                <small>Annual opportunity · illustrative</small>
                <b>{money((recovery + saved * cost) * 12)}</b>
                <div>
                  Monthly discrepancies <span>{money(discrepancy)}</span>
                </div>
                <div>
                  Potential recovery <span>{money(recovery)}</span>
                </div>
                <div>
                  Time saved{" "}
                  <span>
                    {+saved.toFixed(2)} h · {money(saved * cost)}
                  </span>
                </div>
              </>
            ) : (
              "Use positive values or zero and percentages up to 100."
            )}
          </output>
        </div>
        <p className="mathNote">
          Example inputs. Monthly payouts × discrepancy rate × recoverable share, plus the value of
          hours saved, multiplied by 12. Excludes fees. Actual results vary.
        </p>
      </div>
    </section>
  );
}
