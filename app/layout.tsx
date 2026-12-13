import type { Metadata } from "next";
import { Newsreader, Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./studio.css";
const editorial=Newsreader({subsets:["latin"],style:"italic",weight:"500",variable:"--editorial",display:"swap"})

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-grotesk",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL||"https://pulseshelf.in"),
  title: "PulseShelf — Quick-Commerce Financial Reconciliation & Margin Intelligence",
  description:
    "Enterprise-grade 3-way PO, GRN & Debit Note reconciliation, CA-ready TallyPrime & Zoho Books Section 52 TCS exports, and SKU margin intelligence for Indian D2C brands.",
  openGraph: {
  title: "PulseShelf — Financial Control for Quick-Commerce Brands",
    description:
      "Uncover hidden Blinkit, Zepto, Swiggy Instamart & Flipkart Minutes deduction leakage, automate dispute recovery, and close GST books in minutes.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${editorial.variable} ${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
