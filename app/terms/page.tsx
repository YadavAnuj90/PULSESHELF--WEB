import type { Metadata } from "next";
import LegalLayout from "@/components/LegalLayout";

export const metadata: Metadata = { title: "Terms of Service — PulseShelf" };

export default function Terms() {
  return (
    <LegalLayout title="Terms of Service" updated="December 2026">
      <section>
        <h2>Using PulseShelf</h2>
        <p>
          You agree to use the service lawfully and only with marketplace reports and financial files you are authorized to upload.
        </p>
      </section>
      <section>
        <h2>Accounts</h2>
        <p>
          You are responsible for keeping your credentials secure and configuring appropriate RBAC roles for agency and finance members.
        </p>
      </section>
      <section>
        <h2>Third-party names</h2>
        <p>
          Blinkit, Zepto, Swiggy Instamart, Flipkart Minutes, Tally and Zoho belong to their respective owners and are used strictly to describe compatibility.
        </p>
      </section>
    </LegalLayout>
  );
}
