// Node 20+, server-side only. Provide the HTTPS origin without /api.
export function pulseShelf(origin, key, bearer = false) {
  const base = new URL(origin);
  if (base.protocol !== "https:") throw Error("Use an HTTPS origin");
  async function request(path, input) {
    const headers = bearer ? { Authorization: "Bearer " + key } : { "X-API-Key": key };
    const response = await fetch(new URL("/api/v1/" + path, base), {
      method: input ? 'POST' : 'GET',
      body: input ? JSON.stringify(input) : undefined,
      headers: input ? {...headers,'Content-Type':'application/json'} : headers,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error("PulseShelf HTTP " + response.status);
    return response.json();
  }
  return {
    submitCommerce: (source, csv) => request("commerce", {source, csv}),
    summary: () => request("summary"),
    audit: (before) => request("audit" + (before ? "?before=" + encodeURIComponent(before) : "")),
  };
}
