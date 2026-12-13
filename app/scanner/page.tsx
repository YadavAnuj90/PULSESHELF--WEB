import PublicFrame from "@/components/PublicFrame";
import LeakageScanner from "@/components/LeakageScanner";
export const metadata = {
  title: "Free payout scanner | PulseShelf",
  alternates: { canonical: "/scanner" },
};
export default function Page() {
  return (
    <PublicFrame>
      <LeakageScanner solo />
    </PublicFrame>
  );
}
