import PublicFrame, { Banner } from "@/components/PublicFrame";
import { Methodology } from "@/components/BenchmarkGuide";
import Research from "./Research";
export const metadata = {
  title: "Indian quick-commerce research | PulseShelf",
  alternates: { canonical: "/research" },
};
export default function Page() {
  return (
    <PublicFrame>
      <Banner
        tag="Industry research"
        title="India’s quick-commerce benchmarks"
        intro="Quarterly comparisons from authorized historical observations across participating brands."
      />
      <div className="wrap space-y-6 py-10">
        <Research />
        <Methodology />
      </div>
    </PublicFrame>
  );
}
