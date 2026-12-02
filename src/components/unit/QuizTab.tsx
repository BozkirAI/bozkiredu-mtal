import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { QuickCheckQuestion, UnitProgress } from "../../types/curriculum";
import { ProgressBar } from "../ProgressBar";

interface QuizTabProps {
  questions: QuickCheckQuestion[];
  progress?: UnitProgress;
  onFinishQuiz: (score: number, wrongIndices: number[]) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function QuizTab({ questions, progress, onFinishQuiz }: QuizTabProps) {
  const reduced = useReducedMotion();
  const [activeIndices, setActiveIndices] = useState<number[]>(() =>
    questions.map((_, idx) => idx)
  );
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [isWrongOnlyRun, setIsWrongOnlyRun] = useState(false);

  useEffect(() => {
    setActiveIndices(questions.map((_, idx) => idx));
    setStep(0);
    setAnswers({});
    setFinished(false);
    setIsWrongOnlyRun(false);
  }, [questions]);

  const currentQuestionIndex = activeIndices[step] ?? 0;
  const currentQuestion = questions[currentQuestionIndex];
  const chosenOption = answers[currentQuestionIndex];
  const isAnswered = typeof chosenOption === "number";

  const stats = useMemo(() => {
    let correct = 0;
    const wrong: number[] = [];
    for (const qIdx of activeIndices) {
      const picked = answers[qIdx];
      if (picked === questions[qIdx]?.correctIndex) {
        correct += 1;
      } else {
        wrong.push(qIdx);
      }
    }
    return { correct, wrong, total: activeIndices.length };
  }, [activeIndices, answers, questions]);

  const handleSelectOption = (optIdx: number) => {
    if (isAnswered) return;
    setAnswers((prev) => ({ ...prev, [currentQuestionIndex]: optIdx }));
  };

  const handleNext = () => {
    if (step + 1 < activeIndices.length) {
      setStep((s) => s + 1);
      return;
    }

    setFinished(true);
    if (!isWrongOnlyRun) {
      onFinishQuiz(stats.correct, stats.wrong);
    } else if (stats.wrong.length === 0) {
      onFinishQuiz(questions.length, []);
    }
  };

  const startAll = () => {
    setActiveIndices(questions.map((_, idx) => idx));
    setStep(0);
    setAnswers({});
    setFinished(false);
    setIsWrongOnlyRun(false);
  };

  const startWrongOnly = (wrongList: number[]) => {
    if (wrongList.length === 0) {
      startAll();
      return;
    }
    setActiveIndices(wrongList);
    setStep(0);
    setAnswers({});
    setFinished(false);
    setIsWrongOnlyRun(true);
  };

  if (!currentQuestion) return null;

  const progressPercent = finished
    ? 100
    : Math.round(((step + (isAnswered ? 1 : 0)) / activeIndices.length) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div
        className="space-y-3 border p-4"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-bold">
            {isWrongOnlyRun
              ? `Yanlışları Tekrar Çöz (${activeIndices.length} soru)`
              : "Ünite Değerlendirme Testi (5 Soru)"}
          </span>
          <div className="flex items-center gap-3 text-xs">
            {typeof progress?.quizBestScore === "number" && (
              <span style={{ color: "var(--ink-secondary)" }}>
                En iyi skor: <strong>{progress.quizBestScore}/5</strong>
              </span>
            )}
            <span className="font-bold tabular-nums">
              {finished
                ? "Tamamlandı"
                : `Soru ${step + 1} / ${activeIndices.length}`}
            </span>
          </div>
        </div>
        <ProgressBar percent={progressPercent} />
      </div>

      {finished ? (
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="space-y-6"
        >
          <div
            className="border-2 p-6 text-center sm:p-8"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--inv-bg)",
              color: "var(--inv-ink)",
            }}
          >
            <div
              className="text-xs font-semibold"
              style={{ color: "var(--inv-muted)" }}
            >
              {isWrongOnlyRun ? "Tekrar Turu Sonucu" : "Test Sonucu"}
            </div>
            <div className="mt-2 text-5xl font-extrabold tabular-nums">
              {stats.correct} / {stats.total}
            </div>
            <p className="mt-2 text-sm" style={{ color: "var(--inv-muted)" }}>
              {stats.wrong.length === 0
                ? "Mükemmel! Tüm soruları doğru yanıtladın."
                : `${stats.wrong.length} soruda hata var. İstersen sadece yanlış yaptığın soruları tekrar çözebilirsin.`}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {stats.wrong.length > 0 && (
                <button
                  type="button"
                  onClick={() => startWrongOnly(stats.wrong)}
                  className="pressable border px-4 py-2.5 text-sm font-bold"
                  style={{
                    borderColor: "var(--inv-ink)",
                    backgroundColor: "var(--inv-ink)",
                    color: "var(--inv-bg)",
                  }}
                >
                  Sadece yanlışları tekrar çöz ({stats.wrong.length})
                </button>
              )}
              <button
                type="button"
                onClick={startAll}
                className="pressable inline-flex items-center gap-2 border px-4 py-2.5 text-sm font-bold"
                style={{
                  borderColor: "var(--inv-ink)",
                  color: "var(--inv-ink)",
                }}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Tüm testi yeniden çöz</span>
              </button>
            </div>
          </div>

          {/* Review list */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Soru Özeti</h3>
            {activeIndices.map((qIdx) => {
              const q = questions[qIdx];
              const picked = answers[qIdx];
              const ok = picked === q.correctIndex;
              return (
                <div
                  key={qIdx}
                  className={`p-4 ${ok ? "border" : "hatch-surface border border-dashed"}`}
                  style={{
                    borderColor: ok
                      ? "var(--border-hairline)"
                      : "var(--border-strong)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold">
                      {qIdx + 1}. {q.question}
                    </p>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: ok
                          ? "var(--inv-bg)"
                          : "var(--surface-page)",
                        color: ok ? "var(--inv-ink)" : "var(--ink-primary)",
                        border: "1px solid var(--border-strong)",
                      }}
                    >
                      {ok ? (
                        <>
                          <Check className="h-3 w-3" /> Doğru
                        </>
                      ) : (
                        <>
                          <X className="h-3 w-3" /> Yanlış
                        </>
                      )}
                    </span>
                  </div>
                  <p
                    className="mt-2 text-xs leading-relaxed"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    <strong>Doğru cevap:</strong>{" "}
                    {OPTION_LETTERS[q.correctIndex]}) {q.options[q.correctIndex]} —{" "}
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentQuestionIndex}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="border p-5 sm:p-7"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <h3 className="prose-measure text-lg font-bold leading-snug sm:text-xl">
              {currentQuestionIndex + 1}. {currentQuestion.question}
            </h3>

            <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Soru seçenekleri">
              {currentQuestion.options.map((opt, optIdx) => {
                const isPicked = chosenOption === optIdx;
                const isRight = optIdx === currentQuestion.correctIndex;

                let bg = "var(--surface-page)";
                let fg = "var(--ink-primary)";
                let border = "1px solid var(--border-hairline)";
                let extraClass = "";

                if (isAnswered) {
                  if (isPicked && isRight) {
                    bg = "var(--inv-bg)";
                    fg = "var(--inv-ink)";
                    border = "2px solid var(--inv-bg)";
                  } else if (isPicked && !isRight) {
                    bg = "var(--surface-page)";
                    fg = "var(--ink-primary)";
                    border = "2px dashed var(--border-strong)";
                    extraClass = "hatch-surface";
                  } else if (isRight) {
                    bg = "var(--surface-subtle)";
                    fg = "var(--ink-primary)";
                    border = "2px solid var(--border-strong)";
                  } else {
                    bg = "var(--surface-page)";
                    fg = "var(--ink-muted)";
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`pressable flex w-full items-center justify-between gap-3 p-4 text-left text-sm ${extraClass} ${
                      !isAnswered ? "surface-card-interactive" : ""
                    }`}
                    style={{
                      backgroundColor: bg,
                      color: fg,
                      border,
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-extrabold"
                        style={{
                          borderColor:
                            isPicked && isRight
                              ? "var(--inv-ink)"
                              : "var(--border-strong)",
                        }}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span
                        className={`leading-snug ${
                          isAnswered && isPicked && !isRight ? "line-through" : ""
                        }`}
                      >
                        {opt}
                      </span>
                    </div>

                    {isAnswered && (isRight || isPicked) && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold">
                        {isRight ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>{isPicked ? "Doğru" : "Doğru cevap"}</span>
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4" />
                            <span>Yanlış</span>
                          </>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className="mt-5 space-y-4 border-t pt-5"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div
                  className="border-l-4 p-4"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="mb-1 text-xs font-bold">Açıklama</div>
                  <p
                    className="prose-measure text-sm leading-relaxed"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {currentQuestion.explanation}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="pressable btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold"
                  >
                    <span>
                      {step + 1 < activeIndices.length
                        ? "Sonraki soru"
                        : "Testi bitir"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
