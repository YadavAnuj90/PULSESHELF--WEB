import type { Metadata } from "next";
import LegalLayout from "@/components/LegalLayout";

export const metadata: Metadata = { title: "Privacy Policy — PulseShelf" };

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" updated="December 2026">
      <section>
        <h2>What we collect</h2>
        <p>
          Account details (name, email, role) and the business files you upload, such as purchase orders, GRNs, invoices, debit notes and payout reports.
        </p>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>
          To reconcile your data, surface discrepancies, generate Tally/Zoho exports and provide support. We never sell or share your data across brand workspaces.
        </p>
      </section>
      <section>
        <h2>Storage &amp; isolation</h2>
        <p>
          Every brand workspace is strictly isolated (`organizationId`). Raw files are encrypted and archived immutably so every accounting entry remains auditable.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Questions about this policy? Email hello@pulseshelf.in.</p>
      </section>
    </LegalLayout>
  );
}
