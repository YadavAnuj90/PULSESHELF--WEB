import Navbar from "./Navbar";
import Footer from "./Footer";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Lines } from "./PayoutView";
export default function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="studio">{children}</main>
      <Footer />
    </>
  );
}
export function Banner({ title, tag, intro }: { title: string; tag: string; intro?: string }) {
  return (
    <section className="banner">
      <Lines />
      <div className="wrap">
        <div className="kicker">{tag}</div>
        <h1>{title}</h1>
        {intro && <p className="lede">{intro}</p>}
      </div>
    </section>
  );
}
export function Callout() {
  return (
    <section className="priceLine">
      <div className="wrap">
        <h3>What’s missing from your last payout?</h3>
        <Link className="psBtn solid" href="/signup">
          Start free pilot <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}
