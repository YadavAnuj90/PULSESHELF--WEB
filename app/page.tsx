import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import EcosystemConstellation from "@/components/landing/EcosystemConstellation";
import ExecutionFlowGraph from "@/components/landing/ExecutionFlowGraph";
import AutonomousRadarPulse from "@/components/landing/AutonomousRadarPulse";
import ServicesShowcase from "@/components/ServicesShowcase";
import LeakageScanner from "@/components/LeakageScanner";
import CompetitorCompare from "@/components/CompetitorCompare";
import FaqSection from "@/components/FaqSection";
import Scanner from "@/components/Scanner";
import Footer from "@/components/Footer";
import styles from "@/components/landing/home.module.css";

export default function Page() {
  return (
    <div className={styles.page}>
      <Navbar />
      <main>
        <Hero />
        <ServicesShowcase />
        <LeakageScanner />
        <EcosystemConstellation />
        <ExecutionFlowGraph />
        <AutonomousRadarPulse />
        <CompetitorCompare />
        <FaqSection />
        <Scanner />
      </main>
      <Footer />
    </div>
  );
}
