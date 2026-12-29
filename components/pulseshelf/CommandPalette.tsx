"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, Moon, Search, Sun, X } from "lucide-react";
import { UI_NAV_REGISTRY } from "@/lib/nav-registry";
import { canRoleAccess, normalizeRole } from "@/lib/rbac";

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: "Navigate" | "Quick actions";
  href?: string;
  onRun?: () => void;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

export function CommandPalette({
  role,
  scope,
  open,
  onClose,
  darkMode,
  onToggleDark,
}: {
  role: string;
  scope: string;
  open: boolean;
  onClose: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const canonicalRole = normalizeRole(role);

  const path = usePathname();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [hits, setHits] = useState<CommandItem[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const key = "ps:frequent:" + scope;
    try {
      const previous = JSON.parse(localStorage.getItem(key) || "{}");
      previous[path] = (Number(previous[path]) || 0) + 1;
      setCounts(previous);
      localStorage.setItem(key, JSON.stringify(previous));
    } catch {
      setCounts({});
    }
  }, [path, scope]);
  useEffect(() => {
    setHits([]);
    setMessage("");
    if (!open || query.trim().length < 2) return;
    let active = true;
    setMessage("Searching workspace…");
    const timer = setTimeout(async () => {
      try {
        const data = await apiFetch<{ results: { label: string; hint: string; href: string }[] }>(
          "/api/growth/search?q=" + encodeURIComponent(query.trim()),
        );
        if (!active) return;
        setHits(
          data.results.map((r) => ({ ...r, id: r.href, icon: Search, group: "Navigate" as const })),
        );
        setMessage("");
      } catch {
        if (active) setMessage("Record search unavailable. Page shortcuts still work.");
      }
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query, scope]);
  useEffect(() => {
    if (open)
      document.getElementById("ps-option-" + activeIdx)?.scrollIntoView({ block: "nearest" });
  }, [activeIdx, open]);
  const items: CommandItem[] = useMemo(() => {
    const navItems: CommandItem[] = UI_NAV_REGISTRY.filter((item) =>
      canRoleAccess(canonicalRole, item.allowedRoles),
    ).map((item) => ({
      id: item.href,
      label: item.label,
      hint: `${item.href} · ${item.purpose}`,
      group: "Navigate",
      href: item.href,
      icon: item.icon,
    }));

    navItems.push({
      id: "toggle-theme",
      label: darkMode ? "Switch to light theme" : "Switch to dark theme",
      hint: "Toggle calm ledger appearance",
      group: "Quick actions",
      onRun: () => onToggleDark(),
      icon: darkMode ? Sun : Moon,
    });

    return navItems;
  }, [canonicalRole, darkMode, onToggleDark]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q)
      return [...items].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).slice(0, 14);
    return hits.concat(
      items.filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)),
    );
  }, [items, query, hits, counts]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIdx(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        const item = filtered[activeIdx];
        if (item.href) router.push(item.href);
        if (item.onRun) item.onRun();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIdx, router, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search workspace"
    >
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="fixed inset-0 border-0"
        style={{ backgroundColor: "var(--ui-backdrop)" }}
      />
      <div
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl"
        style={{ backgroundColor: "var(--ui-surface-1)", boxShadow: "var(--ui-shadow-pop)" }}
      >
        <div
          className="flex items-center gap-2.5 border-b px-4 py-3"
          style={{ borderColor: "var(--ui-rule)" }}
        >
          <Search size={16} style={{ color: "var(--ui-text-subtle)" }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            aria-label="Search pages, SKUs, orders and locations"
            maxLength={100}
            placeholder="Search pages, SKUs, orders or locations…"
            className="w-full border-0 bg-transparent text-[13.5px] outline-none"
            style={{ color: "var(--ui-text-primary)", minHeight: "24px" }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md p-1"
            style={{ color: "var(--ui-text-subtle)" }}
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          <p role="status" className="px-3 py-2 text-xs opacity-75">
            {message ||
              (!query.trim()
                ? "Frequently used & shortcuts"
                : hits.length
                  ? hits.length + " workspace results"
                  : "")}
          </p>
          {filtered.length === 0 && !message ? (
            <p
              className="px-3 py-6 text-center text-[13px]"
              style={{ color: "var(--ui-text-subtle)" }}
            >
              No matches for “{query}”.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  id={"ps-option-" + idx}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    if (item.href) router.push(item.href);
                    if (item.onRun) item.onRun();
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left"
                  style={{
                    backgroundColor: active ? "var(--ui-brand-wash)" : "transparent",
                    color: active ? "var(--ui-brand-text)" : "var(--ui-text-primary)",
                  }}
                >
                  <Icon size={15} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{item.label}</span>
                    <span
                      className="block truncate text-[11.5px]"
                      style={{ color: "var(--ui-text-subtle)" }}
                    >
                      {item.hint}
                    </span>
                  </span>
                  {active && <CornerDownLeft size={13} className="shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
