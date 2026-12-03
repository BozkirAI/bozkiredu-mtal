export interface ManifestUnitMeta {
  id: string;
  unitNumber: number;
  title: string;
  estimatedMinutes: number;
  path: string;
}

export interface ManifestSubject {
  slug: string;
  name: string;
  units: ManifestUnitMeta[];
}

export interface ManifestField {
  slug: string;
  name: string;
  subjects: ManifestSubject[];
}

export interface ManifestGrade {
  grade: number;
  label: string;
  fields: ManifestField[];
}

export interface Manifest {
  schemaVersion: string;
  scope: string;
  grades: ManifestGrade[];
}

export interface RawSummaryCard {
  heading: string;
  coreIdea: string;
  bulletPoints?: string[];
  examTip: string;
  commonMistake?: string;
  commonMistakes?: string[];
  codeExample?: string;
  textDiagram?: string;
}

export interface NormalizedSummaryCard {
  index: number;
  heading: string;
  coreIdea: string;
  bulletPoints: string[];
  examTip: string;
  mistakes: string[];
  codeExample?: string;
  textDiagram?: string;
}

export interface QuickCheckQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface RawUnit {
  id: string;
  grade: number;
  field: string;
  subject: string;
  unitNumber: number;
  title: string;
  estimatedMinutes: number;
  summaryCards: RawSummaryCard[];
  quickCheck: QuickCheckQuestion[];
}

export interface NormalizedUnit {
  id: string;
  grade: number;
  field: string;
  subject: string;
  unitNumber: number;
  title: string;
  estimatedMinutes: number;
  summaryCards: NormalizedSummaryCard[];
  quickCheck: QuickCheckQuestion[];
}

export interface FlatSubjectRef {
  key: string;
  grade: number;
  gradeLabel: string;
  fieldSlug: string;
  fieldName: string;
  subjectSlug: string;
  subjectName: string;
  units: ManifestUnitMeta[];
  totalMinutes: number;
  searchText: string;
}

export interface FlatUnitRef {
  id: string;
  grade: number;
  gradeLabel: string;
  fieldSlug: string;
  fieldName: string;
  subjectSlug: string;
  subjectName: string;
  subjectKey: string;
  unitNumber: number;
  title: string;
  estimatedMinutes: number;
  path: string;
  prevUnitId: string | null;
  nextUnitId: string | null;
  searchText: string;
}

export interface CurriculumIndex {
  manifest: Manifest;
  subjects: FlatSubjectRef[];
  subjectsByKey: Map<string, FlatSubjectRef>;
  units: FlatUnitRef[];
  unitsById: Map<string, FlatUnitRef>;
  grades: number[];
}

export interface MockExamRecord {
  id: string;
  subjectKey: string;
  score: number;
  total: number;
  unitNumbers: number[];
  date: number;
}

export type ReadingScale = "sm" | "md" | "lg";

export type ThemePresetId =
  | "bw-light"
  | "bw-dark"
  | "paper"
  | "midnight"
  | "terminal"
  | "nordic"
  | "forest"
  | "latte"
  | "slate"
  | "amber";

export interface UserProfile {
  firstName: string;
  lastName: string;
  school?: string;
  branch?: string;
  onboardedAt: number;
}

export type HighGraphicsMode = "off" | "hg-dark" | "hg-light";

export interface AppSettings {
  animationsEnabled: boolean;
  visualEffectsEnabled: boolean;
  themePreset: ThemePresetId;
  highGraphicsMode?: HighGraphicsMode;
}

export interface UnitProgress {
  understoodCards: number[];
  totalCardsSeen?: number;
  masteredFlashcards: number[];
  bookmarkedCards?: number[];
  cardNotes?: Record<number, string>;
  matchingCompleted: boolean;
  matchingBestAccuracy?: number;
  trueFalseBestScore?: number;
  fillBlankBestScore?: number;
  quizBestScore?: number;
  quizLastScore?: number;
  quizWrongIndices?: number[];
  updatedAt: number;
}

export interface PomodoroStats {
  completedSessions: number;
  totalFocusMinutes: number;
  lastCompletedAt?: number;
}

export interface ExamScheduleItem {
  id: string;
  title: string;
  subjectKey: string;
  subjectName: string;
  grade: number;
  dateIso: string; // YYYY-MM-DD
  unitNumbers: number[];
  note?: string;
}

export interface SprintRecord {
  id: string;
  grade: number | "ALL";
  score: number;
  correct: number;
  total: number;
  bestStreak: number;
  date: number;
}

export interface StudyPlaylist {
  id: string;
  name: string;
  unitIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface StoredPdfMeta {
  id: string;
  name: string;
  size: number;
  grade: number;
  subjectLabel: string;
  note: string;
  addedAt: number;
}

export interface ExportedPdfEntry extends StoredPdfMeta {
  dataBase64: string;
}

export interface ProgressStore {
  version: 1;
  profile?: UserProfile;
  settings?: AppSettings;
  units: Record<string, UnitProgress>;
  customUnits?: RawUnit[];
  lastVisitedUnitId?: string;
  lastVisitedAt?: number;
  selectedGrade?: number;
  readingScale?: ReadingScale;
  mockExams?: MockExamRecord[];
  examSchedule?: ExamScheduleItem[];
  playlists?: StudyPlaylist[];
  sprintBestScore?: number;
  sprintHistory?: SprintRecord[];
  dailyActivity?: Record<string, number>;
  pomodoro?: PomodoroStats;
}

export interface PortableBackupBundle {
  app: "BozkırEdu";
  exportedAt: string;
  store: ProgressStore;
  pdfs?: ExportedPdfEntry[];
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  letter: string;
  grade: number;
  field: string;
  subject: string;
  subjectSlug: string;
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  cardIndex: number;
}

export type UnitTabId = "ozet" | "kartlar" | "eslestirme" | "etkinlik" | "test";
