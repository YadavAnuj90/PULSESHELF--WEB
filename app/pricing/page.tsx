import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PricingSection from "@/components/PricingSection";
import styles from "@/components/landing/home.module.css";

export const metadata: Metadata = {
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
    "How does the ₹50,000 guarantee work?",
    "If the one-month audit identifies less than ₹50,000 in leakage, your first month is free. The threshold measures the amount identified in the audit. Actual recoveries can vary.",
  ],
  [
    "Which plan fits a team managing multiple brands?",
    "Agency & CA Partner supports up to 20 brand workspaces with role-based access and client reporting. If you manage more than 20 brands, contact the team to discuss your setup.",
  ],
];

export default function PricingPage() {
  return (
    <div className={styles.page} id="top">
      <Navbar />
      <main>
        <PricingSection />
        <section className="mx-auto grid max-w-[1224px] gap-8 px-5 py-16 sm:px-8 md:grid-cols-[1fr_1.6fr] md:py-24">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-.045em] md:text-4xl">
              Pricing questions
            </h2>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
            >
              Talk to our team <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="border-t border-slate-200">
            {questions.map(([question, answer]) => (
              <details key={question} name="pricing-faq" className="group border-b border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
                  {question}
                  <Plus size={19} className="shrink-0 text-emerald-700 group-open:rotate-45" />
                </summary>
                <p className="max-w-xl pb-6 text-sm leading-relaxed text-slate-600">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
