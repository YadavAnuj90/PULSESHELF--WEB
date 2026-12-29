export type PlatformRole = "super_admin" | "support" | "billing" | "engineer_readonly";

export interface PlatformUserProfile {
  id: string;
  email: string;
  name: string;
  role: PlatformRole;
  status: "ACTIVE" | "INVITED" | "DISABLED";
  mfaEnabled: boolean;
  tokenVersion: number;
  backupCodesRemaining: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PlatformSessionSummary {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  absoluteExpiresAt: string;
  ip: string;
}

export const ADMIN_ROLE_META: Record<
  PlatformRole,
  { label: string; shortLabel: string; badgeClass: string; description: string }
> = {
  super_admin: {
    label: "Super Admin",
    shortLabel: "SUPER ADMIN",
    badgeClass: "ui-pill-brand",
    description: "Full L0 control plane governance, operator staffing, billing, support, system & audit.",
  },
  support: {
    label: "Support Operator",
    shortLabel: "SUPPORT",
    badgeClass: "ui-pill-sky",
    description: "Organization metadata, session revocation, leads & error category diagnostics.",
  },
  billing: {
    label: "Billing Operator",
    shortLabel: "BILLING",
    badgeClass: "ui-pill-amber",
    description: "Plan tiers, paidUntil extensions, GST invoice ledger & refunds.",
  },
  engineer_readonly: {
    label: "Engineer (Read-Only)",
    shortLabel: "ENGINEER RO",
    badgeClass: "ui-pill-neutral",
    description: "Infrastructure readiness, queue telemetry & redacted audit diagnostics.",
  },
};

export interface AdminNavItem {
  href: string;
  label: string;
  section: "Control Plane" | "Operations" | "Governance";
  allowedRoles: PlatformRole[];
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    section: "Control Plane",
    allowedRoles: ["super_admin", "support", "billing", "engineer_readonly"],
  },
  {
    href: "/admin/organizations",
    label: "Organizations",
    section: "Control Plane",
    allowedRoles: ["super_admin", "support", "billing"],
  },
  {
    href: "/admin/users",
    label: "Customer Users",
    section: "Control Plane",
    allowedRoles: ["super_admin", "support"],
  },
  {
    href: "/admin/staff",
    label: "Platform Staff",
    section: "Governance",
    allowedRoles: ["super_admin"],
  },
  {
    href: "/admin/billing",
    label: "Billing & GST",
    section: "Operations",
    allowedRoles: ["super_admin", "billing"],
  },
  {
    href: "/admin/support",
    label: "Support Desk",
    section: "Operations",
    allowedRoles: ["super_admin", "support"],
  },
  {
    href: "/admin/system",
    label: "System Health",
    section: "Operations",
    allowedRoles: ["super_admin", "engineer_readonly"],
  },
  {
    href: "/admin/audit",
    label: "Global Audit Log",
    section: "Governance",
    allowedRoles: ["super_admin", "support", "billing", "engineer_readonly"],
  },
  {
    href: "/admin/security",
    label: "Security & Sessions",
    section: "Governance",
    allowedRoles: ["super_admin", "support", "billing", "engineer_readonly"],
  },
];

export type PlatformAction =
  | "org:edit_plan_paid_until"
  | "org:suspend_or_mode"
  | "org:revoke_sessions"
  | "user:revoke_sessions"
  | "staff:manage"
  | "billing:refund"
  | "audit:export"
  | "audit:verify"
  | "platform:emergency_switches";

const ACTION_ROLES: Record<PlatformAction, PlatformRole[]> = {
  "org:edit_plan_paid_until": ["super_admin", "billing"],
  "org:suspend_or_mode": ["super_admin"],
  "org:revoke_sessions": ["super_admin", "support"],
  "user:revoke_sessions": ["super_admin", "support"],
  "staff:manage": ["super_admin"],
  "billing:refund": ["super_admin", "billing"],
  "audit:export": ["super_admin"],
  "audit:verify": ["super_admin"],
  "platform:emergency_switches": ["super_admin"],
};

export function canAccessAdminRoute(role: PlatformRole, pathname: string): boolean {
  const normalized = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const match = ADMIN_NAV_ITEMS.find((item) => item.href === normalized);
  if (!match) return false;
  return match.allowedRoles.includes(role);
}

export function canPerformPlatformAction(role: PlatformRole, action: PlatformAction): boolean {
  return ACTION_ROLES[action].includes(role);
}
