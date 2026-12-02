import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  Download,
  Layers,
  ListChecks,
  StickyNote,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { loadUnitData } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type {
  CurriculumIndex,
  FlatUnitRef,
  NormalizedUnit,
  ProgressStore,
} from "../types/curriculum";

interface ReviewBoxViewProps {
  index: CurriculumIndex;
  progress: ProgressStore;
  onNavigate: (route: AppRoute) => void;
  onClearWrongQuestion: (unitId: string, questionIndex: number) => void;
  onToggleBookmark: (
    unitId: string,
    cardIndex: number,
    totalCards: number
  ) => void;
}

type ReviewTab = "yanlislar" | "notlar" | "kartlar";
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function ReviewBoxView({
  index,
  progress,
  onNavigate,
  onClearWrongQuestion,
  onToggleBookmark,
}: ReviewBoxViewProps) {
  const [tab, setTab] = useState<ReviewTab>("yanlislar");
  const [loadedUnits, setLoadedUnits] = useState<Record<string, NormalizedUnit>>(
    {}
  );
  const [practiceChoice, setPracticeChoice] = useState<Record<string, number>>(
    {}
  );

  // Collect unit refs that have wrong questions or bookmarks/notes
  const wrongEntries = useMemo(() => {
    const items: { unitRef: FlatUnitRef; questionIndex: number }[] = [];
    for (const unitRef of index.units) {
      const p = progress.units[unitRef.id];
      if (p?.quizWrongIndices && p.quizWrongIndices.length > 0) {
        for (const qIdx of p.quizWrongIndices) {
          items.push({ unitRef, questionIndex: qIdx });
        }
      }
    }
    return items;
  }, [index.units, progress.units]);

  const savedCardEntries = useMemo(() => {
    const items: {
      unitRef: FlatUnitRef;
      cardIndex: number;
      bookmarked: boolean;
      note: string;
    }[] = [];

    for (const unitRef of index.units) {
      const p = progress.units[unitRef.id];
      if (!p) continue;
      const bSet = new Set(p.bookmarkedCards ?? []);
      const nMap = p.cardNotes ?? {};
      const indices = new Set<number>([
        ...bSet,
        ...Object.entries(nMap)
          .filter(([, text]) => text.trim().length > 0)
          .map(([k]) => Number(k)),
      ]);
      for (const cardIdx of Array.from(indices).sort((a, b) => a - b)) {
        items.push({
          unitRef,
          cardIndex: cardIdx,
          bookmarked: bSet.has(cardIdx),
          note: nMap[cardIdx] ?? "",
        });
      }
    }
    return items;
  }, [index.units, progress.units]);

  const reviewFlashcardUnits = useMemo(() => {
    const list: { unitRef: FlatUnitRef; mastered: number; total: number }[] = [];
    for (const unitRef of index.units) {
      const p = progress.units[unitRef.id];
      if (!p || !p.totalCardsSeen) continue;
      if (p.masteredFlashcards.length < 20) {
        list.push({
          unitRef,
          mastered: p.masteredFlashcards.length,
          total: 20,
        });
      }
    }
    return list;
  }, [index.units, progress.units]);

  // Lazy-load unit JSONs needed for displaying wrong questions and bookmarked headings
  useEffect(() => {
    const needed = new Map<string, FlatUnitRef>();
    for (const item of wrongEntries) needed.set(item.unitRef.id, item.unitRef);
    for (const item of savedCardEntries) needed.set(item.unitRef.id, item.unitRef);

    const toFetch = Array.from(needed.values()).filter((u) => !loadedUnits[u.id]);
    if (toFetch.length === 0) return;

    let cancelled = false;
    Promise.all(
      toFetch.map(async (u) => {
        try {
          const data = await loadUnitData(u.path);
          return [u.id, data] as const;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (cancelled) return;
      setLoadedUnits((prev) => {
        const next = { ...prev };
        for (const r of results) {
          if (r) next[r[0]] = r[1];
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [wrongEntries, savedCardEntries, loadedUnits]);

  const tabs: { id: ReviewTab; label: string; count: number; icon: React.ReactNode }[] = [
    {
      id: "yanlislar",
      label: "Yanlış Sorularım",
      count: wrongEntries.length,
      icon: <ListChecks className="h-4 w-4" />,
    },
    {
      id: "notlar",
      label: "İşaretli & Notlarım",
      count: savedCardEntries.length,
      icon: <Bookmark className="h-4 w-4" />,
    },
    {
      id: "kartlar",
      label: "Tekrar Edilecek Üniteler",
      count: reviewFlashcardUnits.length,
      icon: <Layers className="h-4 w-4" />,
    },
  ];

  const handleExportNotesJson = () => {
    const payload = {
      app: "BozkırEdu",
      type: "personal-notes-and-review",
      exportedAt: new Date().toISOString(),
      student: progress.profile
        ? `${progress.profile.firstName} ${progress.profile.lastName}`.trim()
        : undefined,
      savedNotesAndBookmarks: savedCardEntries.map((item) => {
        const unit = loadedUnits[item.unitRef.id];
        const card = unit?.summaryCards[item.cardIndex];
        return {
          grade: item.unitRef.grade,
          subject: item.unitRef.subjectName,
          unitId: item.unitRef.id,
          unitNumber: item.unitRef.unitNumber,
          unitTitle: item.unitRef.title,
          cardIndex: item.cardIndex,
          topicHeading: card?.heading ?? `Konu ${item.cardIndex + 1}`,
          bookmarked: item.bookmarked,
          note: item.note,
        };
      }),
      wrongQuestions: wrongEntries.map((item) => {
        const unit = loadedUnits[item.unitRef.id];
        const q = unit?.quickCheck[item.questionIndex];
        return {
          grade: item.unitRef.grade,
          subject: item.unitRef.subjectName,
          unitId: item.unitRef.id,
          unitNumber: item.unitRef.unitNumber,
          questionIndex: item.questionIndex,
          question: q?.question,
          correctAnswer: q ? q.options[q.correctIndex] : undefined,
          explanation: q?.explanation,
        };
      }),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bozkiredu-notlarim-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportNotesMarkdown = () => {
    const lines: string[] = [
      `# BozkırEdu — Kişisel Notlarım ve Tekrar Kutum`,
      "",
      `> Dışa aktarım tarihi: ${new Date().toLocaleDateString("tr-TR")}`,
      "",
    ];

    if (savedCardEntries.length > 0) {
      lines.push("## İşaretli Konular ve Kişisel Notlar", "");
      for (const item of savedCardEntries) {
        const unit = loadedUnits[item.unitRef.id];
        const card = unit?.summaryCards[item.cardIndex];
        lines.push(
          `### ${item.unitRef.grade}. Sınıf · ${item.unitRef.subjectName} — Ünite ${item.unitRef.unitNumber}: ${card?.heading ?? `Konu ${item.cardIndex + 1}`}`
        );
        if (item.note.trim()) {
          lines.push("", `> **Notum:** ${item.note.trim()}`);
        }
        if (card?.examTip) {
          lines.push("", `**Sınav İpucu:** ${card.examTip}`);
        }
        lines.push("");
      }
    }

    if (wrongEntries.length > 0) {
      lines.push("## Tekrar Edilecek Yanlış Sorular", "");
      for (const item of wrongEntries) {
        const unit = loadedUnits[item.unitRef.id];
        const q = unit?.quickCheck[item.questionIndex];
        if (!q) continue;
        lines.push(
          `- **${item.unitRef.subjectName} (Ünite ${item.unitRef.unitNumber}):** ${q.question}`
        );
        lines.push(`  - Doğru Cevap: **${q.options[q.correctIndex]}** — ${q.explanation}`);
      }
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bozkiredu-notlarim-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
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
            onClick={handleExportNotesJson}
            disabled={savedCardEntries.length === 0 && wrongEntries.length === 0}
            className="pressable btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
            title="Kişisel notlarını, işaretlediğin konuları ve yanlış sorularını JSON olarak indir"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON İndir</span>
          </button>
          <button
            type="button"
            onClick={handleExportNotesMarkdown}
            disabled={savedCardEntries.length === 0 && wrongEntries.length === 0}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
            title="Kişisel notlarını Markdown (.md) olarak indir"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Markdown (.md)</span>
          </button>
        </div>
      </div>

      <header className="mb-6 border-b pb-6" style={{ borderColor: "var(--border-hairline)" }}>
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Tekrar </span>
          <span className="brand-emphasis">Kutum</span>
        </h1>
        <p className="mt-2 text-sm sm:text-base" style={{ color: "var(--ink-secondary)" }}>
          Testlerde yanlış yaptığın sorular, işaretlediğin konular ve kendi aldığın kısa notlar sınav öncesi hızlı tekrar için burada toplanır.
        </p>

        <div
          role="tablist"
          aria-label="Tekrar Kutum kategorileri"
          className="mt-5 grid grid-cols-1 gap-1 p-1 sm:grid-cols-3"
          style={{
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className="pressable relative flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold sm:text-sm"
                style={{
                  color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
                }}
              >
                {active && (
                  <motion.span
                    layoutId="review-tab-pill"
                    className="absolute inset-0 z-0"
                    style={{ backgroundColor: "var(--inv-bg)" }}
                    transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {t.icon}
                  <span>{t.label}</span>
                  <span className="tabular-nums opacity-75">({t.count})</span>
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {tab === "yanlislar" && (
        <section className="space-y-4">
          {wrongEntries.length === 0 ? (
            <EmptyState
              title="Bekleyen yanlış sorun yok"
              description="Ünite testlerinde yanlış yaptığın sorular otomatik olarak burada birikir ve tek tıkla tekrar çözüp temizleyebilirsin."
              onAction={() => onNavigate({ kind: "home" })}
              actionLabel="Derslere git"
            />
          ) : (
            wrongEntries.map(({ unitRef, questionIndex }) => {
              const key = `${unitRef.id}:${questionIndex}`;
              const unit = loadedUnits[unitRef.id];
              const q = unit?.quickCheck[questionIndex];
              const picked = practiceChoice[key];
              const answered = typeof picked === "number";
              const isCorrect = q ? picked === q.correctIndex : false;

              if (!q) {
                return (
                  <div
                    key={key}
                    className="h-28 border"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  />
                );
              }

              return (
                <article
                  key={key}
                  className="border p-5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold" style={{ color: "var(--ink-muted)" }}>
                      {unitRef.grade}. Sınıf · {unitRef.subjectName} · Ünite{" "}
                      {unitRef.unitNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          kind: "unit",
                          unitId: unitRef.id,
                          tab: "test",
                        })
                      }
                      className="pressable inline-flex items-center gap-1 font-bold underline underline-offset-2"
                    >
                      <span>Ünite testine git</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="text-base font-bold leading-snug">
                    {q.question}
                  </h3>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const chosen = picked === optIdx;
                      const right = optIdx === q.correctIndex;
                      let bg = "var(--surface-page)";
                      let fg = "var(--ink-primary)";
                      let border = "1px solid var(--border-hairline)";

                      if (answered) {
                        if (chosen && right) {
                          bg = "var(--inv-bg)";
                          fg = "var(--inv-ink)";
                          border = "2px solid var(--inv-bg)";
                        } else if (chosen && !right) {
                          border = "2px dashed var(--border-strong)";
                        } else if (right) {
                          bg = "var(--surface-subtle)";
                          border = "2px solid var(--border-strong)";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={answered}
                          onClick={() =>
                            setPracticeChoice((prev) => ({
                              ...prev,
                              [key]: optIdx,
                            }))
                          }
                          className="pressable flex items-start gap-2.5 p-3 text-left text-xs sm:text-sm"
                          style={{ backgroundColor: bg, color: fg, border }}
                        >
                          <span className="font-extrabold">
                            {OPTION_LETTERS[optIdx]})
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <p className="flex-1 leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                        <strong>{isCorrect ? "Doğru!" : "Açıklama:"}</strong>{" "}
                        {q.explanation}
                      </p>
                      {isCorrect ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClearWrongQuestion(unitRef.id, questionIndex);
                            setPracticeChoice((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            });
                          }}
                          className="pressable btn-ink inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 font-bold"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Listeden kaldır</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPracticeChoice((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            })
                          }
                          className="pressable btn-subtle inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 font-bold"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Tekrar dene</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {tab === "notlar" && (
        <section className="space-y-3">
          {savedCardEntries.length === 0 ? (
            <EmptyState
              title="Henüz işaretli konu veya notun yok"
              description="Konu özetlerini okurken herhangi bir konu kartında ‘İşaretle’ veya ‘Not’ butonuna bastığında burada listelenir."
              onAction={() => onNavigate({ kind: "home" })}
              actionLabel="Konulara göz at"
            />
          ) : (
            savedCardEntries.map(({ unitRef, cardIndex, bookmarked, note }) => {
              const unit = loadedUnits[unitRef.id];
              const card = unit?.summaryCards[cardIndex];
              return (
                <article
                  key={`${unitRef.id}-${cardIndex}`}
                  className="border p-4 sm:p-5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold" style={{ color: "var(--ink-muted)" }}>
                        {unitRef.grade}. Sınıf · {unitRef.subjectName} · Ünite{" "}
                        {unitRef.unitNumber}
                      </div>
                      <h3 className="text-base font-bold">
                        {card
                          ? `${String(cardIndex + 1).padStart(2, "0")}. ${card.heading}`
                          : `Konu ${cardIndex + 1}`}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {bookmarked && unit && (
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark(
                              unitRef.id,
                              cardIndex,
                              unit.summaryCards.length
                            )
                          }
                          className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold"
                        >
                          <Bookmark className="h-3.5 w-3.5 fill-current" />
                          <span>İşareti kaldır</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            kind: "unit",
                            unitId: unitRef.id,
                            tab: "ozet",
                            cardIndex,
                          })
                        }
                        className="pressable btn-ink inline-flex items-center gap-1 px-3 py-1 text-xs font-bold"
                      >
                        <span>Konuyu aç</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {note && (
                    <div
                      className="mt-3 border-l-4 p-3 text-sm"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                        <StickyNote className="h-3.5 w-3.5" />
                        <span>Senin Notun</span>
                      </div>
                      <p>{note}</p>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {tab === "kartlar" && (
        <section className="space-y-3">
          {reviewFlashcardUnits.length === 0 ? (
            <EmptyState
              title="Tekrar bekleyen bilgi kartı yok"
              description="Başladığın ünitelerde henüz ‘Biliyorum’ demediğin bilgi kartları burada sıralanır."
              onAction={() => onNavigate({ kind: "home" })}
              actionLabel="Ünite seç"
            />
          ) : (
            reviewFlashcardUnits.map(({ unitRef, mastered, total }) => (
              <button
                key={unitRef.id}
                type="button"
                onClick={() =>
                  onNavigate({
                    kind: "unit",
                    unitId: unitRef.id,
                    tab: "kartlar",
                  })
                }
                className="surface-card surface-card-interactive flex w-full items-center justify-between gap-4 p-4 text-left"
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: "var(--ink-muted)" }}>
                    {unitRef.grade}. Sınıf · {unitRef.subjectName} · Ünite{" "}
                    {unitRef.unitNumber}
                  </div>
                  <div className="mt-0.5 font-bold">{unitRef.title}</div>
                  <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
                    {total - mastered} kart tekrar bekliyor ({mastered}/{total} biliyorum)
                  </div>
                </div>
                <span className="btn-outline inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-bold">
                  <span>Kartlara geç</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))
          )}
        </section>
      )}
    </main>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div
      className="border border-dashed p-10 text-center"
      style={{
        borderColor: "var(--border-strong)",
        backgroundColor: "var(--surface-page)",
      }}
    >
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p
        className="mx-auto mt-2 max-w-md text-sm"
        style={{ color: "var(--ink-secondary)" }}
      >
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="pressable btn-ink mt-5 px-4 py-2 text-sm font-bold"
      >
        {actionLabel}
      </button>
    </div>
  );
}
