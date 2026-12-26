"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Check, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";

interface BlockDef {
  seq: number;
  action: string;
  actor: string;
  createdAt: string;
  payload: string;
  tamperedPayload: string;
}

interface ComputedBlock extends BlockDef {
  prevHash: string;
  storedHash: string;
  recomputedHash: string;
  valid: boolean;
}

const RAW_BLOCKS: readonly BlockDef[] = [
  {
    seq: 414,
    action: "CLAIM_SUBMITTED",
    actor: "ops@example.in",
    createdAt: "2026-11-18T09:12:00Z",
    payload: '{"claim":"CLM-2604","amountInr":81280}',
    tamperedPayload: '{"claim":"CLM-2604","amountInr":81280}',
  },
  {
    seq: 415,
    action: "CLAIM_APPROVED",
    actor: "ca@example.in",
    createdAt: "2026-11-18T11:05:00Z",
    payload: '{"claim":"CLM-2604","makerNeqChecker":true}',
    tamperedPayload: '{"claim":"CLM-2604","makerNeqChecker":true}',
  },
  {
    seq: 416,
    action: "TAX_PERIOD_LOCKED",
    actor: "ca@example.in",
    createdAt: "2026-11-19T16:40:00Z",
    payload: '{"period":"2026-11","itcLockedInr":101268}',
    tamperedPayload: '{"period":"2026-11","itcLockedInr":191268}',
  },
  {
    seq: 417,
    action: "TALLY_XML_EXPORTED",
    actor: "ca@example.in",
    createdAt: "2026-11-19T17:10:00Z",
    payload: '{"vouchers":14,"drEqualsCr":true}',
    tamperedPayload: '{"vouchers":14,"drEqualsCr":true}',
  },
];

async function sha256(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function shortHash(hex: string): string {
  return hex.length >= 10 ? `${hex.slice(0, 6)}…${hex.slice(-4)}` : hex;
}

export default function AuditChainV2() {
  const [blocks, setBlocks] = useState<ComputedBlock[]>([]);
  const [tampered, setTampered] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const [status, setStatus] = useState<"idle" | "verifying" | "valid" | "broken">("idle");

  useEffect(() => {
    let alive = true;
    (async () => {
      let prev = "0000000000000000";
      const out: ComputedBlock[] = [];
      for (const b of RAW_BLOCKS) {
        const canonical = `${prev}|org_demo|${b.actor}|${b.action}|${b.createdAt}|${b.payload}`;
        const hash = await sha256(canonical);
        out.push({
          ...b,
          prevHash: prev,
          storedHash: hash,
          recomputedHash: hash,
          valid: true,
        });
        prev = hash;
      }
      if (alive) setBlocks(out);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function runVerify(withTamper: boolean) {
    if (blocks.length === 0) return;
    setTampered(withTamper);
    setStatus("verifying");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let prev = "0000000000000000";
    let brokenSeen = false;
    const verified: ComputedBlock[] = [];

    for (const b of blocks) {
      const payloadToHash = withTamper ? b.tamperedPayload : b.payload;
      const canonical = `${prev}|org_demo|${b.actor}|${b.action}|${b.createdAt}|${payloadToHash}`;
      const recomputed = await sha256(canonical);
      const valid = !brokenSeen && recomputed === b.storedHash;
      if (!valid) brokenSeen = true;
      verified.push({ ...b, recomputedHash: recomputed, valid });
      prev = recomputed;
    }

    setBlocks(verified);

    if (reduce) {
      setCheckedCount(verified.length);
      setStatus(brokenSeen ? "broken" : "valid");
      return;
    }

    setCheckedCount(0);
    for (let i = 0; i < verified.length; i++) {
      await new Promise((r) => setTimeout(r, 200));
      setCheckedCount(i + 1);
    }
    setStatus(brokenSeen ? "broken" : "valid");
  }

  return (
    <div className="mt-12 border-t pt-10" style={{ borderColor: "var(--v2-rule)" }}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="f-display text-xl font-bold" style={{ color: "var(--v2-text)" }}>
            Tamper-evident SHA-256 audit chain
          </h3>
          <p className="mt-1 max-w-[60ch] text-sm" style={{ color: "var(--v2-muted)" }}>
            In-browser SHA-256 illustration of PulseShelf&apos;s append-only hash chain. Editing one
            older entry breaks every hash after it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runVerify(false)}
            className="btn btn-primary !px-4 !text-xs"
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Verify chain</span>
          </button>
          <button
            type="button"
            onClick={() => void runVerify(true)}
            className="btn btn-ghost !px-4 !text-xs"
          >
            <ShieldAlert size={15} aria-hidden="true" />
            <span>Tamper #416</span>
          </button>
          {(tampered || status !== "idle") && (
            <button
              type="button"
              onClick={() => {
                setTampered(false);
                setCheckedCount(0);
                setStatus("idle");
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium cursor-pointer"
              style={{ color: "var(--v2-muted)" }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal scroll-safe chain of linked blocks */}
      <div className="mt-6 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Hash-chained audit log blocks">
        <div className="flex min-w-[780px] items-stretch gap-3">
          {blocks.map((b, idx) => {
            const inspected = idx < checkedCount;
            const state = !inspected ? undefined : b.valid ? "matched" : "broken";
            const displayedPayload = tampered ? b.tamperedPayload : b.payload;

            return (
              <div key={b.seq} className="flex flex-1 items-center gap-3">
                <div
                  data-state={state}
                  className="flex h-full flex-1 flex-col justify-between rounded-lg border p-4"
                  style={{
                    borderColor:
                      !inspected
                        ? "var(--v2-rule)"
                        : b.valid
                          ? "var(--v2-mint)"
                          : "var(--v2-amber)",
                    backgroundColor: "var(--v2-ink)",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="f-mono text-xs font-bold" style={{ color: "var(--v2-text)" }}>
                        #{b.seq}
                      </span>
                      {inspected &&
                        (b.valid ? (
                          <span className="f-mono inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--v2-mint)" }}>
                            <Check size={12} aria-hidden="true" /> Valid
                          </span>
                        ) : (
                          <span className="f-mono inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--v2-amber)" }}>
                            <AlertTriangle size={12} aria-hidden="true" /> Broken
                          </span>
                        ))}
                    </div>
                    <p className="f-mono mt-1.5 text-[11px] font-semibold" style={{ color: "var(--v2-violet)" }}>
                      {b.action}
                    </p>
                    <p className="f-mono mt-1 break-all text-[11px]" style={{ color: tampered && b.seq === 416 ? "var(--v2-amber)" : "var(--v2-muted)" }}>
                      {displayedPayload}
                    </p>
                  </div>

                  <div className="f-mono mt-3 space-y-1 border-t pt-2.5 text-[10px]" style={{ borderColor: "var(--v2-rule)", color: "var(--v2-muted)" }}>
                    <p>prev: {shortHash(b.prevHash)}</p>
                    <p style={{ color: inspected && !b.valid ? "var(--v2-amber)" : "var(--v2-text)" }}>
                      hash: {shortHash(b.recomputedHash)}
                    </p>
                  </div>
                </div>

                {idx < blocks.length - 1 && (
                  <ArrowRight
                    size={16}
                    className="shrink-0"
                    style={{
                      color:
                        idx + 1 < checkedCount && !blocks[idx + 1].valid
                          ? "var(--v2-amber)"
                          : "var(--v2-muted)",
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs" aria-live="polite">
        <span style={{ color: "var(--v2-muted)" }}>
          Sample data · Internal verification helper runs on SHA-256 chained records.
        </span>
        {status === "valid" && (
          <span className="f-mono inline-flex items-center gap-1.5 font-semibold" style={{ color: "var(--v2-mint)" }}>
            <Check size={14} aria-hidden="true" /> 4 of 4 blocks valid
          </span>
        )}
        {status === "broken" && (
          <span className="f-mono inline-flex items-center gap-1.5 font-semibold" style={{ color: "var(--v2-amber)" }}>
            <AlertTriangle size={14} aria-hidden="true" /> Hash mismatch detected at #416 · chain broken
          </span>
        )}
      </div>
    </div>
  );
}
