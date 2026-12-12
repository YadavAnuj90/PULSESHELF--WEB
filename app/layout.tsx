import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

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
      className={`${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
