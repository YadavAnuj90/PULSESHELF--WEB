"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  CheckCircle2,
  Circle,
  MapPin,
  RefreshCw,
  Tag,
  TrendingUp,
} from "lucide-react";
import { WorkspacePageFrame, useWorkspace } from "@/components/WorkspaceProvider";
import { KpiStrip, StatusPill } from "@/components/ui-v2";
import { apiFetch } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { normalizeRole } from "@/lib/rbac";

type Overview = {
  dataHealth?: { expected: number; gaps: number; below: number; failed: number; stale: number } | null;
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

const pct = (n: number | null) => (n === null ? "—" : `${n}%`);
const roas = (n: number | null) => (n === null ? "—" : `${n}×`);
const latest = (s: string | null) =>
  s ? `Latest report · ${s.slice(0, 10)}` : "Awaiting first report";

export default function Dashboard() {
  const { me, workspaceEpoch } = useWorkspace();
  const role = normalizeRole(me?.rbac?.effectiveRole ?? me?.user.role);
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
        if (active) setError(e instanceof Error ? e.message : "Unable to load overview data");
      });
    return () => {
      active = false;
    };
  }, [cycle, workspaceEpoch]);

  const refreshBtn = (
    <button
      type="button"
      className="ui-btn-secondary px-2.5 text-[12px]"
      style={{ minHeight: "34px" }}
      onClick={() => reload((n) => n + 1)}
    >
      <RefreshCw size={13} />
      Refresh
    </button>
  );

  const next = data?.steps.find((s) => !s.done);
  const first = data?.tasks[0];
  const doneCount = data ? data.steps.filter((s) => s.done).length : 0;

  return (
    <WorkspacePageFrame title="Overview" actions={refreshBtn}>
      {error ? (
        <div className="ui-surface-1 flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]" role="alert">
          <span style={{ color: "var(--ui-coral-text)" }}>{error}</span>
          {refreshBtn}
        </div>
      ) : !data ? (
        <div className="ui-surface-1 p-6 text-[13px]" style={{ color: "var(--ui-text-muted)" }} role="status">
          Loading overview signals…
        </div>
      ) : (
        <div className="space-y-4">
          {/* Compact freshness strip */}
          {data.dataHealth && (
            <Link
              href="/growth/collection"
              className="ui-surface-1 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12.5px]"
            >
              <span className="font-medium" style={{ color: "var(--ui-text-primary)" }}>
                Marketplace data ·{" "}
                {data.dataHealth.expected
                  ? `${data.dataHealth.expected - data.dataHealth.gaps} / ${data.dataHealth.expected} targets fresh`
                  : "Set up coverage targets"}
              </span>
              <span className="flex items-center gap-2">
                {data.dataHealth.failed || data.dataHealth.below || data.dataHealth.stale ? (
                  <StatusPill
                    tone="amber"
                    label={`${data.dataHealth.failed} attention · ${data.dataHealth.stale} stale`}
                  />
                ) : (
                  <StatusPill tone="mint" label="Sources current" />
                )}
                <ArrowRight size={13} style={{ color: "var(--ui-text-subtle)" }} />
              </span>
            </Link>
          )}

          {/* KPI Strip (single hairline surface) */}
          <KpiStrip
            items={[
              ...(data.pins
                ? [
                    {
                      label: "PIN availability",
                      value: pct(data.pins.availability),
                      detail: data.pins.known
                        ? `${data.pins.outages} out of stock`
                        : `${data.pins.known} of ${data.pins.total} listings known`,
                      icon: MapPin,
                      href: "/availability",
                    },
                  ]
                : []),
              {
                label: "Top 10 shelf share",
                value: pct(data.search.share),
                detail: `${data.search.keywords} terms · ${data.search.drops} rank drops`,
                icon: TrendingUp,
                href: "/growth/search-rank",
              },
              {
                label: "Price alerts",
                value: data.pricing.latest ? String(data.pricing.alerts) : "—",
                detail: data.pricing.latest
                  ? `${data.pricing.undercuts} competitor undercut${data.pricing.undercuts === 1 ? "" : "s"}`
                  : latest(data.pricing.latest),
                tone: data.pricing.undercuts > 0 ? "amber" : "default",
                icon: Tag,
                href: "/growth/pricing",
              },
              {
                label: "7-day ad ROAS",
                value: roas(data.ads.roas),
                detail: data.ads.end ? `${formatPaise(data.ads.spend)} spent` : "Awaiting first report",
                icon: ChartNoAxesCombined,
                href: "/growth/ads",
              },
            ]}
          />

          {/* Clean Priority Banner (replaces oversized dark-emerald hero box) */}
          {(first || next) && (
            <div className="ui-surface-2 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  {first?.title ?? "Complete workspace setup"}
                </p>
                <p className="mt-0.5 text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                  {first?.detail ??
                    "Connect your catalogue to availability, search rank, competitor pricing, and ad reports."}
                </p>
              </div>
              <Link
                href={first?.href ?? next?.href ?? "/growth/search-rank"}
                className="ui-btn-primary shrink-0 px-3 text-[12px]"
                style={{ minHeight: "34px" }}
              >
                <span>{first ? "Review priority" : next?.title ?? "Explore"}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {/* Main 2-column content */}
          <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
            <section className="ui-surface-1 overflow-hidden">
              <div
                className="flex items-center justify-between gap-2 border-b px-5 py-3.5"
                style={{ borderColor: "var(--ui-rule)" }}
              >
                <div>
                  <h2 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                    Marketplace coverage
                  </h2>
                  <p className="text-[12px]" style={{ color: "var(--ui-text-muted)" }}>
                    Observed placements and 7-day ad performance ending on the latest report date.
                  </p>
                </div>
              </div>
              {data.channels.length === 0 ? (
                <p className="px-5 py-7 text-[13px]" style={{ color: "var(--ui-text-muted)" }}>
                  Your marketplaces will appear here after the first stock reading or report upload.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left">
                    <thead>
                      <tr>
                        <th>Marketplace</th>
                        {data.pins && <th>Availability</th>}
                        <th className="text-right">Rank drops</th>
                        <th className="text-right">Price alerts</th>
                        <th className="text-right">ROAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.channels.map((r) => (
                        <tr key={r.platform}>
                          <td className="font-semibold">{r.platform}</td>
                          {data.pins && (
                            <td>
                              <span>{pct(r.availability)}</span>
                              {r.availability !== null && (
                                <div
                                  className="mt-1 h-1.5 w-24 overflow-hidden rounded-full"
                                  style={{ backgroundColor: "var(--ui-surface-3)" }}
                                >
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${r.availability}%`,
                                      backgroundColor: "var(--ui-mint-text)",
                                    }}
                                  />
                                </div>
                              )}
                            </td>
                          )}
                          <td className="ui-font-mono text-right">{r.keywords ? r.rankDrops : "—"}</td>
                          <td className="ui-font-mono text-right">{r.priceAlerts || "—"}</td>
                          <td className="ui-font-mono text-right">{roas(r.roas)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {data.pins && (
                <Link
                  href="/dark-stores"
                  className="flex items-center gap-2 border-t px-5 py-3 text-[12.5px] font-medium"
                  style={{ borderColor: "var(--ui-rule)", color: "var(--ui-text-muted)" }}
                >
                  <MapPin size={14} style={{ color: "var(--ui-brand-text)" }} />
                  <span>
                    {data.pins.storeLines
                      ? `${data.pins.storeOutages} out-of-stock store listings · ${data.pins.stores} verified stores`
                      : "Set up dark-store inventory"}
                  </span>
                  <ArrowRight size={13} className="ml-auto" />
                </Link>
              )}
            </section>

            <div className="space-y-4">
              {next && (
                <section className="ui-surface-1 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                      Setup checklist
                    </h2>
                    <span className="ui-font-mono text-[11.5px]" style={{ color: "var(--ui-text-subtle)" }}>
                      {doneCount} / {data.steps.length}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-1.5">
                    {data.steps.map((s) => (
                      <Link
                        key={s.title}
                        href={s.href}
                        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[12.5px]"
                        style={{
                          borderColor: "var(--ui-rule)",
                          backgroundColor: s.done ? "var(--ui-surface-2)" : "transparent",
                          color: s.done ? "var(--ui-text-muted)" : "var(--ui-text-primary)",
                        }}
                      >
                        {s.done ? (
                          <CheckCircle2 size={14} style={{ color: "var(--ui-mint-text)" }} className="shrink-0" />
                        ) : (
                          <Circle size={14} style={{ color: "var(--ui-text-subtle)" }} className="shrink-0" />
                        )}
                        <span className="truncate">{s.title}</span>
                        <ArrowUpRight size={13} className="ml-auto shrink-0" style={{ color: "var(--ui-text-subtle)" }} />
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <section className="ui-surface-1 p-5">
                <h2 className="text-[14px] font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                  Priority queue
                </h2>
                {data.tasks.length === 0 ? (
                  <p className="mt-2 text-[12.5px]" style={{ color: "var(--ui-text-muted)" }}>
                    No urgent actions from available data.
                  </p>
                ) : (
                  <div className="mt-2 divide-y" style={{ borderColor: "var(--ui-rule)" }}>
                    {data.tasks.map((t) => (
                      <Link
                        key={t.href}
                        href={t.href}
                        className="flex items-center justify-between gap-3 py-3 text-[12.5px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold" style={{ color: "var(--ui-text-primary)" }}>
                            {t.title}
                          </p>
                          <p className="truncate text-[11.5px]" style={{ color: "var(--ui-text-muted)" }}>
                            {t.detail}
                          </p>
                        </div>
                        <ArrowUpRight size={14} className="shrink-0" style={{ color: "var(--ui-brand-text)" }} />
                      </Link>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[12px]" style={{ borderColor: "var(--ui-rule)" }}>
                  <Link href="/financial-overview" className="inline-flex items-center gap-1" style={{ color: "var(--ui-text-muted)" }}>
                    Financial overview <ArrowRight size={12} />
                  </Link>
                  {role !== "agency" && (
                    <Link href="/settings?tab=alerts" className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--ui-brand-text)" }}>
                      Monday brief <ArrowRight size={12} />
                    </Link>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </WorkspacePageFrame>
  );
}
