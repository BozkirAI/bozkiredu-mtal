import { useEffect, useMemo, useRef, useState } from "react";
import { BorderBeam } from "border-beam";
import { BookOpen, CornerDownLeft, FileText, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { normalizeTurkish } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type { ResolvedTheme } from "../lib/theme";
import type { CurriculumIndex } from "../types/curriculum";

interface CommandSearchProps {
  open: boolean;
  index: CurriculumIndex;
  resolvedTheme: ResolvedTheme;
  animationsEnabled: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

type SearchResultItem =
  | {
      type: "subject";
      id: string;
      title: string;
      subtitle: string;
      meta: string;
      route: AppRoute;
    }
  | {
      type: "unit";
      id: string;
      title: string;
      subtitle: string;
      meta: string;
      route: AppRoute;
    };

export function CommandSearch({
  open,
  index,
  resolvedTheme,
  animationsEnabled,
  onClose,
  onNavigate,
}: CommandSearchProps) {
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery("");
      setActiveIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = normalizeTurkish(query);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];

    const matchedSubjects: SearchResultItem[] = [];
    for (const s of index.subjects) {
      if (terms.length === 0 || terms.every((t) => s.searchText.includes(t))) {
        matchedSubjects.push({
          type: "subject",
          id: `s:${s.key}`,
          title: s.subjectName,
          subtitle: `${s.grade}. Sınıf — ${s.fieldName}`,
          meta: `${s.units.length} ünite`,
          route: {
            kind: "subject",
            grade: s.grade,
            fieldSlug: s.fieldSlug,
            subjectSlug: s.subjectSlug,
          },
        });
      }
    }

    const matchedUnits: SearchResultItem[] = [];
    if (terms.length > 0) {
      for (const u of index.units) {
        if (terms.every((t) => u.searchText.includes(t))) {
          matchedUnits.push({
            type: "unit",
            id: `u:${u.id}`,
            title: `Ünite ${u.unitNumber}: ${u.title}`,
            subtitle: `${u.grade}. Sınıf — ${u.subjectName}`,
            meta: `${u.estimatedMinutes} dk`,
            route: { kind: "unit", unitId: u.id },
          });
        }
      }
    }

    if (terms.length === 0) {
      return matchedSubjects.slice(0, 10);
    }

    return [...matchedSubjects.slice(0, 6), ...matchedUnits.slice(0, 20)];
  }, [index, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIdx((prev) =>
          results.length > 0 ? (prev + 1) % results.length : 0
        );
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIdx((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (event.key === "Enter" && results[activeIdx]) {
        event.preventDefault();
        onNavigate(results[activeIdx].route);
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, results, activeIdx, onNavigate, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="command-backdrop"
          className="no-print fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--ink-primary) 42%, transparent)",
          }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15, ease: "easeOut" } }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Ders ve ünite arama"
        >
          <motion.div
            className="panel-frame w-full max-w-2xl overflow-hidden"
            style={{
              backgroundColor: "var(--surface-page)",
              borderColor: "var(--border-strong)",
            }}
            initial={{ opacity: 0, scale: 0.985, y: -6 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
            }}
            exit={{
              opacity: 0,
              scale: 0.985,
              transition: { duration: 0.14, ease: "easeOut" },
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <BorderBeam
              size="line"
              colorVariant="mono"
              theme={resolvedTheme}
              active={animationsEnabled && !reduced && query.trim().length > 0}
              strength={0.85}
              className="w-full"
            >
              <div
                className="flex items-center gap-3 border-b px-4 py-3.5"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                }}
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <label htmlFor="bozkir-command-search" className="sr-only">
                  Ders ve ünite ara
                </label>
                <input
                  id="bozkir-command-search"
                  ref={inputRef}
                  type="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`${index.subjects.length} ders ve ${index.units.length} ünite içinde ara (ör. SQL, Mesleki Gelişim, 10. sınıf, VLAN)…`}
                  className="w-full bg-transparent text-base outline-none sm:text-sm"
                  style={{ color: "var(--ink-primary)" }}
                />
                <button
                  type="button"
                  onClick={onClose}
                  className="pressable flex h-7 w-7 items-center justify-center rounded-md border"
                  style={{ borderColor: "var(--border-hairline)" }}
                  aria-label="Aramayı kapat"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </BorderBeam>

            <div className="thin-scroll overscroll-contain max-h-[55vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div
                  className="px-4 py-10 text-center text-sm"
                  style={{ color: "var(--ink-muted)" }}
                >
                  “{query}” için eşleşen ders veya ünite bulunamadı. Farklı bir konu adı dene.
                </div>
              ) : (
                <ul className="space-y-1" role="listbox">
                  {results.map((item, idx) => {
                    const selected = idx === activeIdx;
                    return (
                      <li key={item.id} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIdx(idx)}
                          onClick={() => {
                            onNavigate(item.route);
                            onClose();
                          }}
                          className="pressable flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left"
                          style={{
                            backgroundColor: selected
                              ? "var(--inv-bg)"
                              : "transparent",
                            color: selected
                              ? "var(--inv-ink)"
                              : "var(--ink-primary)",
                          }}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {item.type === "subject" ? (
                              <BookOpen className="h-4 w-4 shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold">
                                {item.title}
                              </div>
                              <div
                                className="truncate text-xs"
                                style={{
                                  color: selected
                                    ? "var(--inv-muted)"
                                    : "var(--ink-muted)",
                                }}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-xs">
                            <span
                              style={{
                                color: selected
                                  ? "var(--inv-muted)"
                                  : "var(--ink-muted)",
                              }}
                            >
                              {item.meta}
                            </span>
                            {selected && <CornerDownLeft className="h-3.5 w-3.5" />}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-muted)",
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <kbd className="kbd-cap">↑</kbd>
                  <kbd className="kbd-cap">↓</kbd>
                  <span>gez</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="kbd-cap">↵</kbd>
                  <span>aç</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="kbd-cap">Esc</kbd>
                  <span>kapat</span>
                </span>
              </div>
              <span className="font-mono-code tabular-nums">{results.length} sonuç</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
