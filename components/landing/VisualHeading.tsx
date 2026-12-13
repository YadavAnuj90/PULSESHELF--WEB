export default function VisualHeading({
  label,
  title,
  accent,
  children,
}: {
  label: string;
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <header className="relative mx-auto max-w-4xl px-5 text-center">
      <p className="flex items-center justify-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
        <span className="h-px w-8 bg-emerald-300" />
        {label}
        <span className="h-px w-8 bg-emerald-300" />
      </p>
      <h2 className="font-display mt-4 text-3xl leading-tight font-bold tracking-tight text-balance text-slate-900 md:text-5xl">
        {title} <span className="text-brand">{accent}</span>
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-pretty text-slate-600">
        {children}
      </p>
    </header>
  );
}
