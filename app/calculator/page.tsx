import PublicFrame from "@/components/PublicFrame";
import Opportunity from "@/components/Opportunity";
import ValueCalculator from "@/components/ValueCalculator";
export const metadata = {
  title: "Opportunity and ROI calculator | PulseShelf",
  alternates: { canonical: "/calculator" },
};
export default function Page() {
  return (
    <PublicFrame>
      <Opportunity solo />
      <div className="wrap blockSpace">
        <ValueCalculator />
      </div>
    </PublicFrame>
  );
}
