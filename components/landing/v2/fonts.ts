import { Funnel_Display, Geist_Mono, Instrument_Sans } from "next/font/google";

/** Display face: headings only. Preloaded because the h1 is the LCP element. */
export const v2Display = Funnel_Display({
  subsets: ["latin"],
  variable: "--font-v2-display",
  display: "swap",
  preload: true,
});

/** Body face. */
export const v2Body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-v2-body",
  display: "swap",
  preload: true,
});

/** Rupee figures, PO/UTR IDs, hashes. Monospaced digits are tabular by construction. */
export const v2Mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-v2-mono",
  display: "swap",
  preload: true,
});

export const v2FontClasses = `${v2Display.variable} ${v2Body.variable} ${v2Mono.variable}`;
