"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  badge?: string;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function Select({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = "All",
  className = "",
  disabled = false,
  searchable,
  size = "md",
  leadingIcon,
  allowClear = false,
  name,
}: {
  label?: string;
  ariaLabel?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  searchable?: boolean;
  size?: "sm" | "md";
  leadingIcon?: React.ReactNode;
  allowClear?: boolean;
  name?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [portalTheme, setPortalTheme] = useState<string>("light");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const enableSearch = searchable ?? options.length > 6;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.hint && o.hint.toLowerCase().includes(q)) ||
        (o.badge && o.badge.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const selected = options.find((o) => o.value === value);
  const hasActiveFilter = value !== "";

  const computeCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const themeEl = el.closest("[data-ui-theme]");
    setPortalTheme(
      themeEl?.getAttribute("data-ui-theme") ||
        document.documentElement.dataset.uiTheme ||
        "light",
    );

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredWidth = Math.max(rect.width, 210);
    const width = Math.min(desiredWidth, vw - 16);
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 230 && spaceAbove > spaceBelow;

    if (openUp) {
      setCoords({
        bottom: vh - rect.top + 6,
        left,
        width,
        maxHeight: Math.min(280, Math.max(140, spaceAbove - 52)),
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        left,
        width,
        maxHeight: Math.min(280, Math.max(140, spaceBelow - 52)),
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    computeCoords();
  }, [open, computeCoords]);

  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
      setQuery("");
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    }
    function onReflow() {
      computeCoords();
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open, computeCoords]);

  useEffect(() => {
    if (open && enableSearch) {
      const timer = setTimeout(() => searchRef.current?.focus(), 25);
      return () => clearTimeout(timer);
    }
  }, [open, enableSearch]);

  function pick(nextVal: string) {
    onChange(nextVal);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }

  const triggerHeight = size === "sm" ? "32px" : "36px";
  const triggerText = size === "sm" ? "text-[12px]" : "text-[13px]";

  return (
    <div ref={containerRef} className={`relative min-w-0 ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      {label && (
        <label
          htmlFor={id}
          className="mb-1 block text-[11.5px] font-medium"
          style={{ color: "var(--ui-text-muted)" }}
        >
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel ?? label ?? placeholder}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) {
              setActiveIndex(Math.max(0, filtered.findIndex((o) => o.value === value)));
            }
            return next;
          });
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) setOpen(true);
            else setActiveIndex((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) => Math.max(0, i - 1));
          } else if (e.key === "Home" && open) {
            e.preventDefault();
            setActiveIndex(0);
          } else if (e.key === "End" && open) {
            e.preventDefault();
            setActiveIndex(Math.max(0, filtered.length - 1));
          } else if (e.key === "Enter" && open && filtered[activeIndex]) {
            e.preventDefault();
            pick(filtered[activeIndex].value);
          }
        }}
        className={`ui-control flex w-full items-center justify-between gap-2 px-3 text-left disabled:opacity-50 ${triggerText}`}
        style={{
          minHeight: triggerHeight,
          borderColor: open
            ? "var(--ui-brand-bg)"
            : hasActiveFilter
              ? "color-mix(in srgb, var(--ui-brand-bg) 45%, var(--ui-rule))"
              : "var(--ui-rule)",
          backgroundColor: hasActiveFilter
            ? "color-mix(in srgb, var(--ui-brand-wash) 70%, var(--ui-surface-1))"
            : "var(--ui-surface-1)",
          boxShadow: open ? "0 0 0 3px var(--ui-brand-wash)" : undefined,
        }}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leadingIcon && (
            <span className="shrink-0" style={{ color: "var(--ui-text-subtle)" }}>
              {leadingIcon}
            </span>
          )}
          <span
            className="truncate"
            style={{
              color: hasActiveFilter
                ? "var(--ui-brand-text)"
                : selected
                  ? "var(--ui-text-primary)"
                  : "var(--ui-text-subtle)",
              fontWeight: hasActiveFilter ? 600 : 500,
            }}
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {allowClear && hasActiveFilter && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="flex h-4 w-4 items-center justify-center rounded-full"
              style={{ color: "var(--ui-brand-text)" }}
            >
              <X size={11} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            style={{ color: open || hasActiveFilter ? "var(--ui-brand-text)" : "var(--ui-text-subtle)" }}
          />
        </span>
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            data-ui-v2="true"
            data-ui-theme={portalTheme}
            role="listbox"
            aria-label={ariaLabel ?? label ?? placeholder}
            className="ui-pop-in fixed z-[160] overflow-hidden rounded-xl backdrop-blur-xl"
            style={{
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              backgroundColor: "color-mix(in srgb, var(--ui-surface-1) 96%, transparent)",
              boxShadow: "var(--ui-shadow-pop)",
            }}
          >
            {enableSearch && (
              <div
                className="flex items-center gap-2 border-b px-3 py-2"
                style={{
                  borderColor: "var(--ui-rule)",
                  backgroundColor: "color-mix(in srgb, var(--ui-surface-2) 60%, transparent)",
                }}
              >
                <Search size={13} className="shrink-0" style={{ color: "var(--ui-text-subtle)" }} />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveIndex((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveIndex((i) => Math.max(0, i - 1));
                    } else if (e.key === "Enter" && filtered[activeIndex]) {
                      e.preventDefault();
                      pick(filtered[activeIndex].value);
                    }
                  }}
                  placeholder="Filter options..."
                  className="w-full border-0 bg-transparent text-[12.5px] outline-none"
                  style={{ color: "var(--ui-text-primary)", minHeight: "22px" }}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                    className="rounded p-0.5"
                    style={{ color: "var(--ui-text-subtle)" }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            <div className="overflow-y-auto p-1.5" style={{ maxHeight: coords.maxHeight }}>
              {filtered.length === 0 ? (
                <p
                  className="px-3 py-3 text-center text-[12px]"
                  style={{ color: "var(--ui-text-subtle)" }}
                >
                  No matching options
                </p>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={`${opt.value}::${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => pick(opt.value)}
                      className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors"
                      style={{
                        backgroundColor: isSelected
                          ? "var(--ui-brand-wash)"
                          : isActive
                            ? "var(--ui-surface-2)"
                            : "transparent",
                        color: isSelected ? "var(--ui-brand-text)" : "var(--ui-text-primary)",
                        fontWeight: isSelected ? 600 : 450,
                      }}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate">{opt.label}</span>
                          {opt.badge && (
                            <span
                              className="ui-font-mono shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: "var(--ui-surface-2)",
                                color: "var(--ui-text-muted)",
                              }}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </span>
                        {opt.hint && (
                          <span
                            className="mt-0.5 block truncate text-[11px] font-normal"
                            style={{ color: "var(--ui-text-subtle)" }}
                          >
                            {opt.hint}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <Check
                          size={14}
                          className="shrink-0"
                          style={{ color: "var(--ui-brand-text)" }}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
