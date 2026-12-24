"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readConsentCookie, writeConsentCookie } from "./analytics";

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (readConsentCookie() === "unset") {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  function choose(choice: "accepted" | "declined") {
    writeConsentCookie(choice);
    setVisible(false);
  }

  return (
    <aside
      role="region"
      aria-label="Cookie and analytics consent"
      className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-[680px] rounded-[10px] border p-4 shadow-xl sm:right-6 sm:left-auto"
      style={{
        borderColor: "var(--rule-strong)",
        backgroundColor: "var(--surface)",
        marginBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
          PulseShelf uses zero third-party ad trackers. With your consent under DPDP, we log
          first-party product events (scanner runs and CTA clicks) to improve onboarding.{" "}
          <Link href="/privacy" className="underline underline-offset-2" style={{ color: "var(--text)" }}>
            Privacy policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => choose("declined")}
            className="ledger-btn-secondary !min-h-[44px] !px-3.5 !text-xs"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="ledger-btn-primary !min-h-[44px] !px-3.5 !text-xs"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
