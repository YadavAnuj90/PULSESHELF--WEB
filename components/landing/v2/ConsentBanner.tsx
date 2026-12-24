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
      className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-[680px] rounded-[10px] border p-4 shadow-2xl sm:right-6 sm:left-auto"
      style={{
        borderColor: "var(--v2-edge)",
        backgroundColor: "var(--v2-surface)",
        marginBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed" style={{ color: "var(--v2-muted)" }}>
          PulseShelf loads zero third-party ad trackers. With your consent under DPDP, we record
          first-party product events (scanner runs and CTA clicks) to improve onboarding.{" "}
          <Link
            href="/privacy"
            className="inline-flex min-h-[24px] items-center underline underline-offset-2"
            style={{ color: "var(--v2-text)" }}
          >
            Privacy policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => choose("declined")}
            className="btn btn-ghost !px-3.5 !text-xs"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="btn btn-primary !px-3.5 !text-xs"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
