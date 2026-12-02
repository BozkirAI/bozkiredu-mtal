import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ClipboardCheck,
  Clock,
  Layers,
  ListChecks,
  Shuffle,
} from "lucide-react";
import { motion } from "motion/react";
import type { AppRoute } from "../lib/router";
import { getSubjectStats, getUnitCompletionRatio } from "../lib/storage";
import { getSubjectIcon } from "../lib/subjectIcons";
import type { FlatSubjectRef, ProgressStore } from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface SubjectViewProps {
  subject: FlatSubjectRef;
  progress: ProgressStore;
  onNavigate: (route: AppRoute) => void;
}

export function SubjectView({
  subject,
  progress,
  onNavigate,
}: SubjectViewProps) {
  const stats = getSubjectStats(subject, progress.units);
  const SubjectIcon = getSubjectIcon(subject.subjectSlug);
  const subjectMockExams = (progress.mockExams ?? []).filter(
    (e) => e.subjectKey === subject.key
  );
  const lastExam = subjectMockExams[0];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate({ kind: "home" })}
        className="pressable btn-subtle mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{subject.grade}. Sınıf derslerine dön</span>
      </button>

      <header
        className="mb-8 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className="inline-flex h-7 w-7 items-center justify-center border"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <SubjectIcon className="h-4 w-4" />
              </span>
              <span
                className="px-2 py-0.5"
                style={{
                  backgroundColor: "var(--inv-bg)",
                  color: "var(--inv-ink)",
                }}
              >
                {subject.grade}. Sınıf
              </span>
              <span
                className="border px-2 py-0.5"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-secondary)",
                }}
              >
                {subject.fieldName}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {subject.subjectName}
            </h1>

            <div
              className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm"
              style={{ color: "var(--ink-secondary)" }}
            >
              <span>{subject.units.length} ünite</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                Toplam {subject.totalMinutes} dk tahmini çalışma
              </span>
              {stats.quizAverage !== null && (
                <span>Test ortalaması: %{stats.quizAverage}</span>
              )}
              {lastExam && (
                <span>
                  Son yazılı provası: {lastExam.score}/{lastExam.total}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigate({
                kind: "mock",
                grade: subject.grade,
                fieldSlug: subject.fieldSlug,
                subjectSlug: subject.subjectSlug,
              })
            }
            className="pressable btn-ink inline-flex shrink-0 items-center gap-2 self-start px-4 py-2.5 text-sm font-bold"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Yazılı Provası Başlat</span>
          </button>
        </div>

        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span style={{ color: "var(--ink-secondary)" }}>
              Ders ilerleme durumu ({stats.completedUnits}/{stats.totalUnits} ünite)
            </span>
            <span className="tabular-nums">%{stats.percent}</span>
          </div>
          <ProgressBar percent={stats.percent} height="md" />
        </div>
      </header>

      <motion.ol
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        className="space-y-3"
      >
        {subject.units.map((unit) => {
          const p = progress.units[unit.id];
          const ratio = getUnitCompletionRatio(p);
          const percent = Math.round(ratio * 100);
          const done = ratio >= 0.75;
          const totalCards = p?.totalCardsSeen ?? 0;
          const summaryDone =
            totalCards > 0 && (p?.understoodCards.length ?? 0) >= totalCards;
          const cardsDone =
            totalCards > 0 && (p?.masteredFlashcards.length ?? 0) >= totalCards;
          const matchingDone = Boolean(p?.matchingCompleted);
          const quizScore = p?.quizBestScore;

          return (
            <li key={unit.id}>
              <button
                type="button"
                onClick={() => onNavigate({ kind: "unit", unitId: unit.id })}
                className="surface-card surface-card-interactive flex w-full flex-col gap-4 p-4 text-left sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center text-sm font-extrabold tabular-nums"
                    style={{
                      backgroundColor: done
                        ? "var(--inv-bg)"
                        : "var(--surface-subtle)",
                      color: done ? "var(--inv-ink)" : "var(--ink-primary)",
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    {done ? <Check className="h-5 w-5" /> : unit.unitNumber}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div>
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Ünite {unit.unitNumber}
                      </div>
                      <h2 className="text-base font-bold leading-snug sm:text-lg">
                        {unit.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className="inline-flex items-center gap-1 border px-2 py-0.5"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <Clock className="h-3 w-3" />
                        {unit.estimatedMinutes} dk
                      </span>

                      <StatusChip
                        active={summaryDone}
                        label="Konu"
                        icon={<Check className="h-3 w-3" />}
                      />
                      <StatusChip
                        active={cardsDone}
                        label="Kartlar"
                        icon={<Layers className="h-3 w-3" />}
                      />
                      <StatusChip
                        active={matchingDone}
                        label="Eşleştirme"
                        icon={<Shuffle className="h-3 w-3" />}
                      />
                      <StatusChip
                        active={typeof quizScore === "number"}
                        label={
                          typeof quizScore === "number"
                            ? `Test ${quizScore}/5`
                            : "Test"
                        }
                        icon={<ListChecks className="h-3 w-3" />}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    <span>%{percent}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </div>
                  <div className="w-28">
                    <ProgressBar percent={percent} />
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </motion.ol>
    </main>
  );
}

function StatusChip({
  active,
  label,
  icon,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 font-medium"
      style={{
        backgroundColor: active ? "var(--inv-bg)" : "transparent",
        color: active ? "var(--inv-ink)" : "var(--ink-muted)",
        border: active
          ? "1px solid var(--inv-bg)"
          : "1px dashed var(--border-hairline)",
      }}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
