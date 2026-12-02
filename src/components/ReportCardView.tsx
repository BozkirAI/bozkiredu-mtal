import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Flame,
  RotateCcw,
  Timer,
  Upload,
} from "lucide-react";
import type { AppRoute } from "../lib/router";
import {
  computeStudyStreak,
  getSubjectStats,
  getTodayKey,
  getUnitCompletionRatio,
} from "../lib/storage";
import type { CurriculumIndex, ProgressStore } from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface ReportCardViewProps {
  index: CurriculumIndex;
  progress: ProgressStore;
  onNavigate: (route: AppRoute) => void;
  onImportProgress: (rawJson: string) => boolean;
  onResetAll: () => void;
  onAnnounce: (message: string) => void;
}

export function ReportCardView({
  index,
  progress,
  onNavigate,
  onImportProgress,
  onResetAll,
  onAnnounce,
}: ReportCardViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const overall = useMemo(() => {
    const totalUnits = index.units.length;
    let completedUnits = 0;
    let startedUnits = 0;
    let matchingCount = 0;
    let quizCount = 0;
    let quizSum = 0;
    let ratioSum = 0;

    for (const u of index.units) {
      const p = progress.units[u.id];
      const ratio = getUnitCompletionRatio(p);
      ratioSum += ratio;
      if (ratio > 0) startedUnits += 1;
      if (ratio >= 0.75) completedUnits += 1;
      if (p?.matchingCompleted) matchingCount += 1;
      if (p && typeof p.quizBestScore === "number") {
        quizCount += 1;
        quizSum += p.quizBestScore;
      }
    }

    return {
      totalUnits,
      completedUnits,
      startedUnits,
      matchingCount,
      quizCount,
      overallPercent:
        totalUnits > 0 ? Math.round((ratioSum / totalUnits) * 100) : 0,
      quizAvg:
        quizCount > 0 ? Math.round((quizSum / (quizCount * 5)) * 100) : null,
    };
  }, [index.units, progress.units]);

  const streak = useMemo(
    () => computeStudyStreak(progress.dailyActivity),
    [progress.dailyActivity]
  );

  // Last 28 days activity grid
  const calendarDays = useMemo(() => {
    const list: { key: string; label: string; count: number; isToday: boolean }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = getTodayKey(today);

    for (let offset = 27; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = getTodayKey(d);
      const count = progress.dailyActivity?.[key] ?? 0;
      const label = d.toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short",
      });
      list.push({ key, label, count, isToday: key === todayKey });
    }
    return list;
  }, [progress.dailyActivity]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bozkiredu-yedek-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const msg = "İlerleme yedeği JSON dosyası olarak indirildi.";
    setBackupMsg(msg);
    onAnnounce(msg);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportProgress(text);
      const msg = ok
        ? "Yedek başarıyla yüklendi; tüm ilerleme ve notların geri getirildi."
        : "Geçersiz yedek dosyası. Lütfen BozkırEdu JSON yedeği seç.";
      setBackupMsg(msg);
      onAnnounce(msg);
    } catch {
      const msg = "Yedek dosyası okunamadı.";
      setBackupMsg(msg);
      onAnnounce(msg);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kampüse dön</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Yedeği indir</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Yedekten yükle</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="İlerleme yedeği JSON dosyası seç"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Sıfırla</span>
            </button>
          ) : (
            <div
              className="flex items-center gap-2 border px-3 py-1 text-xs"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              <span className="font-semibold">Silinsin mi?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  onAnnounce("Tüm çalışma ilerlemesi sıfırlandı.");
                }}
                className="pressable btn-ink px-2.5 py-1 font-semibold"
              >
                Evet
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="pressable btn-subtle px-2.5 py-1 font-semibold"
              >
                Vazgeç
              </button>
            </div>
          )}
        </div>
      </div>

      {backupMsg && (
        <div
          className="mb-6 flex items-center justify-between gap-3 border-l-4 px-4 py-3 text-xs font-semibold sm:text-sm"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          <span>{backupMsg}</span>
          <button
            type="button"
            onClick={() => setBackupMsg(null)}
            className="underline underline-offset-2"
          >
            Kapat
          </button>
        </div>
      )}

      <header
        className="mb-8 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Çalışma </span>
          <span className="brand-emphasis">Karnem</span>
        </h1>
        <p
          className="mt-2 text-sm sm:text-base"
          style={{ color: "var(--ink-secondary)" }}
        >
          Tüm ilerlemen, notların ve odak seansların bu cihazda saklanır. İstersen JSON yedeği indirip başka bir cihaza aktarabilirsin.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile
            label="Genel ilerleme"
            value={`%${overall.overallPercent}`}
            sub={`${overall.completedUnits}/${overall.totalUnits} ünite`}
          />
          <StatTile
            label="Test ortalaması"
            value={overall.quizAvg !== null ? `%${overall.quizAvg}` : "—"}
            sub={`${overall.quizCount} test çözüldü`}
          />
          <StatTile
            label="Eşleştirme"
            value={String(overall.matchingCount)}
            sub="etkinlik bitti"
          />
          <StatTile
            label="Yazılı provası"
            value={String(progress.mockExams?.length ?? 0)}
            sub="karma sınav"
          />
          <StatTile
            label="Günlük seri"
            value={`${streak} gün`}
            sub={streak > 0 ? "harika gidiyorsun" : "bugün başla"}
            icon={<Flame className="h-3.5 w-3.5" />}
          />
          <StatTile
            label="Pomodoro odak"
            value={`${progress.pomodoro?.totalFocusMinutes ?? 0} dk`}
            sub={`${progress.pomodoro?.completedSessions ?? 0} seans`}
            icon={<Timer className="h-3.5 w-3.5" />}
          />
        </div>

        {/* 28-day monochrome activity heatmap */}
        <div
          className="mt-6 border p-4 sm:p-5"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold">Son 28 Gün Çalışma Takvimi</span>
            <div
              className="flex items-center gap-1.5"
              style={{ color: "var(--ink-muted)" }}
            >
              <span>Az</span>
              <span
                className="inline-block h-3 w-3 border"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                }}
              />
              <span
                className="hatch-surface inline-block h-3 w-3 border"
                style={{ borderColor: "var(--border-strong)" }}
              />
              <span
                className="inline-block h-3 w-3 border"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--ink-secondary)",
                }}
              />
              <span
                className="inline-block h-3 w-3"
                style={{ backgroundColor: "var(--inv-bg)" }}
              />
              <span>Çok</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-14">
            {calendarDays.map((day) => {
              const level =
                day.count === 0
                  ? 0
                  : day.count <= 2
                    ? 1
                    : day.count <= 5
                      ? 2
                      : 3;

              let bg = "var(--surface-page)";
              let border = "1px solid var(--border-hairline)";
              let extra = "";
              if (level === 1) {
                extra = "hatch-surface";
                border = "1px solid var(--border-strong)";
              } else if (level === 2) {
                bg = "var(--ink-secondary)";
                border = "1px solid var(--border-strong)";
              } else if (level === 3) {
                bg = "var(--inv-bg)";
                border = "1px solid var(--inv-bg)";
              }

              return (
                <div
                  key={day.key}
                  title={`${day.label}: ${day.count} çalışma etkinliği`}
                  className={`flex h-7 items-center justify-center text-[10px] font-bold tabular-nums ${extra}`}
                  style={{
                    backgroundColor: bg,
                    border: day.isToday
                      ? "2px solid var(--border-strong)"
                      : border,
                    color:
                      level >= 2 ? "var(--inv-ink)" : "var(--ink-muted)",
                  }}
                >
                  {day.count > 0 ? day.count : ""}
                </div>
              );
            })}
          </div>
        </div>
      </header>

      <div className="space-y-10">
        {index.grades.map((grade) => {
          const subjects = index.subjects.filter((s) => s.grade === grade);
          return (
            <section key={grade} aria-label={`${grade}. Sınıf karnesi`}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-xl font-bold tracking-tight">
                  {grade}. Sınıf
                </h2>
                <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  {subjects.length} ders
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {subjects.map((subject) => {
                  const stats = getSubjectStats(subject, progress.units);
                  return (
                    <button
                      key={subject.key}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          kind: "subject",
                          grade: subject.grade,
                          fieldSlug: subject.fieldSlug,
                          subjectSlug: subject.subjectSlug,
                        })
                      }
                      className="surface-card surface-card-interactive p-4 text-left"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-bold">
                            {subject.subjectName}
                          </div>
                          <div
                            className="mt-0.5 text-xs"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {stats.completedUnits}/{stats.totalUnits} ünite tamamlandı
                            {stats.quizAverage !== null
                              ? ` · Test ort. %${stats.quizAverage}`
                              : ""}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 text-xs font-bold tabular-nums">
                          <span>%{stats.percent}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-3">
                        <ProgressBar percent={stats.percent} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

function StatTile({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="border p-3.5"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--surface-subtle)",
      }}
    >
      <div
        className="flex items-center gap-1 text-xs font-medium"
        style={{ color: "var(--ink-muted)" }}
      >
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 text-xl font-extrabold tabular-nums sm:text-2xl">
        {value}
      </div>
      <div className="mt-0.5 text-xs" style={{ color: "var(--ink-secondary)" }}>
        {sub}
      </div>
    </div>
  );
}
