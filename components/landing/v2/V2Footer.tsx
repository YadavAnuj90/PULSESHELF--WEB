import Link from "next/link";
import { V2BrandMark } from "./V2Navbar";
import { FOOTER_COLUMNS } from "./v2-data";

export default function V2Footer() {
  return (
    <footer
      className="border-t py-14"
      style={{
        borderColor: "var(--v2-rule)",
        backgroundColor: "var(--v2-ink)",
        paddingBottom: "max(56px, env(safe-area-inset-bottom))",
      }}
    >
      <div className="wrap">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="PulseShelf home">
              <V2BrandMark />
            </Link>
            <p className="mt-3 max-w-[36ch] text-sm leading-relaxed t-muted">
              Revenue assurance and finance operations for Indian brands working with files from
              Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
            </p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="lg:col-span-2">
              <h3 className="f-display text-sm font-bold t-text">{col.heading}</h3>
              <ul className="mt-2 space-y-0.5 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center transition-colors hover:underline t-muted"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div
          className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-xs t-muted"
          style={{ borderColor: "var(--v2-rule)" }}
        >
          <p>© 2026 PulseShelf Technologies. Built in India.</p>
          <p className="f-mono">
            Works with files from Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, and BigBasket.
          </p>
        </div>
      </div>
    </footer>
  );
}
