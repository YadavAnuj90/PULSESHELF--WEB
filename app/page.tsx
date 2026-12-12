import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Problem from "@/components/Problem";
import HowItWorks from "@/components/HowItWorks";
import ServicesShowcase from "@/components/ServicesShowcase";
import LeakageScanner from "@/components/LeakageScanner";
import FeatureBento from "@/components/FeatureBento";
import CompetitorCompare from "@/components/CompetitorCompare";
import Audience from "@/components/Audience";
import PricingSection from "@/components/PricingSection";
import FaqSection from "@/components/FaqSection";
import Scanner from "@/components/Scanner";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Marquee />
        <Problem />
        <HowItWorks />
        <ServicesShowcase />
        <LeakageScanner />
        <FeatureBento />
        <CompetitorCompare />
        <Audience />
        <PricingSection />
        <FaqSection />
        <Scanner />
      </main>
      <Footer />
    </>
  );
}
