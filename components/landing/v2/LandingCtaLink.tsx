"use client";

import Link from "next/link";
import { type LandingEventName, trackLandingEvent } from "./analytics";

export default function LandingCtaLink({
  href,
  className,
  eventName,
  eventDetail,
  children,
}: {
  href: string;
  className: string;
  eventName: LandingEventName;
  eventDetail: Record<string, string>;
  children: React.ReactNode;
}) {
  const isExternal = href.startsWith("http");
  const isHash = href.startsWith("#");

  if (isExternal) {
    return (
      <a
        href={href}
        rel="noopener noreferrer"
        className={className}
        onClick={() => trackLandingEvent(eventName, eventDetail)}
      >
        {children}
      </a>
    );
  }

  if (isHash) {
    return (
      <a
        href={href}
        className={className}
        onClick={() => trackLandingEvent(eventName, eventDetail)}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className={className}
      onClick={() => trackLandingEvent(eventName, eventDetail)}
    >
      {children}
    </Link>
  );
}
