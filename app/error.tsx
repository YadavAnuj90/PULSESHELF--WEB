"use client";

import { useEffect } from "react";
import Link from "next/link";
import StatusPage from "@/components/StatusPage";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="500"
      title="Something went wrong"
      body="An unexpected error occurred. Try again or return to the home page."
    >
      <button onClick={reset} className="btn-brand rounded-xl px-6 py-3 text-sm">
        Try again
      </button>
      <Link href="/" className="btn-outline rounded-xl px-6 py-3 text-sm">
        Back to home
      </Link>
    </StatusPage>
  );
}
