import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  HelpCircle,
  Keyboard,
  MousePointerClick,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import {
  generateFillBlankItems,
  generateTrueFalseItems,
} from "../../lib/activities";
import type { NormalizedUnit, UnitProgress } from "../../types/curriculum";
import { ProgressBar } from "../ProgressBar";

interface ActivitiesTabProps {
  unit: NormalizedUnit;
  progress?: UnitProgress;
  onCompleteTrueFalse: (scorePercent: number) => void;
  onCompleteFillBlank: (scorePercent: number) => void;
}

type ActivityMode = "tf" | "fill";

function normalizeAnswer(text: string): string {
  return text
    .trim()
    .replace(/[`'"]/g, "")
    .toLocaleLowerCase("tr-TR");
}

export function ActivitiesTab({
  unit,
  progress,
  onCompleteTrueFalse,
  onCompleteFillBlank,
}: ActivitiesTabProps) {
  const [mode, setMode] = useState<ActivityMode>("tf");

  const tfItems = useMemo(() => generateTrueFalseItems(unit), [unit]);
  const fillItems = useMemo(() => generateFillBlankItems(unit), [unit]);

  // True/False state
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [tfReported, setTfReported] = useState(false);

  // Fill-in-the-blank state
  const [fillModeInput, setFillModeInput] = useState<"bank" | "type">("bank");
  const [fillAnswers, setFillAnswers] = useState<Record<string, string>>({});
  const [fillDrafts, setFillDrafts] = useState<Record<string, string>>({});
  const [fillHints, setFillHints] = useState<Record<string, boolean>>({});
  const [fillReported, setFillReported] = useState(false);

  useEffect(() => {
    setTfAnswers({});
    setTfReported(false);
    setFillAnswers({});
    setFillDrafts({});
    setFillHints({});
    setFillReported(false);
  }, [unit.id]);

  // True/False metrics
  const tfAnsweredCount = Object.keys(tfAnswers).length;
  const tfCorrectCount = tfItems.filter(
    (item) => tfAnswers[item.id] === item.isTrue
  ).length;
  const tfFinished = tfItems.length > 0 && tfAnsweredCount === tfItems.length;
  const tfPercent =
    tfItems.length > 0 ? Math.round((tfCorrectCount / tfItems.length) * 100) : 0;

  useEffect(() => {
    if (tfFinished && !tfReported) {
      setTfReported(true);
      onCompleteTrueFalse(tfPercent);
    }
  }, [tfFinished, tfReported, tfPercent, onCompleteTrueFalse]);

  // Fill-in-the-blank metrics
  const fillAnsweredCount = Object.keys(fillAnswers).length;
  const fillCorrectCount = fillItems.filter(
    (item) =>
      fillAnswers[item.id] !== undefined &&
      normalizeAnswer(fillAnswers[item.id]) === normalizeAnswer(item.answer)
  ).length;
  const fillFinished =
    fillItems.length > 0 && fillAnsweredCount === fillItems.length;
  const fillPercent =
    fillItems.length > 0
      ? Math.round((fillCorrectCount / fillItems.length) * 100)
      : 0;

  useEffect(() => {
    if (fillFinished && !fillReported) {
      setFillReported(true);
      onCompleteFillBlank(fillPercent);
    }
  }, [fillFinished, fillReported, fillPercent, onCompleteFillBlank]);

  const handleTfChoice = (id: string, choice: boolean) => {
    if (tfAnswers[id] !== undefined) return;
    setTfAnswers((prev) => ({ ...prev, [id]: choice }));
  };

  const handleFillSelect = (id: string, value: string) => {
    if (fillAnswers[id] !== undefined) return;
    setFillAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleFillSubmitTyped = (id: string) => {
    const draft = (fillDrafts[id] ?? "").trim();
    if (!draft) return;
    setFillAnswers((prev) => ({ ...prev, [id]: draft }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Sub-mode switcher: Doğru/Yanlış vs Boşluk Doldurma */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border p-4"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div
          role="tablist"
          aria-label="Etkinlik türü"
          className="inline-flex items-center p-1"
          style={{
            backgroundColor: "var(--surface-page)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "tf"}
            onClick={() => setMode("tf")}
            className="pressable relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold sm:text-sm"
            style={{
              color: mode === "tf" ? "var(--inv-ink)" : "var(--ink-secondary)",
            }}
          >
            {mode === "tf" && (
              <motion.span
                layoutId="activity-mode-pill"
                className="absolute inset-0 z-0"
                style={{ backgroundColor: "var(--inv-bg)" }}
                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Doğru / Yanlış (Hata Avı)</span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "fill"}
            onClick={() => setMode("fill")}
            className="pressable relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold sm:text-sm"
            style={{
              color: mode === "fill" ? "var(--inv-ink)" : "var(--ink-secondary)",
            }}
          >
            {mode === "fill" && (
              <motion.span
                layoutId="activity-mode-pill"
                className="absolute inset-0 z-0"
                style={{ backgroundColor: "var(--inv-bg)" }}
                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Boşluk Doldurma</span>
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          {typeof progress?.trueFalseBestScore === "number" && mode === "tf" && (
            <span style={{ color: "var(--ink-muted)" }}>
              En iyi D/Y: %{progress.trueFalseBestScore}
            </span>
          )}
          {typeof progress?.fillBlankBestScore === "number" &&
            mode === "fill" && (
              <span style={{ color: "var(--ink-muted)" }}>
                En iyi Boşluk: %{progress.fillBlankBestScore}
              </span>
            )}
          <button
            type="button"
            onClick={() => {
              if (mode === "tf") {
                setTfAnswers({});
                setTfReported(false);
              } else {
                setFillAnswers({});
                setFillDrafts({});
                setFillHints({});
                setFillReported(false);
              }
            }}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Yeniden Başlat</span>
          </button>
        </div>
      </div>

      {/* MODE 1: TRUE / FALSE (HATA AVI) */}
      {mode === "tf" && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold sm:text-sm">
              <span>
                Tuzak ifadeleri yakala! ({tfAnsweredCount}/{tfItems.length}{" "}
                cevaplandı · {tfCorrectCount} doğru)
              </span>
              <span className="tabular-nums">
                %{Math.round((tfAnsweredCount / Math.max(1, tfItems.length)) * 100)}
              </span>
            </div>
            <ProgressBar
              percent={Math.round(
                (tfAnsweredCount / Math.max(1, tfItems.length)) * 100
              )}
            />
          </div>

          {tfFinished && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-2 p-4 sm:p-5"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--inv-bg)",
                color: "var(--inv-ink)",
              }}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <div className="text-base font-extrabold">
                    Hata Avı Tamamlandı: {tfCorrectCount}/{tfItems.length} (%
                    {tfPercent})
                  </div>
                  <p className="text-xs" style={{ color: "var(--inv-muted)" }}>
                    {tfPercent >= 80
                      ? "Tuzak ifadeleri çok iyi yakaladın, şimdi Boşluk Doldurma'ya geçebilirsin!"
                      : "Açıklamaları okuyup tekrar deneyerek puanını %100'e çıkarabilirsin."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMode("fill")}
                className="pressable border px-3.5 py-1.5 text-xs font-bold"
                style={{
                  borderColor: "var(--inv-ink)",
                  backgroundColor: "var(--inv-ink)",
                  color: "var(--inv-bg)",
                }}
              >
                Boşluk Doldurma’ya Geç →
              </button>
            </div>
          )}

          <div className="space-y-3.5">
            {tfItems.map((item, idx) => {
              const userChoice = tfAnswers[item.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === item.isTrue;

              return (
                <article
                  key={item.id}
                  className="border p-4 sm:p-5"
                  style={{
                    borderColor: answered
                      ? "var(--border-strong)"
                      : "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className="font-bold tabular-nums"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      İfade {idx + 1} / {tfItems.length} · {item.topicHeading}
                    </span>
                    {answered && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 font-bold"
                        style={{
                          backgroundColor: isCorrect
                            ? "var(--inv-bg)"
                            : "var(--surface-subtle)",
                          color: isCorrect
                            ? "var(--inv-ink)"
                            : "var(--ink-primary)",
                          border: "1px solid var(--border-strong)",
                        }}
                      >
                        {isCorrect ? (
                          <>
                            <Check className="h-3 w-3" /> Doğru Bildin
                          </>
                        ) : (
                          <>
                            <X className="h-3 w-3" /> Dikkat! Doğrusu:{" "}
                            {item.isTrue ? "Doğru" : "Yanlış"}
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-sm font-semibold leading-relaxed sm:text-base">
                    {item.statement}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={answered}
                      onClick={() => handleTfChoice(item.id, true)}
                      className={`pressable inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold sm:text-sm ${
                        answered && userChoice === true
                          ? "btn-ink"
                          : "btn-outline"
                      } disabled:cursor-default`}
                      aria-pressed={userChoice === true}
                    >
                      <Check className="h-4 w-4" />
                      <span>Doğru (D)</span>
                    </button>

                    <button
                      type="button"
                      disabled={answered}
                      onClick={() => handleTfChoice(item.id, false)}
                      className={`pressable inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold sm:text-sm ${
                        answered && userChoice === false
                          ? "btn-ink"
                          : "btn-outline"
                      } disabled:cursor-default`}
                      aria-pressed={userChoice === false}
                    >
                      <X className="h-4 w-4" />
                      <span>Yanlış / Tuzak (Y)</span>
                    </button>
                  </div>

                  {answered && (
                    <div
                      className="mt-3.5 border-l-4 p-3 text-xs leading-relaxed sm:text-sm"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      {item.explanation}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: FILL IN THE BLANK (BOŞLUK DOLDURMA) */}
      {mode === "fill" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold sm:text-sm">
                <span>
                  Boş bırakılan teknik terimi tamamla ({fillAnsweredCount}/
                  {fillItems.length} · {fillCorrectCount} doğru)
                </span>
                <span className="tabular-nums">
                  %
                  {Math.round(
                    (fillAnsweredCount / Math.max(1, fillItems.length)) * 100
                  )}
                </span>
              </div>
              <ProgressBar
                percent={Math.round(
                  (fillAnsweredCount / Math.max(1, fillItems.length)) * 100
                )}
              />
            </div>

            <div
              className="inline-flex shrink-0 border p-0.5"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
              }}
            >
              <button
                type="button"
                onClick={() => setFillModeInput("bank")}
                className={`pressable inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold ${
                  fillModeInput === "bank" ? "btn-ink" : ""
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                <span>Kelime Bankası</span>
              </button>
              <button
                type="button"
                onClick={() => setFillModeInput("type")}
                className={`pressable inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold ${
                  fillModeInput === "type" ? "btn-ink" : ""
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>Yazarak Çöz</span>
              </button>
            </div>
          </div>

          {fillFinished && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-2 p-4 sm:p-5"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--inv-bg)",
                color: "var(--inv-ink)",
              }}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <div className="text-base font-extrabold">
                    Boşluk Doldurma Bitti: {fillCorrectCount}/{fillItems.length}{" "}
                    (%{fillPercent})
                  </div>
                  <p className="text-xs" style={{ color: "var(--inv-muted)" }}>
                    {fillPercent >= 80
                      ? "Teknik kavramlara tamamen hakimsin! Artık Ünite Testi’ne geçebilirsin."
                      : "İpuçlarına göz atarak zorlandığın kavramları pekiştirebilirsin."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {fillItems.length === 0 ? (
            <div
              className="border border-dashed p-6 text-center text-sm"
              style={{
                borderColor: "var(--border-strong)",
                color: "var(--ink-secondary)",
              }}
            >
              Bu ünitede boşluk doldurma üretilecek yeterli cümle bulunamadı.
            </div>
          ) : (
            <div className="space-y-3.5">
              {fillItems.map((item, idx) => {
                const chosen = fillAnswers[item.id];
                const answered = chosen !== undefined;
                const isCorrect =
                  answered &&
                  normalizeAnswer(chosen) === normalizeAnswer(item.answer);
                const hintVisible = Boolean(fillHints[item.id]);

                return (
                  <article
                    key={item.id}
                    className="border p-4 sm:p-5"
                    style={{
                      borderColor: answered
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                      backgroundColor: "var(--surface-page)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className="font-bold tabular-nums"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Soru {idx + 1} / {fillItems.length} ·{" "}
                        {item.topicHeading}
                      </span>

                      {!answered ? (
                        <button
                          type="button"
                          onClick={() =>
                            setFillHints((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="pressable inline-flex items-center gap-1 underline-offset-2 hover:underline"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>{hintVisible ? "İpucunu gizle" : "İpucu"}</span>
                        </button>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 font-bold"
                          style={{
                            backgroundColor: isCorrect
                              ? "var(--inv-bg)"
                              : "var(--surface-subtle)",
                            color: isCorrect
                              ? "var(--inv-ink)"
                              : "var(--ink-primary)",
                            border: "1px solid var(--border-strong)",
                          }}
                        >
                          {isCorrect ? (
                            <>
                              <Check className="h-3 w-3" /> Doğru
                            </>
                          ) : (
                            <>
                              <X className="h-3 w-3" /> Doğru terim:{" "}
                              {item.answer}
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    {/* Sentence with inline blank slot */}
                    <p className="mt-3 text-sm leading-relaxed sm:text-base">
                      <span>{item.before}</span>
                      <span
                        className="mx-1 inline-block min-w-[6.5rem] border-b-2 px-2 py-0.5 text-center font-extrabold"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: answered
                            ? isCorrect
                              ? "var(--inv-bg)"
                              : "var(--surface-subtle)"
                            : "var(--surface-subtle)",
                          color:
                            answered && isCorrect
                              ? "var(--inv-ink)"
                              : "var(--ink-primary)",
                        }}
                      >
                        {answered ? chosen : "________"}
                      </span>
                      <span>{item.after}</span>
                    </p>

                    {hintVisible && !answered && (
                      <p
                        className="mt-2 text-xs"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {item.hint}
                      </p>
                    )}

                    {/* Answer controls: Word Bank OR Keyboard Input */}
                    {!answered && fillModeInput === "bank" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {item.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleFillSelect(item.id, opt)}
                            className="pressable btn-outline px-3 py-1.5 text-xs font-bold sm:text-sm"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                    {!answered && fillModeInput === "type" && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleFillSubmitTyped(item.id);
                        }}
                        className="mt-4 flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={fillDrafts[item.id] ?? ""}
                          onChange={(e) =>
                            setFillDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Boşluğa gelecek terimi yaz..."
                          className="min-w-[200px] flex-1 border px-3 py-1.5 text-sm outline-none"
                          style={{
                            borderColor: "var(--border-strong)",
                            backgroundColor: "var(--surface-subtle)",
                            color: "var(--ink-primary)",
                          }}
                        />
                        <button
                          type="submit"
                          className="pressable btn-ink px-4 py-1.5 text-xs font-bold sm:text-sm"
                        >
                          Kontrol Et
                        </button>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
