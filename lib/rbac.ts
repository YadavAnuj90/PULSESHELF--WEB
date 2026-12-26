export type CanonicalRole = "founder" | "ca" | "ops" | "agency";

export function normalizeRole(raw?: string | null): CanonicalRole {
  const key = (raw ?? "").trim().toLowerCase();
  if (key === "founder" || key === "brand" || key === "owner") return "founder";
  if (key === "ca" || key === "finance") return "ca";
  if (key === "ops" || key === "operations") return "ops";
  if (key === "agency" || key === "agency_buyer") return "agency";
  return "agency";
}

export function canShowCostUi(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === "founder" || r === "ca";
}

export function canRoleAccess(
  role: string | null | undefined,
  allowed: readonly CanonicalRole[],
): boolean {
  return allowed.includes(normalizeRole(role));
}

export function roleDisplayLabel(role?: string | null): string {
  switch (normalizeRole(role)) {
    case "founder":
      return "Founder";
    case "ca":
      return "CA / Finance";
    case "ops":
      return "Operations";
    case "agency":
      return "Agency";
  }
}
