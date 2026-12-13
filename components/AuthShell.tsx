import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Logo from "./Logo";
import PayoutView, { Lines } from "./PayoutView";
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
        <Lines />
        <div className="authPitch">
          <p>QUICK-COMMERCE FINANCE</p>
          <h2>
            Every payout.
            <br />
            <em>Accounted for.</em>
          </h2>
          <PayoutView />
        </div>
      </aside>
    </main>
  );
}
