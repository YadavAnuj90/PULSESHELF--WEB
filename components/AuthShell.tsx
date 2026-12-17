import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PulseShelfBrandMark } from "./landing/LandingNavbar";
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
          <Link href="/" aria-label="PulseShelf home" className="flex">
            <PulseShelfBrandMark light />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-emerald-500/40 hover:text-white"
          >
            <ArrowLeft size={14} /> Back home
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-[436px] flex-1 flex-col justify-center py-9 lg:py-6">
          <h1 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.035em] text-white wrap-anywhere sm:text-[36px]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-slate-400">
            {sub}
          </p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-400">{footer}</p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4 text-xs text-slate-400">
          <Link
            href="/#scanner"
            className="inline-flex items-center gap-1 font-medium text-slate-300 transition-colors hover:text-[#34D399]"
          >
            Try the free scanner <ArrowUpRight size={14} />
          </Link>
          <div className="flex gap-4">
            <Link href="/contact" className="transition-colors hover:text-[#34D399]">
              Help
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-[#34D399]">
              Privacy
            </Link>
          </div>
        </footer>
      </div>

      <aside className={styles.art}>
        <Lines />
        <div className="authPitch">
          <p>QUICK-COMMERCE OPERATING SYSTEM</p>
          <h2>
            Every SKU shipped.
            <br />
            <em>Every rupee verified.</em>
          </h2>
          <PayoutView />
        </div>
      </aside>
    </main>
  );
}
