import { useEffect, useMemo, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { NormalizedSummaryCard, UnitProgress } from "../../types/curriculum";
import { ProgressBar } from "../ProgressBar";

interface MatchingTabProps {
  cards: NormalizedSummaryCard[];
  progress?: UnitProgress;
  onComplete: (accuracyPercent: number) => void;
}

function shortenIdea(text: string): string {
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  if (firstSentence.length <= 155) return firstSentence;
  return `${firstSentence.slice(0, 152).trim()}…`;
}

function shuffleArray<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function MatchingTab({ cards, progress, onComplete }: MatchingTabProps) {
  const reduced = useReducedMotion();
  const [seed, setSeed] = useState(1);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [selectedRight, setSelectedRight] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: number; right: number } | null>(
    null
  );
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [allDone, setAllDone] = useState(false);

  // Split cards cleanly into rounds of 4-5 pairs so even 16-card units stay crisp
  const rounds = useMemo(() => {
    const chunkSize = cards.length <= 5 ? cards.length : 4;
    const list: NormalizedSummaryCard[][] = [];
    for (let i = 0; i < cards.length; i += chunkSize) {
      const slice = cards.slice(i, i + chunkSize);
      if (slice.length === 1 && list.length > 0) {
        list[list.length - 1].push(slice[0]);
      } else {
        list.push(slice);
      }
    }
    return list;
  }, [cards]);

  useEffect(() => {
    setRoundIdx(0);
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds([]);
    setWrongPair(null);
    setTotalAttempts(0);
    setTotalMistakes(0);
    setAllDone(false);
  }, [cards, seed]);

  const currentRound = rounds[roundIdx] ?? [];

  const leftItems = useMemo(
    () =>
      shuffleArray(
        currentRound.map((c) => ({ id: c.index, text: c.heading })),
        seed * 31 + roundIdx * 7 + 3
      ),
    [currentRound, seed, roundIdx]
  );

  const rightItems = useMemo(
    () =>
      shuffleArray(
        currentRound.map((c) => ({ id: c.index, text: shortenIdea(c.coreIdea) })),
        seed * 97 + roundIdx * 13 + 11
      ),
    [currentRound, seed, roundIdx]
  );

  const evaluatePair = (leftId: number, rightId: number) => {
    setTotalAttempts((a) => a + 1);
    if (leftId === rightId) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);

      if (nextMatched.length === currentRound.length) {
        if (roundIdx + 1 < rounds.length) {
          window.setTimeout(() => {
            setRoundIdx((r) => r + 1);
            setMatchedIds([]);
            setSelectedLeft(null);
            setSelectedRight(null);
          }, 420);
        } else {
          const finalAttempts = totalAttempts + 1;
          const accuracy = Math.max(
            0,
            Math.round(((finalAttempts - totalMistakes) / finalAttempts) * 100)
          );
          setAllDone(true);
          onComplete(accuracy);
        }
      }
    } else {
      setTotalMistakes((m) => m + 1);
      setWrongPair({ left: leftId, right: rightId });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 420);
    }
  };

  const handleLeftClick = (id: number) => {
    if (matchedIds.includes(id) || wrongPair) return;
    if (selectedRight !== null) {
      evaluatePair(id, selectedRight);
    } else {
      setSelectedLeft((prev) => (prev === id ? null : id));
    }
  };

  const handleRightClick = (id: number) => {
    if (matchedIds.includes(id) || wrongPair) return;
    if (selectedLeft !== null) {
      evaluatePair(selectedLeft, id);
    } else {
      setSelectedRight((prev) => (prev === id ? null : id));
    }
  };

  const completedPairsBeforeRound = rounds
    .slice(0, roundIdx)
    .reduce((sum, r) => sum + r.length, 0);
  const progressPercent = allDone
    ? 100
    : Math.round(
        ((completedPairsBeforeRound + matchedIds.length) / cards.length) * 100
      );

  const accuracyNow =
    totalAttempts > 0
      ? Math.max(
          0,
          Math.round(((totalAttempts - totalMistakes) / totalAttempts) * 100)
        )
      : 100;

  return (
    <div className="space-y-6">
      <div
        className="space-y-3 border p-4"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold">
              Tur {Math.min(roundIdx + 1, rounds.length)} / {rounds.length}
            </span>
            <span style={{ color: "var(--ink-secondary)" }}>
              Sol sütundan kavram başlığını, sağ sütundan özetini seçerek eşleştir.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold tabular-nums">
              Doğruluk: %{accuracyNow}
            </span>
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Yeniden başlat</span>
            </button>
          </div>
        </div>
        <ProgressBar percent={progressPercent} />
      </div>

      {allDone ? (
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="border-2 p-8 text-center"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--inv-bg)",
            color: "var(--inv-ink)",
          }}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border-2" style={{ borderColor: "var(--inv-ink)" }}>
            <Check className="h-6 w-6" />
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight">
            Tüm kavramlar eşleştirildi
          </h3>
          <p className="mt-2 text-sm" style={{ color: "var(--inv-muted)" }}>
            {cards.length} kavramı %{accuracyNow} doğruluk ile tamamladın.
            {typeof progress?.matchingBestAccuracy === "number"
              ? ` En iyi skorun: %${progress.matchingBestAccuracy}.`
              : ""}
          </p>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="pressable mt-6 inline-flex items-center gap-2 border px-5 py-2.5 text-sm font-bold"
            style={{
              borderColor: "var(--inv-ink)",
              backgroundColor: "var(--inv-ink)",
              color: "var(--inv-bg)",
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tekrar oyna</span>
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          {/* Left column: Headings */}
          <div className="space-y-2.5">
            <div
              className="text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              1. Kavram / Konu Başlığı
            </div>
            {leftItems.map((item) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected = selectedLeft === item.id;
              const isWrong = wrongPair?.left === item.id;

              return (
                <motion.button
                  key={`L-${roundIdx}-${item.id}`}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleLeftClick(item.id)}
                  animate={
                    isWrong && !reduced
                      ? { x: [-6, 6, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.22 }}
                  className={`pressable flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-bold ${
                    isWrong ? "hatch-surface" : ""
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? "var(--inv-bg)"
                      : isMatched
                        ? "var(--surface-subtle)"
                        : "var(--surface-page)",
                    color: isSelected
                      ? "var(--inv-ink)"
                      : isMatched
                        ? "var(--ink-muted)"
                        : "var(--ink-primary)",
                    border: isWrong
                      ? "2px dashed var(--border-strong)"
                      : isSelected
                        ? "2px solid var(--inv-bg)"
                        : "1px solid var(--border-hairline)",
                    opacity: isMatched ? 0.65 : 1,
                  }}
                >
                  <span>{item.text}</span>
                  {isMatched && <Check className="h-4 w-4 shrink-0" />}
                </motion.button>
              );
            })}
          </div>

          {/* Right column: Core Idea summaries */}
          <div className="space-y-2.5">
            <div
              className="text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              2. Konunun Özü
            </div>
            {rightItems.map((item) => {
              const isMatched = matchedIds.includes(item.id);
              const isSelected = selectedRight === item.id;
              const isWrong = wrongPair?.right === item.id;

              return (
                <motion.button
                  key={`R-${roundIdx}-${item.id}`}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleRightClick(item.id)}
                  animate={
                    isWrong && !reduced
                      ? { x: [-6, 6, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.22 }}
                  className={`pressable flex w-full items-start justify-between gap-3 p-4 text-left text-xs leading-relaxed sm:text-sm ${
                    isWrong ? "hatch-surface" : ""
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? "var(--inv-bg)"
                      : isMatched
                        ? "var(--surface-subtle)"
                        : "var(--surface-page)",
                    color: isSelected
                      ? "var(--inv-ink)"
                      : isMatched
                        ? "var(--ink-muted)"
                        : "var(--ink-primary)",
                    border: isWrong
                      ? "2px dashed var(--border-strong)"
                      : isSelected
                        ? "2px solid var(--inv-bg)"
                        : "1px solid var(--border-hairline)",
                    opacity: isMatched ? 0.65 : 1,
                  }}
                >
                  <span>{item.text}</span>
                  {isMatched && <Check className="mt-0.5 h-4 w-4 shrink-0" />}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
