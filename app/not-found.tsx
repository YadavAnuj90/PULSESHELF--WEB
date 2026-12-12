import Link from "next/link";
import StatusPage from "@/components/StatusPage";

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="This page went out of stock"
      body="The page you're looking for doesn't exist or has moved. Let's get you back to PulseShelf."
    >
      <Link href="/" className="btn-brand rounded-xl px-6 py-3 text-sm">
        Back to home
      </Link>
      <Link href="/contact" className="btn-outline rounded-xl px-6 py-3 text-sm">
        Contact support
      </Link>
    </StatusPage>
  );
}
