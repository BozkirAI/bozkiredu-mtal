import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookA,
  Download,
  Search,
  X,
} from "lucide-react";
import { loadGlossary, normalizeTurkish } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type { CurriculumIndex, GlossaryEntry } from "../types/curriculum";

interface GlossaryViewProps {
  index: CurriculumIndex;
  initialGrade?: number;
  onNavigate: (route: AppRoute) => void;
}

const TR_ALPHABET = [
  "A",
  "B",
  "C",
  "Ç",
  "D",
  "E",
  "F",
  "G",
  "Ğ",
  "H",
  "I",
  "İ",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "Ö",
  "P",
  "R",
  "S",
  "Ş",
  "T",
  "U",
  "Ü",
  "V",
  "W",
  "X",
  "Y",
  "Z",
  "#",
] as const;

const PAGE_SIZE = 40;

export function GlossaryView({
  index,
  initialGrade,
  onNavigate,
}: GlossaryViewProps) {
  const [entries, setEntries] = useState<GlossaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selectedLetter, setSelectedLetter] = useState<string>("ALL");
  const [selectedGrade, setSelectedGrade] = useState<number | "ALL">(
    initialGrade ?? "ALL"
  );
  const [selectedSubject, setSelectedSubject] = useState<string>("ALL");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadGlossary()
      .then((list) => {
        if (cancelled) return;
        setEntries(list);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Sözlük yüklenemedi.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Subjects available for the active grade filter
  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of index.subjects) {
      if (selectedGrade !== "ALL" && s.grade !== selectedGrade) continue;
      map.set(s.subjectSlug, s.subjectName);
    }
    return Array.from(map.entries()).sort((a, b) =>
      a[1].localeCompare(b[1], "tr-TR")
    );
  }, [index.subjects, selectedGrade]);

  // Reset subject filter if grade changed and subject no longer matches
  useEffect(() => {
    if (
      selectedSubject !== "ALL" &&
      !subjectOptions.some(([slug]) => slug === selectedSubject)
    ) {
      setSelectedSubject("ALL");
    }
  }, [selectedGrade, selectedSubject, subjectOptions]);

  // Base list filtered by grade + subject + search (for letter counts)
  const preLetterEntries = useMemo(() => {
    const normQ = normalizeTurkish(query);
    return entries.filter((e) => {
      if (selectedGrade !== "ALL" && e.grade !== selectedGrade) return false;
      if (selectedSubject !== "ALL" && e.subjectSlug !== selectedSubject) {
        return false;
      }
      if (!normQ) return true;
      return (
        normalizeTurkish(e.term).includes(normQ) ||
        normalizeTurkish(e.definition).includes(normQ) ||
        normalizeTurkish(e.subject).includes(normQ)
      );
    });
  }, [entries, selectedGrade, selectedSubject, query]);

  const letterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of preLetterEntries) {
      counts.set(e.letter, (counts.get(e.letter) ?? 0) + 1);
    }
    return counts;
  }, [preLetterEntries]);

  const filteredEntries = useMemo(() => {
    if (selectedLetter === "ALL") return preLetterEntries;
    return preLetterEntries.filter((e) => e.letter === selectedLetter);
  }, [preLetterEntries, selectedLetter]);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [query, selectedLetter, selectedGrade, selectedSubject]);

  const visibleEntries = filteredEntries.slice(0, visibleLimit);

  const handleDownloadFilteredJson = () => {
    const blob = new Blob([JSON.stringify(filteredEntries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bozkiredu-sozluk-${selectedGrade === "ALL" ? "tum" : selectedGrade}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kampüse dön</span>
        </button>

        {!loading && filteredEntries.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadFilteredJson}
            className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            title="Filtrelenmiş kavram sözlüğünü JSON olarak indir"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Sözlüğü JSON İndir ({filteredEntries.length})</span>
          </button>
        )}
      </div>

      <header
        className="mb-6 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              <BookA className="h-4 w-4" />
              <span>31 Ders · 184 Ünite · Otomatik Teknik Terimler</span>
            </div>
            <h1 className="text-3xl tracking-tight sm:text-4xl">
              <span className="brand-light">A–Z Bilişim </span>
              <span className="brand-emphasis">Kavram Sözlüğü</span>
            </h1>
            <p
              className="prose-measure text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Tüm MTAL Bilişim ve Mesleki Gelişim ünitelerindeki kavram başlıklarını harf, sınıf veya ders bazında anında ara ve ilgili konuya tek tıkla geç.
            </p>
          </div>

          <div className="text-right">
            <div className="text-2xl font-extrabold tabular-nums sm:text-3xl">
              {filteredEntries.length}
            </div>
            <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
              eşleşen kavram
            </div>
          </div>
        </div>
      </header>

      {/* Search + Grade + Subject filters */}
      <section
        aria-label="Sözlük filtreleri"
        className="mb-6 space-y-4 border p-4 sm:p-5"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Kavram, kısaltma veya açıklama ara (örn. VLAN, SQL, Algoritma...)"
              className="w-full border py-2 pl-9 pr-9 text-sm outline-none"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
              aria-label="Kavram sözlüğünde ara"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1"
                aria-label="Aramayı temizle"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:col-span-3">
            {(["ALL", 9, 10, 11, 12] as const).map((g) => {
              const active = selectedGrade === g;
              return (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`pressable flex-1 px-2 py-2 text-xs font-bold ${
                    active ? "btn-ink" : "btn-subtle"
                  }`}
                  aria-pressed={active}
                >
                  {g === "ALL" ? "Tümü" : `${g}.`}
                </button>
              );
            })}
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Ders filtresi"
              className="w-full border px-3 py-2 text-sm font-medium outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="ALL">Tüm Dersler ({subjectOptions.length})</option>
              {subjectOptions.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Turkish A-Z Letter Bar */}
        <div
          role="group"
          aria-label="Harf filtresi"
          className="flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            onClick={() => setSelectedLetter("ALL")}
            className={`pressable px-2.5 py-1 text-xs font-bold ${
              selectedLetter === "ALL" ? "btn-ink" : "btn-subtle"
            }`}
          >
            Tümü
          </button>
          {TR_ALPHABET.map((letter) => {
            const count = letterCounts.get(letter) ?? 0;
            const active = selectedLetter === letter;
            return (
              <button
                key={letter}
                type="button"
                disabled={count === 0 && !active}
                onClick={() => setSelectedLetter(letter)}
                title={
                  count > 0 ? `${letter} harfi: ${count} kavram` : `${letter}: 0`
                }
                className={`pressable min-w-[2rem] px-1.5 py-1 text-xs font-bold tabular-nums ${
                  active ? "btn-ink" : "btn-subtle"
                } disabled:cursor-not-allowed disabled:opacity-35`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </section>

      {loading && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-36 border"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            />
          ))}
        </div>
      )}

      {error && (
        <div
          className="border-2 border-dashed p-6 text-sm"
          style={{ borderColor: "var(--border-strong)" }}
        >
          {error}
        </div>
      )}

      {!loading && !error && filteredEntries.length === 0 && (
        <div
          className="border border-dashed p-10 text-center text-sm"
          style={{
            borderColor: "var(--border-strong)",
            color: "var(--ink-secondary)",
          }}
        >
          Bu filtrelerle eşleşen kavram bulunamadı. Harf veya arama filtresini temizleyebilirsin.
        </div>
      )}

      {!loading && !error && visibleEntries.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {visibleEntries.map((entry) => (
              <article
                key={`${entry.unitId}-${entry.cardIndex}`}
                className="cv-card surface-card flex flex-col justify-between p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                    <span
                      className="px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--inv-bg)",
                        color: "var(--inv-ink)",
                      }}
                    >
                      {entry.letter}
                    </span>
                    <span style={{ color: "var(--ink-muted)" }}>
                      {entry.grade}. Sınıf · {entry.subject} · Ünite{" "}
                      {entry.unitNumber}
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold leading-snug tracking-tight sm:text-lg">
                    {entry.term}
                  </h2>

                  <p
                    className="text-xs leading-relaxed sm:text-sm"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    {entry.definition}
                  </p>
                </div>

                <div
                  className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-xs"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <span
                    className="truncate"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {entry.unitTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        kind: "unit",
                        unitId: entry.unitId,
                        tab: "ozet",
                        cardIndex: entry.cardIndex,
                      })
                    }
                    className="pressable btn-outline inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-xs font-bold"
                  >
                    <span>Üniteye git</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {visibleLimit < filteredEntries.length && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="pressable btn-ink px-6 py-2.5 text-sm font-bold"
              >
                Daha fazla kavram göster ({filteredEntries.length - visibleLimit}{" "}
                kaldı)
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
