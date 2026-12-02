import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCw,
  Shuffle,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  generateFlashcards20,
  type StudyFlashcard,
} from "../../lib/activities";
import type {
  NormalizedSummaryCard,
  QuickCheckQuestion,
  UnitProgress,
} from "../../types/curriculum";
import { ProgressBar } from "../ProgressBar";

interface FlashcardTabProps {
  unitId: string;
  cards: NormalizedSummaryCard[];
  questions: QuickCheckQuestion[];
  progress?: UnitProgress;
  onSetMastered: (cardIndex: number, mastered: boolean) => void;
}

export function FlashcardTab({
  unitId,
  cards,
  questions,
  progress,
  onSetMastered,
}: FlashcardTabProps) {
  const reduced = useReducedMotion();

  const deck = useMemo(
    () => generateFlashcards20(cards, questions, unitId),
    [cards, questions, unitId]
  );

  const [order, setOrder] = useState<number[]>(() => deck.map((c) => c.index));
  const [onlyReview, setOnlyReview] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);

  useEffect(() => {
    setOrder(deck.map((c) => c.index));
    setPos(0);
    setFlipped(false);
    setOnlyReview(false);
    setCategoryFilter("all");
  }, [deck]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of deck) {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [deck]);

  const masteredSet = useMemo(() => {
    const valid = new Set(
      (progress?.masteredFlashcards ?? []).filter(
        (idx) => idx >= 0 && idx < deck.length
      )
    );
    return valid;
  }, [progress?.masteredFlashcards, deck.length]);

  const visibleOrder = useMemo(() => {
    let list = order;
    if (categoryFilter !== "all") {
      list = list.filter((idx) => deck[idx]?.category === categoryFilter);
    }
    if (onlyReview) {
      const remaining = list.filter((idx) => !masteredSet.has(idx));
      if (remaining.length > 0) list = remaining;
    }
    return list.length > 0 ? list : order;
  }, [order, categoryFilter, onlyReview, masteredSet, deck]);

  const safePos = Math.min(pos, Math.max(0, visibleOrder.length - 1));
  const currentCardIndex = visibleOrder[safePos] ?? 0;
  const currentCard = deck[currentCardIndex] ?? deck[0];
  const isMastered = currentCard ? masteredSet.has(currentCard.index) : false;

  const goNext = useCallback(() => {
    setDirection(1);
    setFlipped(false);
    setPos((prev) => (prev + 1) % visibleOrder.length);
  }, [visibleOrder.length]);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setFlipped(false);
    setPos((prev) => (prev - 1 + visibleOrder.length) % visibleOrder.length);
  }, [visibleOrder.length]);

  const handleShuffle = () => {
    const copy = [...order];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setOrder(copy);
    setPos(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        setFlipped((v) => !v);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  if (!currentCard) return null;

  const masteredPercent =
    deck.length > 0 ? Math.round((masteredSet.size / deck.length) * 100) : 0;
  const remainingCount = deck.length - masteredSet.size;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div
        className="space-y-3 border p-4"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-bold tabular-nums">
            Biliyorum: {masteredSet.size}/{deck.length} kart (%{masteredPercent})
          </span>
          <div className="flex items-center gap-2">
            {remainingCount > 0 && remainingCount < deck.length && (
              <button
                type="button"
                onClick={() => {
                  setOnlyReview((v) => !v);
                  setPos(0);
                  setFlipped(false);
                }}
                className={`pressable px-2.5 py-1 text-xs font-semibold ${
                  onlyReview ? "btn-ink" : "btn-subtle"
                }`}
              >
                {onlyReview
                  ? `Tümünü göster (${deck.length})`
                  : `Tekrar edilecekler (${remainingCount})`}
              </button>
            )}
            <button
              type="button"
              onClick={handleShuffle}
              className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Karıştır</span>
            </button>
          </div>
        </div>

        <ProgressBar percent={masteredPercent} />

        {/* Category filter chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("all");
              setPos(0);
              setFlipped(false);
            }}
            className={`pressable px-2.5 py-1 text-[11px] font-bold ${
              categoryFilter === "all" ? "btn-ink" : "btn-subtle"
            }`}
          >
            Tümü ({deck.length})
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat);
                setPos(0);
                setFlipped(false);
              }}
              className={`pressable px-2.5 py-1 text-[11px] font-semibold ${
                categoryFilter === cat ? "btn-ink" : "btn-subtle"
              }`}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      <div className="perspective-1200">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${currentCard.index}-${safePos}`}
            initial={
              reduced ? { opacity: 0 } : { opacity: 0, x: direction * 24 }
            }
            animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={
              reduced ? { opacity: 0 } : { opacity: 0, x: direction * -24 }
            }
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <button
              type="button"
              onClick={() => setFlipped((v) => !v)}
              className="block w-full text-left focus-visible:outline-2"
              aria-label={
                flipped
                  ? "Kartın ön yüzüne dön"
                  : "Kartın arka yüzündeki cevabı gör"
              }
            >
              {reduced ? (
                <div
                  className="flex min-h-[320px] flex-col justify-between border-2 p-6 sm:min-h-[360px] sm:p-8"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: flipped
                      ? "var(--inv-bg)"
                      : "var(--surface-page)",
                    color: flipped ? "var(--inv-ink)" : "var(--ink-primary)",
                  }}
                >
                  {flipped ? (
                    <CardBack card={currentCard} />
                  ) : (
                    <CardFront
                      card={currentCard}
                      pos={safePos}
                      total={visibleOrder.length}
                      isMastered={isMastered}
                    />
                  )}
                </div>
              ) : (
                <motion.div
                  className="preserve-3d relative min-h-[320px] w-full sm:min-h-[360px]"
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ type: "spring", duration: 0.42, bounce: 0 }}
                >
                  <div
                    className="backface-hidden absolute inset-0 flex flex-col justify-between border-2 p-6 sm:p-8"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--surface-page)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    <CardFront
                      card={currentCard}
                      pos={safePos}
                      total={visibleOrder.length}
                      isMastered={isMastered}
                    />
                  </div>

                  <div
                    className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between border-2 p-6 sm:p-8"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--inv-bg)",
                      color: "var(--inv-ink)",
                    }}
                  >
                    <CardBack card={currentCard} />
                  </div>
                </motion.div>
              )}
            </button>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Önceki</span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            className="pressable btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold"
          >
            <RotateCw className="h-4 w-4" />
            <span>Çevir</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold"
          >
            <span>Sonraki</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onSetMastered(currentCard.index, false);
              goNext();
            }}
            className={`pressable px-3.5 py-2 text-sm font-semibold ${
              !isMastered ? "btn-outline" : "btn-subtle"
            }`}
          >
            Tekrar Et
          </button>
          <button
            type="button"
            onClick={() => {
              onSetMastered(currentCard.index, true);
              goNext();
            }}
            className="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
          >
            <Check className="h-4 w-4" />
            <span>Biliyorum</span>
          </button>
        </div>
      </div>

      {/* Compact 20-dot card navigator */}
      <div
        className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
        aria-label="Kart göstergesi"
      >
        {visibleOrder.map((cardIdx, i) => {
          const active = i === safePos;
          const mastered = masteredSet.has(cardIdx);
          return (
            <button
              key={`${cardIdx}-${i}`}
              type="button"
              onClick={() => {
                setDirection(i >= safePos ? 1 : -1);
                setPos(i);
                setFlipped(false);
              }}
              className="pressable h-6 min-w-6 border px-1.5 text-[11px] font-bold tabular-nums"
              style={{
                borderColor: active
                  ? "var(--border-strong)"
                  : "var(--border-hairline)",
                backgroundColor: active
                  ? "var(--inv-bg)"
                  : mastered
                    ? "var(--surface-elevated)"
                    : "var(--surface-page)",
                color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
              }}
              aria-label={`Kart ${i + 1}${mastered ? " (Biliyorum)" : ""}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs" style={{ color: "var(--ink-muted)" }}>
        Kısayollar: Space ile kartı çevir, Sol / Sağ ok tuşlarıyla 20 kart arasında gez.
      </p>
    </div>
  );
}

function CardFront({
  card,
  pos,
  total,
  isMastered,
}: {
  card: StudyFlashcard;
  pos: number;
  total: number;
  isMastered: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--ink-muted)" }} className="tabular-nums">
            Kart {pos + 1} / {total}
          </span>
          <span
            className="border px-2 py-0.5 text-[11px] font-bold"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            {card.category}
          </span>
        </div>
        <span
          className="px-2 py-0.5"
          style={{
            backgroundColor: isMastered ? "var(--inv-bg)" : "var(--surface-subtle)",
            color: isMastered ? "var(--inv-ink)" : "var(--ink-secondary)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          {isMastered ? "Biliyorum ✓" : "Ön Yüz"}
        </span>
      </div>

      <div className="my-auto space-y-2 py-6 text-center">
        {card.frontSub && (
          <div
            className="text-xs font-semibold"
            style={{ color: "var(--ink-muted)" }}
          >
            {card.frontSub}
          </div>
        )}
        <h3 className="mx-auto max-w-xl whitespace-pre-line text-lg font-extrabold leading-snug tracking-tight sm:text-2xl">
          {card.frontTitle}
        </h3>
      </div>

      <div
        className="flex items-center justify-center gap-2 text-xs font-medium"
        style={{ color: "var(--ink-muted)" }}
      >
        <RotateCw className="h-3.5 w-3.5" />
        <span>Cevabı ve açıklamayı görmek için tıkla veya Space’e bas</span>
      </div>
    </>
  );
}

function CardBack({ card }: { card: StudyFlashcard }) {
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="truncate" style={{ color: "var(--inv-muted)" }}>
          {card.category}
          {card.frontSub ? ` · ${card.frontSub}` : ""}
        </span>
        <span
          className="shrink-0 border px-2 py-0.5"
          style={{ borderColor: "var(--inv-muted)", color: "var(--inv-ink)" }}
        >
          Arka Yüz
        </span>
      </div>

      <div className="my-auto space-y-4 overflow-y-auto py-4">
        <p className="text-sm leading-relaxed sm:text-base">{card.backBody}</p>

        {card.backTip && (
          <div
            className="border-l-2 pl-3.5 text-xs leading-relaxed sm:text-sm"
            style={{
              borderColor: "var(--inv-ink)",
              color: "var(--inv-muted)",
            }}
          >
            <span className="font-bold" style={{ color: "var(--inv-ink)" }}>
              Not / İpucu:{" "}
            </span>
            {card.backTip}
          </div>
        )}
      </div>

      <div className="text-xs" style={{ color: "var(--inv-muted)" }}>
        Ön yüze dönmek için tekrar tıkla
      </div>
    </>
  );
}
