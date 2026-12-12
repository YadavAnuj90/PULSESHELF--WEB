"use client";

import { useEffect } from "react";

export function dispatchTabChange(path: string, tab: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("ps:tab-change", { detail: { path, tab } })
  );
}

export function useTabSync<T extends string>(
  basePath: string,
  allowedTabs: readonly T[],
  setTab: (next: T) => void,
  aliasMap?: Record<string, T>
) {
  useEffect(() => {
    function resolve(raw: string | null): T | null {
      if (!raw) return null;
      const lower = raw.toLowerCase();
      if (aliasMap && aliasMap[lower]) return aliasMap[lower];
      const match = allowedTabs.find((t) => t.toLowerCase() === lower);
      return match ?? null;
    }

    const params = new URLSearchParams(window.location.search);
    const initial = resolve(params.get("tab"));
    if (initial) setTab(initial);

    function onTabChange(e: Event) {
      const detail = (e as CustomEvent<{ path: string; tab: string }>).detail;
      if (!detail || detail.path !== basePath) return;
      const resolved = resolve(detail.tab);
      if (resolved) setTab(resolved);
    }

    function onPopState() {
      const p = new URLSearchParams(window.location.search);
      const next = resolve(p.get("tab"));
      if (next) setTab(next);
    }

    window.addEventListener("ps:tab-change", onTabChange);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("ps:tab-change", onTabChange);
      window.removeEventListener("popstate", onPopState);
    };
  }, [basePath, allowedTabs, setTab, aliasMap]);
}
