import type { Metadata } from "next";
import AutonomousRadarPulse from "@/components/landing/AutonomousRadarPulse";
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
    "PulseShelf — From SKU & PO Control to Bank-Verified Settlement | Quick-Commerce OS",
  description:
    "Unify SKUs, FEFO batches, purchase orders, hub GRN billing, deduction recovery, GSTR-2B/8/26AS tax tie-outs, and bank UTR settlements across Blinkit, Zepto, Instamart, and Minutes.",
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

        {/* 4. Interactive Visual — 3-Column Supply-to-Settlement Flow */}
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
