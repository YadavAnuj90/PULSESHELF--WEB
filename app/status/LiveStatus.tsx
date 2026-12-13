"use client";
import { useState, useEffect } from "react";
export default function LiveStatus() {
  const [msg, set] = useState("Checking API and database…");
  useEffect(() => {
    let active = true;
    async function probe() {
      try {
        const r = await fetch("/api/health/status", {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        const data = await r.json();
        if (!r.ok || !data.ok) throw Error();
        if (active) set("API and database reachable · " + new Date(data.at).toLocaleString());
      } catch {
        if (active) set("Unable to confirm service availability · " + new Date().toLocaleString());
      }
    }
    void probe();
    const t = setInterval(probe, 60000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);
  return (
    <p role="status" className="rounded-xl border p-5 text-lg font-semibold">
      {msg}
    </p>
  );
}
