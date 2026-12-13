import type { Metadata } from "next";
import FinalCtaFooter from "@/components/landing/FinalCtaFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import ServicesExperience from "@/components/landing/ServicesExperience";

export const metadata: Metadata = {
  title: "Services — FinOps Onboarding & 90-Day Leakage Audits | PulseShelf",
  description:
    "White-glove quick-commerce FinOps services: 90-day historical Blinkit/Zepto/Instamart leakage audits, rate-card onboarding, CA TallyPrime & Zoho setup, and multi-brand agency rollouts.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-[#050B0F] text-white selection:bg-emerald-500/25 selection:text-[#34D399]">
      <LandingNavbar />
      <main>
        <ServicesExperience />
        <FinalCtaFooter />
      </main>
    </div>
  );
}
