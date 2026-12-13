import Link from "next/link";
import { ArrowRight, Check, ScanLine } from "lucide-react";
import PayoutPreview from "./landing/PayoutPreview";
import styles from "./landing/home.module.css";

export default function Hero() {
  return (
    <section id="top">
      <div className={styles.hero}>
        <svg
          aria-hidden
          className="absolute inset-0 size-full"
          viewBox="0 0 1440 680"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="wave">
              <stop stopColor="#10b981" stopOpacity=".23" />
              <stop offset=".32" stopColor="#12bc90" stopOpacity=".03" />
              <stop offset=".68" stopColor="#10b981" stopOpacity=".44" />
              <stop offset="1" stopColor="#069370" stopOpacity=".24" />
            </linearGradient>
          </defs>
          <g stroke="url(#wave)">
            {Array.from({ length: 46 }, (_, i) => (
              <path
                key={i}
                d={`M-20 ${530 + i * 5} C330 ${810 - i * 6} 470 ${460 + i * 9} 780 ${560 - i * 5} S1190 ${785 - i * 14} 1460 ${235 - i * 4}`}
              />
            ))}
          </g>
        </svg>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-5 lg:py-24 xl:py-28">
          <div className="text-center lg:text-left">
            <p className={styles.kicker}>
              <span className="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
              Quick-commerce finance
            </p>
            <h1 className="font-display mt-6 font-bold">
              Every payout.
              <br />
              <em>Accounted for.</em>
            </h1>
            <p className="mx-auto mt-6 max-w-[490px] text-base leading-relaxed text-pretty text-slate-600 sm:text-lg lg:mx-0">
              PulseShelf matches orders, invoices and bank deposits across quick-commerce channels. Spot
              missing payments and build claims before deadlines pass.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link className={styles.primary} href="/signup">
                Start free pilot <ArrowRight size={17} />
              </Link>
              <a className={styles.secondary} href="#scanner">
                <ScanLine size={18} /> Try the scanner
              </a>
            </div>
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 lg:justify-start">
              {["14 days free", "No credit card", "Keep your ERP"].map((text) => (
                <span key={text} className="flex items-center gap-1">
                  <Check size={15} className="text-emerald-700" />
                  {text}
                </span>
              ))}
            </p>
          </div>
          <PayoutPreview />
        </div>
      </div>
      <div className={styles.channels}>
        <p>Supported channels</p>
        <span className="text-[#16322b]">
          blink<span className="text-[#338533]">it</span>
        </span>
        <span className="text-[#6521ad]">zepto</span>
        <span className="text-[#eb5509]">
          Swiggy <span className="text-[#212335]">Instamart</span>
        </span>
        <span className="italic text-blue-700">
          Flipkart <span className="text-[#172350]">Minutes</span>
        </span>
      </div>
    </section>
  );
}
