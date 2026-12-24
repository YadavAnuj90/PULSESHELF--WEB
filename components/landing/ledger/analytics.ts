export type ConsentChoice = "accepted" | "declined" | "unset";

export type LandingEventName = "scanner_start" | "cta_click" | "signup_start";

const CONSENT_COOKIE = "ps_consent";

export function readConsentCookie(): ConsentChoice {
  if (typeof document === "undefined") return "unset";
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`));
  if (!match) return "unset";
  const value = match.slice(CONSENT_COOKIE.length + 1);
  if (value === "accepted" || value === "declined") return value;
  return "unset";
}

export function writeConsentCookie(choice: "accepted" | "declined"): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Path=/; Max-Age=15552000; SameSite=Lax${secure}`;
}

/**
 * Privacy-respecting first-party event hook behind DPDP consent.
 * Emits nothing and loads zero third-party scripts when consent is unset or declined.
 */
export function trackLandingEvent(
  eventName: LandingEventName,
  detail: Record<string, string> = {},
): void {
  if (typeof window === "undefined") return;
  if (readConsentCookie() !== "accepted") return;

  window.dispatchEvent(
    new CustomEvent("pulseshelf:analytics", {
      detail: {
        event: eventName,
        path: window.location.pathname,
        ts: Date.now(),
        ...detail,
      },
    }),
  );
}
