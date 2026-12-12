import Link from "next/link";
import Footer from "./Footer";
import Logo from "./Logo";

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
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <Link href="/" aria-label="PulseShelf home">
            <Logo theme="light" />
          </Link>
          <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-950">
            Log in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="font-display text-4xl font-bold text-slate-950 md:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: {updated}</p>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Draft placeholder text. Have legal counsel review before commercial launch.
        </div>
        <div className="mt-10 space-y-8 leading-relaxed text-slate-600 [&_h2]:font-display [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-950">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
