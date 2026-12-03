import { useMemo } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Clock,
  FileText,
  Package,
  Play,
  Terminal,
  UserRound,
  Zap,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { AppRoute } from "../lib/router";
import {
  daysUntilDate,
  getSubjectStats,
  getUnitCompletionRatio,
  isUnitCompleted,
} from "../lib/storage";
import { getSubjectIcon } from "../lib/subjectIcons";
import type {
  CurriculumIndex,
  ProgressStore,
  UserProfile,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface CampusHomeProps {
  index: CurriculumIndex;
  selectedGrade: number;
  progress: ProgressStore;
  profile?: UserProfile;
  animationsEnabled: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function CampusHome({
  index,
  selectedGrade,
  progress,
  profile,
  animationsEnabled,
  onNavigate,
}: CampusHomeProps) {
  const reduced = useReducedMotion();
  const animateCards = animationsEnabled && !reduced;
  const customUnitsCount = progress.customUnits?.length ?? 0;
  const gradeSubjects = useMemo(
    () => index.subjects.filter((s) => s.grade === selectedGrade),
    [index.subjects, selectedGrade]
  );

  const gradeSummary = useMemo(() => {
    let totalUnits = 0;
    let completedUnits = 0;
    let totalMinutes = 0;
    let ratioSum = 0;
    let quizScoreSum = 0;
    let quizCount = 0;

    for (const subject of gradeSubjects) {
      totalUnits += subject.units.length;
      totalMinutes += subject.totalMinutes;
      for (const unit of subject.units) {
        const p = progress.units[unit.id];
        const ratio = getUnitCompletionRatio(p);
        ratioSum += ratio;
        if (ratio >= 0.75) completedUnits += 1;
        if (p && typeof p.quizBestScore === "number") {
          quizScoreSum += p.quizBestScore;
          quizCount += 1;
        }
      }
    }

    return {
      subjectCount: gradeSubjects.length,
      totalUnits,
      completedUnits,
      totalMinutes,
      percent: totalUnits > 0 ? Math.round((ratioSum / totalUnits) * 100) : 0,
      quizAverage:
        quizCount > 0
          ? Math.round((quizScoreSum / (quizCount * 5)) * 100)
          : null,
    };
  }, [gradeSubjects, progress.units]);

  const lastVisited = progress.lastVisitedUnitId
    ? index.unitsById.get(progress.lastVisitedUnitId) ?? null
    : null;
  const lastVisitedProgress = lastVisited
    ? progress.units[lastVisited.id]
    : undefined;
  const lastVisitedPercent = Math.round(
    getUnitCompletionRatio(lastVisitedProgress) * 100
  );

  // Next upcoming school exam from localStorage schedule
  const nextExamInfo = useMemo(() => {
    const upcoming = (progress.examSchedule ?? [])
      .map((exam) => ({ exam, days: daysUntilDate(exam.dateIso) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    if (upcoming.length === 0) return null;
    const { exam, days } = upcoming[0];
    const subj = index.subjectsByKey.get(exam.subjectKey);
    const pendingUnits = subj
      ? subj.units.filter(
          (u) =>
            exam.unitNumbers.includes(u.unitNumber) &&
            !isUnitCompleted(progress.units[u.id])
        )
      : [];
    return { exam, days, pendingUnits };
  }, [progress.examSchedule, progress.units, index.subjectsByKey]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {nextExamInfo && (
        <section
          aria-label="Yaklaşan yazılı hatırlatması"
          className="mb-6 border-2 p-4 sm:p-5"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 tabular-nums"
                  style={{
                    backgroundColor: "var(--inv-bg)",
                    color: "var(--inv-ink)",
                  }}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {nextExamInfo.days === 0
                    ? "Yazılı BUGÜN!"
                    : nextExamInfo.days === 1
                      ? "Yazılıya 1 gün kaldı"
                      : `Yazılıya ${nextExamInfo.days} gün kaldı`}
                </span>
                <span style={{ color: "var(--ink-secondary)" }}>
                  {nextExamInfo.exam.subjectName} — {nextExamInfo.exam.title}
                </span>
              </div>
              <p className="text-xs sm:text-sm" style={{ color: "var(--ink-primary)" }}>
                {nextExamInfo.pendingUnits.length > 0
                  ? `Kapsamda henüz bitirmediğin ${nextExamInfo.pendingUnits.length} ünite var: ${nextExamInfo.pendingUnits
                      .slice(0, 2)
                      .map((u) => `Ünite ${u.unitNumber}`)
                      .join(", ")}.`
                  : "Kapsamdaki tüm üniteleri bitirdin — son tekrar için yazılı provası çözebilirsin!"}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {nextExamInfo.pendingUnits[0] && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      kind: "unit",
                      unitId: nextExamInfo.pendingUnits[0].id,
                    })
                  }
                  className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
                >
                  <span>Eksik Üniteye Başla</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ kind: "schedule" })}
                className="pressable btn-outline px-3 py-2 text-xs font-bold"
              >
                Takvimi Yönet
              </button>
            </div>
          </div>
        </section>
      )}
      {lastVisited && (
        <section aria-label="Kaldığın yerden devam et" className="mb-8">
          <button
            type="button"
            onClick={() => onNavigate({ kind: "unit", unitId: lastVisited.id })}
            className="pressable flex w-full flex-col justify-between gap-4 p-5 text-left sm:flex-row sm:items-center sm:p-6"
            style={{
              backgroundColor: "var(--inv-bg)",
              color: "var(--inv-ink)",
            }}
          >
            <div className="min-w-0 space-y-1.5">
              <div
                className="flex items-center gap-2 text-xs font-semibold"
                style={{ color: "var(--inv-muted)" }}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Kaldığın yerden devam et</span>
              </div>
              <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                {lastVisited.subjectName} — Ünite {lastVisited.unitNumber}:{" "}
                {lastVisited.title}
              </h2>
              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                style={{ color: "var(--inv-muted)" }}
              >
                <span>{lastVisited.grade}. Sınıf</span>
                <span>Tamamlanma: %{lastVisitedPercent}</span>
                {typeof lastVisitedProgress?.quizBestScore === "number" && (
                  <span>En iyi test: {lastVisitedProgress.quizBestScore}/5</span>
                )}
              </div>
            </div>
            <div
              className="flex shrink-0 items-center gap-2 self-start border px-4 py-2 text-sm font-semibold sm:self-center"
              style={{ borderColor: "var(--inv-ink)" }}
            >
              <span>Üniteyi aç</span>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </button>
        </section>
      )}

      <section
        className="mb-8 border-b pb-7"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2">
            {profile?.firstName ? (
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span
                  className="inline-flex items-center gap-1.5 border px-2.5 py-0.5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <span>
                    Hoş geldin, {profile.firstName}
                    {profile.lastName ? ` ${profile.lastName}` : ""}
                  </span>
                </span>
                {profile.school && (
                  <span style={{ color: "var(--ink-muted)" }}>
                    {profile.school}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ kind: "settings" })}
                  className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                >
                  <UserRound className="h-3.5 w-3.5 shrink-0" />
                  <span>Konuk Modu — Profilini Ayarlar&apos;dan ekleyebilirsin</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            )}
            <h1 className="text-3xl tracking-tight sm:text-4xl">
              <span className="brand-light">{selectedGrade}. Sınıf </span>
              <span className="brand-emphasis">Dersleri</span>
            </h1>
            <p
              className="prose-measure text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Konu özeti, bilgi kartları, kavram eşleştirme, yazılı provası ve 5 soruluk ünite testleriyle tüm müfredatı adım adım tamamla.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6">
            <div>
              <div className="text-2xl font-extrabold tabular-nums">
                {gradeSummary.subjectCount}
              </div>
              <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Ders
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold tabular-nums">
                {gradeSummary.completedUnits}/{gradeSummary.totalUnits}
              </div>
              <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Ünite tamamlandı
              </div>
            </div>
            <div>
              <div className="text-2xl font-extrabold tabular-nums">
                {gradeSummary.quizAverage !== null
                  ? `%${gradeSummary.quizAverage}`
                  : "—"}
              </div>
              <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Test ortalaması
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span style={{ color: "var(--ink-secondary)" }}>
              {selectedGrade}. Sınıf genel ilerleme
            </span>
            <span className="tabular-nums font-bold">%{gradeSummary.percent}</span>
          </div>
          <ProgressBar
            percent={gradeSummary.percent}
            height="md"
            label={`${selectedGrade}. sınıf ilerleme yüzde ${gradeSummary.percent}`}
          />
        </div>
      </section>

      <motion.section
        key={selectedGrade}
        initial={animateCards ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        aria-label={`${selectedGrade}. sınıf ders listesi`}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {gradeSubjects.map((subject, idx) => {
          const stats = getSubjectStats(subject, progress.units);
          const isOrtak = subject.fieldSlug === "ortak";
          const SubjectIcon = getSubjectIcon(subject.subjectSlug);

          return (
            <motion.button
              key={subject.key}
              type="button"
              initial={animateCards ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={
                animateCards
                  ? {
                      duration: 0.24,
                      delay: Math.min(idx * 0.035, 0.28),
                      ease: [0.23, 1, 0.32, 1],
                    }
                  : { duration: 0 }
              }
              onClick={() =>
                onNavigate({
                  kind: "subject",
                  grade: subject.grade,
                  fieldSlug: subject.fieldSlug,
                  subjectSlug: subject.subjectSlug,
                })
              }
              className="surface-card surface-card-interactive flex h-full flex-col justify-between p-5 text-left"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-10 w-10 items-center justify-center border"
                    style={{
                      borderColor: isOrtak
                        ? "var(--inv-bg)"
                        : "var(--border-strong)",
                      backgroundColor: isOrtak
                        ? "var(--inv-bg)"
                        : "var(--surface-subtle)",
                      color: isOrtak ? "var(--inv-ink)" : "var(--ink-primary)",
                    }}
                    aria-hidden="true"
                  >
                    <SubjectIcon className="h-5 w-5" />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--surface-subtle)",
                        color: "var(--ink-secondary)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      {isOrtak ? "Ortak Ders" : "Bilişim"}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0"
                      style={{ color: "var(--ink-muted)" }}
                    />
                  </div>
                </div>

                <h2 className="text-lg font-bold leading-snug tracking-tight">
                  {subject.subjectName}
                </h2>

                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {subject.units.length} ünite
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {subject.totalMinutes} dk
                  </span>
                  {stats.quizAverage !== null && (
                    <span>Test ort. %{stats.quizAverage}</span>
                  )}
                </div>
              </div>

              <div
                className="mt-6 space-y-2 border-t pt-3"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--ink-secondary)" }}>
                    {stats.completedUnits}/{stats.totalUnits} ünite tamamlandı
                  </span>
                  <span className="font-bold tabular-nums">%{stats.percent}</span>
                </div>
                <ProgressBar
                  percent={stats.percent}
                  label={`${subject.subjectName} ilerleme yüzde ${stats.percent}`}
                />
              </div>
            </motion.button>
          );
        })}
      </motion.section>

      {/* Quick tools: Atölye, 60s Sprint, Yazılı Takvimi, PDF & JSON Library, Programlar */}
      <section
        aria-label="Hızlı araçlar"
        className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[
          {
            icon: Terminal,
            title: "Bilişim Atölyesi",
            desc: "HTML/CSS/JS canlı editör, tarayıcı içi SQL ve Binary/IPv4 Subnet hesaplayıcı.",
            cta: "Atölyeyi aç",
            route: { kind: "atelier" } as AppRoute,
          },
          {
            icon: Package,
            title: "Programlar & Kılavuz",
            desc: "VS Code, Python, Packet Tracer, SQL Server, Arduino ve 21 temel aracın resmi indirme ve kurulum rehberi.",
            cta: "Kılavuzu aç",
            route: { kind: "software" } as AppRoute,
          },
          {
            icon: Zap,
            title: "60 Saniye Sprint",
            desc:
              (progress.sprintBestScore ?? 0) > 0
                ? `Süreye karşı karışık D/Y + test yarışı. Rekorun: ${progress.sprintBestScore} puan.`
                : "Süreye karşı karışık D/Y ve test sorularıyla kombo rekoru kır.",
            cta: "Yarışa başla",
            route: { kind: "sprint" } as AppRoute,
          },
          {
            icon: CalendarDays,
            title: "Yazılı Takvimi",
            desc:
              (progress.examSchedule?.length ?? 0) > 0
                ? `${progress.examSchedule?.length} planlı yazılı kayıtlı. Geri sayım ve eksik ünite takibi.`
                : "Yazılı tarihlerini ekle, geri sayım ve eksik ünite uyarılarını aç.",
            cta: "Takvimi aç",
            route: { kind: "schedule" } as AppRoute,
          },
          {
            icon: FileText,
            title: "PDF & Özel Notlarım",
            desc:
              customUnitsCount > 0
                ? `PDF ders notların, ${customUnitsCount} özel üniten ve tek tıkla JSON yedekleme.`
                : "Kendi PDF’lerini ekle, sıfırdan ünite yaz veya JSON olarak paylaş.",
            cta: "Kütüphaneyi aç",
            route: { kind: "library" } as AppRoute,
          },
        ].map((tool) => (
          <div
            key={tool.title}
            className="flex flex-col justify-between gap-4 border p-5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <div className="space-y-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center border"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--surface-page)",
                }}
              >
                <tool.icon className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-extrabold tracking-tight">
                {tool.title}
              </h2>
              <p
                className="text-xs leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                {tool.desc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(tool.route)}
              className="pressable btn-outline inline-flex items-center gap-1.5 self-start px-3 py-1.5 text-xs font-bold"
            >
              <span>{tool.cta}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </section>
    </main>
  );
}
