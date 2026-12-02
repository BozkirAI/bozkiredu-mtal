import type {
  CurriculumIndex,
  FlatSubjectRef,
  FlatUnitRef,
  GlossaryEntry,
  Manifest,
  NormalizedSummaryCard,
  NormalizedUnit,
  RawSummaryCard,
  RawUnit,
} from "../types/curriculum";

const MAX_CACHED_UNITS = 12; // LRU cap to keep RAM usage flat on school PCs
let cachedIndex: CurriculumIndex | null = null;
let cachedGlossary: GlossaryEntry[] | null = null;
const unitCache = new Map<string, NormalizedUnit>();

export function toPublicUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || "./";
  const cleaned = relPath.replace(/^\/+/, "").replace(/^public\//, "");
  return `${base.endsWith("/") ? base : `${base}/`}${cleaned}`;
}

export function normalizeTurkish(text: string): string {
  return text.toLocaleLowerCase("tr-TR").trim();
}

export function makeSubjectKey(
  grade: number,
  fieldSlug: string,
  subjectSlug: string
): string {
  return `${grade}/${fieldSlug}/${subjectSlug}`;
}

export function normalizeCard(
  card: RawSummaryCard,
  index: number
): NormalizedSummaryCard {
  const mistakes: string[] = [];
  if (typeof card.commonMistake === "string" && card.commonMistake.trim()) {
    mistakes.push(card.commonMistake.trim());
  }
  if (Array.isArray(card.commonMistakes)) {
    for (const item of card.commonMistakes) {
      if (typeof item === "string" && item.trim()) {
        mistakes.push(item.trim());
      }
    }
  }

  const bulletPoints = Array.isArray(card.bulletPoints)
    ? card.bulletPoints
        .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
        .map((b) => b.trim())
    : [];

  return {
    index,
    heading: card.heading.trim(),
    coreIdea: card.coreIdea.trim(),
    bulletPoints,
    examTip: card.examTip.trim(),
    mistakes,
    codeExample: card.codeExample?.trim() ? card.codeExample : undefined,
    textDiagram: card.textDiagram?.trim() ? card.textDiagram : undefined,
  };
}

export function normalizeRawUnit(raw: RawUnit): NormalizedUnit {
  return {
    id: raw.id,
    grade: raw.grade,
    field: raw.field,
    subject: raw.subject,
    unitNumber: raw.unitNumber,
    title: raw.title,
    estimatedMinutes: raw.estimatedMinutes,
    summaryCards: raw.summaryCards.map((c, idx) => normalizeCard(c, idx)),
    quickCheck: raw.quickCheck,
  };
}

function buildCurriculumIndex(manifest: Manifest): CurriculumIndex {
  const subjects: FlatSubjectRef[] = [];
  const subjectsByKey = new Map<string, FlatSubjectRef>();
  const units: FlatUnitRef[] = [];
  const unitsById = new Map<string, FlatUnitRef>();
  const grades: number[] = [];

  for (const gradeEntry of manifest.grades) {
    grades.push(gradeEntry.grade);
    for (const fieldEntry of gradeEntry.fields) {
      for (const subjectEntry of fieldEntry.subjects) {
        const sortedUnits = [...subjectEntry.units].sort(
          (a, b) => a.unitNumber - b.unitNumber
        );
        const subjectKey = makeSubjectKey(
          gradeEntry.grade,
          fieldEntry.slug,
          subjectEntry.slug
        );
        const totalMinutes = sortedUnits.reduce(
          (sum, u) => sum + u.estimatedMinutes,
          0
        );

        const subjectRef: FlatSubjectRef = {
          key: subjectKey,
          grade: gradeEntry.grade,
          gradeLabel: gradeEntry.label,
          fieldSlug: fieldEntry.slug,
          fieldName: fieldEntry.name,
          subjectSlug: subjectEntry.slug,
          subjectName: subjectEntry.name,
          units: sortedUnits,
          totalMinutes,
          searchText: normalizeTurkish(
            `${gradeEntry.grade}. sınıf ${fieldEntry.name} ${subjectEntry.name}`
          ),
        };
        subjects.push(subjectRef);
        subjectsByKey.set(subjectKey, subjectRef);

        sortedUnits.forEach((u, idx) => {
          const prevUnitId = idx > 0 ? sortedUnits[idx - 1].id : null;
          const nextUnitId =
            idx < sortedUnits.length - 1 ? sortedUnits[idx + 1].id : null;

          const unitRef: FlatUnitRef = {
            id: u.id,
            grade: gradeEntry.grade,
            gradeLabel: gradeEntry.label,
            fieldSlug: fieldEntry.slug,
            fieldName: fieldEntry.name,
            subjectSlug: subjectEntry.slug,
            subjectName: subjectEntry.name,
            subjectKey,
            unitNumber: u.unitNumber,
            title: u.title,
            estimatedMinutes: u.estimatedMinutes,
            path: u.path,
            prevUnitId,
            nextUnitId,
            searchText: normalizeTurkish(
              `${gradeEntry.grade}. sınıf ${fieldEntry.name} ${subjectEntry.name} ünite ${u.unitNumber} ${u.title}`
            ),
          };
          units.push(unitRef);
          unitsById.set(u.id, unitRef);
        });
      }
    }
  }

  return {
    manifest,
    subjects,
    subjectsByKey,
    units,
    unitsById,
    grades,
  };
}

export async function loadCurriculumIndex(): Promise<CurriculumIndex> {
  if (cachedIndex) return cachedIndex;

  const response = await fetch(toPublicUrl("public/data/manifest.json"));
  if (!response.ok) {
    throw new Error(`Müfredat indeksi yüklenemedi (HTTP ${response.status}).`);
  }
  const manifest = (await response.json()) as Manifest;
  cachedIndex = buildCurriculumIndex(manifest);
  return cachedIndex;
}

export async function loadUnitData(relPath: string): Promise<NormalizedUnit> {
  const existing = unitCache.get(relPath);
  if (existing) {
    // Refresh LRU recency
    unitCache.delete(relPath);
    unitCache.set(relPath, existing);
    return existing;
  }

  const response = await fetch(toPublicUrl(relPath));
  if (!response.ok) {
    throw new Error(`Ünite verisi yüklenemedi (HTTP ${response.status}).`);
  }
  const raw = (await response.json()) as RawUnit;
  const normalized = normalizeRawUnit(raw);

  if (unitCache.size >= MAX_CACHED_UNITS) {
    const oldestKey = unitCache.keys().next().value;
    if (oldestKey) unitCache.delete(oldestKey);
  }
  unitCache.set(relPath, normalized);
  return normalized;
}

export function getUnitCacheSize(): number {
  return unitCache.size;
}

export function clearUnitMemoryCache(): number {
  const cleared = unitCache.size;
  unitCache.clear();
  cachedGlossary = null;
  return cleared;
}

export async function loadGlossary(): Promise<GlossaryEntry[]> {
  if (cachedGlossary) return cachedGlossary;
  const res = await fetch(toPublicUrl("glossary.json"));
  if (!res.ok) {
    throw new Error(`Sözlük yüklenemedi (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { entries?: GlossaryEntry[] };
  cachedGlossary = Array.isArray(data.entries) ? data.entries : [];
  return cachedGlossary;
}
