import { useCallback, useEffect, useState } from "react";
import { DistortionWave } from "distortion-waves";
import {
  ArrowLeft,
  Check,
  Flame,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { generateTrueFalseItems } from "../lib/activities";
import { loadUnitData } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type {
  CurriculumIndex,
  SprintRecord,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface SprintViewProps {
  index: CurriculumIndex;
  selectedGrade: number;
  bestScore: number;
  history: SprintRecord[];
  animationsEnabled?: boolean;
  onRecordSprint: (record: Omit<SprintRecord, "id" | "date">) => void;
  onNavigate: (route: AppRoute) => void;
}

type SprintQuestion =
  | {
      kind: "mcq";
      prompt: string;
      options: string[];
      correctIndex: number;
      subject: string;
    }
  | {
      kind: "tf";
      prompt: string;
      isTrue: boolean;
      subject: string;
    };

const SPRINT_SECONDS = 60;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function SprintView({
  index,
  selectedGrade,
  bestScore,
  history,
  animationsEnabled = true,
  onRecordSprint,
  onNavigate,
}: SprintViewProps) {
  const reduced = useReducedMotion();
  const [doneRevealed, setDoneRevealed] = useState(false);
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">(
    selectedGrade || 9
  );
  const [phase, setPhase] = useState<"ready" | "loading" | "playing" | "done">(
    "ready"
  );
  const [pool, setPool] = useState<SprintQuestion[]>([]);
  const [pos, setPos] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(SPRINT_SECONDS);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<"ok" | "bad" | null>(null);

  useEffect(() => {
    if (phase !== "done") {
      setDoneRevealed(false);
      return;
    }
    const id = window.requestAnimationFrame(() => setDoneRevealed(true));
    return () => window.cancelAnimationFrame(id);
  }, [phase]);

  const startSprint = async () => {
    setPhase("loading");
    const candidateUnits = index.units.filter((u) =>
      gradeFilter === "ALL" ? true : u.grade === gradeFilter
    );
    const sample = shuffle(candidateUnits).slice(0, 7);

    const loaded = await Promise.all(
      sample.map((u) => loadUnitData(u.path).catch(() => null))
    );

    const questions: SprintQuestion[] = [];
    for (const unit of loaded) {
      if (!unit) continue;
      for (const q of unit.quickCheck) {
        questions.push({
          kind: "mcq",
          prompt: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          subject: `${unit.grade}. Sınıf · ${unit.subject}`,
        });
      }
      for (const tf of generateTrueFalseItems(unit).slice(0, 4)) {
        questions.push({
          kind: "tf",
          prompt: tf.statement,
          isTrue: tf.isTrue,
          subject: `${unit.grade}. Sınıf · ${unit.subject}`,
        });
      }
    }

    setPool(shuffle(questions));
    setPos(0);
    setSecondsLeft(SPRINT_SECONDS);
    setScore(0);
    setCorrect(0);
    setAnswered(0);
    setStreak(0);
    setBestStreak(0);
    setLastFeedback(null);
    setPhase("playing");
  };

  // Countdown timer
  useEffect(() => {
    if (phase !== "playing") return;
    if (secondsLeft <= 0) {
      setPhase("done");
      onRecordSprint({
        grade: gradeFilter,
        score,
        correct,
        total: answered,
        bestStreak,
      });
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [
    phase,
    secondsLeft,
    gradeFilter,
    score,
    correct,
    answered,
    bestStreak,
    onRecordSprint,
  ]);

  const currentQ = pool[pos % Math.max(1, pool.length)];

  const submitAnswer = useCallback(
    (isRight: boolean) => {
      if (phase !== "playing") return;
      setAnswered((a) => a + 1);
      if (isRight) {
        const nextStreak = streak + 1;
        const multiplier = nextStreak >= 5 ? 3 : nextStreak >= 3 ? 2 : 1;
        setScore((s) => s + 10 * multiplier);
        setCorrect((c) => c + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setLastFeedback("ok");
      } else {
        setStreak(0);
        setLastFeedback("bad");
      }
      setPos((p) => p + 1);
    },
    [phase, streak]
  );

  // Keyboard shortcuts during sprint: 1-4 for MCQ, D/Y for True/False
  useEffect(() => {
    if (phase !== "playing" || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (currentQ.kind === "tf") {
        if (k === "d" || k === "1") {
          e.preventDefault();
          submitAnswer(currentQ.isTrue === true);
        } else if (k === "y" || k === "2") {
          e.preventDefault();
          submitAnswer(currentQ.isTrue === false);
        }
      } else if (["1", "2", "3", "4"].includes(k)) {
        const idx = Number(k) - 1;
        e.preventDefault();
        submitAnswer(idx === currentQ.correctIndex);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, currentQ, submitAnswer]);

  const multiplier = streak >= 5 ? 3 : streak >= 3 ? 2 : 1;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate({ kind: "home" })}
        className="pressable btn-subtle mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kampüse dön</span>
      </button>

      {phase === "ready" && (
        <section className="space-y-6">
          <header
            className="border-b pb-6"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              <Zap className="h-4 w-4" />
              <span>Süreye Karşı Hızlı Tekrar</span>
            </div>
            <h1 className="mt-1 text-3xl tracking-tight sm:text-4xl">
              <span className="brand-light">60 Saniye </span>
              <span className="brand-emphasis">Bilişim Sprinti</span>
            </h1>
            <p
              className="mt-2 text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Karışık Doğru/Yanlış ve hızlı test sorularıyla 60 saniyede en yüksek puanı topla. Üst üste doğru bildikçe kombo çarpanı (x2, x3) açılır!
            </p>
          </header>

          <div
            className="space-y-5 border-2 p-6"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-extrabold">Sınıf Havuzu Seç</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <Trophy className="h-4 w-4" />
                <span>Rekorun: {bestScore} puan</span>
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {(["ALL", 9, 10, 11, 12] as const).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`pressable py-2 text-xs font-bold sm:text-sm ${
                    gradeFilter === g ? "btn-ink" : "btn-subtle"
                  }`}
                >
                  {g === "ALL" ? "Tümü" : `${g}. Sınıf`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={startSprint}
              className="pressable btn-ink flex w-full items-center justify-center gap-2 py-3 text-sm font-extrabold"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>60 Saniye Sprinti Başlat</span>
            </button>

            <p className="text-center text-xs" style={{ color: "var(--ink-muted)" }}>
              Klavye kısayolları: Testte 1–4, Doğru/Yanlış’ta D / Y tuşlarıyla ışık hızında cevapla.
            </p>
          </div>

          {history.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-extrabold">Son Sprint Skorların</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {history.slice(0, 6).map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between border px-3.5 py-2.5 text-xs"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <div>
                      <div className="font-extrabold">{h.score} puan</div>
                      <div style={{ color: "var(--ink-muted)" }}>
                        {h.grade === "ALL" ? "Tüm Sınıflar" : `${h.grade}. Sınıf`}{" "}
                        · {h.correct}/{h.total} doğru
                      </div>
                    </div>
                    <span className="font-bold">Seri: {h.bestStreak}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {phase === "loading" && (
        <div
          className="border p-12 text-center text-sm font-bold"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          Sorular hazırlanıyor...
        </div>
      )}

      {phase === "playing" && currentQ && (
        <section className="space-y-5">
          {/* HUD Bar */}
          <div
            className="space-y-3 border-2 p-4"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Timer className="h-4 w-4" />
                <span>{secondsLeft} sn</span>
              </span>

              <div className="flex items-center gap-3 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-4 w-4" />
                  <span>
                    Seri {streak} (x{multiplier})
                  </span>
                </span>
                <span
                  className="px-2.5 py-0.5"
                  style={{
                    backgroundColor: "var(--inv-bg)",
                    color: "var(--inv-ink)",
                  }}
                >
                  {score} puan
                </span>
              </div>
            </div>
            <ProgressBar
              percent={Math.round((secondsLeft / SPRINT_SECONDS) * 100)}
            />
          </div>

          {/* Question Card */}
          <div
            className="border-2 p-6 sm:p-7"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2 text-xs font-bold">
              <span style={{ color: "var(--ink-muted)" }}>
                {currentQ.subject} ·{" "}
                {currentQ.kind === "tf" ? "Doğru / Yanlış" : "Hızlı Test"}
              </span>
              {lastFeedback && (
                <span
                  className="px-2 py-0.5 text-[11px]"
                  style={{
                    backgroundColor:
                      lastFeedback === "ok"
                        ? "var(--inv-bg)"
                        : "var(--surface-subtle)",
                    color:
                      lastFeedback === "ok"
                        ? "var(--inv-ink)"
                        : "var(--ink-primary)",
                    border: "1px solid var(--border-strong)",
                  }}
                >
                  {lastFeedback === "ok" ? "Önceki: Doğru ✓" : "Önceki: Yanlış ✕"}
                </span>
              )}
            </div>

            <h2 className="whitespace-pre-line text-lg font-extrabold leading-snug sm:text-xl">
              {currentQ.prompt}
            </h2>

            {currentQ.kind === "tf" ? (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => submitAnswer(currentQ.isTrue === true)}
                  className="pressable btn-outline flex items-center justify-center gap-2 py-4 text-sm font-extrabold"
                >
                  <Check className="h-5 w-5" />
                  <span>Doğru (D)</span>
                </button>
                <button
                  type="button"
                  onClick={() => submitAnswer(currentQ.isTrue === false)}
                  className="pressable btn-outline flex items-center justify-center gap-2 py-4 text-sm font-extrabold"
                >
                  <X className="h-5 w-5" />
                  <span>Yanlış (Y)</span>
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {currentQ.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitAnswer(idx === currentQ.correctIndex)}
                    className="pressable btn-outline flex w-full items-start gap-3 p-3.5 text-left text-sm font-semibold"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-extrabold"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {phase === "done" && (
        <DistortionWave
          revealed={doneRevealed}
          type="center"
          palette="mono"
          reducedMotion={animationsEnabled && !reduced ? "system" : "always"}
          style={{
            width: "100%",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: "var(--shadow-elevated)",
          }}
          revealedContent={
            <section
              className="space-y-6 rounded-2xl border p-6 text-center sm:p-10"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
              }}
            >
              <Trophy className="mx-auto h-10 w-10" />
              <div>
                <div
                  className="text-xs font-semibold"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Süre doldu
                </div>
                <h1 className="mt-1 text-4xl font-bold tabular-nums">
                  {score} Puan
                </h1>
                {score >= bestScore && score > 0 && (
                  <p className="mt-1 text-xs font-semibold">
                    Yeni kişisel rekor
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div
                  className="rounded-xl border p-3"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="text-xl font-bold tabular-nums">
                    {correct}/{answered}
                  </div>
                  <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Doğru
                  </div>
                </div>
                <div
                  className="rounded-xl border p-3"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="text-xl font-bold tabular-nums">
                    {bestStreak}
                  </div>
                  <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    En iyi seri
                  </div>
                </div>
                <div
                  className="rounded-xl border p-3"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="text-xl font-bold tabular-nums">
                    {Math.max(bestScore, score)}
                  </div>
                  <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Rekor
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startSprint}
                  className="pressable btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Tekrar Yarış</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("ready")}
                  className="pressable btn-subtle px-5 py-2.5 text-sm font-semibold"
                >
                  Sınıf Değiştir
                </button>
              </div>
            </section>
          }
        >
          <div
            className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border p-8 text-center"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <Zap className="h-8 w-8" aria-hidden="true" />
            <div className="mt-2 text-sm font-semibold">
              Sprint sonucu hazırlanıyor
            </div>
          </div>
        </DistortionWave>
      )}
    </main>
  );
}
