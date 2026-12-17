import PublicFrame, { Banner, Callout } from "@/components/PublicFrame";
import { Journey, Assurance } from "@/components/Journey";
export const metadata = { title: "About PulseShelf", alternates: { canonical: "/about" } };
export default function Page() {
  return (
    <PublicFrame>
      <Banner
        tag="About PulseShelf"
        title="Where inventory operations meet financial truth."
        intro="PulseShelf unifies the quick-commerce lifecycle for Indian brands, ops teams, and Chartered Accountants—linking every SKU batch and purchase order directly to hub receipts, GST filings, and realized bank settlements."
      />
      <Journey />
      <Assurance />
      <Callout />
    </PublicFrame>
  );
}
