import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Logo from "./Logo";
import AuthIllustration from "./AuthIllustration";
import styles from "./AuthShell.module.css";

export default function AuthShell({
  title,
  sub,
  children,
  footer,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main className={styles.shell}>
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 lg:py-6 xl:px-14">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="PulseShelf home" className="flex sm:[&_span]:text-xl">
            <Logo theme="light" size={34} />
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-emerald-700 sm:text-sm"
          >
            <ArrowLeft size={15} /> Back home
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-[436px] flex-1 flex-col justify-center py-9 lg:py-6">
          <h1 className="font-display text-3xl leading-tight font-bold tracking-[-.05em] wrap-anywhere sm:text-[38px]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-slate-600">{sub}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <Link
            href="/#scanner"
            className="inline-flex items-center gap-1 font-medium hover:text-emerald-700"
          >
            Try the free scanner <ArrowUpRight size={14} />
          </Link>
          <div className="flex gap-4">
            <Link href="/contact" className="hover:text-emerald-700">
              Help
            </Link>
            <Link href="/privacy" className="hover:text-emerald-700">
              Privacy
            </Link>
          </div>
        </footer>
      </div>
      <aside className={styles.art}>
        <div className="relative mx-auto w-full max-w-[720px] text-center">
          <p className="text-[11px] font-semibold tracking-[.2em] text-emerald-200 uppercase">
            Quick-commerce finance
          </p>
          <h2 className="font-display mt-5 text-[clamp(2.65rem,4.3vw,4.8rem)] leading-[1.06] font-bold tracking-[-.055em]">
            Every payout.
            <br />
            <em className="font-serif text-[1.1em] font-normal text-emerald-200">Accounted for.</em>
          </h2>
          <AuthIllustration />
          <p className="mx-auto max-w-[420px] px-5 text-base leading-relaxed text-balance text-emerald-50/85">
            Follow each order from warehouse dispatch to the deposit in your bank.
          </p>
        </div>
      </aside>
    </main>
  );
}
