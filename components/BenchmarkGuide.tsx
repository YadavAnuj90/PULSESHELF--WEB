export type Measures = Partial<Record<string, number>>;
export type Observation = {
  quarter: string;
  category: string;
  platform: string;
  city?: string;
  values: Measures;
};
export const labels: Record<string, string> = {
  commission: "Commission",
  deductions: "Deductions",
  settlementDays: "Settlement days",
  recovery: "Recovery",
  returns: "Returns",
  rejection: "Rejection",
  roas: "Ad return",
  onTime: "On time",
  leakage: "Leakage",
  growth: "Quarterly growth",
  availability: "Availability",
  firstMonth: "Month 1 share",
  secondMonth: "Month 2 share",
  thirdMonth: "Month 3 share",
};
export function measure(key: string, value?: number | null) {
  return value == null
    ? "—"
    : value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
        (key === "roas" ? "×" : key === "settlementDays" ? " days" : "%");
}
export function Methodology() {
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
      <summary className="cursor-pointer font-semibold">
        How we calculate and protect these figures
      </summary>
      <div className="mt-4 space-y-3 leading-6">
        <p>
          These quarterly comparisons describe participating Indian workspaces. They do not
          represent the entire market. Owners select one category for their whole workspace. Periods
          use Indian business dates.
        </p>
        <p>
          Publication requires separate privacy and competition review references, owner
          authorization, a fixed group list and at least 90 days after quarter end. Each metric
          needs ten independent contributors in its category, marketplace and, where applicable,
          city. Each contributor has equal weight. We round the median to whole percentage points,
          whole days or half a turn of ad return. Missing metrics are shown as dashes. No individual
          contract terms, sales amounts or company identifiers are published.
        </p>
        <p>
          Commission and gross less net deductions use gross payout sales as the denominator. Growth
          compares gross sales with the previous quarter. Monthly shares divide each month’s gross
          by the quarter total. Leakage divides recorded discrepancy value by gross sales. Recovery
          uses the recovered share of those claims at measurement. Claims follow document date or
          creation date when missing.
        </p>
        <p>
          Settlement days average the interval from a sale to the final remittance advice clearing
          the invoice. Reversed and reopened balances are excluded. Returns divide return-to-vendor
          units by sold plus returned units in sale-or-return snapshots, grouped by import date.
          Rejection uses rejected over invoiced receipt units. On-time delivery uses received
          shipments delivered by appointment.
        </p>
        <p>
          Ad return divides reported paid sales by spend. City availability is the share of in-stock
          observations among own-brand shelf observations with known stock in supported cities.
        </p>
      </div>
    </details>
  );
}
export function BenchTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums">
        <thead>
          <tr>
            {head.map((h) => (
              <th
                className="whitespace-nowrap bg-slate-50 p-3 text-xs font-semibold text-slate-600"
                key={h}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100">
              {r.map((v, j) => (
                <td key={j} className="min-w-24 p-3 align-top">
                  {v ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="text-sm text-slate-500">No observations for this selection.</p>
  );
}
