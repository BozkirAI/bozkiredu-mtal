import { useMemo } from "react";
import { BorderBeam } from "border-beam";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Clock,
  FileText,
  Flame,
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
import type { ResolvedTheme } from "../lib/theme";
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
  resolvedTheme: ResolvedTheme;
  animationsEnabled: boolean;
  onNavigate: (route: AppRoute) => void;
}

function makeCourseCode(grade: number, subjectName: string): string {
  const stopWords = new Set(["ve", "ile", "icin", "için", "veya"]);
  const words = subjectName
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/g, ""))
    .filter((w) => w.length > 0 && !stopWords.has(w.toLocaleLowerCase("tr-TR")));
  const initials =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join("")
      : (words[0] ?? "DRS").slice(0, 3);
  return `${String(grade).padStart(2, "0")}·${initials.toLocaleUpperCase("tr-TR")}`;
}

function formatDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortTurkishDate(date: Date): string {
  const months = [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
  ];
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

function RadialProgressRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const size = 40;
  const stroke = 3;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex h-10 w-10 shrink-0 items-center justify-center"
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="font-mono-code absolute text-[10px] font-bold tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export function CampusHome({
  index,
  selectedGrade,
  progress,
  profile,
  resolvedTheme,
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

  // Real 28-day study activity heatmap from progress.dailyActivity
  const heatmap = useMemo(() => {
    const activity = progress.dailyActivity ?? {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: {
      key: string;
      label: string;
      count: number;
      level: 0 | 1 | 2 | 3;
      isToday: boolean;
    }[] = [];

    let activeDays = 0;
    let totalActions = 0;

    for (let offset = 27; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = formatDayKey(d);
      const count = activity[key] ?? 0;
      if (count > 0) activeDays += 1;
      totalActions += count;
      const level: 0 | 1 | 2 | 3 =
        count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : 3;
      days.push({
        key,
        label: formatShortTurkishDate(d),
        count,
        level,
        isToday: offset === 0,
      });
    }

    // Current consecutive streak (today or yesterday start)
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i -= 1) {
      if (days[i].count > 0) {
        streak += 1;
      } else if (i === days.length - 1) {
        continue;
      } else {
        break;
      }
    }

    return { days, activeDays, totalActions, streak };
  }, [progress.dailyActivity]);

  const lastVisited = progress.lastVisitedUnitId
    ? index.unitsById.get(progress.lastVisitedUnitId) ?? null
    : null;
  const lastVisitedProgress = lastVisited
    ? progress.units[lastVisited.id]
    : undefined;
  const lastVisitedPercent = Math.round(
    getUnitCompletionRatio(lastVisitedProgress) * 100
  );

  const firstGradeUnitId = gradeSubjects[0]?.units[0]?.id ?? null;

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

  const urgentExam = Boolean(nextExamInfo && nextExamInfo.days <= 3);

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
      {/* Urgent / Upcoming Exam Alert */}
      {nextExamInfo && (
        <section aria-label="Yaklaşan yazılı hatırlatması" className="mb-6">
          <BorderBeam
            size="pulse-inner"
            colorVariant="mono"
            theme={resolvedTheme}
            active={animateCards && urgentExam}
            strength={0.65}
            className="w-full"
            style={{ borderRadius: "var(--radius-card)" }}
          >
            <div
              className="rounded-xl border p-4 sm:p-5"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-subtle)",
                boxShadow: "var(--shadow-card)",
              }}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 tabular-nums"
                      style={{
                        backgroundColor: "var(--inv-bg)",
                        color: "var(--inv-ink)",
                      }}
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      {nextExamInfo.days === 0
                        ? "Yazılı bugün"
                        : nextExamInfo.days === 1
                          ? "Yazılıya 1 gün kaldı"
                          : `Yazılıya ${nextExamInfo.days} gün kaldı`}
                    </span>
                    <span style={{ color: "var(--ink-secondary)" }}>
                      {nextExamInfo.exam.subjectName} · {nextExamInfo.exam.title}
                    </span>
                  </div>
                  <p
                    className="text-xs sm:text-sm"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {nextExamInfo.pendingUnits.length > 0
                      ? `Kapsamda henüz bitirmediğin ${nextExamInfo.pendingUnits.length} ünite var: ${nextExamInfo.pendingUnits
                          .slice(0, 2)
                          .map((u) => `Ünite ${u.unitNumber}`)
                          .join(", ")}.`
                      : "Kapsamdaki tüm üniteleri bitirdin, son tekrar için yazılı provası çözebilirsin."}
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
                      className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                    >
                      <span>Eksik Üniteye Başla</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate({ kind: "schedule" })}
                    className="pressable btn-outline px-3 py-2 text-xs font-semibold"
                  >
                    Takvimi Yönet
                  </button>
                </div>
              </div>
            </div>
          </BorderBeam>
        </section>
      )}

      {/* Asymmetric Top Bento: Grade Overview (7 cols) + 28-Day Study Rhythm & Continue (5 cols) */}
      <section
        aria-label="Sınıf özeti ve çalışma ritmi"
        className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="panel-frame flex flex-col justify-between gap-6 p-5 sm:p-6 lg:col-span-7">
          <div className="space-y-3">
            {profile?.firstName ? (
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span
                  className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <span>
                    {profile.firstName}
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
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ kind: "settings" })}
                  className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium"
                >
                  <UserRound className="h-3.5 w-3.5 shrink-0" />
                  <span>Konuk modu · Profilini Ayarlar’dan ekleyebilirsin</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            )}

            <div>
              <h1 className="text-3xl tracking-tight sm:text-4xl">
                <span className="brand-light">{selectedGrade}. Sınıf </span>
                <span className="brand-emphasis">Dersleri</span>
              </h1>
              <p
                className="prose-measure mt-1.5 text-sm leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                Konu özeti, bilgi kartları, kavram eşleştirme, yazılı provası ve
                5 soruluk ünite testleriyle müfredatı adım adım tamamla.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div
                className="rounded-lg border p-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="text-xl font-bold tabular-nums sm:text-2xl">
                  {gradeSummary.subjectCount}
                </div>
                <div
                  className="mt-0.5 text-[11px] font-medium"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Ders
                </div>
              </div>
              <div
                className="rounded-lg border p-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="text-xl font-bold tabular-nums sm:text-2xl">
                  {gradeSummary.completedUnits}/{gradeSummary.totalUnits}
                </div>
                <div
                  className="mt-0.5 text-[11px] font-medium"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Tamamlanan ünite
                </div>
              </div>
              <div
                className="rounded-lg border p-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="text-xl font-bold tabular-nums sm:text-2xl">
                  {gradeSummary.quizAverage !== null
                    ? `%${gradeSummary.quizAverage}`
                    : "—"}
                </div>
                <div
                  className="mt-0.5 text-[11px] font-medium"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Test ortalaması
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium">
                <span style={{ color: "var(--ink-secondary)" }}>
                  {selectedGrade}. Sınıf genel ilerleme
                </span>
                <span className="font-mono-code font-semibold tabular-nums">
                  %{gradeSummary.percent}
                </span>
              </div>
              <ProgressBar
                percent={gradeSummary.percent}
                height="md"
                label={`${selectedGrade}. sınıf ilerleme yüzde ${gradeSummary.percent}`}
              />
            </div>
          </div>
        </div>

        {/* Right Bento: 28-Day Study Rhythm Heatmap + Resume Card */}
        <div className="panel-frame flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold tracking-tight">
                  Son 28 Gün Çalışma Ritmi
                </h2>
                <p
                  className="text-xs tabular-nums"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {heatmap.activeDays} aktif gün · {heatmap.totalActions} etkinlik
                </p>
              </div>
              <div
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                  color: "var(--ink-primary)",
                }}
                title="Ardışık çalışma serin"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{heatmap.streak} gün seri</span>
              </div>
            </div>

            {/* 4x7 Heatmap Grid */}
            <div
              className="grid grid-cols-7 gap-1.5"
              role="img"
              aria-label={`Son 28 günde ${heatmap.activeDays} gün çalışıldı, toplam ${heatmap.totalActions} etkinlik`}
            >
              {heatmap.days.map((day) => {
                const bg =
                  day.level === 0
                    ? "var(--surface-subtle)"
                    : day.level === 1
                      ? "color-mix(in srgb, var(--inv-bg) 28%, var(--surface-subtle))"
                      : day.level === 2
                        ? "color-mix(in srgb, var(--inv-bg) 62%, var(--surface-subtle))"
                        : "var(--inv-bg)";
                return (
                  <div
                    key={day.key}
                    title={`${day.label}: ${
                      day.count > 0 ? `${day.count} etkinlik` : "çalışma yok"
                    }`}
                    className="h-6 rounded-[5px] border transition-transform"
                    style={{
                      backgroundColor: bg,
                      borderColor: day.isToday
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                    }}
                  />
                );
              })}
            </div>

            <div
              className="flex items-center justify-between text-[11px]"
              style={{ color: "var(--ink-muted)" }}
            >
              <span>4 hafta önce</span>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span>Az</span>
                {[0, 1, 2, 3].map((lvl) => (
                  <span
                    key={lvl}
                    className="inline-block h-2.5 w-2.5 rounded-[3px] border"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor:
                        lvl === 0
                          ? "var(--surface-subtle)"
                          : lvl === 1
                            ? "color-mix(in srgb, var(--inv-bg) 28%, var(--surface-subtle))"
                            : lvl === 2
                              ? "color-mix(in srgb, var(--inv-bg) 62%, var(--surface-subtle))"
                              : "var(--inv-bg)",
                    }}
                  />
                ))}
                <span>Çok</span>
              </div>
            </div>
          </div>

          {/* Continue / Quick Launch Slot */}
          {lastVisited ? (
            <button
              type="button"
              onClick={() =>
                onNavigate({ kind: "unit", unitId: lastVisited.id })
              }
              className="pressable flex w-full items-center justify-between gap-3 rounded-xl p-4 text-left"
              style={{
                backgroundColor: "var(--inv-bg)",
                color: "var(--inv-ink)",
              }}
            >
              <div className="min-w-0 space-y-1">
                <div
                  className="flex items-center gap-1.5 text-[11px] font-medium"
                  style={{ color: "var(--inv-muted)" }}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Kaldığın yerden devam et · %{lastVisitedPercent}</span>
                </div>
                <div className="truncate text-sm font-semibold tracking-tight">
                  {lastVisited.subjectName} · Ünite {lastVisited.unitNumber}
                </div>
                <div
                  className="truncate text-xs"
                  style={{ color: "var(--inv-muted)" }}
                >
                  {lastVisited.title}
                </div>
              </div>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                style={{ borderColor: "var(--inv-muted)" }}
                aria-hidden="true"
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                firstGradeUnitId
                  ? onNavigate({ kind: "unit", unitId: firstGradeUnitId })
                  : onNavigate({ kind: "sprint" })
              }
              className="pressable flex w-full items-center justify-between gap-3 rounded-xl p-4 text-left"
              style={{
                backgroundColor: "var(--inv-bg)",
                color: "var(--inv-ink)",
              }}
            >
              <div className="min-w-0 space-y-1">
                <div
                  className="flex items-center gap-1.5 text-[11px] font-medium"
                  style={{ color: "var(--inv-muted)" }}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>İlk adımını at</span>
                </div>
                <div className="truncate text-sm font-semibold tracking-tight">
                  {gradeSubjects[0]?.subjectName ?? "60 Saniye Sprint"}
                </div>
                <div
                  className="truncate text-xs"
                  style={{ color: "var(--inv-muted)" }}
                >
                  Ünite 1 ile bugün ilk etkinlik karenizi yak
                </div>
              </div>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                style={{ borderColor: "var(--inv-muted)" }}
                aria-hidden="true"
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Subject Cards Grid */}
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
          const courseCode = makeCourseCode(subject.grade, subject.subjectName);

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
              className="surface-card surface-card-interactive group flex h-full flex-col justify-between p-5 text-left"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: isOrtak
                          ? "var(--inv-bg)"
                          : "var(--border-hairline)",
                        backgroundColor: isOrtak
                          ? "var(--inv-bg)"
                          : "var(--surface-subtle)",
                        color: isOrtak
                          ? "var(--inv-ink)"
                          : "var(--ink-primary)",
                      }}
                      aria-hidden="true"
                    >
                      <SubjectIcon className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span
                        className="font-mono-code text-[11px] font-semibold tracking-wide"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {courseCode}
                      </span>
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {isOrtak ? "Ortak Ders" : "Bilişim Alanı"}
                      </span>
                    </div>
                  </div>

                  <RadialProgressRing percent={stats.percent} />
                </div>

                <h2 className="text-lg font-semibold leading-snug tracking-tight">
                  {subject.subjectName}
                </h2>

                <div
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs tabular-nums"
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

              {/* Segmented Chapter Track */}
              <div
                className="mt-5 space-y-2 border-t pt-3.5"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--ink-secondary)" }}>
                    {stats.completedUnits}/{stats.totalUnits} ünite tamamlandı
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{ color: "var(--ink-muted)" }}
                    aria-hidden="true"
                  />
                </div>
                <div
                  className="flex items-center gap-1"
                  aria-label={`${subject.subjectName} ilerleme yüzde ${stats.percent}`}
                >
                  {subject.units.slice(0, 12).map((u) => {
                    const ratio = getUnitCompletionRatio(progress.units[u.id]);
                    const bg =
                      ratio >= 0.75
                        ? "var(--inv-bg)"
                        : ratio > 0
                          ? "color-mix(in srgb, var(--inv-bg) 45%, var(--surface-subtle))"
                          : "var(--surface-elevated)";
                    return (
                      <span
                        key={u.id}
                        className="h-1.5 flex-1 rounded-full"
                        style={{ backgroundColor: bg }}
                      />
                    );
                  })}
                </div>
              </div>
            </motion.button>
          );
        })}
      </motion.section>

      {/* Quick tools: Atölye, Programlar, 60s Sprint, Yazılı Takvimi, PDF & JSON Library */}
      <section aria-label="Hızlı araçlar" className="mt-10 space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight">
            Çalışma Araçları &amp; Atölyeler
          </h2>
          <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Tüm sınıflar için ortak
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                  ? `Süreye karşı karışık D/Y ve test yarışı. Rekorun: ${progress.sprintBestScore} puan.`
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
            <button
              key={tool.title}
              type="button"
              onClick={() => onNavigate(tool.route)}
              className="surface-card surface-card-interactive group flex flex-col justify-between gap-4 p-5 text-left"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <tool.icon className="h-4 w-4" />
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{ color: "var(--ink-muted)" }}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-sm font-semibold tracking-tight">
                  {tool.title}
                </h3>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {tool.desc}
                </p>
              </div>
              <span
                className="text-xs font-semibold"
                style={{ color: "var(--ink-primary)" }}
              >
                {tool.cta}
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
