export interface ApiErrorPayload {
  ok?: false;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export class ApiClientError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const TOKEN_STORAGE_KEY = "ps_token";
const CACHE_TTL_MS = 5 * 60 * 1000;
const apiGetCache = new Map<string, { data: unknown; storedAt: number }>();

function cacheKey(path: string): string {
  const token = getStoredToken();
  const scope = token ? token.slice(-16) : "cookie";
  return `${scope}::${path}`;
}

export function getCachedApi<T>(path: string): T | null {
  if (typeof window === "undefined") return null;
  const hit = apiGetCache.get(cacheKey(path));
  if (!hit) return null;
  if (Date.now() - hit.storedAt > CACHE_TTL_MS) {
    apiGetCache.delete(cacheKey(path));
    return null;
  }
  return hit.data as T;
}

export function setCachedApi<T>(path: string, data: T): void {
  if (typeof window === "undefined") return;
  apiGetCache.set(cacheKey(path), { data, storedAt: Date.now() });
}

export function invalidateApiCache(pathPrefix?: string): void {
  if (!pathPrefix) {
    apiGetCache.clear();
    return;
  }
  for (const key of apiGetCache.keys()) {
    const [, route = ""] = key.split("::");
    if (route.startsWith(pathPrefix)) {
      apiGetCache.delete(key);
    }
  }
}

export function saveToken(token?: string) {
  if (typeof window === "undefined" || !token) return;
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage quota errors
  }
  invalidateApiCache();
}

export function clearToken() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
  invalidateApiCache();
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!headers.has("Content-Type") && options.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...options,
      signal: options.signal ?? (method === "GET" ? AbortSignal.timeout(45000) : undefined),
      headers,
      credentials: "include",
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiClientError(408, "This request timed out. Please try again.");
    }
    throw new ApiClientError(
      0,
      "Could not reach PulseShelf API. Make sure the backend server is running on port 4000."
    );
  }

  const data = (await res.json().catch(() => {
    if (res.ok && method === "GET" && res.status !== 204) {
      throw new ApiClientError(502, "The server returned an unreadable response. Please retry.");
    }
    return {};
  })) as T & ApiErrorPayload;
  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      data?.error || `Request failed (${res.status})`,
      data?.fieldErrors
    );
  }

  // Bust cached GET responses automatically after any mutation so tab switches never show stale totals
  if (method !== "GET" && method !== "HEAD") {
    invalidateApiCache();
  }
  return data;
}

export async function cachedApiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const data = await apiFetch<T>(path, options);
  if ((options.method ?? "GET").toUpperCase() === "GET") {
    setCachedApi(path, data);
  }
  return data;
}
