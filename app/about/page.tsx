import PublicFrame, { Banner, Callout } from "@/components/PublicFrame";
import { Journey, Assurance } from "@/components/Journey";
export const metadata = { title: "About PulseShelf", alternates: { canonical: "/about" } };
export default function Page() {
  return (
    <PublicFrame>
      <Banner
        tag="About PulseShelf"
        title="Where warehouse records meet finance."
        intro="PulseShelf helps Indian brands, suppliers and their finance partners follow goods from dispatch to payment. A single purchase order connects the people who shipped the stock, checked the receipt and closed the books."
      />
      <Journey />
      <Assurance />
      <Callout />
    </PublicFrame>
  );
}
