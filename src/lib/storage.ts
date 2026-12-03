import { useCallback, useEffect, useState } from "react";
import type {
  AppSettings,
  ExamScheduleItem,
  FlatSubjectRef,
  MockExamRecord,
  ProgressStore,
  RawUnit,
  ReadingScale,
  SprintRecord,
  StudyPlaylist,
  UnitProgress,
  UserProfile,
} from "../types/curriculum";
import { getInitialThemePreset } from "./theme";

const STORAGE_KEY = "mtal-kampus-progress-v1";

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysUntilDate(dateIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateIso.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function defaultSettings(): AppSettings {
  return {
    animationsEnabled: true,
    visualEffectsEnabled: true,
    themePreset: getInitialThemePreset(),
  };
}

function createEmptyStore(): ProgressStore {
  return {
    version: 1,
    settings: defaultSettings(),
    units: {},
    customUnits: [],
    selectedGrade: 9,
    readingScale: "md",
    mockExams: [],
    examSchedule: [],
    playlists: [],
    sprintBestScore: 0,
    sprintHistory: [],
    dailyActivity: {},
    pomodoro: { completedSessions: 0, totalFocusMinutes: 0 },
  };
}

export function sanitizeStore(
  parsed: Partial<ProgressStore> | null
): ProgressStore {
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !parsed.units ||
    typeof parsed.units !== "object"
  ) {
    return createEmptyStore();
  }

  const baseSettings = defaultSettings();
  const parsedSettings = parsed.settings;

  const profile: UserProfile | undefined =
    parsed.profile &&
    typeof parsed.profile === "object" &&
    typeof parsed.profile.firstName === "string" &&
    parsed.profile.firstName.trim().length > 0
      ? {
          firstName: parsed.profile.firstName.trim(),
          lastName:
            typeof parsed.profile.lastName === "string"
              ? parsed.profile.lastName.trim()
              : "",
          school:
            typeof parsed.profile.school === "string"
              ? parsed.profile.school.trim()
              : undefined,
          branch:
            typeof parsed.profile.branch === "string"
              ? parsed.profile.branch.trim()
              : undefined,
          onboardedAt: Number(parsed.profile.onboardedAt) || Date.now(),
        }
      : undefined;

  const safeUnits: Record<string, UnitProgress> = {};
  for (const [key, val] of Object.entries(parsed.units)) {
    if (
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype" ||
      !val ||
      typeof val !== "object"
    ) {
      continue;
    }
    safeUnits[key] = val;
  }

  return {
    version: 1,
    profile,
    settings: {
      animationsEnabled:
        typeof parsedSettings?.animationsEnabled === "boolean"
          ? parsedSettings.animationsEnabled
          : baseSettings.animationsEnabled,
      visualEffectsEnabled:
        typeof parsedSettings?.visualEffectsEnabled === "boolean"
          ? parsedSettings.visualEffectsEnabled
          : baseSettings.visualEffectsEnabled,
      themePreset: parsedSettings?.themePreset ?? baseSettings.themePreset,
      highGraphicsMode:
        parsedSettings?.highGraphicsMode === "hg-dark" ||
        parsedSettings?.highGraphicsMode === "hg-light"
          ? parsedSettings.highGraphicsMode
          : "off",
    },
    units: safeUnits,
    customUnits: Array.isArray(parsed.customUnits) ? parsed.customUnits : [],
    lastVisitedUnitId:
      typeof parsed.lastVisitedUnitId === "string"
        ? parsed.lastVisitedUnitId
        : undefined,
    lastVisitedAt:
      typeof parsed.lastVisitedAt === "number" ? parsed.lastVisitedAt : undefined,
    selectedGrade:
      typeof parsed.selectedGrade === "number" ? parsed.selectedGrade : 9,
    readingScale:
      parsed.readingScale === "sm" ||
      parsed.readingScale === "md" ||
      parsed.readingScale === "lg"
        ? parsed.readingScale
        : "md",
    mockExams: Array.isArray(parsed.mockExams) ? parsed.mockExams : [],
    examSchedule: Array.isArray(parsed.examSchedule) ? parsed.examSchedule : [],
    playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
    sprintBestScore:
      typeof parsed.sprintBestScore === "number" ? parsed.sprintBestScore : 0,
    sprintHistory: Array.isArray(parsed.sprintHistory)
      ? parsed.sprintHistory
      : [],
    dailyActivity:
      parsed.dailyActivity && typeof parsed.dailyActivity === "object"
        ? parsed.dailyActivity
        : {},
    pomodoro:
      parsed.pomodoro && typeof parsed.pomodoro === "object"
        ? {
            completedSessions: Number(parsed.pomodoro.completedSessions) || 0,
            totalFocusMinutes: Number(parsed.pomodoro.totalFocusMinutes) || 0,
            lastCompletedAt: parsed.pomodoro.lastCompletedAt,
          }
        : { completedSessions: 0, totalFocusMinutes: 0 },
  };
}

function readStore(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStore();
    return sanitizeStore(JSON.parse(raw) as Partial<ProgressStore>);
  } catch {
    return createEmptyStore();
  }
}

function writeStore(store: ProgressStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function getLocalStorageUsageKB(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? "";
    return Math.round((new Blob([raw]).size / 1024) * 100) / 100;
  } catch {
    return 0;
  }
}

function bumpToday(
  dailyActivity: Record<string, number> | undefined,
  delta = 1
): Record<string, number> {
  const key = getTodayKey();
  const next = { ...(dailyActivity ?? {}) };
  next[key] = (next[key] ?? 0) + delta;
  return next;
}

function getOrCreateUnit(
  units: Record<string, UnitProgress>,
  unitId: string
): UnitProgress {
  const current = units[unitId];
  if (current) return current;
  return {
    understoodCards: [],
    masteredFlashcards: [],
    bookmarkedCards: [],
    cardNotes: {},
    matchingCompleted: false,
    updatedAt: Date.now(),
  };
}

export function computeStudyStreak(
  dailyActivity: Record<string, number> | undefined
): number {
  if (!dailyActivity) return 0;
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (!dailyActivity[getTodayKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while ((dailyActivity[getTodayKey(cursor)] ?? 0) > 0) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getUnitCompletionRatio(progress?: UnitProgress): number {
  if (!progress) return 0;
  let score = 0;

  const totalCards = progress.totalCardsSeen ?? 0;
  if (totalCards > 0) {
    score += 0.25 * Math.min(1, progress.understoodCards.length / totalCards);
    score += 0.25 * Math.min(1, progress.masteredFlashcards.length / 20);
  } else {
    if (progress.understoodCards.length > 0) score += 0.15;
    if (progress.masteredFlashcards.length > 0) {
      score += 0.25 * Math.min(1, progress.masteredFlashcards.length / 20);
    }
  }

  if (
    progress.matchingCompleted ||
    typeof progress.trueFalseBestScore === "number" ||
    typeof progress.fillBlankBestScore === "number"
  ) {
    score += 0.25;
  }

  if (typeof progress.quizBestScore === "number") {
    score += 0.25 * Math.min(1, progress.quizBestScore / 5);
  }

  return Math.min(1, Math.round(score * 100) / 100);
}

export function isUnitCompleted(progress?: UnitProgress): boolean {
  return getUnitCompletionRatio(progress) >= 0.75;
}

export function getSubjectStats(
  subject: FlatSubjectRef,
  unitsMap: Record<string, UnitProgress>
): {
  totalUnits: number;
  startedUnits: number;
  completedUnits: number;
  percent: number;
  quizCount: number;
  quizAverage: number | null;
} {
  const totalUnits = subject.units.length;
  let startedUnits = 0;
  let completedUnits = 0;
  let ratioSum = 0;
  let quizSum = 0;
  let quizCount = 0;

  for (const unit of subject.units) {
    const p = unitsMap[unit.id];
    const ratio = getUnitCompletionRatio(p);
    if (ratio > 0) startedUnits += 1;
    if (ratio >= 0.75) completedUnits += 1;
    ratioSum += ratio;
    if (p && typeof p.quizBestScore === "number") {
      quizSum += p.quizBestScore;
      quizCount += 1;
    }
  }

  return {
    totalUnits,
    startedUnits,
    completedUnits,
    percent: totalUnits > 0 ? Math.round((ratioSum / totalUnits) * 100) : 0,
    quizCount,
    quizAverage:
      quizCount > 0 ? Math.round((quizSum / (quizCount * 5)) * 100) : null,
  };
}

export function countReviewBoxItems(unitsMap: Record<string, UnitProgress>): {
  wrongQuestions: number;
  bookmarksAndNotes: number;
  total: number;
} {
  let wrongQuestions = 0;
  let bookmarksAndNotes = 0;

  for (const p of Object.values(unitsMap)) {
    wrongQuestions += p.quizWrongIndices?.length ?? 0;
    const saved = new Set<number>(p.bookmarkedCards ?? []);
    if (p.cardNotes) {
      for (const [k, text] of Object.entries(p.cardNotes)) {
        if (text && text.trim()) saved.add(Number(k));
      }
    }
    bookmarksAndNotes += saved.size;
  }

  return {
    wrongQuestions,
    bookmarksAndNotes,
    total: wrongQuestions + bookmarksAndNotes,
  };
}

const SCALE_VALUES: Record<ReadingScale, string> = {
  sm: "0.93",
  md: "1",
  lg: "1.12",
};

export function useProgress() {
  const [store, setStore] = useState<ProgressStore>(() => readStore());

  useEffect(() => {
    const scale = store.readingScale ?? "md";
    document.documentElement.style.setProperty(
      "--reading-scale",
      SCALE_VALUES[scale]
    );
  }, [store.readingScale]);

  useEffect(() => {
    const animOn = store.settings?.animationsEnabled ?? true;
    const fxOn = store.settings?.visualEffectsEnabled ?? true;
    document.documentElement.dataset.animations = animOn ? "on" : "off";
    document.documentElement.dataset.effects = fxOn ? "on" : "off";
  }, [store.settings?.animationsEnabled, store.settings?.visualEffectsEnabled]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setStore(readStore());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateStore = useCallback(
    (updater: (prev: ProgressStore) => ProgressStore) => {
      setStore((prev) => {
        const next = updater(prev);
        writeStore(next);
        return next;
      });
    },
    []
  );

  const saveProfile = useCallback(
    (profile: Omit<UserProfile, "onboardedAt">, grade?: number) => {
      updateStore((prev) => ({
        ...prev,
        selectedGrade: typeof grade === "number" ? grade : prev.selectedGrade,
        profile: {
          firstName: profile.firstName.trim(),
          lastName: profile.lastName.trim(),
          school: profile.school?.trim() || undefined,
          branch: profile.branch?.trim() || undefined,
          onboardedAt: prev.profile?.onboardedAt ?? Date.now(),
        },
      }));
    },
    [updateStore]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      updateStore((prev) => ({
        ...prev,
        settings: {
          ...(prev.settings ?? defaultSettings()),
          ...patch,
        },
      }));
    },
    [updateStore]
  );

  const setSelectedGrade = useCallback(
    (grade: number) => {
      updateStore((prev) => ({ ...prev, selectedGrade: grade }));
    },
    [updateStore]
  );

  const setReadingScale = useCallback(
    (readingScale: ReadingScale) => {
      updateStore((prev) => ({ ...prev, readingScale }));
    },
    [updateStore]
  );

  const addCustomUnit = useCallback(
    (rawUnit: RawUnit): { ok: boolean; error?: string } => {
      if (
        !rawUnit ||
        typeof rawUnit.id !== "string" ||
        !rawUnit.id.trim() ||
        rawUnit.id === "__proto__" ||
        rawUnit.id === "constructor" ||
        typeof rawUnit.title !== "string" ||
        !rawUnit.title.trim() ||
        !Array.isArray(rawUnit.summaryCards) ||
        rawUnit.summaryCards.length === 0 ||
        rawUnit.summaryCards.length > 50 ||
        !rawUnit.summaryCards.every(
          (c) =>
            c &&
            typeof c.heading === "string" &&
            typeof c.coreIdea === "string" &&
            typeof c.examTip === "string"
        ) ||
        !Array.isArray(rawUnit.quickCheck)
      ) {
        return {
          ok: false,
          error:
            "Geçersiz ünite JSON formatı. id, title ve summaryCards alanları zorunludur.",
        };
      }

      updateStore((prev) => {
        const existing = prev.customUnits ?? [];
        const filtered = existing.filter((u) => u.id !== rawUnit.id);
        return {
          ...prev,
          customUnits: [rawUnit, ...filtered],
        };
      });
      return { ok: true };
    },
    [updateStore]
  );

  const deleteCustomUnit = useCallback(
    (unitId: string) => {
      updateStore((prev) => ({
        ...prev,
        customUnits: (prev.customUnits ?? []).filter((u) => u.id !== unitId),
      }));
    },
    [updateStore]
  );

  const recordUnitVisit = useCallback(
    (unitId: string, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        return {
          ...prev,
          lastVisitedUnitId: unitId,
          lastVisitedAt: Date.now(),
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const toggleUnderstoodCard = useCallback(
    (unitId: string, cardIndex: number, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const set = new Set(existing.understoodCards);
        let added = false;
        if (set.has(cardIndex)) {
          set.delete(cardIndex);
        } else {
          set.add(cardIndex);
          added = true;
        }
        return {
          ...prev,
          dailyActivity: added
            ? bumpToday(prev.dailyActivity, 1)
            : prev.dailyActivity,
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              understoodCards: Array.from(set).sort((a, b) => a - b),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const toggleBookmarkCard = useCallback(
    (unitId: string, cardIndex: number, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const set = new Set(existing.bookmarkedCards ?? []);
        if (set.has(cardIndex)) {
          set.delete(cardIndex);
        } else {
          set.add(cardIndex);
        }
        return {
          ...prev,
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              bookmarkedCards: Array.from(set).sort((a, b) => a - b),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const saveCardNote = useCallback(
    (unitId: string, cardIndex: number, note: string, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const nextNotes = { ...(existing.cardNotes ?? {}) };
        if (note.trim()) {
          nextNotes[cardIndex] = note.trim();
        } else {
          delete nextNotes[cardIndex];
        }
        return {
          ...prev,
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              cardNotes: nextNotes,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const setFlashcardMastered = useCallback(
    (unitId: string, cardIndex: number, mastered: boolean, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const set = new Set(existing.masteredFlashcards);
        const wasMastered = set.has(cardIndex);
        if (mastered) {
          set.add(cardIndex);
        } else {
          set.delete(cardIndex);
        }
        return {
          ...prev,
          dailyActivity:
            mastered && !wasMastered
              ? bumpToday(prev.dailyActivity, 1)
              : prev.dailyActivity,
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              masteredFlashcards: Array.from(set).sort((a, b) => a - b),
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const recordMatchingResult = useCallback(
    (unitId: string, accuracyPercent: number, totalCards: number) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const best = Math.max(existing.matchingBestAccuracy ?? 0, accuracyPercent);
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 2),
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              matchingCompleted: true,
              matchingBestAccuracy: best,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const recordActivityResult = useCallback(
    (
      unitId: string,
      kind: "trueFalse" | "fillBlank",
      scorePercent: number,
      totalCards: number
    ) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const field =
          kind === "trueFalse" ? "trueFalseBestScore" : "fillBlankBestScore";
        const best = Math.max(existing[field] ?? 0, scorePercent);
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 2),
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              [field]: best,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const recordQuizResult = useCallback(
    (
      unitId: string,
      score: number,
      wrongIndices: number[],
      totalCards: number
    ) => {
      updateStore((prev) => {
        const existing = getOrCreateUnit(prev.units, unitId);
        const best = Math.max(existing.quizBestScore ?? 0, score);
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 2),
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              totalCardsSeen: totalCards,
              quizBestScore: best,
              quizLastScore: score,
              quizWrongIndices: wrongIndices,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const clearWrongQuestion = useCallback(
    (unitId: string, questionIndex: number) => {
      updateStore((prev) => {
        const existing = prev.units[unitId];
        if (!existing || !existing.quizWrongIndices) return prev;
        const nextWrong = existing.quizWrongIndices.filter(
          (idx) => idx !== questionIndex
        );
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 1),
          units: {
            ...prev.units,
            [unitId]: {
              ...existing,
              quizWrongIndices: nextWrong,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateStore]
  );

  const recordMockExam = useCallback(
    (record: Omit<MockExamRecord, "id" | "date">) => {
      updateStore((prev) => {
        const entry: MockExamRecord = {
          ...record,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: Date.now(),
        };
        const existing = prev.mockExams ?? [];
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 3),
          mockExams: [entry, ...existing].slice(0, 30),
        };
      });
    },
    [updateStore]
  );

  const recordPomodoroSession = useCallback(
    (focusMinutes: number) => {
      updateStore((prev) => {
        const cur = prev.pomodoro ?? {
          completedSessions: 0,
          totalFocusMinutes: 0,
        };
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 2),
          pomodoro: {
            completedSessions: cur.completedSessions + 1,
            totalFocusMinutes: cur.totalFocusMinutes + focusMinutes,
            lastCompletedAt: Date.now(),
          },
        };
      });
    },
    [updateStore]
  );

  const addExamSchedule = useCallback(
    (item: Omit<ExamScheduleItem, "id">) => {
      updateStore((prev) => {
        const entry: ExamScheduleItem = {
          ...item,
          id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        const next = [...(prev.examSchedule ?? []), entry].sort((a, b) =>
          a.dateIso.localeCompare(b.dateIso)
        );
        return { ...prev, examSchedule: next };
      });
    },
    [updateStore]
  );

  const deleteExamSchedule = useCallback(
    (id: string) => {
      updateStore((prev) => ({
        ...prev,
        examSchedule: (prev.examSchedule ?? []).filter((e) => e.id !== id),
      }));
    },
    [updateStore]
  );

  const recordSprintResult = useCallback(
    (record: Omit<SprintRecord, "id" | "date">) => {
      updateStore((prev) => {
        const entry: SprintRecord = {
          ...record,
          id: `sprint-${Date.now()}`,
          date: Date.now(),
        };
        const best = Math.max(prev.sprintBestScore ?? 0, record.score);
        const history = [entry, ...(prev.sprintHistory ?? [])].slice(0, 20);
        return {
          ...prev,
          dailyActivity: bumpToday(prev.dailyActivity, 2),
          sprintBestScore: best,
          sprintHistory: history,
        };
      });
    },
    [updateStore]
  );

  const savePlaylist = useCallback(
    (name: string, unitIds: string[], existingId?: string): string => {
      const id =
        existingId ?? `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateStore((prev) => {
        const list = prev.playlists ?? [];
        const now = Date.now();
        const deduped = Array.from(new Set(unitIds));
        const idx = list.findIndex((p) => p.id === id);
        if (idx >= 0) {
          const updated = list.map((p) =>
            p.id === id
              ? { ...p, name: name.trim() || p.name, unitIds: deduped, updatedAt: now }
              : p
          );
          return { ...prev, playlists: updated };
        }
        const created: StudyPlaylist = {
          id,
          name: name.trim() || "Çalışma Listem",
          unitIds: deduped,
          createdAt: now,
          updatedAt: now,
        };
        return { ...prev, playlists: [created, ...list] };
      });
      return id;
    },
    [updateStore]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      updateStore((prev) => ({
        ...prev,
        playlists: (prev.playlists ?? []).filter((p) => p.id !== id),
      }));
    },
    [updateStore]
  );

  const toggleUnitInQuickPlaylist = useCallback(
    (unitId: string): boolean => {
      let added = false;
      updateStore((prev) => {
        const list = prev.playlists ?? [];
        const now = Date.now();
        if (list.length === 0) {
          added = true;
          return {
            ...prev,
            playlists: [
              {
                id: "pl-default",
                name: "Çalışma Listem",
                unitIds: [unitId],
                createdAt: now,
                updatedAt: now,
              },
            ],
          };
        }
        const first = list[0];
        const exists = first.unitIds.includes(unitId);
        added = !exists;
        const nextIds = exists
          ? first.unitIds.filter((u) => u !== unitId)
          : [...first.unitIds, unitId];
        return {
          ...prev,
          playlists: list.map((p, i) =>
            i === 0 ? { ...p, unitIds: nextIds, updatedAt: now } : p
          ),
        };
      });
      return added;
    },
    [updateStore]
  );

  const importStoreObject = useCallback((rawStore: Partial<ProgressStore>): boolean => {
    if (!rawStore || typeof rawStore !== "object" || !rawStore.units) {
      return false;
    }
    const clean = sanitizeStore(rawStore);
    writeStore(clean);
    setStore(clean);
    return true;
  }, []);

  const importProgressJson = useCallback(
    (rawText: string): boolean => {
      try {
        const parsed = JSON.parse(rawText) as
          | Partial<ProgressStore>
          | { app?: string; store?: Partial<ProgressStore> };
        if (
          parsed &&
          typeof parsed === "object" &&
          "store" in parsed &&
          parsed.store
        ) {
          return importStoreObject(parsed.store);
        }
        return importStoreObject(parsed as Partial<ProgressStore>);
      } catch {
        return false;
      }
    },
    [importStoreObject]
  );

  const resetAllProgress = useCallback(
    (keepProfile = true) => {
      const fresh = createEmptyStore();
      fresh.selectedGrade = store.selectedGrade ?? 9;
      fresh.readingScale = store.readingScale ?? "md";
      fresh.settings = store.settings ?? defaultSettings();
      if (keepProfile && store.profile) {
        fresh.profile = store.profile;
      }
      writeStore(fresh);
      setStore(fresh);
    },
    [store.selectedGrade, store.readingScale, store.settings, store.profile]
  );

  return {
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
  };
}
