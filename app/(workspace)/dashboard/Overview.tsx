import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  CircleCheck,
  Landmark,
  MapPin,
  Megaphone,
  Wallet,
} from "lucide-react";
import type { ChannelStat, ReconciliationRow, WorkspaceOverview } from "./types";

const channelColors = {
  Blinkit: "#0e9474",
  Zepto: "#8172d5",
  Instamart: "#ef9851",
  BigBasket:"#168730",
  Minutes: "#468acb",
};

export function Overview({
  data,
  channel,
  selectChannel,
  inspect,
  formatInr,
}: {
  data: WorkspaceOverview;
  channel: "ALL" | ChannelStat["platform"];
  selectChannel: (value: "ALL" | ChannelStat["platform"]) => void;
  inspect: (row: ReconciliationRow) => void;
  formatInr: (value: number) => string;
}) {
  const k = data.kpis;
  const channels = data.channelBreakdown ?? [];
  const total = channels.reduce((sum, row) => sum + Math.max(0, row.leakageInr), 0);
  const deadlines = data.exceptions
    .filter((row) => row.status !== "RECOVERED" && (channel === "ALL" || row.platform === channel))
    .sort((a, b) => a.deadlineHours - b.deadlineHours)
    .slice(0, 3);
  const metrics = [
    {
      label: "Bank shortfall",
      value: formatInr(k.bankUtrShortfallInr ?? 0),
      detail: `${k.bankUtrMatchedCount ?? 0} transfers matched`,
      icon: Landmark,
      href: "/reconciliation?tab=bank-utr",
    },
    {
      label: "Daily ad savings",
      value: formatInr(k.adSavingsDailyInr ?? 0),
      detail: `${k.pausedCampaignsCount ?? 0} campaigns paused`,
      icon: Megaphone,
      href: "/profitability?tab=adguard",
    },
    {
      label: "PINs out of stock",
      value: k.pinCodeOosCount ?? 0,
      detail: `${k.oosClustersCount ?? 0} affected clusters`,
      icon: MapPin,
      href: "/stockouts?tab=pincodes",
    },
  ];
  const selected = channels.find((row) => row.platform === channel);
  return (
    <>
      <div className="overviewMetrics grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-[1.25fr_1fr_1fr_1fr]">
        <Link
          className="band-navy-aurora relative isolate min-w-0 overflow-hidden rounded-2xl p-3 text-white sm:p-4 xl:p-5"
          href="/reconciliation?tab=claims"
        >
          <svg
            aria-hidden
            viewBox="0 0 320 160"
            preserveAspectRatio="none"
            className="absolute inset-0 -z-10 size-full"
            fill="none"
            stroke="#70f4ce"
            strokeOpacity=".18"
          >
            {Array.from({ length: 24 }, (_, i) => (
              <path key={i} d={`M70 180 Q${200 + i * 5} ${170 - i * 5} 340 ${i * 7}`} />
            ))}
          </svg>
          <div className="flex items-center gap-2 text-xs xl:text-sm font-semibold text-emerald-100">
            <Wallet size={18} /> Open claims{" "}
            <ArrowUpRight size={17} className="ml-auto hidden sm:block" />
          </div>
          <p className="font-display mt-5 text-lg font-bold tracking-tight wrap-anywhere sm:text-2xl xl:text-3xl">
            {formatInr(k.recoverableInr)}
          </p>
          <p className="mt-2 text-xs text-emerald-100">
            {k.openDisputes} active · {k.urgentDeadlines} due within 24h
          </p>
        </Link>
        {metrics.map(({ label, value, detail, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="card-corp flex min-w-0 flex-col rounded-2xl p-3 sm:p-4 xl:p-5"
          >
            <div className="workspace-note flex items-center gap-2 text-xs font-semibold xl:text-sm">
              <Icon className="workspace-action shrink-0" size={17} />
              {label}
              <ArrowUpRight size={16} className="ml-auto hidden sm:block" />
            </div>
            <p className="font-display mt-auto pt-5 text-lg font-bold tracking-tight wrap-anywhere sm:text-2xl xl:text-3xl">
              {value}
            </p>
            <p className="workspace-note mt-2 text-xs">{detail}</p>
          </Link>
        ))}
      </div>
      <div className="overviewCharts grid gap-5 xl:grid-cols-[1.13fr_1fr]">
        <section className="card-corp min-w-0 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">Claims by channel</h2>
            {channel !== "ALL" && (
              <button
                type="button"
                onClick={() => selectChannel("ALL")}
                className="workspace-action text-xs font-semibold"
              >
                Clear filter
              </button>
            )}
          </div>
          {channels.length ? (
            <>
              <p className="workspace-note mt-1 text-xs">
                Select a channel to filter deadlines and the ledger.
              </p>
              <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative grid size-40 shrink-0 place-items-center">
                  <svg
                    aria-hidden
                    viewBox="0 0 120 120"
                    className="absolute inset-0 size-full -rotate-90"
                    fill="none"
                    strokeWidth="13"
                  >
                    <circle cx="60" cy="60" r="51" stroke="var(--subtle)" />
                    {total > 0 &&
                      channels.map((ch, i) => {
                        const pct = (100 * Math.max(0, ch.leakageInr)) / total;
                        const offset = channels
                          .slice(0, i)
                          .reduce((sum, c) => sum + (100 * Math.max(0, c.leakageInr)) / total, 0);
                        return (
                          <circle
                            key={ch.platform}
                            cx="60"
                            cy="60"
                            r="51"
                            pathLength="100"
                            stroke={channelColors[ch.platform]}
                            strokeDasharray={`${pct === 100 ? 100 : Math.max(0, pct - Math.min(0.65, pct / 4))} 100`}
                            strokeDashoffset={-offset}
                            opacity={channel === "ALL" || channel === ch.platform ? 1 : 0.22}
                            className="motion-safe:transition-opacity"
                          />
                        );
                      })}
                  </svg>
                  <div className="max-w-28 text-center">
                    <p className="workspace-note text-xs">{selected?.platform ?? "All channels"}</p>
                    <p className="font-display mt-1 text-sm font-bold tracking-tight wrap-anywhere">
                      {formatInr(selected?.leakageInr ?? total)}
                    </p>
                  </div>
                </div>
                <div className="w-full min-w-0 space-y-1">
                  {channels.map((ch) => (
                    <button
                      key={ch.platform}
                      type="button"
                      aria-pressed={channel === ch.platform}
                      onClick={() => selectChannel(channel === ch.platform ? "ALL" : ch.platform)}
                      className={`workspace-row flex w-full flex-wrap items-center gap-2 rounded-lg px-2 py-2.5 text-[13px] ${channel === ch.platform ? "workspace-tint ring-1 ring-emerald-500" : ""}`}
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ background: channelColors[ch.platform] }}
                      />
                      <span className="font-medium">{ch.platform}</span>
                      <strong className="ml-auto font-semibold">{formatInr(ch.leakageInr)}</strong>
                      <span className="workspace-note w-9 text-right text-xs">
                        {total ? Math.round((Math.max(0, ch.leakageInr) * 100) / total) : 0}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="workspace-note py-12 text-center text-sm">
              Import a settlement to see claims by channel.
            </p>
          )}
        </section>
        <section className="card-corp min-w-0 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">Dispute deadlines</h2>
            <Link className="workspace-action text-xs font-semibold" href="/reconciliation?tab=claims">
              View all →
            </Link>
          </div>
          <p className="workspace-note mt-1 text-xs">
            {channel === "ALL" ? "All channels" : channel} · Earliest deadline first
          </p>
          <div className="mt-3">
            {deadlines.length === 0 && (
              <div className="workspace-note flex items-center justify-center gap-2 py-12 text-sm">
                <CircleCheck size={18} />
                No pending disputes
              </div>
            )}
            {deadlines.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => inspect(item)}
                className="workspace-row workspace-divider flex w-full items-center gap-3 border-b py-3 text-left last:border-0"
              >
                <span
                  className="hidden size-9 shrink-0 place-items-center rounded-xl text-sm font-bold text-white sm:grid"
                  style={{ background: channelColors[item.platform] }}
                >
                  {item.platform[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.issueType}</span>
                  <span className="workspace-note mt-1 block truncate text-xs">
                    {item.platform} · {item.poNumber}
                  </span>
                </span>
                <span className="text-right text-sm font-semibold">
                  {formatInr(item.outstandingInr ?? item.amountInr)}
                  <span
                    className={`mt-1 flex items-center justify-end gap-1 text-xs font-medium ${item.deadlineHours <= 24 ? "text-rose-600" : "workspace-note"}`}
                  >
                    <Clock size={12} />
                    {item.deadlineHours < 0
                      ? "Overdue"
                      : item.deadlineHours === 0
                        ? "Due now"
                        : `${item.deadlineHours}h left`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
