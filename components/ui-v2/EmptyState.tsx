"use client";

import { useState } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { StatusPill } from "./StatusPill";

export function EmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  samplePreview,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  samplePreview?: React.ReactNode;
}) {
  const [showSample, setShowSample] = useState(false);

  return (
    <div className="ui-surface-1 overflow-hidden">
      <div className="flex flex-col items-start gap-3 px-5 py-7 sm:px-7 sm:py-8">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "var(--ui-brand-wash)",
            color: "var(--ui-brand-text)",
          }}
        >
          <Icon size={18} />
        </span>
        <div className="max-w-xl">
          <h3
            className="text-[15px] font-semibold"
            style={{ color: "var(--ui-text-primary)" }}
          >
            {title}
          </h3>
          <p
            className="mt-1 text-[13px] leading-5"
            style={{ color: "var(--ui-text-muted)" }}
          >
            {description}
          </p>
        </div>
        {(primaryAction || secondaryAction) && (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {primaryAction}
            {secondaryAction}
          </div>
        )}
      </div>

      {samplePreview && (
        <div
          className="border-t px-5 py-3 sm:px-7"
          style={{
            borderColor: "var(--ui-rule)",
            backgroundColor: "var(--ui-surface-2)",
          }}
        >
          <button
            type="button"
            aria-expanded={showSample}
            onClick={() => setShowSample((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left text-[12px] font-medium"
            style={{ color: "var(--ui-text-muted)" }}
          >
            <span className="flex items-center gap-2">
              <span>Sample preview</span>
              <StatusPill label="Sample data · fictitious" tone="neutral" hideIcon />
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform ${showSample ? "rotate-180" : ""}`}
            />
          </button>
          {showSample && (
            <div className="mt-3 opacity-85" aria-label="Sample data preview">
              {samplePreview}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
