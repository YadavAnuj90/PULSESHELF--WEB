import PublicFrame, { Banner } from "@/components/PublicFrame";
import ValueCalculator from "@/components/ValueCalculator";
import Link from "next/link";
export const metadata = {
  title: "Help centre | PulseShelf",
  alternates: { canonical: "/help" },
  description: "PulseShelf Help centre and workspace resources.",
};
export default function Page() {
  return (
    <PublicFrame>
      <Banner tag="Resources" title="Help centre" />
      <article className="article">
        <h2 className="text-xl font-semibold">Reconcile your first payout</h2>
        <ol className="list-decimal space-y-3 pl-5">
          <li>Open SKU Master and map each product to the marketplace code.</li>
          <li>
            Use Imports to load purchase orders, receipts and settlements for the same marketplace
            and period. Check rejected rows before continuing.
          </li>
          <li>
            In Reconciliation, open a case and compare quantities, rate terms and payout references.
          </li>
          <li>
            Attach evidence in Claims and request a second review. Check bank records before marking
            a recovery verified.
          </li>
        </ol>
        <h2 className="text-xl font-semibold">Integration directory</h2>
        {[
          [
            "Marketplace files",
            "Blinkit, Zepto, Instamart, Flipkart Minutes and BigBasket · supported file templates in Imports.",
          ],
          ["Mailbox", "Gmail and Outlook · requires an authorized inbox and configured OAuth."],
          [
            "Commerce and ERP",
            "Shopify, TallyPrime and Zoho Books · configure credentials and mappings in Settings. Test with a small batch.",
          ],
          [
            "Notifications",
            "Email and WhatsApp · require configured providers and verified destinations.",
          ],
        ].map(([k, x]) => (
          <p key={k}>
            <strong>{k}</strong> · {x}
          </p>
        ))}
        <h2 className="text-xl font-semibold">Worked example · illustrative</h2>
        <p>
          A PO expects 100 units at ₹50. The receipt accepts 96. Check proof for the ₹200
          difference. If the ledger records ₹120 recovered and ₹30 written off, ₹50 remains
          outstanding. This example uses invented inputs and makes no customer performance claim.
        </p>
        <ValueCalculator />
        <details>
          <summary>Where do I get help?</summary>
          <p>
            Control room → Support tracks internal tickets. Use Contact for assistance from
            PulseShelf. Never include passwords, authentication codes or full bank statements.
          </p>
        </details>
      </article>
    </PublicFrame>
  );
}
