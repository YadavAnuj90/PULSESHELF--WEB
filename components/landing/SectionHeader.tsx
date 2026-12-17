import type { ReactNode } from "react";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: ReactNode;
  align?: "center" | "left";
}

export default function SectionHeader({
  eyebrow,
  title,
  highlight,
  description,
  align = "center",
}: SectionHeaderProps) {
  const isCenter = align === "center";
  return (
    <div className={isCenter ? "mx-auto max-w-3xl text-center" : "max-w-3xl text-left"}>
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#34D399] uppercase ${
          isCenter ? "mx-auto" : ""
        }`}
      >
        <span className="size-1.5 rounded-full bg-[#34D399]" aria-hidden />
        {eyebrow}
      </div>
      <h2 className="font-display mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
        {title}{" "}
        {highlight && <span className="ps-shimmer-text">{highlight}</span>}
      </h2>
      <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
        {description}
      </p>
    </div>
  );
}
