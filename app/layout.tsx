import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter,
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import "./studio.css";

const ledgerDisplay = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-ledger-display",
  display: "swap",
  preload: true,
});

const ledgerBody = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ledger-body",
  display: "swap",
  preload: true,
});

const ledgerMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ledger-mono",
  display: "swap",
  preload: false,
});

const editorial = Newsreader({
  subsets: ["latin"],
  style: "italic",
  weight: "500",
  variable: "--editorial",
  display: "swap",
  preload: false,
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-grotesk",
  display: "swap",
  preload: false,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0F1A" },
    { media: "(prefers-color-scheme: light)", color: "#F6F8FC" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://pulseshelf.in"),
  title: "PulseShelf — Revenue Assurance & Finance Operations for Indian Quick-Commerce Brands",
  description:
    "Match POs, GRNs, deductions, credit notes, and bank UTRs in integer paise across Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.",
  openGraph: {
    title: "PulseShelf — Your platforms owe you money. Find it.",
    description:
      "Match POs, GRNs, deductions, credit notes, and bank UTRs in integer paise across Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.",
    type: "website",
    siteName: "PulseShelf",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "PulseShelf — Your platforms owe you money. Find it.",
    description:
      "Reconcile quick-commerce payouts, bank UTRs, claims, and GST/TDS in integer paise.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${ledgerDisplay.variable} ${ledgerBody.variable} ${ledgerMono.variable} ${editorial.variable} ${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
