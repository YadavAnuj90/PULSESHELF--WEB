import PublicFrame from "@/components/PublicFrame";
import LeakageScanner from "@/components/LeakageScanner";
export const metadata = {
  title: "Upload One CSV & See Your Leaks in 2 Minutes | PulseShelf",
  description:
    "Drop one quick-commerce payout CSV and detect deduction shortfalls across Blinkit, Zepto, Swiggy Instamart, and Flipkart Minutes in 2 minutes.",
  alternates: { canonical: "/scanner" },
};
export default function Page() {
  return (
    <PublicFrame>
      <LeakageScanner solo />
    </PublicFrame>
  );
}
