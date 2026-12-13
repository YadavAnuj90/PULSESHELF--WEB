"use client";

import { useEffect, useState } from "react";
import {
  Binary,
  CheckCircle2,
  FileLock2,
  History,
  Terminal,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";

interface GovernanceControl {
  icon: LucideIcon;
  badge: string;
  title: string;
  subtitle: string;
  detail: string;
}

interface AuditChainSample {
  block: string;
  action: string;
  actor: string;
  prevHash: string;
  entryHash: string;
  assertion: string;
}

const CONTROLS: readonly GovernanceControl[] = [
  {
    icon: Binary,
    badge: "0.00 PAISE DRIFT",
    title: "Integer-Paisa Precision",
    subtitle: "Zero floating-point drift",
    detail:
      "All settlement allocations, GST slabs, TCS/TDS credits, and Tally XML vouchers compute in strict 64-bit integer paise with hard Dr == Cr assertions.",
  },
  {
    icon: UserCheck,
    badge: "MAKER ≠ CHECKER",
    title: "Maker-Checker Approvals",
    subtitle: "Approval invalidation on input change",
    detail:
      "Claim submitters cannot self-approve write-offs or settlements; modifying underlying inputs invalidates prior sign-offs and enforces re-verification.",
  },
  {
    icon: FileLock2,
    badge: "CRYPTOGRAPHIC VAULT",
    title: "SHA-256 Evidence Integrity",
    subtitle: "Immutable source archive & proof packs",
    detail:
      "Raw uploaded CSVs, XLSX sheets, Debit Note PDFs, and POD scans are hashed via SHA-256 on ingest with magic-byte validation and formula neutralization.",
  },
  {
    icon: History,
    badge: "HASH-CHAINED LOGS",
    title: "Append-Only Audit Trail",
    subtitle: "Organization-isolated RBAC & historical reconstruction",
    detail:
      "Every role change, period lock, rate-card version, and ledger allocation writes to a hash-chained, tenant-isolated audit log with instant JWT revocation.",
  },
];

const AUDIT_CHAIN_SAMPLES: readonly AuditChainSample[] = [
  {
    block: "#418",
    action: "UTR_ALLOCATION_POSTED",
    actor: "role:ca",
    prevHash: "9f4c…e21a",
    entryHash: "2a8b…7c10",
    assertion: "Dr == Cr (50,00,000p)",
  },
  {
    block: "#419",
    action: "RATE_CARD_VERSIONED",
    actor: "role:founder",
    prevHash: "2a8b…7c10",
    entryHash: "7d19…b40e",
    assertion: "NO_OVERLAP_VERIFIED",
  },
  {
    block: "#420",
    action: "TAX_PERIOD_LOCKED",
    actor: "role:ca",
    prevHash: "7d19…b40e",
    entryHash: "c301…88fa",
    assertion: "2026-09 IMMUTABLE",
  },
  {
    block: "#421",
    action: "CLAIM_WRITEOFF_APPROVED",
    actor: "role:founder",
    prevHash: "c301…88fa",
    entryHash: "e912…44d3",
    assertion: "MAKER != CHECKER ✓",
  },
];

export default function GovernanceBand() {
  const [chainIdx, setChainIdx] = useState<number>(0);
  const currentEntry =
    AUDIT_CHAIN_SAMPLES[chainIdx] ?? AUDIT_CHAIN_SAMPLES[0];

  useEffect(() => {
    const id = window.setInterval(() => {
      setChainIdx((prev) => (prev + 1) % AUDIT_CHAIN_SAMPLES.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      id="governance"
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#050B0F] py-20 text-white sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(16,185,129,0.18),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
              <span className="size-1.5 rounded-full bg-[#10B981]" />
              Financial Governance &amp; Auditability
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Engineered like an institutional{" "}
              <span className="text-[#10B981]">accounting ledger.</span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Verifiable internal controls designed for statutory audits, CFO
              board sign-offs, and multi-tenant data isolation.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CONTROLS.map((ctrl, idx) => {
            const Icon = ctrl.icon;
            return (
              <ScrollReveal key={ctrl.title} delayMs={idx * 70}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-6 backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:bg-slate-900">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex size-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[#10B981]">
                        <Icon size={19} />
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-800/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                        {ctrl.badge}
                      </span>
                    </div>

                    <h3 className="font-display mt-5 text-lg font-bold text-white">
                      {ctrl.title}
                    </h3>
                    <p className="mt-1 font-mono text-xs font-medium text-[#10B981]">
                      {ctrl.subtitle}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {ctrl.detail}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Live Cycling SHA-256 Audit Chain Verifier Bar */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex items-center gap-2.5 text-emerald-400">
              <Terminal size={14} className="shrink-0" />
              <span className="font-bold tracking-wider uppercase">
                AUDIT CHAIN VERIFIER
              </span>
            </div>

            <div
              key={currentEntry.block}
              className="animate-phrase-in flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300 tabular-nums"
            >
              <span className="font-bold text-white">{currentEntry.block}</span>
              <span className="text-emerald-300">{currentEntry.action}</span>
              <span className="text-slate-400">{currentEntry.actor}</span>
              <span className="hidden text-slate-500 md:inline">
                prev:{currentEntry.prevHash} → hash:{currentEntry.entryHash}
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-[#10B981]">
                {currentEntry.assertion}
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-[#10B981]">
              <CheckCircle2 size={12} />
              CHAIN VALID
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
