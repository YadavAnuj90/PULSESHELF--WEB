import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import PublicFrame, { Callout } from "@/components/PublicFrame";

import PricingSection from "@/components/PricingSection";

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing and plans | PulseShelf",
  description:
    "Compare PulseShelf plans for quick-commerce brands, agencies and accountants. See monthly and annual pricing in INR and start a free 14-day pilot.",
};

const questions = [
  [
    "What happens during the free pilot?",
    "Start a workspace without a credit card or request an audit of last month’s Blinkit and Zepto files. The 14-day pilot lets you review deductions and prepare claims.",
  ],
  [
    "How does annual billing work?",
    "The annual option shows the monthly equivalent and the full price for twelve months. Savings are calculated against twelve monthly payments on the same plan.",
  ],
  [
    "Is GST included in the price?",
    "All prices are in Indian rupees before GST. The monthly prices, annual totals and savings shown here exclude GST.",
  ],
  [
    "Which plan fits a team managing multiple brands?",
    "Agency & CA Partner supports up to 20 brand workspaces with role-based access and client reporting. If you manage more than 20 brands, contact the team to discuss your setup.",
  ],
];

export default function Pricing() {
  return (
    <PublicFrame>
      <PricingSection />
      <div className="wrap blockSpace split faq">
        <h2>Pricing questions</h2>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
      <Callout />
    </PublicFrame>
  );
}
