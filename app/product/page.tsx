import type { Metadata } from "next";
import FinalCtaFooter from "@/components/landing/FinalCtaFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import ProductsExperience from "@/components/landing/ProductsExperience";

export const metadata: Metadata = {
  title: "Products — Quick-Commerce FinOps Suite | PulseShelf",
  description:
    "Explore PulseShelf's six integrated FinOps engines: 3-Way Match & Bank UTRs, Commercial Agreement Audits, Claims Recovery OS, CA Statutory Tax Tie-Out, True SKU P&L, and FEFO Supply Gates.",
  alternates: { canonical: "/product" },
};

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-[#050B0F] text-white selection:bg-emerald-500/25 selection:text-[#34D399]">
      <LandingNavbar />
      <main>
        <ProductsExperience />
        <FinalCtaFooter />
      </main>
    </div>
  );
}
