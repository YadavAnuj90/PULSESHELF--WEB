import ContactForm from "@/components/ContactForm";
export const metadata = {
  title: "Request a demo | PulseShelf",
  alternates: { canonical: "/demo" },
};
export default function Page() {
  return <ContactForm demo />;
}
