export default function Loading() {
  return (
    <section role="status" className="space-y-5 p-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading workspace…</span>
      <div className="h-8 w-48 rounded bg-[var(--panel-border)]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((id) => (
          <div key={id} className="card-corp h-28" />
        ))}
      </div>
      <div className="card-corp h-72" />
    </section>
  )
}
