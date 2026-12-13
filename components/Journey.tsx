"use client";
import Link from "next/link";
import { useState } from "react";
import { products, solutions, connections } from "@/lib/showcase";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Warehouse,
  ShoppingBag,
  Files,
  Landmark,
  GitCompareArrows,
  FolderCheck,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
export function Example({ slug }: { slug: string }) {
  const p = products.find((p) => p.slug === slug) ?? products[0];
  return (
    <section className="ledger" aria-label="Illustrative workflow">
      <div className="ledgerTop">
        <p.icon size={21} />
        <b>{p.name}</b>
        <span className="demoTag">Demo</span>
      </div>
      <div className="ledgerBody">
        {p.rows.map(([name, ref, n]) => (
          <div key={name}>
            <span>
              {name}
              <small>{ref}</small>
            </span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="ledgerTotal">
        <Check size={19} />
        {p.result}
      </div>
    </section>
  );
}
export function Tour() {
  const [idx, set] = useState(0),
    p = products[idx];
  return (
    <section id="products" className="blockSpace wrap">
      <div className="kicker">Inside PulseShelf</div>
      <h2>
        One workspace for <em>every handoff.</em>
      </h2>
      <div className="tour">
        <div className="tourLinks">
          {products.map((x, i) => (
            <button key={x.slug} onClick={() => set(i)} aria-pressed={idx === i}>
              <x.icon size={18} />
              {x.name}
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <div className="tourPanel" aria-live="polite">
          <div>
            <h3>{p.line}</h3>
            <p>{p.body}</p>
            <Link className="textLink" href={"/product/" + p.slug}>
              Explore workflow <ArrowRight size={16} />
            </Link>
          </div>
          <Example slug={p.slug} />
        </div>
      </div>
    </section>
  );
}
const steps = [
  {
    icon: Warehouse,
    title: "Dispatch",
    text: "Start with the SKU master, purchase order and batch expiry. Connect each dispatch to its advance shipping notice.",
  },
  {
    icon: ShoppingBag,
    title: "Receipt",
    text: "Compare quantities on the goods receipt note with the dispatch and proof of delivery. Review damage, expiry and missing units.",
  },
  {
    icon: Files,
    title: "Invoice",
    text: "Compare agreed prices and charges with invoices, debit notes and credit notes. Flag duplicate references for investigation.",
  },
  {
    icon: Landmark,
    title: "Settlement",
    text: "Trace the payment advice to the bank’s UTR. Check outstanding balances before posting accounting entries.",
  },
  {
    icon: GitCompareArrows,
    title: "Reconcile",
    text: "Trace each gap to a PO, SKU and settlement. Check fees, returns and credits before deciding whether to dispute it.",
  },
  {
    icon: FolderCheck,
    title: "Claim",
    text: "Attach the invoice, goods receipt and delivery proof. Assign the case, check its deadline and request a review.",
  },
];
export function Journey() {
  const [index, set] = useState(1);
  return (
    <section id="flow" className="blockSpace deep">
      <div className="wrap">
        <div className="kicker">From dispatch to deposit</div>
        <h2>
          Where did the difference <em>begin?</em>
        </h2>
        <div className="chain">
          {steps.map((s, i) => (
            <button key={s.title} aria-pressed={index === i} onClick={() => set(i)}>
              <span>
                <s.icon />
              </span>
              {s.title}
            </button>
          ))}
        </div>
        <div className="chainDetail" aria-live="polite">
          <b>0{index + 1} / 06</b>
          <p>{steps[index].text}</p>
          <button className="textLink" onClick={() => set((index + 1) % 6)}>
            Next step <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}
export function Directory({ kind }: { kind: "solutions" | "integrations" | "product" }) {
  const list = kind === "product" ? products : kind === "solutions" ? solutions : connections;
  return (
    <div className="directory">
      {list.map((x) => (
        <Link key={x.slug} href={"/" + kind + "/" + x.slug}>
          <x.icon size={22} />
          <span>
            {x.name}
            <small>{x.line}</small>
          </span>
          <ArrowUpRight size={17} />
        </Link>
      ))}
    </div>
  );
}
const checks = [
  [
    "Short receipts",
    "Compare ordered, accepted and invoiced units. Check the GRN and delivery proof to distinguish a shortage from a posting error.",
  ],
  [
    "Duplicate deductions",
    "Look for a repeated debit note and verify whether a credit already reversed it. Investigate duplicate references before raising a claim.",
  ],
  [
    "Unmatched settlements",
    "Trace each payment to its bank reference and allocate partial receipts. A missing UTR can leave a paid invoice looking overdue.",
  ],
  [
    "Dispute deadlines",
    "Use recorded case deadlines to prioritize evidence collection. Scheduled rules can prepare follow-ups, with independent approval for messages and claim drafts.",
  ],
];
export function Checks() {
  const [i, set] = useState(0);
  return (
    <section className="blockSpace wrap split">
      <div>
        <div className="kicker">Revenue assurance</div>
        <h2>
          Find the reason <em>behind the gap.</em>
        </h2>
        <p className="lede">
          A lower deposit can mean missing stock, an unexpected fee or a credit still in transit.
          Follow the records before filing a claim.
        </p>
        <Link className="textLink" href="/product/deductions">
          See deduction review <ArrowRight size={16} />
        </Link>
      </div>
      <div className="folds">
        {checks.map(([k, v], n) => (
          <div key={k}>
            <button aria-expanded={i === n} onClick={() => set(i === n ? -1 : n)}>
              <span>0{n + 1}</span>
              {k}
              <span>{n === i ? "−" : "+"}</span>
            </button>
            {n === i && <p>{v}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
export function Assurance() {
  return (
    <div className="trustLine wrap">
      <ShieldCheck />
      <div>
        <h3>Keep approvals in your hands.</h3>
        <p>
          Use role limits, two-factor authentication and audit exports to review who can act on your
          records.
        </p>
      </div>
      <Link href="/trust" className="textLink">
        Trust centre <ArrowRight size={16} />
      </Link>
    </div>
  );
}
