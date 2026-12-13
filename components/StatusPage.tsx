import Link from "next/link";
import {Lines} from "./PayoutView"
import Logo from "./Logo";

export default function StatusPage({
  code,
  title,
  body,
  children,
}: {
  code: string;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center isolate overflow-hidden bg-[#effaf4] px-6 text-center text-slate-900">
      <Lines/>
      <div className="relative">
        <Link href="/" className="mb-12 inline-block" aria-label="PulseShelf home">
          <Logo theme="light" />
        </Link>
        <p className="font-display text-8xl font-bold text-gradient md:text-9xl">{code}</p>
        <h1 className="font-display mt-4 text-3xl font-bold text-slate-950 md:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-slate-600">{body}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>
      </div>
    </main>
  );
}
