import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Layers,
  ListChecks,
  ListMusic,
  Play,
  Plus,
  RotateCw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import {
  generateFlashcards20,
  generateTrueFalseItems,
  type StudyFlashcard,
  type TrueFalseItem,
} from "../lib/activities";
import { loadUnitData, normalizeTurkish } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type {
  CurriculumIndex,
  QuickCheckQuestion,
  StudyPlaylist,
} from "../types/curriculum";
import { ProgressBar } from "./ProgressBar";

interface PlaylistViewProps {
  index: CurriculumIndex;
  playlists: StudyPlaylist[];
  selectedGrade: number;
  onSavePlaylist: (name: string, unitIds: string[], existingId?: string) => string;
  onDeletePlaylist: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onAnnounce: (msg: string) => void;
}

type SessionMode = "builder" | "flashcards" | "tf" | "quiz";

interface PooledFlashcard extends StudyFlashcard {
  unitLabel: string;
}

interface PooledTf extends TrueFalseItem {
  unitLabel: string;
}

interface PooledQuiz extends QuickCheckQuestion {
  unitLabel: string;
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

export function PlaylistView({
  index,
  playlists,
  selectedGrade,
  onSavePlaylist,
  onDeletePlaylist,
  onNavigate,
  onAnnounce,
}: PlaylistViewProps) {
  // Active playlist editing state
  const [activeId, setActiveId] = useState<string | undefined>(
    () => playlists[0]?.id
  );
  const [name, setName] = useState(
    () => playlists[0]?.name ?? "Yazılı Çalışma Listem"
  );
  const [unitIds, setUnitIds] = useState<string[]>(
    () => playlists[0]?.unitIds ?? []
  );

  // Unit browser filters
  const [browseGrade, setBrowseGrade] = useState<number>(selectedGrade || 9);
  const [browseSubject, setBrowseSubject] = useState<string>("ALL");
  const [browseQuery, setBrowseQuery] = useState("");

  // Per-unit counts configurator
  const [cardsPerUnit, setCardsPerUnit] = useState<number>(5);
  const [tfPerUnit, setTfPerUnit] = useState<number>(4);
  const [quizPerUnit, setQuizPerUnit] = useState<number>(3);

  // Active study session state
  const [mode, setMode] = useState<SessionMode>("builder");
  const [loadingSession, setLoadingSession] = useState(false);

  // Flashcards session state
  const [fcDeck, setFcDeck] = useState<PooledFlashcard[]>([]);
  const [fcPos, setFcPos] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);

  // True/False session state
  const [tfPool, setTfPool] = useState<PooledTf[]>([]);
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});

  // Mini Quiz session state
  const [quizPool, setQuizPool] = useState<PooledQuiz[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const gradeSubjects = useMemo(
    () => index.subjects.filter((s) => s.grade === browseGrade),
    [index.subjects, browseGrade]
  );

  const browsedUnits = useMemo(() => {
    const q = normalizeTurkish(browseQuery);
    return index.units.filter((u) => {
      if (u.grade !== browseGrade) return false;
      if (browseSubject !== "ALL" && u.subjectSlug !== browseSubject) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeTurkish(u.title).includes(q) ||
        normalizeTurkish(u.subjectName).includes(q)
      );
    });
  }, [index.units, browseGrade, browseSubject, browseQuery]);

  const selectedUnitRefs = useMemo(
    () =>
      unitIds
        .map((id) => index.unitsById.get(id))
        .filter((u): u is NonNullable<typeof u> => Boolean(u)),
    [unitIds, index.unitsById]
  );

  const toggleUnit = (id: string) => {
    setUnitIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveCurrent = () => {
    const savedId = onSavePlaylist(name, unitIds, activeId);
    setActiveId(savedId);
    onAnnounce(`"${name}" çalışma listesi kaydedildi (${unitIds.length} ünite).`);
  };

  const handleCreateNew = () => {
    setActiveId(undefined);
    setName(`Çalışma Listesi ${playlists.length + 1}`);
    setUnitIds([]);
  };

  const handleSelectPlaylist = (pl: StudyPlaylist) => {
    setActiveId(pl.id);
    setName(pl.name);
    setUnitIds(pl.unitIds);
    setMode("builder");
  };

  const startSession = async (targetMode: "flashcards" | "tf" | "quiz") => {
    if (selectedUnitRefs.length === 0) return;
    setLoadingSession(true);

    const loaded = await Promise.all(
      selectedUnitRefs.map((ref) =>
        loadUnitData(ref.path)
          .then((unit) => ({ ref, unit }))
          .catch(() => null)
      )
    );

    if (targetMode === "flashcards") {
      const merged: PooledFlashcard[] = [];
      for (const item of loaded) {
        if (!item) continue;
        const unitCards = shuffle(
          generateFlashcards20(
            item.unit.summaryCards,
            item.unit.quickCheck,
            item.unit.id
          )
        ).slice(0, cardsPerUnit);
        for (const c of unitCards) {
          merged.push({
            ...c,
            unitLabel: `${item.ref.grade}. Sınıf · ${item.ref.subjectName} · Ünite ${item.ref.unitNumber}`,
          });
        }
      }
      setFcDeck(shuffle(merged));
      setFcPos(0);
      setFcFlipped(false);
    } else if (targetMode === "tf") {
      const merged: PooledTf[] = [];
      for (const item of loaded) {
        if (!item) continue;
        const tfs = shuffle(generateTrueFalseItems(item.unit)).slice(
          0,
          tfPerUnit
        );
        for (const tf of tfs) {
          merged.push({
            ...tf,
            unitLabel: `${item.ref.subjectName} · Ünite ${item.ref.unitNumber}`,
          });
        }
      }
      setTfPool(shuffle(merged));
      setTfAnswers({});
    } else if (targetMode === "quiz") {
      const merged: PooledQuiz[] = [];
      for (const item of loaded) {
        if (!item) continue;
        const qs = shuffle(item.unit.quickCheck).slice(0, quizPerUnit);
        for (const q of qs) {
          merged.push({
            ...q,
            unitLabel: `${item.ref.grade}. Sınıf · ${item.ref.subjectName} · Ünite ${item.ref.unitNumber}`,
          });
        }
      }
      setQuizPool(shuffle(merged));
      setQuizAnswers({});
      setQuizSubmitted(false);
    }

    setLoadingSession(false);
    setMode(targetMode);
  };

  // Keyboard shortcuts for playlist flashcards
  useEffect(() => {
    if (mode !== "flashcards" || fcDeck.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setFcFlipped((v) => !v);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setFcFlipped(false);
        setFcPos((p) => (p + 1) % fcDeck.length);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setFcFlipped(false);
        setFcPos((p) => (p - 1 + fcDeck.length) % fcDeck.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, fcDeck.length]);

  const activeFc = fcDeck[fcPos];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            mode === "builder"
              ? onNavigate({ kind: "home" })
              : setMode("builder")
          }
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{mode === "builder" ? "Kampüse dön" : "Listeye dön"}</span>
        </button>

        {mode === "builder" && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNew}
              className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Yeni Liste</span>
            </button>
            <button
              type="button"
              onClick={handleSaveCurrent}
              disabled={unitIds.length === 0}
              className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Listeyi Kaydet</span>
            </button>
          </div>
        )}
      </div>

      {/* MODE: BUILDER */}
      {mode === "builder" && (
        <div className="space-y-6">
          <header
            className="border-b pb-6"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              <ListMusic className="h-4 w-4" />
              <span>Özel Konu Oynatma Listesi · Karma Kart, D/Y & Mini Quiz</span>
            </div>
            <h1 className="mt-1 text-3xl tracking-tight sm:text-4xl">
              <span className="brand-light">Çalışma </span>
              <span className="brand-emphasis">Listelerim</span>
            </h1>
            <p
              className="prose-measure mt-2 text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              İstediğin sınıf ve derslerden özel konuları seçip oynatma listene ekle; her üniteden kaç bilgi kartı, D/Y veya mini quiz sorusu geleceğini ayarlayıp tek oturumda çalış.
            </p>

            {/* Saved playlists switcher */}
            {playlists.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {playlists.map((pl) => {
                  const active = pl.id === activeId;
                  return (
                    <div key={pl.id} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => handleSelectPlaylist(pl)}
                        className={`pressable px-3 py-1.5 text-xs font-bold ${
                          active ? "btn-ink" : "btn-subtle"
                        }`}
                      >
                        {pl.name} ({pl.unitIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePlaylist(pl.id);
                          if (activeId === pl.id) {
                            setActiveId(undefined);
                            setUnitIds([]);
                          }
                        }}
                        className="pressable btn-subtle ml-0.5 p-1.5"
                        aria-label={`${pl.name} listesini sil`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </header>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT: Unit Picker */}
            <section
              className="space-y-4 border p-5 lg:col-span-7"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
              }}
            >
              <h2 className="text-sm font-extrabold">
                1. Konu / Ünite Seç ve Listene Ekle
              </h2>

              <div className="grid grid-cols-4 gap-1.5">
                {[9, 10, 11, 12].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setBrowseGrade(g);
                      setBrowseSubject("ALL");
                    }}
                    className={`pressable py-1.5 text-xs font-bold ${
                      browseGrade === g ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {g}. Sınıf
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={browseSubject}
                  onChange={(e) => setBrowseSubject(e.target.value)}
                  className="border px-3 py-2 text-xs font-semibold outline-none sm:text-sm"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <option value="ALL">
                    Tüm {browseGrade}. Sınıf Dersleri ({gradeSubjects.length})
                  </option>
                  {gradeSubjects.map((s) => (
                    <option key={s.key} value={s.subjectSlug}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
                    style={{ color: "var(--ink-muted)" }}
                  />
                  <input
                    type="search"
                    value={browseQuery}
                    onChange={(e) => setBrowseQuery(e.target.value)}
                    placeholder="Ünite ara..."
                    className="w-full border py-2 pl-8 pr-3 text-xs outline-none sm:text-sm"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>
              </div>

              <ul className="thin-scroll max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
                {browsedUnits.map((u) => {
                  const picked = unitIds.includes(u.id);
                  return (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => toggleUnit(u.id)}
                        className="pressable flex w-full items-center justify-between gap-3 border px-3 py-2.5 text-left text-xs"
                        style={{
                          borderColor: picked
                            ? "var(--border-strong)"
                            : "var(--border-hairline)",
                          backgroundColor: picked
                            ? "var(--inv-bg)"
                            : "var(--surface-page)",
                          color: picked
                            ? "var(--inv-ink)"
                            : "var(--ink-primary)",
                        }}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold">
                            Ünite {u.unitNumber}: {u.title}
                          </div>
                          <div
                            className="truncate text-[11px]"
                            style={{
                              color: picked
                                ? "var(--inv-muted)"
                                : "var(--ink-muted)",
                            }}
                          >
                            {u.subjectName} · {u.estimatedMinutes} dk
                          </div>
                        </div>
                        <span className="shrink-0 font-bold">
                          {picked ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* RIGHT: Active Playlist + Custom Generator Controls */}
            <section className="space-y-4 lg:col-span-5">
              <div
                className="space-y-4 border-2 p-5"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--surface-page)",
                }}
              >
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    2. Oynatma Listesi Adı
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn. Pazartesi Yazılı Listem"
                    className="w-full border px-3 py-2 text-sm font-bold outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold">
                    <span>Seçili Konular ({selectedUnitRefs.length})</span>
                    {selectedUnitRefs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setUnitIds([])}
                        className="underline underline-offset-2"
                      >
                        Temizle
                      </button>
                    )}
                  </div>

                  {selectedUnitRefs.length === 0 ? (
                    <p
                      className="border border-dashed p-4 text-center text-xs"
                      style={{
                        borderColor: "var(--border-hairline)",
                        color: "var(--ink-muted)",
                      }}
                    >
                      Soldan en az 1 ünite seçerek listeni oluştur.
                    </p>
                  ) : (
                    <ol className="thin-scroll max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {selectedUnitRefs.map((u, idx) => (
                        <li
                          key={u.id}
                          className="flex items-center justify-between gap-2 border px-2.5 py-1.5 text-xs"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--surface-subtle)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ kind: "unit", unitId: u.id })
                            }
                            className="min-w-0 flex-1 text-left hover:underline"
                          >
                            <span className="font-extrabold tabular-nums">
                              {idx + 1}.{" "}
                            </span>
                            <span className="font-semibold">{u.title}</span>{" "}
                            <span style={{ color: "var(--ink-muted)" }}>
                              ({u.grade}. Sn · {u.subjectName})
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleUnit(u.id)}
                            className="pressable p-1"
                            aria-label="Listeden çıkar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {/* Per-Unit Question/Card Counts */}
                <div
                  className="space-y-3 border-t pt-4"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <h3 className="text-xs font-extrabold uppercase tracking-wider">
                    3. Her Üniteden Kaç Adet Çekilsin?
                  </h3>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        Bilgi Kartı / ünite (Toplam:{" "}
                        {selectedUnitRefs.length * cardsPerUnit})
                      </span>
                      <select
                        value={cardsPerUnit}
                        onChange={(e) => setCardsPerUnit(Number(e.target.value))}
                        className="border px-2 py-1 font-bold outline-none"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--ink-primary)",
                        }}
                      >
                        {[2, 4, 5, 8, 10, 20].map((n) => (
                          <option key={n} value={n}>
                            {n} kart
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        D/Y Sorusu / ünite (Toplam: ~
                        {selectedUnitRefs.length * tfPerUnit})
                      </span>
                      <select
                        value={tfPerUnit}
                        onChange={(e) => setTfPerUnit(Number(e.target.value))}
                        className="border px-2 py-1 font-bold outline-none"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--ink-primary)",
                        }}
                      >
                        {[2, 4, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} ifade
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        Mini Quiz / ünite (Toplam:{" "}
                        {selectedUnitRefs.length * quizPerUnit})
                      </span>
                      <select
                        value={quizPerUnit}
                        onChange={(e) => setQuizPerUnit(Number(e.target.value))}
                        className="border px-2 py-1 font-bold outline-none"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--ink-primary)",
                        }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} soru
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Launch Buttons */}
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={selectedUnitRefs.length === 0 || loadingSession}
                    onClick={() => startSession("flashcards")}
                    className="pressable btn-ink flex items-center justify-center gap-2 py-2.5 text-xs font-extrabold sm:text-sm disabled:opacity-40"
                  >
                    <Layers className="h-4 w-4" />
                    <span>
                      Karma Bilgi Kartlarını Başlat (
                      {selectedUnitRefs.length * cardsPerUnit} kart)
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedUnitRefs.length === 0 || loadingSession}
                    onClick={() => startSession("tf")}
                    className="pressable btn-outline flex items-center justify-center gap-2 py-2.5 text-xs font-extrabold sm:text-sm disabled:opacity-40"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    <span>Karma Doğru / Yanlış (Hata Avı) Başlat</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedUnitRefs.length === 0 || loadingSession}
                    onClick={() => startSession("quiz")}
                    className="pressable btn-outline flex items-center justify-center gap-2 py-2.5 text-xs font-extrabold sm:text-sm disabled:opacity-40"
                  >
                    <ListChecks className="h-4 w-4" />
                    <span>
                      Karma Mini Quiz Başlat (
                      {selectedUnitRefs.length * quizPerUnit} soru)
                    </span>
                  </button>

                  {selectedUnitRefs[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          kind: "unit",
                          unitId: selectedUnitRefs[0].id,
                        })
                      }
                      className="pressable btn-subtle flex items-center justify-center gap-1.5 py-2 text-xs font-bold"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>1. Üniteden Okumaya Başla</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* MODE: COMBINED FLASHCARDS */}
      {mode === "flashcards" && activeFc && (
        <section className="mx-auto max-w-3xl space-y-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              {name} — Karma Bilgi Kartları ({fcPos + 1} / {fcDeck.length})
            </span>
            <span style={{ color: "var(--ink-muted)" }}>{activeFc.category}</span>
          </div>
          <ProgressBar percent={Math.round(((fcPos + 1) / fcDeck.length) * 100)} />

          <button
            type="button"
            onClick={() => setFcFlipped((v) => !v)}
            className="flex min-h-[320px] w-full flex-col justify-between border-2 p-6 text-left sm:p-8"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: fcFlipped
                ? "var(--inv-bg)"
                : "var(--surface-page)",
              color: fcFlipped ? "var(--inv-ink)" : "var(--ink-primary)",
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span
                style={{
                  color: fcFlipped ? "var(--inv-muted)" : "var(--ink-muted)",
                }}
              >
                {activeFc.unitLabel}
              </span>
              <span className="border px-2 py-0.5">
                {fcFlipped ? "Arka Yüz" : activeFc.category}
              </span>
            </div>

            <div className="my-auto py-6 text-center">
              {!fcFlipped ? (
                <h2 className="mx-auto max-w-xl whitespace-pre-line text-xl font-extrabold leading-snug sm:text-2xl">
                  {activeFc.frontTitle}
                </h2>
              ) : (
                <div className="space-y-3 text-left">
                  <p className="text-sm leading-relaxed sm:text-base">
                    {activeFc.backBody}
                  </p>
                  {activeFc.backTip && (
                    <p
                      className="border-l-2 pl-3 text-xs sm:text-sm"
                      style={{
                        borderColor: "var(--inv-ink)",
                        color: "var(--inv-muted)",
                      }}
                    >
                      {activeFc.backTip}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div
              className="flex items-center justify-center gap-1.5 text-xs"
              style={{
                color: fcFlipped ? "var(--inv-muted)" : "var(--ink-muted)",
              }}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Çevirmek için tıkla veya Space’e bas</span>
            </div>
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setFcFlipped(false);
                setFcPos((p) => (p - 1 + fcDeck.length) % fcDeck.length);
              }}
              className="pressable btn-subtle inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Önceki</span>
            </button>
            <button
              type="button"
              onClick={() => setFcFlipped((v) => !v)}
              className="pressable btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold"
            >
              <RotateCw className="h-4 w-4" />
              <span>Çevir</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFcFlipped(false);
                setFcPos((p) => (p + 1) % fcDeck.length);
              }}
              className="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold"
            >
              <span>Sonraki</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* MODE: COMBINED TRUE / FALSE */}
      {mode === "tf" && (
        <section className="mx-auto max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold">
              {name} — Karma Doğru / Yanlış ({Object.keys(tfAnswers).length}/
              {tfPool.length})
            </h2>
            <span className="text-xs font-bold tabular-nums">
              Doğru:{" "}
              {tfPool.filter((i) => tfAnswers[i.id] === i.isTrue).length}
            </span>
          </div>
          <ProgressBar
            percent={Math.round(
              (Object.keys(tfAnswers).length / Math.max(1, tfPool.length)) * 100
            )}
          />

          <div className="space-y-3.5">
            {tfPool.map((item, idx) => {
              const choice = tfAnswers[item.id];
              const answered = choice !== undefined;
              const ok = answered && choice === item.isTrue;
              return (
                <article
                  key={`${item.id}-${idx}`}
                  className="border p-4 sm:p-5"
                  style={{
                    borderColor: answered
                      ? "var(--border-strong)"
                      : "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span style={{ color: "var(--ink-muted)" }}>
                      {idx + 1}. {item.unitLabel}
                    </span>
                    {answered && (
                      <span className="font-extrabold">
                        {ok
                          ? "Doğru ✓"
                          : `Yanlış ✕ (Doğrusu: ${item.isTrue ? "D" : "Y"})`}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold sm:text-base">
                    {item.statement}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        setTfAnswers((p) => ({ ...p, [item.id]: true }))
                      }
                      className={`pressable px-4 py-1.5 text-xs font-bold ${
                        answered && choice === true ? "btn-ink" : "btn-outline"
                      }`}
                    >
                      Doğru (D)
                    </button>
                    <button
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        setTfAnswers((p) => ({ ...p, [item.id]: false }))
                      }
                      className={`pressable px-4 py-1.5 text-xs font-bold ${
                        answered && choice === false ? "btn-ink" : "btn-outline"
                      }`}
                    >
                      Yanlış / Tuzak (Y)
                    </button>
                  </div>
                  {answered && (
                    <p
                      className="mt-3 border-l-4 p-2.5 text-xs"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      {item.explanation}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* MODE: COMBINED MINI QUIZ */}
      {mode === "quiz" && (
        <section className="mx-auto max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold">
              {name} — Karma Mini Quiz ({quizPool.length} Soru)
            </h2>
            {quizSubmitted && (
              <span
                className="px-3 py-1 text-sm font-extrabold tabular-nums"
                style={{
                  backgroundColor: "var(--inv-bg)",
                  color: "var(--inv-ink)",
                }}
              >
                Skor:{" "}
                {
                  quizPool.filter((q, i) => quizAnswers[i] === q.correctIndex)
                    .length
                }
                /{quizPool.length}
              </span>
            )}
          </div>

          <ol className="space-y-4">
            {quizPool.map((q, idx) => {
              const picked = quizAnswers[idx];
              const ok = picked === q.correctIndex;
              return (
                <li
                  key={idx}
                  className="border p-5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold tabular-nums">
                      Soru {idx + 1} / {quizPool.length}
                    </span>
                    <span style={{ color: "var(--ink-muted)" }}>
                      {q.unitLabel}
                    </span>
                  </div>
                  <h3 className="whitespace-pre-line text-sm font-extrabold sm:text-base">
                    {q.question}
                  </h3>
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const active = picked === oIdx;
                      const isCorrectOpt = quizSubmitted && oIdx === q.correctIndex;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`pressable flex w-full items-start gap-2.5 border p-3 text-left text-xs font-semibold sm:text-sm ${
                            active || isCorrectOpt ? "btn-ink" : ""
                          }`}
                          style={
                            !active && !isCorrectOpt
                              ? { borderColor: "var(--border-hairline)" }
                              : undefined
                          }
                        >
                          <span className="font-extrabold">
                            {OPTION_LETTERS[oIdx]})
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div
                      className="mt-3 border-l-4 p-3 text-xs"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <strong>{ok ? "Doğru! " : "Açıklama: "}</strong>
                      {q.explanation}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {!quizSubmitted ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setQuizSubmitted(true)}
                className="pressable btn-ink px-6 py-2.5 text-sm font-extrabold"
              >
                Mini Quizi Bitir ve Kontrol Et
              </button>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => startSession("quiz")}
                className="pressable btn-ink px-5 py-2 text-sm font-bold"
              >
                Yeni Sorularla Tekrarla
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
