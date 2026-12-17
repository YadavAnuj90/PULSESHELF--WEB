import Link from "next/link";
import Logo from "./Logo";
import { solutions, products } from "@/lib/showcase";
const links: Record<string, string[][]> = {
  Product: [
    ...products.slice(0, 5).map((p) => [p.name, "/product/" + p.slug]),
    ["All products", "/product"],
  ],
  Solutions: solutions.map((s) => [s.name, "/solutions/" + s.slug]),
  Resources: [
    ["Payout scanner", "/scanner"],
    ["ROI calculator", "/calculator"],
    ["Integrations", "/integrations"],
    ["Pricing", "/pricing"],
    ["Help centre", "/help"],
    ["System status", "/status"],
  ],
  Company: [
    ["About", "/about"],
    ["Contact", "/contact"],
    ["Request a demo", "/demo"],
    ["Industry research", "/research"],
    ["Trust centre", "/trust"],
    ["Privacy", "/privacy"],
    ["Terms", "/terms"],
  ],
};
export default function Footer() {
  return (
    <footer className="siteFoot">
      <div className="wrap">
        <div className="footGrid">
          <div>
            <Link href="/">
              <Logo size={32} />
            </Link>
            <p>
              The quick-commerce operating system for Indian brands—unifying
              SKUs, purchase orders, FEFO supply, and bank-verified settlements.
            </p>
          </div>
          {Object.entries(links).map(([title, items]) => (
            <div key={title}>
              <h3>{title}</h3>
              {items.map(([label, url]) => (
                <Link key={url} href={url}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footNote">
          © {new Date().getFullYear()} PulseShelf<Link href="/login">Workspace login ↗</Link>
        </div>
      </div>
    </footer>
  );
}
