import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MotionConfig } from "motion/react";
import { CampusHome } from "./components/CampusHome";
import { SubjectView } from "./components/SubjectView";
import { TopBar } from "./components/TopBar";
import { loadCurriculumIndex, makeSubjectKey } from "./lib/data";
import { exportPdfsAsEntries, importPdfEntries } from "./lib/pdfDb";
import { usePwaStatus } from "./lib/pwa";
import { useHashRouter } from "./lib/router";
import {
  countReviewBoxItems,
  getTodayKey,
  isUnitCompleted,
  useProgress,
} from "./lib/storage";
import { applyThemePreset, useTheme } from "./lib/theme";
import type {
  CurriculumIndex,
  HighGraphicsMode,
  PortableBackupBundle,
  ProgressStore,
  UserProfile,
} from "./types/curriculum";

// Route-level code splitting for faster initial paint and lower RAM footprint
const LandingPage = lazy(() =>
  import("./components/LandingPage").then((m) => ({ default: m.LandingPage }))
);
const UnitStudio = lazy(() =>
  import("./components/UnitStudio").then((m) => ({ default: m.UnitStudio }))
);
const MockExamView = lazy(() =>
  import("./components/MockExamView").then((m) => ({ default: m.MockExamView }))
);
const ReviewBoxView = lazy(() =>
  import("./components/ReviewBoxView").then((m) => ({
    default: m.ReviewBoxView,
  }))
);
const ReportCardView = lazy(() =>
  import("./components/ReportCardView").then((m) => ({
    default: m.ReportCardView,
  }))
);
const PdfLibraryView = lazy(() =>
  import("./components/PdfLibraryView").then((m) => ({
    default: m.PdfLibraryView,
  }))
);
const GlossaryView = lazy(() =>
  import("./components/GlossaryView").then((m) => ({
    default: m.GlossaryView,
  }))
);
const AtelierView = lazy(() =>
  import("./components/AtelierView").then((m) => ({
    default: m.AtelierView,
  }))
);
const ExamScheduleView = lazy(() =>
  import("./components/ExamScheduleView").then((m) => ({
    default: m.ExamScheduleView,
  }))
);
const SprintView = lazy(() =>
  import("./components/SprintView").then((m) => ({
    default: m.SprintView,
  }))
);
const PlaylistView = lazy(() =>
  import("./components/PlaylistView").then((m) => ({
    default: m.PlaylistView,
  }))
);
const SoftwareGuideView = lazy(() =>
  import("./components/SoftwareGuideView").then((m) => ({
    default: m.SoftwareGuideView,
  }))
);
const SettingsView = lazy(() =>
  import("./components/SettingsView").then((m) => ({
    default: m.SettingsView,
  }))
);
const CommandSearch = lazy(() =>
  import("./components/CommandSearch").then((m) => ({
    default: m.CommandSearch,
  }))
);
const HighGraphicsLayer = lazy(() =>
  import("./high-graphics/HighGraphicsLayer").then((m) => ({
    default: m.HighGraphicsLayer,
  }))
);
const CodeLabView = lazy(() =>
  import("./high-graphics/CodeLabView").then((m) => ({
    default: m.CodeLabView,
  }))
);

const GUEST_MODE_KEY = "bozkiredu-guest-mode";

export function App() {
  const [index, setIndex] = useState<CurriculumIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [timerTitlePrefix, setTimerTitlePrefix] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [skippedOnboarding, setSkippedOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_MODE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const { route, navigate } = useHashRouter();
  const { themePreset, resolvedTheme, setThemePreset, toggleTheme } = useTheme();
  const { canInstall, isOnline, promptInstall } = usePwaStatus();
  const {
    store,
    saveProfile,
    updateSettings,
    setSelectedGrade,
    setReadingScale,
    addCustomUnit,
    deleteCustomUnit,
    recordUnitVisit,
    toggleUnderstoodCard,
    toggleBookmarkCard,
    saveCardNote,
    setFlashcardMastered,
    recordMatchingResult,
    recordActivityResult,
    recordQuizResult,
    clearWrongQuestion,
    recordMockExam,
    recordPomodoroSession,
    addExamSchedule,
    deleteExamSchedule,
    recordSprintResult,
    savePlaylist,
    deletePlaylist,
    toggleUnitInQuickPlaylist,
    importStoreObject,
    importProgressJson,
    resetAllProgress,
  } = useProgress();

  const announce = useCallback((msg: string) => {
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  useEffect(() => {
    loadCurriculumIndex()
      .then((data) => setIndex(data))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Veri yüklenemedi.")
      );
  }, []);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const completedUnitsCount = useMemo(() => {
    if (!index) return 0;
    return index.units.filter((u) => isUnitCompleted(store.units[u.id])).length;
  }, [index, store.units]);

  const reviewSummary = useMemo(
    () => countReviewBoxItems(store.units),
    [store.units]
  );

  const selectedGrade = store.selectedGrade ?? 9;
  const readingScale = store.readingScale ?? "md";
  const animationsEnabled = store.settings?.animationsEnabled ?? true;
  const highGraphicsMode: HighGraphicsMode =
    store.settings?.highGraphicsMode ?? "off";
  const effectiveResolvedTheme =
    highGraphicsMode === "hg-dark"
      ? "dark"
      : highGraphicsMode === "hg-light"
        ? "light"
        : resolvedTheme;

  // Sync isolated High Graphics attribute strictly when enabled; clean restore when off
  useEffect(() => {
    const root = document.documentElement;
    if (highGraphicsMode === "off") {
      delete root.dataset.highGraphics;
      applyThemePreset(themePreset, false);
      return;
    }
    root.dataset.highGraphics = highGraphicsMode;
    const mode = highGraphicsMode === "hg-dark" ? "dark" : "light";
    root.dataset.theme = mode;
    const schemeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );
    if (schemeMeta) schemeMeta.setAttribute("content", mode);
    const themeColorMeta = document.getElementById(
      "theme-color-override"
    ) as HTMLMetaElement | null;
    if (themeColorMeta) {
      themeColorMeta.content = mode === "dark" ? "#050506" : "#f6f6f4";
    }
  }, [highGraphicsMode, themePreset]);

  const handleToggleTheme = useCallback(() => {
    if (highGraphicsMode !== "off") {
      updateSettings({
        highGraphicsMode:
          highGraphicsMode === "hg-dark" ? "hg-light" : "hg-dark",
      });
      return;
    }
    toggleTheme();
  }, [highGraphicsMode, updateSettings, toggleTheme]);

  const showLanding =
    route.kind === "landing" ||
    (!store.profile && !skippedOnboarding && route.kind === "home");

  const activeSubject =
    index && (route.kind === "subject" || route.kind === "mock")
      ? index.subjectsByKey.get(
          makeSubjectKey(route.grade, route.fieldSlug, route.subjectSlug)
        ) ?? null
      : null;

  const activeUnitRef =
    index && route.kind === "unit"
      ? index.unitsById.get(route.unitId) ?? null
      : null;

  const activeCustomUnit =
    route.kind === "custom-unit"
      ? (store.customUnits ?? []).find((u) => u.id === route.unitId) ?? null
      : null;

  // Keep store.settings.themePreset aligned with useTheme
  const handleSelectThemePreset = useCallback(
    (id: typeof themePreset) => {
      setThemePreset(id);
      updateSettings({ themePreset: id });
    },
    [setThemePreset, updateSettings]
  );

  // Full portable JSON export (localStorage store + optional IndexedDB PDFs)
  const handleExportFullJson = useCallback(
    async (includePdfs: boolean) => {
      const pdfs = includePdfs ? await exportPdfsAsEntries() : undefined;
      const bundle: PortableBackupBundle = {
        app: "BozkırEdu",
        exportedAt: new Date().toISOString(),
        store: {
          ...store,
          settings: {
            animationsEnabled: store.settings?.animationsEnabled ?? true,
            visualEffectsEnabled: store.settings?.visualEffectsEnabled ?? true,
            themePreset,
            highGraphicsMode,
          },
        },
        pdfs: pdfs && pdfs.length > 0 ? pdfs : undefined,
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bozkiredu-yedek-${getTodayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      announce(
        pdfs && pdfs.length > 0
          ? `Tüm veriler ve ${pdfs.length} PDF dosyası JSON olarak indirildi.`
          : "Tüm verilerin JSON yedeği indirildi."
      );
    },
    [store, themePreset, highGraphicsMode, announce]
  );

  // Full portable JSON import (restores profile, settings, theme, progress, custom units, and PDFs)
  const handleImportFullJsonFile = useCallback(
    async (file: File) => {
      if (file.size > 35 * 1024 * 1024) {
        throw new Error("Yedek dosyası 35 MB sınırını aşıyor.");
      }
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error("Geçersiz JSON dosyası.");
      }

      if (!parsed || typeof parsed !== "object") {
        throw new Error("Tanınmayan yedek biçimi.");
      }

      const obj = parsed as Partial<PortableBackupBundle> &
        Partial<ProgressStore>;
      const rawStore =
        obj.store && typeof obj.store === "object" ? obj.store : obj;

      const ok = importStoreObject(rawStore);
      if (!ok) {
        throw new Error("BozkırEdu yedek şeması doğrulanamadı.");
      }

      if (rawStore.settings?.themePreset) {
        setThemePreset(rawStore.settings.themePreset);
      }

      let importedPdfCount = 0;
      if (Array.isArray(obj.pdfs) && obj.pdfs.length > 0) {
        importedPdfCount = await importPdfEntries(obj.pdfs);
      }

      if (rawStore.profile?.firstName) {
        try {
          localStorage.removeItem(GUEST_MODE_KEY);
        } catch {
          // ignore
        }
      }
      setSkippedOnboarding(true);
      if (showLanding) {
        navigate({ kind: "home" });
      }

      announce(
        importedPdfCount > 0
          ? `Yedek ve ${importedPdfCount} PDF başarıyla içe aktarıldı.`
          : "Yedek başarıyla içe aktarıldı."
      );
    },
    [importStoreObject, setThemePreset, showLanding, navigate, announce]
  );

  const handleSaveProfile = useCallback(
    (profile: Omit<UserProfile, "onboardedAt">, grade?: number) => {
      saveProfile(profile, grade);
      try {
        localStorage.removeItem(GUEST_MODE_KEY);
      } catch {
        // ignore
      }
      setSkippedOnboarding(true);
    },
    [saveProfile]
  );

  const handleCompleteOnboarding = useCallback(
    (profile: Omit<UserProfile, "onboardedAt">, grade: number) => {
      handleSaveProfile(profile, grade);
      navigate({ kind: "home" });
      announce(`Hoş geldin, ${profile.firstName}! Profilin bu cihaza kaydedildi.`);
    },
    [handleSaveProfile, navigate, announce]
  );

  const handleSkipOnboarding = useCallback(() => {
    try {
      localStorage.setItem(GUEST_MODE_KEY, "1");
    } catch {
      // ignore
    }
    setSkippedOnboarding(true);
    navigate({ kind: "home" });
    announce("Konuk moduyla kampüse giriş yapıldı.");
  }, [navigate, announce]);

  // Dynamic document.title per route + live Pomodoro prefix
  useEffect(() => {
    let pageTitle = "BozkırEdu — MTAL Bilişim Kampüs";
    if (showLanding) {
      pageTitle = "BozkırEdu — MTAL Bilişim Çalışma Kampüsü";
    } else if (route.kind === "home") {
      pageTitle = `${selectedGrade}. Sınıf Dersleri — BozkırEdu`;
    } else if (route.kind === "subject" && activeSubject) {
      pageTitle = `${activeSubject.subjectName} (${activeSubject.grade}. Sınıf) — BozkırEdu`;
    } else if (route.kind === "mock" && activeSubject) {
      pageTitle = `${activeSubject.subjectName} Yazılı Provası — BozkırEdu`;
    } else if (route.kind === "unit" && activeUnitRef) {
      pageTitle = `Ünite ${activeUnitRef.unitNumber}: ${activeUnitRef.title} — BozkırEdu`;
    } else if (route.kind === "custom-unit" && activeCustomUnit) {
      pageTitle = `${activeCustomUnit.title} (Özel Not) — BozkırEdu`;
    } else if (route.kind === "review") {
      pageTitle = "Tekrar Kutum — BozkırEdu";
    } else if (route.kind === "report") {
      pageTitle = "Çalışma Karnem — BozkırEdu";
    } else if (route.kind === "library") {
      pageTitle = "PDF ve Ders Notu Kütüphanem — BozkırEdu";
    } else if (route.kind === "glossary") {
      pageTitle = "A–Z Bilişim Kavram Sözlüğü — BozkırEdu";
    } else if (route.kind === "atelier") {
      pageTitle = "Bilişim Atölyesi (Sandbox) — BozkırEdu";
    } else if (route.kind === "schedule") {
      pageTitle = "Yazılı Takvimi — BozkırEdu";
    } else if (route.kind === "sprint") {
      pageTitle = "60 Saniye Bilişim Sprinti — BozkırEdu";
    } else if (route.kind === "playlist") {
      pageTitle = "Çalışma Listelerim — BozkırEdu";
    } else if (route.kind === "software") {
      pageTitle = "Programlar ve Resmi İndirme Kılavuzu — BozkırEdu";
    } else if (route.kind === "codelab") {
      pageTitle = "Kod & Cihaz Laboratuvarı — BozkırEdu";
    } else if (route.kind === "settings") {
      pageTitle = "Hesap ve Ayarlar — BozkırEdu";
    }
    document.title = timerTitlePrefix
      ? `${timerTitlePrefix} | ${pageTitle}`
      : pageTitle;
  }, [
    showLanding,
    route,
    selectedGrade,
    activeSubject,
    activeUnitRef,
    activeCustomUnit,
    timerTitlePrefix,
  ]);

  if (error) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-extrabold">Veri yüklenemedi</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--ink-secondary)" }}>
          {error}
        </p>
      </div>
    );
  }

  if (!index) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-12 sm:px-6">
        <div
          className="h-10 w-56 border"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
          }}
        />
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-44 border"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <MotionConfig
      reducedMotion={animationsEnabled ? "user" : "always"}
      transition={
        animationsEnabled
          ? { type: "spring", duration: 0.35, bounce: 0 }
          : { duration: 0 }
      }
    >
      {highGraphicsMode !== "off" && (
        <Suspense fallback={null}>
          <HighGraphicsLayer
            mode={highGraphicsMode}
            animationsEnabled={animationsEnabled}
            isCodeLabActive={route.kind === "codelab"}
            onSwitchMode={(next) => {
              updateSettings({ highGraphicsMode: next });
              announce(
                next === "off"
                  ? "Yüksek Grafik modu kapatıldı."
                  : next === "hg-dark"
                    ? "Yüksek Grafik Siyah / Beyaz teması etkin."
                    : "Yüksek Grafik Beyaz / Siyah teması etkin."
              );
            }}
            onNavigate={navigate}
          />
        </Suspense>
      )}

      <div
        className={`app-shell flex min-h-dvh flex-col ${
          showLanding ? "" : "lg:flex-row"
        }`}
      >
        <a href="#main-content" className="skip-link no-print">
          İçeriğe atla
        </a>

        {/* Persistent polite live region mounted from start (WCAG 2.2) */}
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>

        <TopBar
          grades={index.grades}
          selectedGrade={selectedGrade}
          route={route}
          isLandingMode={showLanding}
          resolvedTheme={effectiveResolvedTheme}
          profile={store.profile}
          completedUnitsCount={completedUnitsCount}
          totalUnitsCount={index.units.length}
          reviewCount={reviewSummary.total}
          playlistUnitCount={store.playlists?.[0]?.unitIds.length ?? 0}
          pomodoroStats={store.pomodoro}
          canInstallPwa={canInstall}
          isOnline={isOnline}
          onInstallPwa={() => {
            void promptInstall();
          }}
          onSelectGrade={setSelectedGrade}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
          onToggleTheme={handleToggleTheme}
          onCompletePomodoro={recordPomodoroSession}
          onTitlePrefixChange={setTimerTitlePrefix}
          onAnnounce={announce}
        />

        <div className="flex min-w-0 flex-1 flex-col">
        <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <Suspense fallback={<RouteFallback />}>
            {showLanding && (
              <LandingPage
                index={index}
                resolvedTheme={effectiveResolvedTheme}
                animationsEnabled={animationsEnabled}
                existingProfile={store.profile}
                selectedGrade={selectedGrade}
                onCompleteOnboarding={handleCompleteOnboarding}
                onImportBackupFile={handleImportFullJsonFile}
                onSkipToCampus={handleSkipOnboarding}
              />
            )}

            {!showLanding && route.kind === "home" && (
              <CampusHome
                index={index}
                selectedGrade={selectedGrade}
                progress={store}
                profile={store.profile}
                resolvedTheme={effectiveResolvedTheme}
                animationsEnabled={animationsEnabled}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "subject" && activeSubject && (
              <SubjectView
                subject={activeSubject}
                progress={store}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "subject" && !activeSubject && (
              <NotFoundBlock
                title="Ders bulunamadı"
                onHome={() => navigate({ kind: "home" })}
              />
            )}

            {!showLanding && route.kind === "mock" && activeSubject && (
              <MockExamView
                subject={activeSubject}
                pastExams={(store.mockExams ?? []).filter(
                  (e) => e.subjectKey === activeSubject.key
                )}
                animationsEnabled={animationsEnabled}
                onNavigate={navigate}
                onRecordExam={recordMockExam}
              />
            )}

            {!showLanding && route.kind === "mock" && !activeSubject && (
              <NotFoundBlock
                title="Yazılı provası için ders bulunamadı"
                onHome={() => navigate({ kind: "home" })}
              />
            )}

            {!showLanding && route.kind === "unit" && activeUnitRef && (
              <UnitStudio
                unitRef={activeUnitRef}
                profile={store.profile}
                initialTab={route.tab}
                initialCardIndex={route.cardIndex}
                progress={store.units[activeUnitRef.id]}
                readingScale={readingScale}
                inPlaylist={
                  store.playlists?.[0]?.unitIds.includes(activeUnitRef.id) ??
                  false
                }
                onTogglePlaylist={(uid) => {
                  const added = toggleUnitInQuickPlaylist(uid);
                  announce(
                    added
                      ? "Ünite Çalışma Listene eklendi."
                      : "Ünite Çalışma Listenden çıkarıldı."
                  );
                }}
                onChangeReadingScale={setReadingScale}
                onNavigate={navigate}
                onVisit={recordUnitVisit}
                onToggleUnderstood={toggleUnderstoodCard}
                onToggleBookmark={toggleBookmarkCard}
                onSaveNote={saveCardNote}
                onSetFlashcardMastered={setFlashcardMastered}
                onCompleteMatching={recordMatchingResult}
                onCompleteActivity={recordActivityResult}
                onFinishQuiz={recordQuizResult}
              />
            )}

            {!showLanding && route.kind === "unit" && !activeUnitRef && (
              <NotFoundBlock
                title="Ünite bulunamadı"
                onHome={() => navigate({ kind: "home" })}
              />
            )}

            {!showLanding &&
              route.kind === "custom-unit" &&
              activeCustomUnit && (
                <UnitStudio
                  customUnit={activeCustomUnit}
                  profile={store.profile}
                  initialTab={route.tab}
                  progress={store.units[activeCustomUnit.id]}
                  readingScale={readingScale}
                  onChangeReadingScale={setReadingScale}
                  onNavigate={navigate}
                  onVisit={recordUnitVisit}
                  onToggleUnderstood={toggleUnderstoodCard}
                  onToggleBookmark={toggleBookmarkCard}
                  onSaveNote={saveCardNote}
                  onSetFlashcardMastered={setFlashcardMastered}
                  onCompleteMatching={recordMatchingResult}
                  onCompleteActivity={recordActivityResult}
                  onFinishQuiz={recordQuizResult}
                />
              )}

            {!showLanding &&
              route.kind === "custom-unit" &&
              !activeCustomUnit && (
                <NotFoundBlock
                  title="Özel ders notu bulunamadı"
                  onHome={() => navigate({ kind: "library" })}
                />
              )}

            {!showLanding && route.kind === "review" && (
              <ReviewBoxView
                index={index}
                progress={store}
                onNavigate={navigate}
                onClearWrongQuestion={clearWrongQuestion}
                onToggleBookmark={toggleBookmarkCard}
              />
            )}

            {!showLanding && route.kind === "report" && (
              <ReportCardView
                index={index}
                progress={store}
                onNavigate={navigate}
                onImportProgress={importProgressJson}
                onResetAll={() => resetAllProgress(true)}
                onAnnounce={announce}
              />
            )}

            {!showLanding && route.kind === "glossary" && (
              <GlossaryView index={index} onNavigate={navigate} />
            )}

            {!showLanding && route.kind === "atelier" && (
              <AtelierView onNavigate={navigate} />
            )}

            {!showLanding && route.kind === "schedule" && (
              <ExamScheduleView
                index={index}
                progress={store}
                selectedGrade={selectedGrade}
                onAddExam={addExamSchedule}
                onDeleteExam={deleteExamSchedule}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "sprint" && (
              <SprintView
                index={index}
                selectedGrade={selectedGrade}
                bestScore={store.sprintBestScore ?? 0}
                history={store.sprintHistory ?? []}
                animationsEnabled={animationsEnabled}
                onRecordSprint={recordSprintResult}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "playlist" && (
              <PlaylistView
                index={index}
                playlists={store.playlists ?? []}
                selectedGrade={selectedGrade}
                onSavePlaylist={savePlaylist}
                onDeletePlaylist={deletePlaylist}
                onNavigate={navigate}
                onAnnounce={announce}
              />
            )}

            {!showLanding && route.kind === "library" && (
              <PdfLibraryView
                customUnits={store.customUnits ?? []}
                selectedGrade={selectedGrade}
                onNavigate={navigate}
                onAddCustomUnit={addCustomUnit}
                onDeleteCustomUnit={deleteCustomUnit}
                onExportFullJson={handleExportFullJson}
                onImportFullJsonFile={handleImportFullJsonFile}
                onAnnounce={announce}
              />
            )}

            {!showLanding && route.kind === "software" && (
              <SoftwareGuideView
                selectedGrade={selectedGrade}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "codelab" && (
              <CodeLabView
                highGraphicsMode={highGraphicsMode}
                animationsEnabled={animationsEnabled}
                onEnableHighGraphics={(next) => {
                  updateSettings({ highGraphicsMode: next });
                  announce("Yüksek Grafik modu etkinleştirildi.");
                }}
                onNavigate={navigate}
              />
            )}

            {!showLanding && route.kind === "settings" && (
              <SettingsView
                store={store}
                themePreset={themePreset}
                onSelectThemePreset={handleSelectThemePreset}
                onSaveProfile={handleSaveProfile}
                onUpdateSettings={updateSettings}
                onExportFullJson={handleExportFullJson}
                onImportFullJsonFile={handleImportFullJsonFile}
                onResetAll={resetAllProgress}
                onNavigate={navigate}
                onAnnounce={announce}
              />
            )}
          </Suspense>
        </div>

        <footer
          className="no-print border-t py-6"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
            paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <div
            className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs sm:px-6"
            style={{ color: "var(--ink-muted)" }}
          >
            <span>
              <strong style={{ color: "var(--ink-primary)" }}>
                <span className="font-normal">Bozkır</span>
                <em className="font-extrabold">Edu</em>
              </strong>{" "}
              — 9–12. Sınıf · {index.subjects.length} Ders · {index.units.length}{" "}
              Ünite
            </span>
            <nav
              aria-label="Alt bağlantılar"
              className="flex flex-wrap items-center gap-4 font-medium"
            >
              <button
                type="button"
                onClick={() => navigate({ kind: "landing" })}
                className="underline-offset-4 hover:underline"
              >
                Tanıtım
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "glossary" })}
                className="underline-offset-4 hover:underline"
              >
                A–Z Sözlük
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "atelier" })}
                className="underline-offset-4 hover:underline"
              >
                Atölye
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "sprint" })}
                className="underline-offset-4 hover:underline"
              >
                60 sn Sprint
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "schedule" })}
                className="underline-offset-4 hover:underline"
              >
                Yazılı Takvimi
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "playlist" })}
                className="underline-offset-4 hover:underline"
              >
                Çalışma Listem
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "library" })}
                className="underline-offset-4 hover:underline"
              >
                PDF Kütüphanem
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "software" })}
                className="underline-offset-4 hover:underline"
              >
                Programlar &amp; Kılavuz
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "settings" })}
                className="underline-offset-4 hover:underline"
              >
                Ayarlar & JSON Yedek
              </button>
              <a
                href="https://github.com/BozkirAI/bozkiredu-mtal/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                Hata / İçerik Bildir
              </a>
            </nav>
          </div>
          <p
            className="mx-auto mt-3 max-w-6xl px-4 text-[11px] sm:px-6"
            style={{ color: "var(--ink-muted)" }}
          >
            BozkırEdu MTAL, T.C. Millî Eğitim Bakanlığı (MEB) veya herhangi bir resmi kurum ile bağlantılı değildir; 5580 sayılı Kanun kapsamında özel öğretim kurumu değildir. Telifli MEB ders kitaplarının kopyasını değil, MTAL Bilişim müfredat başlıklarıyla uyumlu özgün çalışma özetleri ve alıştırmalar sunar. Kod lisansı: Apache-2.0 · Veriler yalnızca cihazınızda (localStorage / IndexedDB) saklanır (0 KB dış veri çıkışı).
          </p>
          <p
            className="mx-auto mt-1.5 max-w-6xl px-4 text-[11px] sm:px-6"
            style={{ color: "var(--ink-muted)" }}
          >
            Geliştirici: Deniz Çınar Güven • BozkırEdu/BozkırAI
          </p>
        </footer>
        </div>

        {searchOpen && (
          <Suspense fallback={null}>
            <CommandSearch
              open={searchOpen}
              index={index}
              resolvedTheme={effectiveResolvedTheme}
              animationsEnabled={animationsEnabled}
              onClose={() => setSearchOpen(false)}
              onNavigate={navigate}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}

function RouteFallback() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div
        className="h-8 w-48 border"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      />
      <div
        className="mt-6 h-56 w-full border"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      />
    </main>
  );
}

function NotFoundBlock({
  title,
  onHome,
}: {
  title: string;
  onHome: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--ink-secondary)" }}>
        Aradığın sayfa taşınmış veya adres hatalı olabilir.
      </p>
      <button
        type="button"
        onClick={onHome}
        className="pressable btn-ink mt-6 px-5 py-2.5 text-sm font-bold"
      >
        Geri dön
      </button>
    </main>
  );
}
