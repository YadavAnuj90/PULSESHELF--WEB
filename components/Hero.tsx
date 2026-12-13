import Link from "next/link";
import { ArrowRight, ScanLine, Check, Activity } from "lucide-react";
import PayoutView, { Lines } from "./PayoutView";
export default function Hero() {
  return (
    <>
      <section className="flagship">
        <Lines />
        <div className="wrap heroGrid">
          <div className="pitch">
            <div className="kicker">
              <Activity size={17} />
              Quick-commerce finance
            </div>
            <h1>
              Every payout.
              <br />
              <em>Accounted for.</em>
            </h1>
            <p>
              Match purchase orders, invoices and warehouse receipts to bank settlements. Spot
              deductions and build evidence-backed claims across quick commerce.
            </p>
            <div className="ctaRow">
              <Link href="/signup" className="psBtn solid">
                Start free pilot <ArrowRight size={18} />
              </Link>
              <Link href="#scanner" className="psBtn outlined">
                <ScanLine size={19} />
                Try free payout scanner
              </Link>
            </div>
            <div className="fine">
              <Check />
              14-day free pilot <span />
              <Check />
              No credit card required
            </div>
          </div>
          <PayoutView />
        </div>
      </section>
      <section className="channelStrip">
        <div className="wrap">
          <p>Reconcile marketplace files from</p>
          <div className="channelNames">
            <Link href="/integrations/blinkit" className="bk">
              blink<span>it</span>
            </Link>
            <Link href="/integrations/zepto" className="zp">
              zepto
            </Link>
            <Link href="/integrations/instamart" className="im">
              <small>swiggy</small>instamart
            </Link>
            <Link href="/integrations/minutes" className="fk">
              <small>Flipkart</small>Minutes
            </Link>
            <Link href="/integrations/bigbasket" className="bb">
              <b>bb</b>bigbasket
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
