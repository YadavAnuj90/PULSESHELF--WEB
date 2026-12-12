"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiClientError, apiFetch, saveToken } from "@/lib/api";

interface InviteInfo {
  id: string;
  organizationName: string;
  email: string;
  role: string;
  expiresAt: string;
}

const ROLE_PERMISSIONS: Record<string, { badge: string; access: string[] }> = {
  founder: {
    badge: "Founder / Admin",
    access: [
      "Full 3-way reconciliation, Bank UTRs, & Claim Dispatch",
      "True SKU P&L (COGS visible), Statutory GST & Tally/Zoho Push",
      "Team RBAC, Rate Cards, Billing & Multi-Brand Portfolio HQ",
    ],
  },
  ca: {
    badge: "Chartered Accountant / Finance Lead",
    access: [
      "GSTR-2B / GSTR-8 / Form 26AS Matcher & CA Working Papers",
      "0-paisa TallyPrime XML, Zoho Books Push & Bank UTRs",
      "Full COGS, Net Contribution & Claims Suspense Ledger",
    ],
  },
  ops: {
    badge: "Q-Comm Supply & Ops Manager",
    access: [
      "Imports, POD/Video Proof Uploads & KAM Claim Dispatches",
      "Dock QC (EAN/FSSAI), Shelf-Life Gate, ASN PDF & PIN Radar",
      "COGS & Billing tabs remain masked per workspace RBAC policy",
    ],
  },
  agency_buyer: {
    badge: "Agency / Media Buyer (COGS Masked)",
    access: [
      "Channel ROAS, Actual ACOS & Dark-Store Stockout Radar",
      "Read-only visibility into ad-waste circuit breakers",
      "COGS, Net Margin, Statutory Tax & Billing strictly masked",
    ],
  },
};

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token ?? "";

  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ ok: true; invite: InviteInfo }>(`/api/team/invites/${token}`)
      .then((res) => setInvite(res.invite))
      .catch((err) =>
        setError(err instanceof ApiClientError ? err.message : "Invite link invalid.")
      )
      .finally(() => setLoading(false));
  }, [token]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await apiFetch<{ ok: true; token: string }>("/api/team/accept", {
        method: "POST",
        body: JSON.stringify({ token, name, password }),
      });
      saveToken(res.token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not accept invite.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={invite ? `Join ${invite.organizationName}` : "Workspace Invitation"}
      sub={
        invite
          ? `You were invited as ${invite.role.toUpperCase()} (${invite.email}).`
          : "Verifying your team invitation..."
      }
      footer={
        <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
          Already have an account? Log in
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 size={18} className="animate-spin text-emerald-700" /> Loading invitation...
        </div>
      ) : !invite ? (
        <div className="card-corp rounded-2xl p-6 text-center">
          <p className="text-sm font-medium text-red-600">{error || "Invite expired or invalid."}</p>
          <Link href="/" className="btn-outline mt-4 inline-block rounded-xl px-4 py-2 text-sm">
            Return Home
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#047857]">
                <ShieldCheck size={15} />
                {(ROLE_PERMISSIONS[invite.role]?.badge ?? invite.role.toUpperCase())}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0B0F14]">
                {invite.organizationName}
              </span>
            </div>
            <ul className="space-y-1 pl-1 text-[11px] text-slate-700">
              {(ROLE_PERMISSIONS[invite.role]?.access ?? [
                "Role-scoped workspace access protected by RBAC.",
              ]).map((line) => (
                <li key={line} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <Field
            label="Full name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Priya Nair"
          />
          <Field
            label="Create password (8+ chars)"
            name="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            disabled={submitting}
            className="btn-brand flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                <CheckCircle2 size={16} /> Accept &amp; Open Workspace <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
