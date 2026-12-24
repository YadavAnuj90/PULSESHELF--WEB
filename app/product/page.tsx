import type { Metadata } from "next";
import FinalCtaFooter from "@/components/landing/FinalCtaFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import ProductsExperience from "@/components/landing/ProductsExperience";

export const metadata: Metadata = {
  title:"Products — Growth Intelligence and Finance | PulseShelf",
  description:"Track product availability by PIN code and dark store, compare search rank and competitor prices, and review ad ROAS across Blinkit, Zepto, Instamart and BigBasket.",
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
