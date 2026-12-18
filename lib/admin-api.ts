export class AdminApiError extends Error {
  status: number;
  data?: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.data = data;
  }
}

let inMemoryCsrfToken = "";

export function setAdminCsrfMemory(token: string) {
  inMemoryCsrfToken = token || "";
}

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

export function getAdminCsrfToken(): string {
  const fromCookie = readCookie("__Host-ps_admin_csrf") || readCookie("ps_admin_csrf");
  if (fromCookie) {
    inMemoryCsrfToken = fromCookie;
    return fromCookie;
  }
  return inMemoryCsrfToken;
}

export interface AdminFetchOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  reauthToken?: string;
  redirectOnUnauthorized?: boolean;
}

export async function adminApiFetch<T = unknown>(
  path: string,
  options: AdminFetchOptions = {},
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrf = getAdminCsrfToken();
    if (csrf) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  if (options.reauthToken) {
    headers["X-Platform-Reauth"] = options.reauthToken;
  }

  const res = await fetch(path, {
    method,
    credentials: "include",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: Record<string, unknown> | undefined;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      options.redirectOnUnauthorized !== false &&
      typeof window !== "undefined" &&
      !path.startsWith("/api/platform/auth/login") &&
      !path.startsWith("/api/platform/auth/mfa") &&
      !path.startsWith("/api/platform/auth/reauth") &&
      !window.location.pathname.endsWith("/login") &&
      !window.location.pathname.endsWith("/mfa") &&
      !window.location.pathname.includes("/mfa/setup")
    ) {
      window.location.assign("/admin/login?expired=1");
    }

    const msg =
      (parsed?.message as string) ||
      (parsed?.error as string) ||
      `Platform request failed (${res.status})`;
    throw new AdminApiError(res.status, msg, parsed);
  }

  if (parsed && typeof parsed.csrfToken === "string") {
    setAdminCsrfMemory(parsed.csrfToken);
  }

  return (parsed ?? {}) as T;
}

export async function adminDownloadCsv(path: string, fallbackFileName: string) {
  const res = await fetch(path, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new AdminApiError(res.status, `CSV download failed (${res.status})`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") || "";
  const fileMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileMatch?.[1] || fallbackFileName;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
