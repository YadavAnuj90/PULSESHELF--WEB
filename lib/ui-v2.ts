export type UiThemePref = "light" | "dark" | "system";
export type ResolvedUiTheme = "light" | "dark";
export type UiDensity = "comfortable" | "compact";

const THEME_STORAGE_KEY = "ps_ui_theme_v2";
const LEGACY_THEME_KEY = "ps_theme";
const LEGACY_COMPACT_KEY = "ps:compact";
const NAV_GROUPS_PREFIX = "ps_nav_groups_v2:";
const DENSITY_PREFIX = "ps_density_v2:";

export function isUiV2Enabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_UI_V2;
  if (flag === "0" || flag === "false") return false;
  return true;
}

export function readStoredThemePref(): UiThemePref {
  if (typeof window === "undefined") return "light";
  const v2 = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (v2 === "light" || v2 === "dark" || v2 === "system") return v2;
  const legacy = window.localStorage.getItem(LEGACY_THEME_KEY);
  if (legacy === "dark" || legacy === "light") return legacy;
  return "system";
}

export function resolveUiTheme(pref: UiThemePref): ResolvedUiTheme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyUiTheme(pref: UiThemePref): ResolvedUiTheme {
  const resolved = resolveUiTheme(pref);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.uiTheme = resolved;
    root.dataset.uiV2 = "true";
    root.classList.toggle("dark", resolved === "dark");
    root.style.colorScheme = resolved;
  }
  return resolved;
}

export function persistThemePref(pref: UiThemePref): ResolvedUiTheme {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    if (pref === "light" || pref === "dark") {
      window.localStorage.setItem(LEGACY_THEME_KEY, pref);
    }
  }
  return applyUiTheme(pref);
}

export function readStoredDensity(userId?: string | null): UiDensity {
  if (typeof window === "undefined") return "comfortable";
  const key = `${DENSITY_PREFIX}${userId || "anon"}`;
  const saved = window.localStorage.getItem(key);
  if (saved === "compact" || saved === "comfortable") return saved;
  if (window.localStorage.getItem(LEGACY_COMPACT_KEY) === "1") {
    window.localStorage.setItem(key, "compact");
    return "compact";
  }
  return "comfortable";
}

export function persistDensity(density: UiDensity, userId?: string | null): void {
  if (typeof window === "undefined") return;
  const key = `${DENSITY_PREFIX}${userId || "anon"}`;
  window.localStorage.setItem(key, density);
  window.localStorage.setItem(LEGACY_COMPACT_KEY, density === "compact" ? "1" : "0");
  document.documentElement.dataset.density = density;
  document.documentElement.classList.toggle("dense", density === "compact");
}

export function readStoredNavGroups(userId?: string | null): string[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${NAV_GROUPS_PREFIX}${userId || "anon"}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
}

export function persistNavGroups(groups: string[], userId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${NAV_GROUPS_PREFIX}${userId || "anon"}`, JSON.stringify(groups));
  } catch {
    // ignore storage quota errors
  }
}

export function formatIstDate(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return "—";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatIstDateInput(ymd: string | null | undefined): string {
  if (!ymd) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd.trim());
  if (!m) return formatIstDate(ymd);
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return ymd;
  return formatIstDate(d);
}
