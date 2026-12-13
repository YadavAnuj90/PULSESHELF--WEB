import { Guide, catalog } from "@/components/Guide";
const kind = "integrations";
export function generateStaticParams() {
  return catalog[kind].map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    item = catalog[kind].find((x) => x.slug === slug);
  return {
    title: item?.name + " | PulseShelf",
    description: item?.body,
    alternates: { canonical: "/" + kind + "/" + slug },
  };
}
export default async function Page({ params }: Props) {
  return <Guide kind={kind} slug={(await params).slug} />;
}
