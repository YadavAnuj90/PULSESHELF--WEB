export default function CompetitorCompare() {
  return (
    <section id="compare" className="bg-emerald-50 px-5 py-12 text-slate-800">
      <div className="mx-auto max-w-5xl space-y-5">
        <h2 className="text-2xl font-semibold">Compare reconciliation workflows</h2>
        <p>
          Product descriptions reviewed 13 December 2026. Confirm your marketplace, plan and account
          coverage with each provider.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [
              "PulseShelf",
              "Match purchase orders, goods receipts and settlements. Check claim evidence and require independent approval for workflow-generated drafts.",
              "/help",
            ],
            [
              "Unicommerce UniReco",
              "Review overdue and partially paid orders, apply configurable tolerances and manually reconcile disputed payments.",
              "https://support.unicommerce.com/index.php/knowledge-base/unireco/",
            ],
            [
              "EasyEcom EasyReco",
              "The vendor describes payment, inventory, returns and margin reconciliation alongside claim filing.",
              "https://www.easyecom.io/",
            ],
          ].map(([name, summary, url]) => (
            <article className="rounded-2xl bg-white p-5" key={name}>
              <h3 className="font-semibold">{name}</h3>
              <p className="my-3">{summary}</p>
              <a className="text-emerald-800 underline" href={url}>
                {name} product information
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
