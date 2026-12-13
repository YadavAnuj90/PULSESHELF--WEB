"use client";
import { useState, useId } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  Check,
  FileText,
  Landmark,
  ScanLine,
  PackageCheck,
  ChevronDown,
  ChartSpline,
  FolderCheck,
  TriangleAlert,
} from "lucide-react";
export function Lines() {
  return (
    <svg
      className="silk"
      viewBox="0 0 1500 700"
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 50 }, (_, i) => (
        <path
          key={i}
          d={
            "M-80 " +
            (445 + i * 4) +
            " C 350 " +
            (880 - i * 6) +
            " 555 " +
            (210 + i * 11) +
            " 908 " +
            (438 + i * 3) +
            " S 1350 " +
            (60 + i * 10) +
            " 1580 " +
            (145 + i * 6)
          }
          stroke="currentColor"
          strokeWidth=".8"
        />
      ))}
    </svg>
  );
}
const samples = [
  {
    month: "November",
    expected: "₹12,48,000",
    actual: "₹12,23,150",
    diff: "₹24,850",
    invoices: 128,
    refs: 6,
    short: "₹18,200",
    fee: "₹6,650",
    points: [8, 14, 12, 24, 21, 38, 35, 50, 44, 52, 68, 62, 65, 80, 77, 92],
  },
  {
    month: "October",
    expected: "₹10,72,500",
    actual: "₹10,58,300",
    diff: "₹14,200",
    invoices: 111,
    refs: 4,
    short: "₹10,000",
    fee: "₹4,200",
    points: [6, 21, 24, 18, 25, 39, 32, 36, 50, 55, 46, 65, 77, 72, 81, 90],
  },
];
export default function PayoutView() {
  const [idx, choose] = useState(0),
    [review, show] = useState(false),
    s = samples[idx],
    id = useId();
  const line = (gap: number) =>
    s.points
      .map((v, i) => (i ? "L" : "M") + i * 32 + "," + (114 - v - (i ? gap * (i / 15 + 0.21) : 0)))
      .join(" ");
  return (
    <div className="stage">
      <section className="payout" aria-label="Interactive example payout">
        <div className="pvTop">
          <span className="pvIcon">
            <ChartSpline size={19} />
          </span>
          <strong>{review ? "Claim review" : "Payout overview"}</strong>
          <span className="demoTag">Demo</span>
          <label>
            <select value={idx} aria-label="Demo period" onChange={(e) => choose(+e.target.value)}>
              {samples.map((x, i) => (
                <option key={x.month} value={i}>
                  {x.month}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </label>
        </div>
        {!review ? (
          <>
            <div className="amounts">
              {[
                ["Expected payout", s.expected],
                ["Bank settlement", s.actual],
              ].map(([title, n]) => (
                <div key={title}>
                  <small>
                    <i />
                    {title}
                  </small>
                  <b>{n}</b>
                </div>
              ))}
            </div>
            <div className="plot">
              <svg
                viewBox="0 0 480 128"
                role="img"
                aria-label="Illustrative settlement trend below expected payout"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#16bc86" stopOpacity=".22" />
                    <stop offset="1" stopColor="#19bd86" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                {[14, 46, 78, 110].map((y) => (
                  <path key={y} d={"M0 " + y + "h480"} stroke="#d7e5e1" strokeDasharray="3 4" />
                ))}
                <path d={line(14) + "V128H0Z"} fill={"url(#" + id + ")"} />
                <path
                  key={idx}
                  className="trace"
                  pathLength="1"
                  d={line(14)}
                  stroke="#008560"
                  strokeWidth="3"
                  fill="none"
                  strokeLinejoin="round"
                />
                <path
                  d={line(0)}
                  stroke="#6995b6"
                  strokeWidth="2.4"
                  strokeDasharray="6 4"
                  fill="none"
                  strokeLinejoin="round"
                />
                <circle
                  cx="479"
                  cy={114 - s.points[15] - 16.94}
                  r="8"
                  fill="#019766"
                  opacity=".18"
                />
                <circle cx="479" cy={114 - s.points[15] - 16.94} r="4" fill="#00835b" />
                <circle cx="479" cy={114 - s.points[15]} r="3.6" fill="#6995b6" />
              </svg>
              <div>
                {[1, 7, 14, 21, idx ? 31 : 30].map((d) => (
                  <span key={d}>
                    {s.month.slice(0, 3)} {d}
                  </span>
                ))}
              </div>
            </div>
            <div className="pvRows">
              <div>
                <FileText />
                {s.invoices} invoices matched <Check />
              </div>
              <div>
                <Landmark />
                Bank UTR verified <Check />
              </div>
              <div>
                <PackageCheck />
                {s.refs} deductions flagged <TriangleAlert />
              </div>
            </div>
          </>
        ) : (
          <div className="evidence">
            <h3>Potential claim · {s.diff}</h3>
            <p>Check the receiving record and fee schedule before submitting a claim.</p>
            <div>
              Short receipts <b>{s.short}</b>
            </div>
            <div>
              Fee differences <b>{s.fee}</b>
            </div>
            <div>
              <FolderCheck size={19} />
              Example evidence pack
            </div>
            <p>Invoice, goods receipt, debit note and bank reference</p>
          </div>
        )}
      </section>
      <button className="floatGap" onClick={() => show(!review)} aria-expanded={review}>
        <span className="gapIcon">{review ? <ArrowLeft /> : <ScanLine />}</span>
        <span>
          <small>{review ? "Back to" : "Payout gap"}</small>
          <b>{review ? "Overview" : s.diff}</b>
        </span>
        <ArrowUpRight size={17} />
      </button>
    </div>
  );
}
