import Link from "next/link";
import Logo from "./Logo";

const groups = [
  [
    "Product",
    [
      ["Workflows", "/#services"],
      ["Payout scanner", "/#scanner"],
      ["Integrations", "/#ecosystem"],
      ["Compare tools", "/#compare"],
      ["Pricing", "/pricing"],
    ],
  ],
  [
    "Workspace",
    [
      ["Reconciliation", "/reconciliation"],
      ["Inventory", "/stockouts"],
      ["Margins", "/profitability"],
      ["Accounting", "/tax"],
      ["Agency portfolio", "/portfolio"],
    ],
  ],
  [
    "Support",
    [
      ["FAQ", "/#faq"],
      ["Contact us", "/contact"],
      ["Log in", "/login"],
      ["Reset password", "/forgot-password"],
      ["Start free pilot", "/signup"],
    ],
  ],
] as const;

export default function Footer() {
  return (
    <footer className="bg-[#061f1c] px-5 text-sm text-emerald-50/75 sm:px-8">
      <div className="mx-auto max-w-[1160px]">
        <div className="grid grid-cols-2 gap-8 py-14 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-full lg:col-span-1">
            <a href="#top" aria-label="Back to top">
              <Logo />
            </a>
            <p className="mt-4 max-w-xs leading-relaxed">
              Payout reconciliation and supply planning for India’s quick-commerce brands.
            </p>
          </div>
          {groups.map(([group, links]) => (
            <div key={group}>
              <h3 className="mb-4 font-semibold text-white">{group}</h3>
              {links.map(([label, href]) => (
                <Link key={href} href={href} className="mt-3 block hover:text-emerald-300">
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-5 border-t border-white/10 py-6 text-xs">
          <span className="mr-auto">© {new Date().getFullYear()} PulseShelf</span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
