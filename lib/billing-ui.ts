export type BillingUiTone = "mint" | "amber" | "coral" | "sky" | "neutral";

export interface BillingAccessLike {
  end?: string;
  status?: string;
  days?: number;
  graceDays?: number;
  graceEndsAt?: string | null;
  graceDaysLeft?: number;
  writable?: boolean;
  plan?: string;
}

export interface BillingUiState {
  chipLabel: string;
  chipTone: BillingUiTone;
  writable: boolean;
  banner: null | {
    tone: BillingUiTone;
    message: string;
    ctaLabel?: string;
    ctaHref?: string;
  };
}

function titleCasePlan(planKey: string): string {
  if (!planKey) return "Plan";
  if (planKey === "pilot") return "Trial";
  return planKey.charAt(0).toUpperCase() + planKey.slice(1).toLowerCase();
}

export function deriveBillingUiState(
  billing?: BillingAccessLike | null,
  orgPlan?: string | null,
): BillingUiState {
  const rawPlan = (billing?.plan || orgPlan || "pilot").toLowerCase();
  const status = (billing?.status || "").toLowerCase();
  const days = typeof billing?.days === "number" ? billing.days : 0;
  const writable = billing?.writable !== false;

  if (status === "suspended") {
    return {
      chipLabel: "Suspended",
      chipTone: "coral",
      writable: false,
      banner: {
        tone: "coral",
        message: "Workspace suspended by platform administrator. Contact support to restore access.",
      },
    };
  }

  if (status === "expired" || status === "cancelled" || (!writable && rawPlan === "pilot")) {
    const isTrial = rawPlan === "pilot";
    return {
      chipLabel: isTrial ? "Trial ended" : "Subscription ended",
      chipTone: "coral",
      writable: false,
      banner: {
        tone: "coral",
        message: isTrial
          ? "Trial ended — workspace is read-only. Activate a plan to resume imports, claims & exports."
          : "Subscription ended — workspace is read-only. Renew to resume imports, claims & exports.",
        ctaLabel: "Manage billing",
        ctaHref: "/settings?tab=billing",
      },
    };
  }

  if (status === "grace") {
    const left = billing?.graceDaysLeft ?? 1;
    return {
      chipLabel: `Grace · ${left}d left`,
      chipTone: "amber",
      writable,
      banner: {
        tone: "amber",
        message: `Payment grace period — ${left} day${left === 1 ? "" : "s"} left before workspace switches to read-only.`,
        ctaLabel: "Manage billing",
        ctaHref: "/settings?tab=billing",
      },
    };
  }

  if (status === "past_due") {
    return {
      chipLabel: "Past due",
      chipTone: "amber",
      writable,
      banner: {
        tone: "amber",
        message: "Payment past due — settle your invoice or update your mandate to keep write access.",
        ctaLabel: "Manage billing",
        ctaHref: "/settings?tab=billing",
      },
    };
  }

  if (status === "cancelling") {
    const endDate = billing?.end ? billing.end.slice(0, 10) : "end of cycle";
    return {
      chipLabel: `${titleCasePlan(rawPlan)} · Ending`,
      chipTone: "amber",
      writable,
      banner: {
        tone: "amber",
        message: `Subscription scheduled to end on ${endDate}.`,
        ctaLabel: "Resume plan",
        ctaHref: "/settings?tab=billing",
      },
    };
  }

  if (status === "trial" || rawPlan === "pilot") {
    const chipLabel = days > 0 ? `Trial · ${days}d left` : "Trial";
    if (days > 0 && days <= 5) {
      return {
        chipLabel,
        chipTone: "amber",
        writable,
        banner: {
          tone: "amber",
          message: `Trial ends in ${days} day${days === 1 ? "" : "s"} — activate a plan to keep write access.`,
          ctaLabel: "Choose a plan",
          ctaHref: "/settings?tab=billing",
        },
      };
    }
    return {
      chipLabel,
      chipTone: "sky",
      writable,
      banner: null,
    };
  }

  return {
    chipLabel: titleCasePlan(rawPlan),
    chipTone: "neutral",
    writable,
    banner: null,
  };
}
