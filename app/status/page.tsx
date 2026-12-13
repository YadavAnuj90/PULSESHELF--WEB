import PublicFrame, { Banner } from "@/components/PublicFrame";
import LiveStatus from "./LiveStatus";
import Link from "next/link";
export const metadata = {
  title: "System status | PulseShelf",
  alternates: { canonical: "/status" },
  description: "PulseShelf System status and workspace resources.",
};
export default function Page() {
  return (
    <PublicFrame>
      <Banner tag="Resources" title="System status" />
      <article className="article">
        <LiveStatus />
        <p>
          This checks connectivity from your browser to the API and a database read. Payment, email,
          queue and marketplace providers are outside this check.
        </p>
      </article>
    </PublicFrame>
  );
}
