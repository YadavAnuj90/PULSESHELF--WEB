import type { Metadata } from "next";
import AutonomousRadarPulse from "@/components/landing/AutonomousRadarPulse";
import EcosystemConstellation from "@/components/landing/EcosystemConstellation";
import ExecutionFlowGraph from "@/components/landing/ExecutionFlowGraph";
import FinalCtaFooter from "@/components/landing/FinalCtaFooter";
import GovernanceBand from "@/components/landing/GovernanceBand";
import FeatureTour from "@/components/landing/FeatureTour";
import HeroSection from "@/components/landing/HeroSection";
import LandingNavbar from "@/components/landing/LandingNavbar";
import LeakageEstimator from "@/components/landing/LeakageEstimator";
import LiveTelemetryTicker from "@/components/landing/LiveTelemetryTicker";
import PlatformPillars from "@/components/landing/PlatformPillars";
import ProblemBento from "@/components/landing/ProblemBento";
import RoleShowcase from "@/components/landing/RoleShowcase";

export const metadata: Metadata = {
  title:
    "PulseShelf — Every Rupee Shipped. Every Rupee Accounted For. | Quick-Commerce FinOps OS",
  description:
    "Reconcile Blinkit, Zepto, Swiggy Instamart, and Flipkart Minutes payouts in integer paise, audit deductions against commercial agreements, verify bank UTR recoveries, and protect true SKU-level profitability.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#050B0F] text-white selection:bg-emerald-500/25 selection:text-[#34D399]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "PulseShelf",
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            description:
              "Financial operating system for India's quick-commerce brands: permanent integer-paisa reconciliation ledger, commercial agreement verification, bank-UTR recovery tracking, and SKU-level profitability.",
          }),
        }}
      />

      {/* 1. Sticky Glassmorphic Navigation */}
      <LandingNavbar />

      <main>
        {/* 2. High-Conviction OG Hero + Auto-Running FinOps Command Preview */}
        <HeroSection />

        {/* 2b. Live Infinite FinOps Telemetry Ticker */}
        <LiveTelemetryTicker />
        <FeatureTour />

        {/* 3. The Silent Margin Bleed Strip */}
        <ProblemBento />

        {/* 3b. Interactive Margin Leakage & Recovery Simulator */}
        <LeakageEstimator />

        {/* 4. Interactive Visual #1 — Floating Ecosystem Constellation */}
        <EcosystemConstellation />

        {/* 5. Interactive Visual #2 — 3-Column Supply-to-Settlement Flow */}
        <ExecutionFlowGraph />

        {/* 6. Core Platform Capabilities — Auto-Touring 5-Pillar Deep-Dive */}
        <PlatformPillars />

        {/* 7. Interactive Visual #3 — Auto-Cycling Concentric FinOps Radar */}
        <AutonomousRadarPulse />

        {/* 8. Built for Founders, CAs & Ops Teams (with Live COGS Masking Toggle) */}
        <RoleShowcase />

        {/* 9. Financial Governance & Live SHA-256 Audit Chain Verifier */}
        <GovernanceBand />

        {/* 10. Public Leakage Scanner + Final CTA + Enterprise Footer */}
        <FinalCtaFooter />
      </main>
    </div>
  );
}
