"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Circle,
  MapPin,
  TrendingUp,
  Tag,
  ChartNoAxesCombined,
  RefreshCw,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { apiFetch } from "@/lib/api";

type Overview = {
  dataHealth?:{expected:number;gaps:number;below:number;failed:number;stale:number}|null;
  tasks: { title: string; detail: string; href: string }[];
  steps: { title: string; href: string; done: boolean }[];
  channels: {
    platform: string;
    known: number;
    total: number;
    availability: number | null;
    rankDrops: number;
    keywords: number;
    priceAlerts: number;
    roas: number | null;
    spend: number;
  }[];
  pins: null | {
    total: number;
    known: number;
    availability: number | null;
    outages: number;
    unknown: number;
    storeLines: number;
    storeOutages: number;
    stores: number;
  };
  search: {
    latest: string | null;
    share: number | null;
    drops: number;
    keywords: number;
    rank: number | null;
  };
  pricing: { latest: string | null; alerts: number; undercuts: number };
  ads: {
    start: string | null;
    end: string | null;
    spend: number;
    roas: number | null;
    open: number;
  };
};
const pct = (n: number | null) => (n === null ? "—" : n + "%");
const roas = (n: number | null) => (n === null ? "—" : n + "×");
const latest = (s: string | null) =>
  s ? "Latest report · " + s.slice(0, 10) : "Awaiting first report";
const money = (n: number) =>
  (n / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const card = "card-corp rounded-2xl min-w-0 p-5";
export default function Dashboard() {
  const { me, workspaceEpoch } = useWorkspace();
  const role = me?.rbac?.effectiveRole ?? me?.user.role;
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState("");
  const [cycle, reload] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    setData(undefined);
    apiFetch<Overview>("/api/growth/overview")
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Unable to load growth data");
      });
    return () => {
      active = false;
    };
  }, [cycle, workspaceEpoch]);
  const retry = (
    <button
      className="btn-outline inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"
      onClick={() => reload((n) => n + 1)}
    >
      <RefreshCw size={14} />
      Refresh
    </button>
  );
  const next = data?.steps.find((s) => !s.done);
  const first = data?.tasks[0];
  return (
    <WorkspacePageFrame title="Growth dashboard" subtitle={me?.activeOrganization.name}>
      {error ? (
        <div className={card} role="alert">
          {error} {retry}
        </div>
      ) : !data ? (
        <p role="status">Loading growth signals…</p>
      ) : (
        <div className="space-y-5 text-sm">
          {data.dataHealth && (
            <Link href="/growth/collection" className={card+" flex flex-wrap items-center justify-between gap-2"}>
              <span className="font-semibold">Marketplace data · {data.dataHealth.expected ? (data.dataHealth.expected-data.dataHealth.gaps)+" / "+data.dataHealth.expected+" targets fresh" : "Set up coverage targets"}</span>
              <span className={data.dataHealth.failed||data.dataHealth.below||data.dataHealth.stale?"text-amber-700":"text-emerald-700"}>
                {data.dataHealth.failed} syncs need attention · {data.dataHealth.stale} stale datasets · {data.dataHealth.below} below target →
              </span>
            </Link>
          )}
          <section className="band-navy-aurora flex flex-wrap items-center justify-between gap-5 rounded-2xl p-6 sm:p-8 text-white">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-200">
                {first ? "First priority" : next ? "Brand setup" : "Growth intelligence"}
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                {first?.title ??
                  (next ? "Start tracking your products" : "Your marketplace overview")}
              </h2>
              <p className="mt-2 text-sm leading-6 text-emerald-50/80">
                {first?.detail ??
                  (next
                    ? "Connect your catalogue to local availability, search position, competitor prices and ad spend."
                    : "Review coverage and report dates before making changes. Missing readings are shown as unknown.")}
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-300 px-4 py-3 font-semibold text-emerald-950"
              href={first?.href ?? next?.href ?? "/growth/search-rank"}
            >
              {first ? "Review priority" : (next?.title ?? "Explore search rank")}
              <ArrowRight size={16} />
            </Link>
          </section>
          {next && (
            <section className={card}>
              <div className="flex justify-between gap-3">
                <h2 className="font-semibold">Set up growth tracking</h2>
                <span className="workspace-note text-xs">
                  {data.steps.filter((s) => s.done).length} of {data.steps.length} complete
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {data.steps.map((s) => (
                  <Link
                    key={s.title}
                    href={s.href}
                    className="flex items-center gap-2 rounded-lg border workspace-divider p-3 hover:border-emerald-500"
                  >
                    {s.done ? (
                      <CheckCircle2 size={16} className="workspace-action" />
                    ) : (
                      <Circle size={16} className="workspace-note" />
                    )}
                    {s.title}
                    <ArrowUpRight size={14} className="ml-auto" />
                  </Link>
                ))}
              </div>
            </section>
          )}
          <div
            className={
              "grid gap-3 sm:grid-cols-2 " + (data.pins ? "xl:grid-cols-4" : "xl:grid-cols-3")
            }
          >
            {[
              ...(data.pins
                ? [
                    {
                      icon: MapPin,
                      name: "PIN availability",
                      value: pct(data.pins.availability),
                      detail: data.pins.known
                        ? data.pins.outages + " out of stock"
                        : "No current readings",
                      date:
                        data.pins.known + " of " + data.pins.total + " listings with known stock",
                      href: "/availability",
                    },
                  ]
                : []),
              {
                icon: TrendingUp,
                name: "Top 10 shelf share",
                value: pct(data.search.share),
                detail:
                  data.search.keywords + " tracked terms · " + data.search.drops + " rank drops",
                date: latest(data.search.latest),
                href: "/growth/search-rank",
              },
              {
                icon: Tag,
                name: "Price alerts",
                value: data.pricing.latest ? String(data.pricing.alerts) : "—",
                detail: data.pricing.latest
                  ? data.pricing.undercuts +
                    (data.pricing.undercuts === 1
                      ? " competitor undercut"
                      : " competitor undercuts")
                  : "Compare matched products",
                date: latest(data.pricing.latest),
                href: "/growth/pricing",
              },
              {
                icon: ChartNoAxesCombined,
                name: "7-day ad ROAS",
                value: roas(data.ads.roas),
                detail: data.ads.end ? money(data.ads.spend) + " spent" : "No ad spend reported",
                date: data.ads.end
                  ? data.ads.start + " – " + data.ads.end
                  : "Awaiting first report",
                href: "/growth/ads",
              },
            ].map(({ icon: Icon, name, value, detail, date, href }) => (
              <Link key={name} href={href} className={card}>
                <div className="flex items-center gap-2 font-semibold">
                  <Icon size={17} className="workspace-action" />
                  {name}
                  <ArrowUpRight size={14} className="ml-auto workspace-note" />
                </div>
                <div className="my-3 text-3xl font-semibold tracking-tight">{value}</div>
                <div className="text-sm">{detail}</div>
                <div className="mt-1 text-xs workspace-note">{date}</div>
              </Link>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <section className={card}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Marketplace coverage</h2>
                {retry}
              </div>
              <p className="mt-1 workspace-note text-xs">
                Shelf share uses observed placements only. Ad performance covers seven days ending
                on the last imported ad date.
              </p>
              <div className="mt-4 overflow-auto">
                <table className="w-full whitespace-nowrap text-left">
                  <thead>
                    <tr>
                      {[
                        "Marketplace",
                        ...(data.pins ? ["Availability"] : []),
                        "Rank drops",
                        "Price alerts",
                        "ROAS",
                      ].map((h) => (
                        <th key={h} className="workspace-note p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.channels.map((r) => (
                      <tr key={r.platform} className="border-t workspace-divider">
                        <td className="py-4 px-2 font-semibold">{r.platform}</td>
                        {data.pins && (
                          <td className="p-2">
                            {pct(r.availability)}
                            {r.availability !== null && (
                              <div className="mt-1 rounded-full h-1 bg-slate-200">
                                <div
                                  className="h-full rounded-full bg-emerald-500"
                                  style={{ width: r.availability + "%" }}
                                />
                              </div>
                            )}
                          </td>
                        )}
                        <td className="p-2">{r.keywords ? r.rankDrops : "—"}</td>
                        <td className="p-2">{r.priceAlerts || "—"}</td>
                        <td className="p-2">{roas(r.roas)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!data.channels.length && (
                <p className="py-6 workspace-note">
                  Your marketplaces will appear here after the first stock reading or report.
                </p>
              )}
              {data.pins && (
                <Link
                  className="mt-4 flex items-center gap-3 border-t workspace-divider pt-4"
                  href="/dark-stores"
                >
                  <MapPin size={17} className="workspace-action" />
                  <span>
                    {data.pins.storeLines
                      ? data.pins.storeOutages +
                        " out-of-stock store listings · " +
                        data.pins.stores +
                        " verified stores"
                      : "Set up dark-store inventory"}
                  </span>
                  <ArrowRight size={14} className="ml-auto" />
                </Link>
              )}
            </section>
            <section className={card}>
              <h2 className="text-lg font-semibold">Today’s actions</h2>
              {data.tasks.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className="flex items-center justify-between gap-4 border-b workspace-divider py-4 last:border-0"
                >
                  <div>
                    <strong className="font-semibold">{t.title}</strong>
                    <p className="workspace-note text-xs mt-1">{t.detail}</p>
                  </div>
                  <ArrowUpRight size={16} className="shrink-0 workspace-action" />
                </Link>
              ))}
              {!data.tasks.length && (
                <p className="workspace-note py-4">
                  No actions from the available data. Check that your reports and stock readings are
                  current.
                </p>
              )}
              {role !== "agency" && (
                <Link
                  className="mt-4 inline-flex items-center gap-2 font-semibold workspace-action"
                  href="/settings?tab=alerts"
                >
                  Monday growth brief <ArrowRight size={15} />
                </Link>
              )}
            </section>
          </div>
          <Link
            href="/financial-overview"
            className="inline-flex gap-2 items-center workspace-note text-xs"
          >
            Financial overview, settlements and claims <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
