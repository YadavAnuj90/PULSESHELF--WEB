"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronDown } from "lucide-react";
import { StatusPill, type StatusTone } from "./StatusPill";

export function PageHeader({
  eyebrow,
  title,
  purpose,
  guide,
  nextHref,
  nextLabel,
  badge,
  actions,
  inlineControl,
}: {
  eyebrow?: string;
  title: string;
  purpose?: string;
  guide?: string;
  nextHref?: string;
  nextLabel?: string;
  badge?: { label: string; tone: StatusTone };
  actions?: React.ReactNode;
  inlineControl?: React.ReactNode;
}) {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <div className="min-w-0 space-y-2.5">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          {eyebrow && (
            <div className="mb-1 flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--ui-brand-bg)" }}
              />
              <span
                className="text-[11.5px] font-medium"
                style={{ color: "var(--ui-brand-text)" }}
              >
                {eyebrow}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h1
              className="ui-font-display text-[22px] font-semibold leading-7 tracking-tight sm:text-[25px]"
              style={{ color: "var(--ui-text-primary)" }}
            >
              {title}
            </h1>
            {badge && <StatusPill label={badge.label} tone={badge.tone} />}
          </div>
          {purpose && (
            <p
              className="mt-0.5 max-w-2xl text-[13px] leading-5"
              style={{ color: "var(--ui-text-muted)" }}
            >
              {purpose}
            </p>
          )}
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 lg:max-w-[58%] lg:justify-end">
          {inlineControl}
          {guide && (
            <button
              type="button"
              aria-expanded={guideOpen}
              onClick={() => setGuideOpen((v) => !v)}
              className="ui-btn-secondary px-2.5 text-[12px]"
              style={{
                minHeight: "34px",
                borderColor: guideOpen ? "var(--ui-brand-bg)" : undefined,
                backgroundColor: guideOpen ? "var(--ui-brand-wash)" : undefined,
                color: guideOpen ? "var(--ui-brand-text)" : undefined,
              }}
            >
              <BookOpen size={13} />
              <span>Guide</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-150 ${guideOpen ? "rotate-180" : ""}`}
              />
            </button>
          )}
          {actions}
        </div>
      </div>

      {guide && guideOpen && (
        <div
          role="region"
          aria-label={`${title} guide`}
          className="ui-surface-2 ui-pop-in flex flex-wrap items-center justify-between gap-3 border-l-2 px-4 py-3 text-[12.5px] leading-5"
          style={{
            color: "var(--ui-text-muted)",
            borderLeftColor: "var(--ui-brand-bg)",
          }}
        >
          <p className="max-w-3xl">{guide}</p>
          <div className="flex shrink-0 items-center gap-3">
            {nextHref && nextLabel && (
              <Link
                href={nextHref}
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color: "var(--ui-brand-text)" }}
              >
                {nextLabel}
                <ArrowUpRight size={13} />
              </Link>
            )}
            <Link
              href="/help"
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: "var(--ui-text-primary)" }}
            >
              Help centre
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
