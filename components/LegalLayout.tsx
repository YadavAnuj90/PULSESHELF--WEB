import PublicFrame, { Banner } from "./PublicFrame";
export default function LegalLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <PublicFrame>
      <Banner tag="Legal" title={title} intro={"Last updated " + updated} />
      <article className="article">
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Draft document · Pending legal review before commercial launch.
        </p>
        <div className="[&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-2xl">{children}</div>
      </article>
    </PublicFrame>
  );
}
