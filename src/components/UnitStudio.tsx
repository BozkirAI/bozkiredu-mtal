import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Download,
  Layers,
  ListChecks,
  ListPlus,
  Printer,
  ShieldAlert,
  Shuffle,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { loadUnitData, normalizeRawUnit } from "../lib/data";
import type { AppRoute } from "../lib/router";
import { getUnitCompletionRatio } from "../lib/storage";
import type {
  FlatUnitRef,
  NormalizedUnit,
  RawUnit,
  ReadingScale,
  UnitProgress,
  UnitTabId,
  UserProfile,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";
import { ActivitiesTab } from "./unit/ActivitiesTab";
import { FlashcardTab } from "./unit/FlashcardTab";
import { MatchingTab } from "./unit/MatchingTab";
import { QuizTab } from "./unit/QuizTab";
import { SummaryTab } from "./unit/SummaryTab";
import { WorksheetPrintModal } from "./unit/WorksheetPrintModal";

interface UnitStudioProps {
  unitRef?: FlatUnitRef;
  customUnit?: RawUnit;
  profile?: UserProfile;
  initialTab?: UnitTabId;
  initialCardIndex?: number;
  progress?: UnitProgress;
  readingScale: ReadingScale;
  inPlaylist?: boolean;
  onTogglePlaylist?: (unitId: string) => void;
  onChangeReadingScale: (scale: ReadingScale) => void;
  onNavigate: (route: AppRoute) => void;
  onVisit: (unitId: string, totalCards: number) => void;
  onToggleUnderstood: (
    unitId: string,
    cardIndex: number,
    totalCards: number
  ) => void;
  onToggleBookmark: (
    unitId: string,
    cardIndex: number,
    totalCards: number
  ) => void;
  onSaveNote: (
    unitId: string,
    cardIndex: number,
    note: string,
    totalCards: number
  ) => void;
  onSetFlashcardMastered: (
    unitId: string,
    cardIndex: number,
    mastered: boolean,
    totalCards: number
  ) => void;
  onCompleteMatching: (
    unitId: string,
    accuracyPercent: number,
    totalCards: number
  ) => void;
  onCompleteActivity: (
    unitId: string,
    kind: "trueFalse" | "fillBlank",
    scorePercent: number,
    totalCards: number
  ) => void;
  onFinishQuiz: (
    unitId: string,
    score: number,
    wrongIndices: number[],
    totalCards: number
  ) => void;
}

const TABS: { id: UnitTabId; label: string; icon: React.ReactNode }[] = [
  { id: "ozet", label: "Konu Özeti", icon: <BookOpen className="h-4 w-4" /> },
  {
    id: "kartlar",
    label: "Bilgi Kartı (20)",
    icon: <Layers className="h-4 w-4" />,
  },
  { id: "eslestirme", label: "Eşleştirme", icon: <Shuffle className="h-4 w-4" /> },
  {
    id: "etkinlik",
    label: "D/Y & Boşluk",
    icon: <ShieldAlert className="h-4 w-4" />,
  },
  { id: "test", label: "Ünite Testi", icon: <ListChecks className="h-4 w-4" /> },
];

export function UnitStudio({
  unitRef,
  customUnit,
  profile,
  initialTab,
  initialCardIndex,
  progress,
  readingScale,
  inPlaylist = false,
  onTogglePlaylist,
  onChangeReadingScale,
  onNavigate,
  onVisit,
  onToggleUnderstood,
  onToggleBookmark,
  onSaveNote,
  onSetFlashcardMastered,
  onCompleteMatching,
  onCompleteActivity,
  onFinishQuiz,
}: UnitStudioProps) {
  const reduced = useReducedMotion();
  const activeUnitId = customUnit?.id ?? unitRef?.id ?? "";
  const [unit, setUnit] = useState<NormalizedUnit | null>(() =>
    customUnit ? normalizeRawUnit(customUnit) : null
  );
  const [loading, setLoading] = useState(!customUnit);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<UnitTabId>(initialTab ?? "ozet");
  const [printModalOpen, setPrintModalOpen] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab ?? "ozet");
  }, [activeUnitId, initialTab]);

  useEffect(() => {
    if (customUnit) {
      const normalized = normalizeRawUnit(customUnit);
      setUnit(normalized);
      setLoading(false);
      setError(null);
      onVisit(normalized.id, normalized.summaryCards.length);
      return;
    }

    if (!unitRef) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    loadUnitData(unitRef.path)
      .then((data) => {
        if (cancelled) return;
        setUnit(data);
        setLoading(false);
        onVisit(data.id, data.summaryCards.length);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Ünite yüklenemedi.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customUnit, unitRef, onVisit]);

  const completionPercent = Math.round(getUnitCompletionRatio(progress) * 100);

  const metaGrade = customUnit?.grade ?? unitRef?.grade ?? 9;
  const metaSubjectName = customUnit?.subject ?? unitRef?.subjectName ?? "Özel Ders";
  const metaUnitNumber = customUnit?.unitNumber ?? unitRef?.unitNumber ?? 1;
  const metaTitle = customUnit?.title ?? unitRef?.title ?? "";
  const metaEstimatedMinutes =
    customUnit?.estimatedMinutes ?? unitRef?.estimatedMinutes ?? 15;

  const handlePrintUnit = () => {
    setPrintModalOpen(true);
  };

  const handleDownloadUnitJson = () => {
    if (!unit) return;
    const payload: RawUnit = {
      id: unit.id,
      grade: unit.grade,
      field: unit.field,
      subject: unit.subject,
      unitNumber: unit.unitNumber,
      title: unit.title,
      estimatedMinutes: unit.estimatedMinutes,
      summaryCards: unit.summaryCards.map((c) => ({
        heading: c.heading,
        coreIdea: c.coreIdea,
        bulletPoints: c.bulletPoints,
        examTip: c.examTip,
        commonMistake: c.mistakes[0],
        commonMistakes: c.mistakes.length > 1 ? c.mistakes : undefined,
        codeExample: c.codeExample,
        textDiagram: c.textDiagram,
      })),
      quickCheck: unit.quickCheck,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${unit.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadUnitMarkdown = () => {
    if (!unit) return;
    const lines: string[] = [
      `# ${unit.grade}. Sınıf · ${unit.subject} — Ünite ${unit.unitNumber}: ${unit.title}`,
      "",
      `> BozkırEdu Ders Notu · Tahmini süre: ${unit.estimatedMinutes} dk`,
      "",
    ];

    for (const card of unit.summaryCards) {
      lines.push(`## ${card.index + 1}. ${card.heading}`, "");
      lines.push(card.coreIdea, "");
      if (card.bulletPoints.length > 0) {
        for (const bp of card.bulletPoints) lines.push(`- ${bp}`);
        lines.push("");
      }
      if (card.codeExample) {
        lines.push("```", card.codeExample, "```", "");
      }
      if (card.textDiagram) {
        lines.push("```text", card.textDiagram, "```", "");
      }
      lines.push(`**Sınavda Nasıl Çıkar?** ${card.examTip}`, "");
      if (card.mistakes.length > 0) {
        lines.push(`**Sık Yapılan Hata:** ${card.mistakes.join(" | ")}`, "");
      }
      const userNote = progress?.cardNotes?.[card.index];
      if (userNote && userNote.trim()) {
        lines.push(`> **Senin Notun:** ${userNote.trim()}`, "");
      }
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${unit.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
      {/* Breadcrumb bar */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            customUnit || !unitRef
              ? onNavigate({ kind: "library" })
              : onNavigate({
                  kind: "subject",
                  grade: unitRef.grade,
                  fieldSlug: unitRef.fieldSlug,
                  subjectSlug: unitRef.subjectSlug,
                })
          }
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{customUnit ? "PDF Kütüphanem" : metaSubjectName}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span style={{ color: "var(--ink-secondary)" }}>
            {metaGrade}. Sınıf
          </span>
          <span
            className="inline-flex items-center gap-1"
            style={{ color: "var(--ink-secondary)" }}
          >
            <Clock className="h-3.5 w-3.5" />
            {metaEstimatedMinutes} dk
          </span>
          <span className="tabular-nums font-bold">%{completionPercent}</span>
          {unit && onTogglePlaylist && !customUnit && (
            <button
              type="button"
              onClick={() => onTogglePlaylist(unit.id)}
              className={`pressable inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold ${
                inPlaylist ? "btn-ink" : "btn-subtle"
              }`}
              title="Bu üniteyi Çalışma Listene ekle veya çıkar"
            >
              <ListPlus className="h-3.5 w-3.5" />
              <span>{inPlaylist ? "Listede ✓" : "Listeme Ekle"}</span>
            </button>
          )}
          {unit && (
            <>
              <button
                type="button"
                onClick={handleDownloadUnitJson}
                className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                title="Bu ünitenin tüm konu anlatımı ve test sorularını JSON olarak indir"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadUnitMarkdown}
                className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                title="Bu üniteyi ve kişisel notlarını Markdown (.md) olarak indir"
              >
                <Download className="h-3.5 w-3.5" />
                <span>.MD</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handlePrintUnit}
            disabled={!unit}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
            title="Cevap anahtarlı A4 Yazılı Çalışma Kâğıdı veya Konu Özeti yazdır / PDF kaydet"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Çalışma Kâğıdı / PDF</span>
          </button>
        </div>
      </div>

      {/* Unit header */}
      <header className="mb-6 space-y-4">
        <div>
          <div
            className="text-xs font-bold"
            style={{ color: "var(--ink-muted)" }}
          >
            {metaGrade}. Sınıf · {metaSubjectName} · Ünite {metaUnitNumber}
            {customUnit ? " · Özel Ders Notu" : ""}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            {metaTitle}
          </h1>
        </div>

        <div className="no-print">
          <ProgressBar
            percent={completionPercent}
            label={`Ünite ilerleme yüzde ${completionPercent}`}
          />
        </div>

        {/* 5-tab bar with gliding monochrome ink indicator */}
        <div
          role="tablist"
          aria-label="Ünite öğrenme modülleri"
          className="no-print grid grid-cols-2 gap-1 p-1 sm:grid-cols-5"
          style={{
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="pressable relative flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold sm:text-sm"
                style={{
                  color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
                }}
              >
                {active && (
                  <motion.span
                    layoutId="unit-tab-pill"
                    className="absolute inset-0 z-0"
                    style={{ backgroundColor: "var(--inv-bg)" }}
                    transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Tab Content */}
      {loading && (
        <div className="space-y-4 py-8">
          <div
            className="h-32 w-full border"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          />
          <div
            className="h-48 w-full border"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          />
        </div>
      )}

      {error && (
        <div
          className="border-2 border-dashed p-6 text-sm"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <p className="font-bold">Ünite verisi yüklenemedi</p>
          <p className="mt-1" style={{ color: "var(--ink-secondary)" }}>
            {error}
          </p>
        </div>
      )}

      {!loading && !error && unit && (
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={activeTab}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {activeTab === "ozet" && (
              <SummaryTab
                unitId={unit.id}
                cards={unit.summaryCards}
                initialCardIndex={initialCardIndex}
                progress={progress}
                readingScale={readingScale}
                onChangeReadingScale={onChangeReadingScale}
                onToggleUnderstood={(cardIdx) =>
                  onToggleUnderstood(unit.id, cardIdx, unit.summaryCards.length)
                }
                onToggleBookmark={(cardIdx) =>
                  onToggleBookmark(unit.id, cardIdx, unit.summaryCards.length)
                }
                onSaveNote={(cardIdx, note) =>
                  onSaveNote(unit.id, cardIdx, note, unit.summaryCards.length)
                }
              />
            )}

            {activeTab === "kartlar" && (
              <FlashcardTab
                unitId={unit.id}
                cards={unit.summaryCards}
                questions={unit.quickCheck}
                progress={progress}
                onSetMastered={(cardIdx, mastered) =>
                  onSetFlashcardMastered(
                    unit.id,
                    cardIdx,
                    mastered,
                    unit.summaryCards.length
                  )
                }
              />
            )}

            {activeTab === "eslestirme" && (
              <MatchingTab
                cards={unit.summaryCards}
                progress={progress}
                onComplete={(accuracy) =>
                  onCompleteMatching(unit.id, accuracy, unit.summaryCards.length)
                }
              />
            )}

            {activeTab === "etkinlik" && (
              <ActivitiesTab
                unit={unit}
                progress={progress}
                onCompleteTrueFalse={(scorePct) =>
                  onCompleteActivity(
                    unit.id,
                    "trueFalse",
                    scorePct,
                    unit.summaryCards.length
                  )
                }
                onCompleteFillBlank={(scorePct) =>
                  onCompleteActivity(
                    unit.id,
                    "fillBlank",
                    scorePct,
                    unit.summaryCards.length
                  )
                }
              />
            )}

            {activeTab === "test" && (
              <QuizTab
                questions={unit.quickCheck}
                progress={progress}
                onFinishQuiz={(score, wrongIndices) =>
                  onFinishQuiz(
                    unit.id,
                    score,
                    wrongIndices,
                    unit.summaryCards.length
                  )
                }
              />
            )}
          </motion.section>
        </AnimatePresence>
      )}

      {unit && (
        <WorksheetPrintModal
          open={printModalOpen}
          unit={unit}
          profile={profile}
          onClose={() => setPrintModalOpen(false)}
        />
      )}

      {/* Prev / Next unit footer navigation */}
      <footer
        className="no-print mt-12 flex flex-wrap items-center justify-between gap-3 border-t pt-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {unitRef?.prevUnitId ? (
          <button
            type="button"
            onClick={() =>
              onNavigate({ kind: "unit", unitId: unitRef.prevUnitId! })
            }
            className="pressable btn-subtle inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Önceki ünite</span>
          </button>
        ) : (
          <span />
        )}

        {unitRef?.nextUnitId ? (
          <button
            type="button"
            onClick={() =>
              onNavigate({ kind: "unit", unitId: unitRef.nextUnitId! })
            }
            className="pressable btn-ink inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <span>Sonraki ünite</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              customUnit || !unitRef
                ? onNavigate({ kind: "library" })
                : onNavigate({
                    kind: "subject",
                    grade: unitRef.grade,
                    fieldSlug: unitRef.fieldSlug,
                    subjectSlug: unitRef.subjectSlug,
                  })
            }
            className="pressable btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
          >
            <span>
              {customUnit ? "PDF Kütüphanem'e dön" : "Ders sayfasına dön"}
            </span>
          </button>
        )}
      </footer>
    </main>
  );
}
