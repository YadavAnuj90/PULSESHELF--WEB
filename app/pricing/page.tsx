import type { Metadata } from "next";
import FinalCtaFooter from "@/components/landing/FinalCtaFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import PricingExperience from "@/components/landing/PricingExperience";

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing & Plans (INR) | PulseShelf",
  description:
    "Transparent INR pricing for Indian quick-commerce brands, CFOs, Chartered Accountants, and agencies. Compare Growth, Scale, and 1-to-20 Brand Agency Partner plans.",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#050B0F] text-white selection:bg-emerald-500/25 selection:text-[#34D399]">
      <LandingNavbar />
      <main>
        <PricingExperience />
        <FinalCtaFooter />
      </main>
    </div>
  );
}
