import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  LayoutList,
  Lightbulb,
  Square,
  StickyNote,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type {
  NormalizedSummaryCard,
  ReadingScale,
  UnitProgress,
} from "../../types/curriculum";
import { CodeAndDiagram } from "./CodeAndDiagram";

interface SummaryTabProps {
  unitId: string;
  cards: NormalizedSummaryCard[];
  initialCardIndex?: number;
  progress?: UnitProgress;
  readingScale: ReadingScale;
  onChangeReadingScale: (scale: ReadingScale) => void;
  onToggleUnderstood: (cardIndex: number) => void;
  onToggleBookmark: (cardIndex: number) => void;
  onSaveNote: (cardIndex: number, note: string) => void;
}

type ReadingMode = "flow" | "focus";

export function SummaryTab({
  unitId,
  cards,
  initialCardIndex,
  progress,
  readingScale,
  onChangeReadingScale,
  onToggleUnderstood,
  onToggleBookmark,
  onSaveNote,
}: SummaryTabProps) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<ReadingMode>("flow");
  const [examFocusOnly, setExamFocusOnly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState(initialCardIndex ?? 0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [openNoteCardIdx, setOpenNoteCardIdx] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const understoodSet = new Set(progress?.understoodCards ?? []);
  const bookmarkedSet = new Set(progress?.bookmarkedCards ?? []);
  const notesMap = progress?.cardNotes ?? {};

  useEffect(() => {
    const startIdx =
      typeof initialCardIndex === "number" &&
      initialCardIndex >= 0 &&
      initialCardIndex < cards.length
        ? initialCardIndex
        : 0;
    setActiveCardIdx(startIdx);
    setOpenNoteCardIdx(null);

    if (typeof initialCardIndex === "number") {
      window.setTimeout(() => {
        const el = document.getElementById(`topic-card-${unitId}-${startIdx}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }, [unitId, initialCardIndex, cards.length]);

  // Live scroll reading progress bar (flow mode)
  useEffect(() => {
    if (mode !== "flow") return;

    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setScrollRatio(1);
        return;
      }
      setScrollRatio(Math.max(0, Math.min(1, window.scrollY / maxScroll)));
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [mode, cards.length, examFocusOnly]);

  // IntersectionObserver for automatic active topic tracking in flow mode
  useEffect(() => {
    if (mode !== "flow" || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const idxAttr = visible[0].target.getAttribute("data-card-index");
          if (idxAttr !== null) {
            const parsed = Number(idxAttr);
            if (Number.isInteger(parsed)) setActiveCardIdx(parsed);
          }
        }
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: 0.05 }
    );

    for (const card of cards) {
      const el = document.getElementById(`topic-card-${unitId}-${card.index}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [mode, unitId, cards]);

  const goStep = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= cards.length) return;
      setStepDirection(nextIdx >= activeCardIdx ? 1 : -1);
      setActiveCardIdx(nextIdx);
      setOpenNoteCardIdx(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [activeCardIdx, cards.length]
  );

  // Keyboard arrow navigation in Adım Adım (focus) mode
  useEffect(() => {
    if (mode !== "focus") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight" && activeCardIdx < cards.length - 1) {
        e.preventDefault();
        goStep(activeCardIdx + 1);
      } else if (e.key === "ArrowLeft" && activeCardIdx > 0) {
        e.preventDefault();
        goStep(activeCardIdx - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, activeCardIdx, cards.length, goStep]);

  const jumpToCard = (idx: number) => {
    setMobileMenuOpen(false);
    if (mode === "focus") {
      goStep(idx);
      return;
    }
    setActiveCardIdx(idx);
    const el = document.getElementById(`topic-card-${unitId}-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const openNoteEditor = (cardIdx: number) => {
    if (openNoteCardIdx === cardIdx) {
      setOpenNoteCardIdx(null);
      return;
    }
    setNoteDraft(notesMap[cardIdx] ?? "");
    setOpenNoteCardIdx(cardIdx);
  };

  const readingProgress =
    mode === "focus"
      ? cards.length > 0
        ? (activeCardIdx + 1) / cards.length
        : 1
      : scrollRatio;

  const renderCardArticle = (card: NormalizedSummaryCard) => {
    const done = understoodSet.has(card.index);
    const bookmarked = bookmarkedSet.has(card.index);
    const savedNote = notesMap[card.index] ?? "";
    const noteOpen = openNoteCardIdx === card.index;

    return (
      <article
        key={card.index}
        id={`topic-card-${unitId}-${card.index}`}
        data-card-index={card.index}
        className={`scroll-mt-24 border p-5 sm:p-7 ${mode === "flow" ? "cv-card" : ""}`}
        style={{
          borderColor: done ? "var(--border-strong)" : "var(--border-hairline)",
          backgroundColor: "var(--surface-page)",
        }}
      >
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="space-y-1">
            <span
              className="inline-block text-xs font-bold tabular-nums"
              style={{ color: "var(--ink-muted)" }}
            >
              Konu {String(card.index + 1).padStart(2, "0")} /{" "}
              {String(cards.length).padStart(2, "0")}
            </span>
            <h2 className="text-xl font-extrabold leading-snug tracking-tight sm:text-2xl">
              {card.heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark(card.index)}
              className={`pressable inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold ${
                bookmarked ? "btn-ink" : "btn-subtle"
              }`}
              aria-pressed={bookmarked}
              title="Tekrar Kutuma işaretle"
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${bookmarked ? "fill-current" : ""}`}
              />
              <span className="hidden sm:inline">
                {bookmarked ? "İşaretli" : "İşaretle"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openNoteEditor(card.index)}
              className={`pressable inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold ${
                savedNote || noteOpen ? "btn-outline" : "btn-subtle"
              }`}
              aria-expanded={noteOpen}
              title="Bu konuya kişisel not ekle"
            >
              <StickyNote className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {savedNote ? "Notu düzenle" : "Not"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleUnderstood(card.index)}
              className={`pressable inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                done ? "btn-ink" : "btn-outline"
              }`}
              aria-pressed={done}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{done ? "Anlaşıldı" : "Anladım"}</span>
            </button>
          </div>
        </div>

        {/* Saved personal note preview / editor */}
        {(savedNote || noteOpen) && (
          <div
            className="mt-4 border p-3.5"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            {noteOpen ? (
              <div className="space-y-2.5">
                <label
                  htmlFor={`note-input-${unitId}-${card.index}`}
                  className="block text-xs font-bold"
                >
                  Kişisel Konu Notun (Tekrar Kutum’da da görünür)
                </label>
                <textarea
                  id={`note-input-${unitId}-${card.index}`}
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Örn. Hoca bu tabloyu yazılıda soracağını söyledi..."
                  className="w-full border p-2.5 text-sm outline-none"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                    color: "var(--ink-primary)",
                  }}
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {savedNote && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveNote(card.index, "");
                        setNoteDraft("");
                        setOpenNoteCardIdx(null);
                      }}
                      className="pressable btn-subtle px-3 py-1 text-xs font-semibold"
                    >
                      Notu sil
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpenNoteCardIdx(null)}
                    className="pressable btn-subtle px-3 py-1 text-xs font-semibold"
                  >
                    Kapat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveNote(card.index, noteDraft);
                      setOpenNoteCardIdx(null);
                    }}
                    className="pressable btn-ink px-3.5 py-1 text-xs font-bold"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <StickyNote className="h-3.5 w-3.5" />
                    <span>Senin Notun</span>
                  </div>
                  <p
                    className="reading-prose-sm"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {savedNote}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNoteEditor(card.index)}
                  className="pressable btn-subtle shrink-0 px-2.5 py-1 text-xs font-semibold"
                >
                  Düzenle
                </button>
              </div>
            )}
          </div>
        )}

        {!examFocusOnly && (
          <div className="mt-5 space-y-5">
            <div>
              <h3
                className="mb-1.5 text-xs font-bold"
                style={{ color: "var(--ink-muted)" }}
              >
                Konunun Özü
              </h3>
              <p
                className="prose-measure reading-prose"
                style={{ color: "var(--ink-primary)" }}
              >
                {card.coreIdea}
              </p>
            </div>

            {card.bulletPoints.length > 0 && (
              <ul className="prose-measure space-y-2">
                {card.bulletPoints.map((point, idx) => (
                  <li
                    key={idx}
                    className="reading-prose-sm flex items-start gap-2.5"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    <span
                      className="mt-2.5 h-1.5 w-1.5 shrink-0"
                      style={{ backgroundColor: "var(--ink-primary)" }}
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}

            {card.codeExample && (
              <CodeAndDiagram kind="code" content={card.codeExample} />
            )}

            {card.textDiagram && (
              <CodeAndDiagram kind="diagram" content={card.textDiagram} />
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3.5">
          <div
            className="border-l-4 p-4"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold">
              <Lightbulb className="h-4 w-4 shrink-0" />
              <span>Sınavda Nasıl Çıkar?</span>
            </div>
            <p
              className="prose-measure reading-prose-sm"
              style={{ color: "var(--ink-primary)" }}
            >
              {card.examTip}
            </p>
          </div>

          {card.mistakes.length > 0 && (
            <div
              className="hatch-surface border border-dashed p-4"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
              }}
            >
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  {card.mistakes.length > 1
                    ? "Sık Yapılan Hatalar"
                    : "Sık Yapılan Hata"}
                </span>
              </div>
              {card.mistakes.length === 1 ? (
                <p
                  className="prose-measure reading-prose-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {card.mistakes[0]}
                </p>
              ) : (
                <ul className="prose-measure space-y-1.5">
                  {card.mistakes.map((m, idx) => (
                    <li
                      key={idx}
                      className="reading-prose-sm flex items-start gap-2"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      <span className="font-bold">—</span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  const activeFocusCard = cards[activeCardIdx] ?? cards[0];

  return (
    <div className="space-y-6">
      {/* Live 2px reading progress indicator pinned at top */}
      <div
        className="no-print fixed left-0 right-0 top-14 z-20 h-[2px] pointer-events-none lg:top-0"
        style={{ backgroundColor: "var(--border-hairline)" }}
        aria-hidden="true"
      >
        <motion.div
          className="h-full w-full origin-left"
          style={{ backgroundColor: "var(--ink-primary)" }}
          initial={false}
          animate={{ scaleX: readingProgress }}
          transition={{ duration: 0.14, ease: "easeOut" }}
        />
      </div>

      {/* Controls Toolbar */}
      <div
        className="no-print flex flex-wrap items-center justify-between gap-3 border p-3.5 sm:p-4"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Flow vs Step-by-Step mode switch */}
          <div
            className="inline-flex items-center p-0.5"
            style={{
              backgroundColor: "var(--surface-page)",
              border: "1px solid var(--border-hairline)",
            }}
            role="group"
            aria-label="Okuma modu"
          >
            <button
              type="button"
              onClick={() => setMode("flow")}
              className="pressable relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold"
              style={{
                color: mode === "flow" ? "var(--inv-ink)" : "var(--ink-secondary)",
              }}
            >
              {mode === "flow" && (
                <motion.span
                  layoutId="reading-mode-pill"
                  className="absolute inset-0 z-0"
                  style={{ backgroundColor: "var(--inv-bg)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <LayoutList className="h-3.5 w-3.5" />
                <span>Akış</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode("focus")}
              className="pressable relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold"
              style={{
                color:
                  mode === "focus" ? "var(--inv-ink)" : "var(--ink-secondary)",
              }}
            >
              {mode === "focus" && (
                <motion.span
                  layoutId="reading-mode-pill"
                  className="absolute inset-0 z-0"
                  style={{ backgroundColor: "var(--inv-bg)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <Square className="h-3.5 w-3.5" />
                <span>Adım Adım</span>
              </span>
            </button>
          </div>

          <span className="text-xs font-bold tabular-nums sm:text-sm">
            {understoodSet.size}/{cards.length} konu anlaşıldı
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Font size A- / A / A+ */}
          <div
            className="inline-flex items-center border"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-page)",
            }}
            role="group"
            aria-label="Yazı boyutu"
          >
            {(
              [
                { id: "sm", label: "A-" },
                { id: "md", label: "A" },
                { id: "lg", label: "A+" },
              ] as const
            ).map((opt) => {
              const active = readingScale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeReadingScale(opt.id)}
                  className="pressable px-2.5 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: active ? "var(--inv-bg)" : "transparent",
                    color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
                  }}
                  aria-pressed={active}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExamFocusOnly((prev) => !prev)}
            className={`pressable inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold ${
              examFocusOnly ? "btn-ink" : "btn-outline"
            }`}
            aria-pressed={examFocusOnly}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>
              {examFocusOnly
                ? "Sınav İpucu Modu: Açık"
                : "Sadece Sınav İpucu & Hatalar"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile topic selector */}
      <div className="no-print lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="pressable btn-subtle flex w-full items-center justify-between px-4 py-2.5 text-sm font-semibold"
          aria-expanded={mobileMenuOpen}
        >
          <span>
            Konular ({activeCardIdx + 1}/{cards.length})
          </span>
          <ChevronDown
            className="h-4 w-4 transition-transform duration-150"
            style={{
              transform: mobileMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </button>

        {mobileMenuOpen && (
          <nav
            aria-label="Ünite konuları"
            className="mt-2 border p-2"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <ol className="space-y-1">
              {cards.map((card) => {
                const done = understoodSet.has(card.index);
                const bookmarked = bookmarkedSet.has(card.index);
                return (
                  <li key={card.index}>
                    <button
                      type="button"
                      onClick={() => jumpToCard(card.index)}
                      className="pressable flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium"
                      style={{
                        backgroundColor:
                          activeCardIdx === card.index
                            ? "var(--surface-subtle)"
                            : "transparent",
                      }}
                    >
                      <span className="truncate">
                        {String(card.index + 1).padStart(2, "0")}. {card.heading}
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        {bookmarked && (
                          <Bookmark className="h-3 w-3 fill-current" />
                        )}
                        {done && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[248px_1fr]">
        {/* Desktop sticky topic sidebar with auto-tracking */}
        <aside className="no-print hidden lg:block">
          <div className="sticky top-24 space-y-2">
            <div
              className="flex items-center justify-between px-2 text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              <span>Ünite Konuları ({cards.length})</span>
              <span className="tabular-nums">
                {activeCardIdx + 1}/{cards.length}
              </span>
            </div>
            <nav aria-label="Ünite konuları">
              <ol className="thin-scroll overscroll-contain max-h-[70vh] space-y-1 overflow-y-auto pr-1">
                {cards.map((card) => {
                  const done = understoodSet.has(card.index);
                  const bookmarked = bookmarkedSet.has(card.index);
                  const hasNote = Boolean(notesMap[card.index]);
                  const current = activeCardIdx === card.index;
                  return (
                    <li key={card.index}>
                      <button
                        type="button"
                        onClick={() => jumpToCard(card.index)}
                        className="pressable flex w-full items-start gap-2.5 border px-2.5 py-2 text-left text-xs leading-snug"
                        style={{
                          borderColor: current
                            ? "var(--border-strong)"
                            : "transparent",
                          backgroundColor: current
                            ? "var(--surface-subtle)"
                            : "transparent",
                          color: current
                            ? "var(--ink-primary)"
                            : "var(--ink-secondary)",
                        }}
                      >
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-[10px] font-bold tabular-nums"
                          style={{
                            backgroundColor: done
                              ? "var(--inv-bg)"
                              : "var(--surface-elevated)",
                            color: done
                              ? "var(--inv-ink)"
                              : "var(--ink-secondary)",
                          }}
                        >
                          {done ? <Check className="h-3 w-3" /> : card.index + 1}
                        </span>
                        <span className="flex-1 font-medium">{card.heading}</span>
                        {(bookmarked || hasNote) && (
                          <span className="mt-0.5 flex shrink-0 items-center gap-0.5">
                            {bookmarked && (
                              <Bookmark className="h-3 w-3 fill-current" />
                            )}
                            {hasNote && <StickyNote className="h-3 w-3" />}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </aside>

        {/* Content column: Flow OR Focus Step-by-Step */}
        {mode === "flow" ? (
          <div className="space-y-6">
            {cards.map((card) => renderCardArticle(card))}
          </div>
        ) : (
          <div className="space-y-5">
            {activeFocusCard && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeFocusCard.index}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, x: stepDirection * 20 }
                  }
                  animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, x: stepDirection * -20 }
                  }
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                >
                  {renderCardArticle(activeFocusCard)}
                </motion.div>
              </AnimatePresence>
            )}

            <div
              className="flex flex-wrap items-center justify-between gap-3 border p-4"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              <button
                type="button"
                disabled={activeCardIdx <= 0}
                onClick={() => goStep(activeCardIdx - 1)}
                className="pressable btn-subtle inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Önceki konu</span>
              </button>

              <span className="text-xs font-bold tabular-nums">
                Konu {activeCardIdx + 1} / {cards.length}
              </span>

              {activeCardIdx < cards.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!understoodSet.has(activeFocusCard.index)) {
                      onToggleUnderstood(activeFocusCard.index);
                    }
                    goStep(activeCardIdx + 1);
                  }}
                  className="pressable btn-ink inline-flex items-center gap-2 px-4 py-2 text-sm font-bold"
                >
                  <span>Anladım ve sonraki konu</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!understoodSet.has(activeFocusCard.index)) {
                      onToggleUnderstood(activeFocusCard.index);
                    }
                  }}
                  className="pressable btn-ink inline-flex items-center gap-2 px-4 py-2 text-sm font-bold"
                >
                  <Check className="h-4 w-4" />
                  <span>Son konuyu tamamla</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
