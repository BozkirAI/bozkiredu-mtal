import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Plus,
  Trash2,
} from "lucide-react";
import type { AppRoute } from "../lib/router";
import { daysUntilDate, isUnitCompleted } from "../lib/storage";
import type {
  CurriculumIndex,
  ExamScheduleItem,
  ProgressStore,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface ExamScheduleViewProps {
  index: CurriculumIndex;
  progress: ProgressStore;
  selectedGrade: number;
  onAddExam: (item: Omit<ExamScheduleItem, "id">) => void;
  onDeleteExam: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ExamScheduleView({
  index,
  progress,
  selectedGrade,
  onAddExam,
  onDeleteExam,
  onNavigate,
}: ExamScheduleViewProps) {
  const [grade, setGrade] = useState(selectedGrade || 9);
  const gradeSubjects = useMemo(
    () => index.subjects.filter((s) => s.grade === grade),
    [index.subjects, grade]
  );

  const [subjectKey, setSubjectKey] = useState(
    () => gradeSubjects[0]?.key ?? ""
  );
  const activeSubject =
    gradeSubjects.find((s) => s.key === subjectKey) ?? gradeSubjects[0];

  const [title, setTitle] = useState("1. Yazılı Sınavı");
  const [dateIso, setDateIso] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  });
  const [selectedUnits, setSelectedUnits] = useState<number[]>([1, 2]);
  const [note, setNote] = useState("");

  const handleGradeChange = (g: number) => {
    setGrade(g);
    const first = index.subjects.find((s) => s.grade === g);
    if (first) {
      setSubjectKey(first.key);
      setSelectedUnits(first.units.slice(0, 2).map((u) => u.unitNumber));
    }
  };

  const handleSubjectChange = (key: string) => {
    setSubjectKey(key);
    const subj = index.subjectsByKey.get(key);
    if (subj) {
      setSelectedUnits(subj.units.slice(0, 2).map((u) => u.unitNumber));
    }
  };

  const toggleUnit = (num: number) => {
    setSelectedUnits((prev) =>
      prev.includes(num)
        ? prev.filter((n) => n !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !dateIso) return;
    const units =
      selectedUnits.length > 0
        ? selectedUnits
        : activeSubject.units.map((u) => u.unitNumber);

    onAddExam({
      title: title.trim() || "Okul Yazılısı",
      subjectKey: activeSubject.key,
      subjectName: activeSubject.subjectName,
      grade: activeSubject.grade,
      dateIso,
      unitNumbers: units,
      note: note.trim() || undefined,
    });
    setNote("");
  };

  const exams = progress.examSchedule ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate({ kind: "home" })}
        className="pressable btn-subtle mb-6 inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kampüse dön</span>
      </button>

      <header
        className="mb-8 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div
          className="inline-flex items-center gap-1.5 text-xs font-bold"
          style={{ color: "var(--ink-muted)" }}
        >
          <CalendarDays className="h-4 w-4" />
          <span>%100 localStorage · JSON Yedeğe Dahil</span>
        </div>
        <h1 className="mt-1 text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Yazılı Takvimi & </span>
          <span className="brand-emphasis">Çalışma Planı</span>
        </h1>
        <p
          className="prose-measure mt-2 text-sm sm:text-base"
          style={{ color: "var(--ink-secondary)" }}
        >
          Yaklaşan okul yazılılarını ve sorumlu olduğun üniteleri ekle; geri sayımı ve eksik kaldığın üniteleri kampüs ana sayfasında otomatik takip et.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Add Exam Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-2 p-5 lg:col-span-5"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <h2 className="text-base font-extrabold">Yeni Yazılı Ekle</h2>

          <div>
            <span className="mb-1.5 block text-xs font-bold">Sınıf</span>
            <div className="grid grid-cols-4 gap-1.5">
              {[9, 10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGradeChange(g)}
                  className={`pressable py-1.5 text-xs font-bold ${
                    grade === g ? "btn-ink" : "btn-subtle"
                  }`}
                >
                  {g}. Sınıf
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">Ders</label>
            <select
              value={activeSubject?.key ?? ""}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full border px-3 py-2 text-sm font-medium outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              {gradeSubjects.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.subjectName} ({s.units.length} ünite)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">Sınav Adı</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="1. Dönem 2. Yazılı"
                className="w-full border px-3 py-2 text-sm outline-none"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                  color: "var(--ink-primary)",
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Sınav Tarihi</label>
              <input
                type="date"
                value={dateIso}
                onChange={(e) => setDateIso(e.target.value)}
                required
                className="w-full border px-3 py-2 text-sm outline-none"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                  color: "var(--ink-primary)",
                }}
              />
            </div>
          </div>

          {activeSubject && (
            <div>
              <span className="mb-1.5 block text-xs font-bold">
                Sorumlu Olunan Üniteler
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeSubject.units.map((u) => {
                  const picked = selectedUnits.includes(u.unitNumber);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUnit(u.unitNumber)}
                      className={`pressable px-2.5 py-1 text-xs font-bold ${
                        picked ? "btn-ink" : "btn-subtle"
                      }`}
                    >
                      Ünite {u.unitNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold">
              Not (İsteğe bağlı)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn. Hoca IP alt ağ sorusu soracağını söyledi"
              className="w-full border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-primary)",
              }}
            />
          </div>

          <button
            type="submit"
            className="pressable btn-ink flex w-full items-center justify-center gap-2 py-2.5 text-sm font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>Takvime Ekle</span>
          </button>
        </form>

        {/* Upcoming Exams List with Smart Readiness */}
        <section className="space-y-4 lg:col-span-7">
          <h2 className="text-base font-extrabold">
            Planlanan Yazılılar ({exams.length})
          </h2>

          {exams.length === 0 ? (
            <div
              className="border border-dashed p-8 text-center text-sm"
              style={{
                borderColor: "var(--border-strong)",
                color: "var(--ink-secondary)",
              }}
            >
              Henüz yazılı tarihi eklemedin. Soldaki formdan sınav tarihini gir,
              kampüs ana sayfasında geri sayım ve eksik ünite takibin başlasın.
            </div>
          ) : (
            exams.map((exam) => {
              const days = daysUntilDate(exam.dateIso);
              const subj = index.subjectsByKey.get(exam.subjectKey);
              const coveredUnitRefs = subj
                ? subj.units.filter((u) =>
                    exam.unitNumbers.includes(u.unitNumber)
                  )
                : [];
              const completedUnits = coveredUnitRefs.filter((u) =>
                isUnitCompleted(progress.units[u.id])
              );
              const pendingUnits = coveredUnitRefs.filter(
                (u) => !isUnitCompleted(progress.units[u.id])
              );
              const readiness =
                coveredUnitRefs.length > 0
                  ? Math.round(
                      (completedUnits.length / coveredUnitRefs.length) * 100
                    )
                  : 0;

              const badgeText =
                days < 0
                  ? `${Math.abs(days)} gün geçti`
                  : days === 0
                    ? "BUGÜN!"
                    : days === 1
                      ? "YARIN!"
                      : `${days} gün kaldı`;

              return (
                <article
                  key={exam.id}
                  className="border p-5"
                  style={{
                    borderColor:
                      days >= 0 && days <= 3
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span
                          className="px-2 py-0.5 tabular-nums"
                          style={{
                            backgroundColor: "var(--inv-bg)",
                            color: "var(--inv-ink)",
                          }}
                        >
                          {badgeText}
                        </span>
                        <span style={{ color: "var(--ink-muted)" }}>
                          {exam.dateIso} · {exam.grade}. Sınıf
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-extrabold tracking-tight">
                        {exam.subjectName} — {exam.title}
                      </h3>
                      {exam.note && (
                        <p
                          className="mt-1 text-xs"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          {exam.note}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      className="pressable btn-subtle p-2"
                      aria-label="Yazılıyı sil"
                      title="Yazılıyı takvimden kaldır"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>
                        Hazırlık: {completedUnits.length}/
                        {coveredUnitRefs.length} ünite tamamlandı
                      </span>
                      <span className="font-bold tabular-nums">
                        %{readiness}
                      </span>
                    </div>
                    <ProgressBar percent={readiness} />
                  </div>

                  {pendingUnits.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      <div
                        className="text-xs font-bold"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Henüz bitirmediğin üniteler ({pendingUnits.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {pendingUnits.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() =>
                              onNavigate({ kind: "unit", unitId: u.id })
                            }
                            className="pressable btn-outline inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
                          >
                            <span>
                              Ünite {u.unitNumber}: {u.title}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      <Check className="h-4 w-4" />
                      <span>Kapsamdaki tüm üniteleri tamamladın!</span>
                    </div>
                  )}

                  {subj && (
                    <div
                      className="mt-4 flex flex-wrap gap-2 border-t pt-3"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            kind: "mock",
                            grade: subj.grade,
                            fieldSlug: subj.fieldSlug,
                            subjectSlug: subj.subjectSlug,
                          })
                        }
                        className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>Bu Dersin Yazılı Provasını Çöz</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}
