"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { triggerCsvDownload } from "@/lib/sample-csv";
import { formatPaise } from "@/lib/money";
import type { Desk } from "./CommandHome";
import x from "./executive.module.css";

const cash = (p: number) => formatPaise(p, { decimals: 2 });
const day = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
type View = { title: string; detail: string; columns: string[]; rows: string[][]; href: string };
export function GrowthReview({ d, actions }: { d: Desk; actions: () => void }) {
  const o = d.opportunity;
  const [tab, pick] = useState(""),
    [query, search] = useState(""),
    [answer, respond] = useState("");
  const filters = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  function matches(row: string[], terms: string[]) {
    const text = row.join(" ").toLowerCase();
    return terms.every((t) => text.includes(t));
  }
  const [limit, more] = useState(8);
  const views: View[] = [];
  if (d.access.finance && d.access.stock) {
    views.push({
      title: "Sales loss",
      detail:
        "Observed outage time × daily demand × selling price. Demand uses earlier weekday or recent sales, adjusted for promotions and seasonality. Run rates fill gaps. Ranges use earlier daily prediction errors and require 10 validation days. Overlapping PINs share one store estimate at the highest concurrent rate. Restored daily potential follows a confirmed return to stock. All amounts are estimates. " +
        (d.loss?.missing ?? 0) +
        " unpriced location records excluded. Up to 500 highest-loss store days.",
      href: "/availability",
      columns: [
        "Date (IST)",
        "Market",
        "SKU",
        "Store",
        "PINs",
        "Hours out",
        "Estimated loss",
        "Demand basis",
        "Range",
        "Restored / day",
      ],
      rows: d.lossRows.map((r) => [
        r.date,
        r.platform,
        r.sku,
        r.store || "—",
        r.pins.join(", "),
        (r.durationMs / 3600000).toFixed(2),
        cash(r.value),
        r.basis +
          (r.samples ? " · " + r.samples + "d" : "") +
          (r.factor !== 1 ? " × " + Number(r.factor.toFixed(2)) : ""),
        r.radiusPaisa == null
          ? "—"
          : cash(Math.max(0, r.value - r.radiusPaisa)) + " – " + cash(r.value + r.radiusPaisa),
        r.restoredDaily === null ? "—" : cash(r.restoredDaily),
      ]),
    });
    views.push({
      title: "PIN losses",
      detail:
        "Top 100 marketplace and PIN estimates. If several PINs share a store, only the overlapping loss is divided equally. Actual customer demand by PIN may differ.",
      columns: ["Market", "PIN", "Allocated loss"],
      rows: d.pinLoss.map((r) => [r.platform, r.pin, cash(r.value)]),
      href: "/availability",
    });
    if (d.access.ads)
      views.push({
        title: "Ad exposure",
        href: "/growth/ads",
        detail:
          "Daily ad spend where a priced outage overlapped the same marketplace, SKU, city and day. Review availability before increasing budgets. This cannot establish actual wasted spend.",
        columns: ["Campaign", "Market", "SKU", "City", "Spend exposed", "Last overlap"],
        rows: o.spend.map((r) => [
          r.campaign,
          r.platform,
          r.sku,
          r.city,
          cash(r.exposed),
          r.latest,
        ]),
      });
  }
  views.push(
    {
      title: "Competitor gaps",
      href: "/growth/pricing",
      detail:
        "A matched rival was out of stock while your listing was available in the same PIN. Confirm local inventory and contribution before increasing visibility.",
      columns: ["SKU", "Market", "City", "PIN", "Rival", "Rival SKU", "Observed", "Source"],
      rows: o.openings.map((r) => [
        r.sku,
        r.platform,
        r.city,
        r.pin,
        r.brand,
        r.competitor,
        day(r.at),
        r.source,
      ]),
    },
    {
      title: "City prices",
      href: "/growth/pricing",
      detail:
        "Only fresh listings with confirmed stock status. Price pressure is the share of matched, available rivals with a lower comparable unit price. First seen means a single capture in this period.",
      columns: [
        "Market",
        "City",
        "Matched",
        "Price pressure",
        "Promotions",
        "First seen",
        "Rival outages",
      ],
      rows: o.cities.map((r) => [
        r.platform,
        r.city,
        String(r.matched),
        r.matched ? Math.round((100 * r.cheaper) / r.matched) + "%" : "—",
        String(r.promos),
        String(r.firstSeen),
        String(r.openings),
      ]),
    },
    {
      title: "Assortment",
      href: "/growth/pricing",
      detail:
        "An available rival has a linked SKU present elsewhere in this marketplace. Check missing local evidence and serviceability before expanding.",
      columns: ["SKU", "Marketplace", "City", "PIN", "Rival"],
      rows: o.gaps.map((r) => [r.sku, r.platform, r.city, r.pin, r.brand]),
    },
    {
      title: "Search",
      href: "/growth/search-rank",
      detail:
        "Organic ranks below the top three score 5 points per lost position, plus 15 when sponsored rank is in the top three. Capped at 100. Inspect the listing and availability before changing spend.",
      columns: [
        "Keyword",
        "Market",
        "City",
        "PIN",
        "Organic",
        "Sponsored",
        "Priority / 100",
        "Observed",
      ],
      rows: o.search.map((r) => [
        r.keyword,
        r.platform,
        r.city,
        r.pin,
        String(r.organic),
        String(r.sponsored ?? "—"),
        String(r.score),
        day(r.at),
      ]),
    },
  );
  const review = d.review;
  if (review)
    views.unshift({
      title: "Priorities",
      href: "/dashboard?tab=actions",
      detail:
        "Current issues ordered by urgency, then impact weighted by past outcomes. A 50% weight is used until five comparable cases have evidence. Estimated improvement uses one additional success and failure for stability. Lower Brier scores indicate closer predictions. Approval remains with your team.",
      columns: [
        "Suggested action",
        "Market",
        "Evidence",
        "Review before acting",
        "Basis",
        "Impact",
        "Improvement estimate",
        "Earlier successes",
        "Brier score",
        "As of",
      ],
      rows: review.recommendations.map((r) => [
        r.title,
        r.platform,
        r.detail,
        r.guidance,
        r.basis,
        r.impact === null ? "—" : cash(r.impact),
        r.probability === null ? "Learning" : Math.round(r.probability * 100) + "%",
        r.improved + " / " + r.measured,
        r.brier === null ? "—" : r.brier.toFixed(3) + " · " + r.tested + " checks",
        day(r.asOf),
      ]),
    });
  const view = views.find((v) => v.title === tab) ?? views.find((v) => v.rows.length) ?? views[0];
  const rows = view.rows.filter((r) => matches(r, filters));
  function choose(v: View) {
    pick(v.title);
    search("");
    more(8);
    respond("");
  }
  function ask(q: string) {
    const title =
      /what (should|can) (i|we)|priority|prioriti[sz]e|actions?|recommend|next step/i.test(q)
        ? "Priorities"
        : /ad spend|campaign|roas|\bads?\b/i.test(q)
          ? "Ad exposure"
          : /sales|revenue|loss|lost sales/i.test(q) ||
              (/stockout/i.test(q) && !/competitor|rival/i.test(q))
            ? /\bpin(s|code)?\b|\b[1-9]\d{5}\b/i.test(q) && !/sku|product|store/i.test(q)
              ? "PIN losses"
              : "Sales loss"
            : /rank|search|keyword/i.test(q)
              ? "Search"
              : /expand|assortment|new pin/i.test(q)
                ? "Assortment"
                : /price|discount|promotion/i.test(q)
                  ? "City prices"
                  : /rival|competitor/i.test(q)
                    ? "Competitor gaps"
                    : "";
    const target = views.find((v) => v.title === title);
    if (!target) {
      respond("Ask about one of the available topics below.");
      return;
    }
    choose(target);
    const tokens = q.toLowerCase().match(/[\p{L}\p{N}_-]+/gu) ?? [];
    const ignore = new Set([
      "and",
      "the",
      "were",
      "which",
      "what",
      "why",
      "how",
      "could",
      "can",
      "for",
      "with",
      "are",
      "did",
      "was",
      "should",
      "our",
      "lost",
      "sales",
      "stock",
      "search",
      "rank",
      "keywords",
      "keyword",
      "loss",
      "price",
      "alert",
      "low",
      "out",
      "sku",
      "pin",
      "city",
      "show",
      "where",
      "today",
      "from",
      "market",
      "store",
      "product",
      "list",
      "spend",
      "actions",
      "review",
      "next",
      "priority",
      "suggest",
      "improve",
      "share",
      "rival",
      "competitor",
      "discount",
    ]);
    const focus = tokens.filter(
      (t) =>
        t.length >= 3 &&
        !ignore.has(t) &&
        (/^[1-9]\d{5}$/.test(t) ||
          ["blinkit", "zepto", "instamart", "bigbasket", "minutes"].includes(t) ||
          target.rows.some((r) =>
            r.some((cell) =>
              String(cell)
                .toLowerCase()
                .split(/[^\p{L}\p{N}_-]+/u)
                .includes(t),
            ),
          )),
    );
    const identifiers = Array.from(q.matchAll(/\b(?:sku|store|city|pin)\s+([\w.-]+)/gi), (m) =>
      m[1].toLowerCase().replace(/[.]+$/, ""),
    );
    for (const word of identifiers)
      if (!ignore.has(word) && !focus.includes(word)) focus.push(word);
    let amount = 0;
    const subset = target.rows.filter((r, i) => {
      if (!matches(r, focus)) return false;
      if (title === "Sales loss") {
        const pin = focus.find((t) => /^[1-9]\d{5}$/.test(t));
        amount += pin ? (d.lossRows[i].allocation[pin] ?? 0) : d.lossRows[i].value;
      }
      if (title === "PIN losses") amount += d.pinLoss[i].value;
      if (title === "Ad exposure") amount += o.spend[i].exposed;
      return true;
    });
    search(focus.join(" "));
    const summary =
      title === "Priorities"
        ? "Review " +
          subset[0]?.[0] +
          " on " +
          subset[0]?.[1] +
          ". " +
          subset[0]?.[2] +
          ". " +
          subset[0]?.[3]
        : title === "Search"
          ? "Check “" +
            subset[0]?.[0] +
            "” first. Verify stock and organic visibility before raising spend."
          : title === "Competitor gaps"
            ? "Your SKU " +
              subset[0]?.[0] +
              " was available in PIN " +
              subset[0]?.[3] +
              " while " +
              subset[0]?.[4] +
              " was out of stock."
            : target.columns.map((name, i) => name + " " + subset[0]?.[i]).join(" · ");
    respond(
      subset.length
        ? target.title +
            " · " +
            subset.length +
            " matching records. " +
            (title === "Sales loss" || title === "PIN losses" || title === "Ad exposure"
              ? "Estimated subtotal " + cash(amount) + ". "
              : "") +
            (focus.length ? "Matched " + focus.join(", ") + ". " : "All shown locations. ") +
            summary
        : "No qualifying observations for this question in the selected period.",
    );
  }
  function exportResults() {
    if (!review) return;
    const records = review.history.map((r) =>
      [
        r.key,
        r.at,
        r.platform,
        r.area,
        r.basis,
        r.baseline,
        r.after,
        r.prior,
        r.probability ?? "",
        Number(r.improved),
      ]
        .map((x) => '"' + String(x).replaceAll('"', '""') + '"')
        .join(","),
    );
    triggerCsvDownload(
      "growth-outcomes.csv",
      [
        "case,measured_at,platform,area,basis,before_paisa,after_paisa,prior_cases,predicted_improvement,improved",
        ...records,
      ].join("\r\n"),
    );
  }
  return (
    <section className={x.panel + " " + x.review}>
      <div className={x.head}>
        <h2>
          <Sparkles size={17} /> Growth opportunities
        </h2>
        <button className={x.textButton} onClick={actions}>
          Review daily actions ↗
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(String(new FormData(e.currentTarget).get("question")));
        }}
      >
        <input
          required
          maxLength={200}
          aria-label="Ask about growth"
          name="question"
          placeholder={
            d.access.finance ? "Where did we lose sales?" : "Which competitors ran out of stock?"
          }
        />
        <button className={x.primary}>Ask about growth</button>
      </form>
      {answer && <p role="status">{answer}</p>}
      <div className={x.tools}>
        {views.map((v) => (
          <button key={v.title} aria-pressed={view === v} onClick={() => choose(v)}>
            {v.title} · {v.rows.length}
          </button>
        ))}
      </div>
      <p>{view.detail}</p>
      <div className={x.head}>
        <label>
          <Search size={14} />
          <input
            value={query}
            aria-label="Filter evidence"
            placeholder="Search SKU, city, PIN…"
            onChange={(e) => {
              respond("");
              search(e.target.value);
              more(8);
            }}
          />
        </label>
        <Link className={x.textButton} href={view.href}>
          Inspect source ↗
        </Link>
      </div>
      {rows.length ? (
        <div className={x.tableWrap}>
          <table>
            <thead>
              <tr>
                {view.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      data-tone={
                        view.title === "City prices" && j === 3 && cell !== "—"
                          ? parseInt(cell) >= 50
                            ? "coral"
                            : "mint"
                          : undefined
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No matching evidence. Check the period and source coverage.</p>
      )}
      {rows.length > limit && (
        <button className={x.textButton} onClick={() => more(limit + 20)}>
          Show more · {rows.length - limit} remaining
        </button>
      )}
      <small>
        Rule-based answers from this view ·{" "}
        {view.title === "Sales loss"
          ? "Up to 500 store-day"
          : view.title === "Priorities"
            ? "Up to 25"
            : "Up to 100"}{" "}
        results · Changes require human approval.
      </small>
      {review && (
        <div className={x.head}>
          <small>
            {review.accepted} of {review.decisions} decisions assigned or resolved ·{" "}
            {review.improved} of {review.measured} measured resolutions had a lower recorded impact.
            These observations alone cannot establish cause.
          </small>
          {review.history.length > 0 && (
            <button className={x.textButton} onClick={exportResults}>
              Export last {review.history.length} outcomes
            </button>
          )}
        </div>
      )}
    </section>
  );
}
