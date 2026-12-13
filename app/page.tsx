import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import { Tour, Journey, Directory, Assurance, Checks } from "@/components/Journey";
import LeakageScanner from "@/components/LeakageScanner";
import Opportunity from "@/components/Opportunity";
import Scanner from "@/components/Scanner";
import CompetitorCompare from "@/components/CompetitorCompare";
import Link from "next/link";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (
    <>
      <Navbar />
      <main className="studio">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "PulseShelf",
              applicationCategory: "FinanceApplication",
              operatingSystem: "Web",
              description: "Reconcile quick-commerce orders, receipts and payouts in India.",
            }),
          }}
        />
        <Hero />
        <Checks />
        <LeakageScanner />
        <Tour />
        <Journey />
        <section className="blockSpace wrap" id="ecosystem">
          <div className="kicker">Integrations</div>
          <h2>
            From the marketplace <em>to your books.</em>
          </h2>
          <Directory kind="integrations" />
        </section>
        <Opportunity />
        <section className="blockSpace wrap">
          <div className="kicker">Solutions</div>
          <h2>
            One record. <em>Different perspectives.</em>
          </h2>
          <Directory kind="solutions" />
        </section>
        <CompetitorCompare />
        <Assurance />
        <section className="priceLine">
          <div className="wrap">
            <h3>Start with a 14-day pilot.</h3>
            <Link href="/pricing" className="psBtn outlined">
              Compare plans ↗
            </Link>
          </div>
        </section>
        <Scanner />
      </main>
      <Footer />
    </>
  );
}
