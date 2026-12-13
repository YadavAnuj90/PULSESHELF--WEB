import PublicFrame, { Banner } from "@/components/PublicFrame";
import Link from "next/link";
export const metadata = {
  title: "Trust centre | PulseShelf",
  alternates: { canonical: "/trust" },
  description: "PulseShelf Trust centre and workspace resources.",
};
export default function Page() {
  return (
    <PublicFrame>
      <Banner tag="Resources" title="Trust centre" />
      <article className="article">
        <h2 className="text-xl font-semibold">Access and approvals</h2>
        <p>
          Workspace membership and role checks govern record access. Set up an authenticator in
          Control room → Security and store recovery codes privately. Company sign-in requires
          administrator configuration.
        </p>
        <h2 className="text-xl font-semibold">Data handling</h2>
        <p>
          Automated proposals require review before draft creation or message dispatch. Document
          analysis stores extracted text. Check your configured processors before allowing external
          OCR. Owners can export audit history and set a retention period for closed support
          tickets.
        </p>
        <h2 className="text-xl font-semibold">Assurance</h2>
        <p>
          Request deployment-specific evidence for provider arrangements, backups, recovery
          exercises and independent assessments before relying on operational guarantees.
        </p>
        <a href="/privacy" className="underline">
          Read the privacy policy
        </a>
      </article>
    </PublicFrame>
  );
}
