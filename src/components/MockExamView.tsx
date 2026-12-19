import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { DistortionWave } from "distortion-waves";
import {
  ArrowLeft,
  Check,
  ClipboardCheck,
  Clock,
  Play,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { loadUnitData } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type {
  FlatSubjectRef,
  MockExamRecord,
  QuickCheckQuestion,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface MockExamViewProps {
  subject: FlatSubjectRef;
  pastExams: MockExamRecord[];
  animationsEnabled?: boolean;
  onNavigate: (route: AppRoute) => void;
  onRecordExam: (record: Omit<MockExamRecord, "id" | "date">) => void;
}

interface PoolQuestion extends QuickCheckQuestion {
  unitNumber: number;
  unitTitle: string;
  unitId: string;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MockExamView({
  subject,
  pastExams,
  animationsEnabled = true,
  onNavigate,
  onRecordExam,
}: MockExamViewProps) {
  const reduced = useReducedMotion();
  const [resultRevealed, setResultRevealed] = useState(false);
  const [selectedUnits, setSelectedUnits] = useState<number[]>(() =>
    subject.units.map((u) => u.unitNumber)
  );
  const [questionLimit, setQuestionLimit] = useState<number>(10);
  const [timerMinutes, setTimerMinutes] = useState<number>(0);

  const [phase, setPhase] = useState<"setup" | "running" | "result">("setup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PoolQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const maxAvailable = selectedUnits.length * 5;
  const effectiveCount = Math.min(questionLimit, maxAvailable);

  const toggleUnit = (unitNum: number) => {
    setSelectedUnits((prev) =>
      prev.includes(unitNum)
        ? prev.filter((n) => n !== unitNum)
        : [...prev, unitNum].sort((a, b) => a - b)
    );
  };

  const selectFirstHalf = () => {
    const half = Math.max(1, Math.ceil(subject.units.length / 2));
    setSelectedUnits(subject.units.slice(0, half).map((u) => u.unitNumber));
  };

  const selectAll = () => {
    setSelectedUnits(subject.units.map((u) => u.unitNumber));
  };

  const finishExam = (currentAnswers: Record<number, number>, qs: PoolQuestion[]) => {
    let correct = 0;
    qs.forEach((q, idx) => {
      if (currentAnswers[idx] === q.correctIndex) correct += 1;
    });
    setPhase("result");
    setResultRevealed(false);
    onRecordExam({
      subjectKey: subject.key,
      score: correct,
      total: qs.length,
      unitNumbers: [...selectedUnits],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Trigger DistortionWave cleanly right after entering result phase
  useEffect(() => {
    if (phase !== "result") {
      setResultRevealed(false);
      return;
    }
    const id = window.requestAnimationFrame(() => setResultRevealed(true));
    return () => window.cancelAnimationFrame(id);
  }, [phase]);

  // Countdown timer when active
  useEffect(() => {
    if (phase !== "running" || timerMinutes === 0) return;
    if (secondsLeft <= 0) {
      finishExam(answers, questions);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerMinutes, secondsLeft]);

  const handleStartExam = async () => {
    if (selectedUnits.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const chosenMetas = subject.units.filter((u) =>
        selectedUnits.includes(u.unitNumber)
      );
      const loaded = await Promise.all(
        chosenMetas.map((meta) => loadUnitData(meta.path))
      );

      const pool: PoolQuestion[] = [];
      for (const unit of loaded) {
        for (const q of unit.quickCheck) {
          pool.push({
            ...q,
            unitNumber: unit.unitNumber,
            unitTitle: unit.title,
            unitId: unit.id,
          });
        }
      }

      const picked = shuffle(pool).slice(0, effectiveCount);
      setQuestions(picked);
      setAnswers({});
      setSecondsLeft(timerMinutes * 60);
      setPhase("running");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Soru havuzu yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const resultStats = useMemo(() => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correct += 1;
    });
    const percent =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    return { correct, total: questions.length, percent };
  }, [questions, answers]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() =>
          onNavigate({
            kind: "subject",
            grade: subject.grade,
            fieldSlug: subject.fieldSlug,
            subjectSlug: subject.subjectSlug,
          })
        }
        className="pressable btn-subtle mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{subject.subjectName} sayfasına dön</span>
      </button>

      {phase === "setup" && (
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="space-y-6"
        >
          <header className="border-b pb-5" style={{ borderColor: "var(--border-hairline)" }}>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
              <span
                className="px-2 py-0.5"
                style={{ backgroundColor: "var(--inv-bg)", color: "var(--inv-ink)" }}
              >
                {subject.grade}. Sınıf
              </span>
              <span style={{ color: "var(--ink-muted)" }}>Okul Yazılı Provası</span>
            </div>
            <h1 className="text-3xl tracking-tight">
              <span className="brand-light">{subject.subjectName} </span>
              <span className="brand-emphasis">Yazılı Provası</span>
            </h1>
            <p className="mt-2 text-sm" style={{ color: "var(--ink-secondary)" }}>
              Sınava gireceğin üniteleri seç; ünitelerin soru havuzundan karışık okul yazılısı provası oluştur.
            </p>
          </header>

          {/* Unit selection */}
          <section className="space-y-3 border p-5" style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--surface-page)" }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">
                1. Dahil Edilecek Üniteler ({selectedUnits.length}/{subject.units.length})
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectFirstHalf}
                  className="pressable btn-subtle px-2.5 py-1 font-semibold"
                >
                  İlk Yarı (1. Dönem)
                </button>
                <button
                  type="button"
                  onClick={selectAll}
                  className="pressable btn-subtle px-2.5 py-1 font-semibold"
                >
                  Tümünü seç
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {subject.units.map((u) => {
                const checked = selectedUnits.includes(u.unitNumber);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleUnit(u.unitNumber)}
                    className="pressable flex items-center gap-3 border p-3 text-left text-xs sm:text-sm"
                    style={{
                      borderColor: checked
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                      backgroundColor: checked
                        ? "var(--surface-subtle)"
                        : "var(--surface-page)",
                    }}
                    aria-pressed={checked}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center border"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: checked ? "var(--inv-bg)" : "transparent",
                        color: checked ? "var(--inv-ink)" : "transparent",
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate font-semibold">
                      Ünite {u.unitNumber}: {u.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Count & Timer */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <section className="space-y-3 border p-5" style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--surface-page)" }}>
              <h2 className="text-sm font-bold">2. Soru Sayısı</h2>
              <div className="grid grid-cols-3 gap-2">
                {[5, 10, 15].map((n) => {
                  const disabled = maxAvailable < n && n > 5;
                  const active = questionLimit === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={disabled}
                      onClick={() => setQuestionLimit(n)}
                      className={`pressable py-2 text-sm font-bold disabled:opacity-35 ${
                        active ? "btn-ink" : "btn-subtle"
                      }`}
                    >
                      {n} Soru
                    </button>
                  );
                })}
              </div>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Seçili havuzda toplam {maxAvailable} soru var (sınavda {effectiveCount} soru sorulacak).
              </p>
            </section>

            <section className="space-y-3 border p-5" style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--surface-page)" }}>
              <h2 className="text-sm font-bold">3. Süre Sınırı</h2>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { min: 0, label: "Süresiz" },
                  { min: 10, label: "10 dk" },
                  { min: 15, label: "15 dk" },
                  { min: 20, label: "20 dk" },
                ].map((opt) => {
                  const active = timerMinutes === opt.min;
                  return (
                    <button
                      key={opt.min}
                      type="button"
                      onClick={() => setTimerMinutes(opt.min)}
                      className={`pressable py-2 text-xs font-bold sm:text-sm ${
                        active ? "btn-ink" : "btn-subtle"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Süre dolduğunda işaretli cevapların otomatik değerlendirilir.
              </p>
            </section>
          </div>

          {error && (
            <div className="border-2 border-dashed p-4 text-sm font-semibold" style={{ borderColor: "var(--border-strong)" }}>
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={selectedUnits.length === 0 || loading}
            onClick={handleStartExam}
            className="pressable btn-ink inline-flex w-full items-center justify-center gap-2 py-3.5 text-sm font-bold disabled:opacity-40 sm:text-base"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {loading
                ? "Sorular hazırlanıyor..."
                : `Yazılı Provasını Başlat (${effectiveCount} Soru)`}
            </span>
          </button>

          {pastExams.length > 0 && (
            <section className="space-y-2.5 border-t pt-6" style={{ borderColor: "var(--border-hairline)" }}>
              <h2 className="text-sm font-bold">Bu Dersteki Son Provaların</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pastExams.slice(0, 6).map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <div>
                      <div className="font-bold">
                        {ex.score} / {ex.total} doğru (%
                        {Math.round((ex.score / ex.total) * 100)})
                      </div>
                      <div style={{ color: "var(--ink-muted)" }}>
                        Ünite: {ex.unitNumbers.join(", ")}
                      </div>
                    </div>
                    <ClipboardCheck className="h-4 w-4" style={{ color: "var(--ink-muted)" }} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </motion.div>
      )}

      {phase === "running" && (
        <div className="space-y-6">
          <div
            className="sticky top-16 z-20 space-y-2.5 border p-4"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-bold">
                {subject.subjectName} — Yazılı Provası
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    document.body.dataset.printSheet = "worksheet";
                    const cleanup = () => {
                      delete document.body.dataset.printSheet;
                      window.removeEventListener("afterprint", cleanup);
                    };
                    window.addEventListener("afterprint", cleanup);
                    window.setTimeout(() => {
                      window.print();
                      window.setTimeout(cleanup, 1500);
                    }, 60);
                  }}
                  className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                  title="Bu yazılı provasını cevap anahtarlı A4 kâğıt olarak yazdır"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">A4 Yazdır</span>
                </button>
                <span className="font-bold tabular-nums">
                  {answeredCount}/{questions.length} işaretlendi
                </span>
                {timerMinutes > 0 && (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 font-extrabold tabular-nums"
                    style={{
                      backgroundColor: "var(--inv-bg)",
                      color: "var(--inv-ink)",
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {formatTimer(secondsLeft)}
                  </span>
                )}
              </div>
            </div>
            <ProgressBar
              percent={Math.round((answeredCount / questions.length) * 100)}
            />
          </div>

          <ol className="space-y-5">
            {questions.map((q, idx) => {
              const picked = answers[idx];
              return (
                <li
                  key={idx}
                  className="border p-5 sm:p-6"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold tabular-nums">
                      Soru {idx + 1} / {questions.length}
                    </span>
                    <span style={{ color: "var(--ink-muted)" }}>
                      Ünite {q.unitNumber}: {q.unitTitle}
                    </span>
                  </div>

                  <h3 className="prose-measure text-base font-bold leading-snug sm:text-lg">
                    {q.question}
                  </h3>

                  <div className="mt-4 space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const active = picked === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [idx]: optIdx }))
                          }
                          className="pressable flex w-full items-start gap-3 p-3.5 text-left text-sm"
                          style={{
                            backgroundColor: active
                              ? "var(--inv-bg)"
                              : "var(--surface-page)",
                            color: active
                              ? "var(--inv-ink)"
                              : "var(--ink-primary)",
                            border: active
                              ? "2px solid var(--inv-bg)"
                              : "1px solid var(--border-hairline)",
                          }}
                        >
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-extrabold"
                            style={{
                              borderColor: active
                                ? "var(--inv-ink)"
                                : "var(--border-strong)",
                            }}
                          >
                            {OPTION_LETTERS[optIdx]}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => finishExam(answers, questions)}
              className="pressable btn-ink px-6 py-3 text-sm font-bold sm:text-base"
            >
              Sınavı Bitir ve Değerlendir ({answeredCount}/{questions.length})
            </button>
          </div>
        </div>
      )}

      {phase === "result" && (
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="space-y-6"
        >
          <DistortionWave
            revealed={resultRevealed}
            type="vertical"
            palette="mono"
            reducedMotion={animationsEnabled && !reduced ? "system" : "always"}
            style={{
              width: "100%",
              borderRadius: 16,
              overflow: "hidden",
              boxShadow: "var(--shadow-elevated)",
            }}
            revealedContent={
              <div
                className="rounded-2xl border p-7 text-center"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--inv-bg)",
                  color: "var(--inv-ink)",
                }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--inv-muted)" }}
                >
                  {subject.subjectName} · Yazılı Provası Sonucu
                </div>
                <div className="mt-2 text-5xl font-bold tabular-nums">
                  {resultStats.correct} / {resultStats.total}
                </div>
                <div className="mt-1 text-lg font-semibold tabular-nums">
                  Notun: {resultStats.percent} / 100
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPhase("setup")}
                    className="pressable inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-semibold"
                    style={{
                      borderColor: "var(--inv-ink)",
                      backgroundColor: "var(--inv-ink)",
                      color: "var(--inv-bg)",
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Yeni prova hazırla</span>
                  </button>
                </div>
              </div>
            }
          >
            <div
              className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border p-7 text-center"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            >
              <ClipboardCheck className="h-7 w-7" aria-hidden="true" />
              <div className="mt-2 text-sm font-semibold">
                Sonuç hesaplanıyor
              </div>
            </div>
          </DistortionWave>

          <div className="space-y-3">
            <h2 className="text-sm font-bold">Cevap Anahtarı ve Açıklamalar</h2>
            {questions.map((q, idx) => {
              const picked = answers[idx];
              const ok = picked === q.correctIndex;
              return (
                <div
                  key={idx}
                  className={`p-4 ${ok ? "border" : "hatch-surface border border-dashed"}`}
                  style={{
                    borderColor: ok
                      ? "var(--border-hairline)"
                      : "var(--border-strong)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span style={{ color: "var(--ink-muted)" }}>
                      Soru {idx + 1} · Ünite {q.unitNumber}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 font-bold"
                      style={{
                        backgroundColor: ok ? "var(--inv-bg)" : "var(--surface-page)",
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
                          <X className="h-3 w-3" />{" "}
                          {typeof picked === "number" ? "Yanlış" : "Boş"}
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-sm font-bold">{q.question}</p>
                  {!ok && typeof picked === "number" && (
                    <p
                      className="mt-1.5 text-xs line-through"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      Senin cevabın: {OPTION_LETTERS[picked]}) {q.options[picked]}
                    </p>
                  )}
                  <p
                    className="mt-1.5 text-xs leading-relaxed"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    <strong>Doğru cevap:</strong> {OPTION_LETTERS[q.correctIndex]}){" "}
                    {q.options[q.correctIndex]} — {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {questions.length > 0 &&
        createPortal(
          <div className="print-only-sheet space-y-5 font-sans text-black">
            <div className="border-2 border-black p-3.5">
              <div className="flex items-start justify-between gap-4 border-b border-black pb-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider">
                    BozkırEdu · MTAL {subject.grade}. Sınıf · {subject.subjectName}
                  </div>
                  <h1 className="mt-0.5 text-lg font-extrabold">
                    Karma Yazılı Çalışma Kâğıdı ({questions.length} Soru)
                  </h1>
                </div>
                <div className="text-right text-[11px]">
                  <div>Tarih: {new Date().toLocaleDateString("tr-TR")}</div>
                  <div className="mt-1 border border-black px-2 py-0.5 font-bold">
                    Puan: ____ / 100
                  </div>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <strong>Ad Soyad:</strong> ______________________
                </div>
                <div>
                  <strong>Sınıf / No:</strong> {subject.grade} / _______
                </div>
                <div>
                  <strong>Üniteler:</strong> {selectedUnits.join(", ")}
                </div>
              </div>
            </div>

            <ol className="space-y-3.5 text-xs leading-relaxed">
              {questions.map((q, idx) => (
                <li key={idx} className="print-avoid-break space-y-1.5">
                  <div className="whitespace-pre-line font-bold">
                    {idx + 1}. {q.question}{" "}
                    <span className="font-normal">
                      (Ünite {q.unitNumber})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1 pl-4 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx}>
                        <strong>{OPTION_LETTERS[oIdx]})</strong> {opt}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>

            <section className="print-avoid-break mt-6 border-2 border-dashed border-black p-3.5">
              <div className="mb-2 border-b border-black pb-1 text-xs font-extrabold uppercase tracking-wider">
                Cevap Anahtarı (Kesip Ayırabilirsiniz)
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold">
                {questions.map((q, idx) => (
                  <span key={idx}>
                    {idx + 1}-{OPTION_LETTERS[q.correctIndex]}
                  </span>
                ))}
              </div>
            </section>

            <footer className="print-avoid-break mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-black pt-2 text-[9px] leading-snug text-black">
              <span>
                BozkırEdu MTAL ile oluşturulmuş bağımsız çalışma kâğıdıdır; resmi MEB sınav belgesi değildir.
              </span>
              <span className="text-right">
                Kaynak: mtal.bozkiredu.org | Hazırlayan: Deniz Çınar Güven - BozkırEdu/BozkırAI
              </span>
            </footer>
          </div>,
          document.body
        )}
    </main>
  );
}
