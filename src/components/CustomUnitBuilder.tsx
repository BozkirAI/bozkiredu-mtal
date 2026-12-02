import { useState } from "react";
import { Download, Plus, Save, Trash2, X } from "lucide-react";
import type { QuickCheckQuestion, RawUnit } from "../types/curriculum";

interface CustomUnitBuilderProps {
  defaultGrade: number;
  onSaveUnit: (unit: RawUnit) => { ok: boolean; error?: string };
  onClose: () => void;
}

interface DraftCard {
  heading: string;
  coreIdea: string;
  examTip: string;
  commonMistake: string;
  codeExample: string;
}

function emptyCard(): DraftCard {
  return {
    heading: "",
    coreIdea: "",
    examTip: "",
    commonMistake: "",
    codeExample: "",
  };
}

function emptyQuestion(): QuickCheckQuestion {
  return {
    question: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    explanation: "",
  };
}

export function CustomUnitBuilder({
  defaultGrade,
  onSaveUnit,
  onClose,
}: CustomUnitBuilderProps) {
  const [grade, setGrade] = useState(defaultGrade || 9);
  const [subject, setSubject] = useState("");
  const [unitNumber, setUnitNumber] = useState(1);
  const [title, setTitle] = useState("");
  const [cards, setCards] = useState<DraftCard[]>([emptyCard()]);
  const [questions, setQuestions] = useState<QuickCheckQuestion[]>([
    emptyQuestion(),
  ]);
  const [error, setError] = useState<string | null>(null);

  const buildRawUnit = (): RawUnit | null => {
    if (!subject.trim() || !title.trim()) {
      setError("Ders adı ve ünite başlığı zorunludur.");
      return null;
    }

    const validCards = cards
      .filter((c) => c.heading.trim() && c.coreIdea.trim())
      .map((c) => ({
        heading: c.heading.trim(),
        coreIdea: c.coreIdea.trim(),
        bulletPoints: [],
        examTip:
          c.examTip.trim() || "Bu konunun temel tanımını ve kullanımını bil.",
        commonMistake: c.commonMistake.trim() || undefined,
        codeExample: c.codeExample.trim() || undefined,
      }));

    if (validCards.length === 0) {
      setError("En az 1 konu kartında Başlık ve Konunun Özü alanlarını doldur.");
      return null;
    }

    const validQuestions: QuickCheckQuestion[] = questions
      .filter(
        (q) =>
          q.question.trim() &&
          q.options.every((o) => o.trim().length > 0)
      )
      .map((q) => ({
        question: q.question.trim(),
        options: [
          q.options[0].trim(),
          q.options[1].trim(),
          q.options[2].trim(),
          q.options[3].trim(),
        ] as [string, string, string, string],
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim() || "Doğru seçeneği tekrar incele.",
      }));

    const slug = `${grade}-${subject}-${title}`
      .toLocaleLowerCase("tr-TR")
      .replace(/[^a-z0-9çğıöşü]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);

    setError(null);
    return {
      id: `ozel-${slug}-${Date.now().toString(36)}`,
      grade,
      field: "Bilişim Teknolojileri",
      subject: subject.trim(),
      unitNumber,
      title: title.trim(),
      estimatedMinutes: Math.max(10, validCards.length * 5),
      summaryCards: validCards,
      quickCheck: validQuestions,
    };
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = buildRawUnit();
    if (!raw) return;
    const res = onSaveUnit(raw);
    if (!res.ok) {
      setError(res.error ?? "Ünite kaydedilemedi.");
      return;
    }
    onClose();
  };

  const handleDownloadJson = () => {
    const raw = buildRawUnit();
    if (!raw) return;
    const blob = new Blob([JSON.stringify(raw, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${raw.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 border-2 p-5 sm:p-6"
      style={{
        borderColor: "var(--border-strong)",
        backgroundColor: "var(--surface-page)",
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold">
            Sıfırdan Özel Ünite Notu Oluştur
          </h3>
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Kendi ders notunu yaz, kütüphanene kaydet veya JSON indirip sınıf arkadaşlarınla paylaş.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="pressable btn-subtle p-1.5"
          aria-label="Formu kapat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div
          className="border-l-4 px-3 py-2 text-xs font-bold"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          {error}
        </div>
      )}

      {/* Unit Metadata */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-bold">Sınıf</label>
          <select
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            className="w-full border px-2.5 py-2 text-sm outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            {[9, 10, 11, 12].map((g) => (
              <option key={g} value={g}>
                {g}. Sınıf
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold">Ünite No</label>
          <input
            type="number"
            min={1}
            max={30}
            value={unitNumber}
            onChange={(e) => setUnitNumber(Math.max(1, Number(e.target.value) || 1))}
            className="w-full border px-2.5 py-2 text-sm outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--ink-primary)",
            }}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold">Ders Adı *</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Örn. Web Tabanlı Uygulama Geliştirme"
            className="w-full border px-3 py-2 text-sm outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--ink-primary)",
            }}
          />
        </div>

        <div className="sm:col-span-4">
          <label className="mb-1 block text-xs font-bold">Ünite Başlığı *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn. JavaScript DOM ve Olay Yönetimi"
            className="w-full border px-3 py-2 text-sm outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
              color: "var(--ink-primary)",
            }}
          />
        </div>
      </div>

      {/* Topic Summary Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider">
            Konu Kartları ({cards.length})
          </h4>
          <button
            type="button"
            onClick={() => setCards((prev) => [...prev, emptyCard()])}
            className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Konu Kartı Ekle</span>
          </button>
        </div>

        {cards.map((card, idx) => (
          <div
            key={idx}
            className="space-y-2.5 border p-4"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Konu #{idx + 1}</span>
              {cards.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setCards((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="pressable inline-flex items-center gap-1 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Sil</span>
                </button>
              )}
            </div>

            <input
              type="text"
              value={card.heading}
              onChange={(e) =>
                setCards((prev) =>
                  prev.map((c, i) =>
                    i === idx ? { ...c, heading: e.target.value } : c
                  )
                )
              }
              placeholder="Konu başlığı *"
              className="w-full border px-3 py-1.5 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            />

            <textarea
              rows={2}
              value={card.coreIdea}
              onChange={(e) =>
                setCards((prev) =>
                  prev.map((c, i) =>
                    i === idx ? { ...c, coreIdea: e.target.value } : c
                  )
                )
              }
              placeholder="Konunun özü (sade anlatım) *"
              className="w-full border px-3 py-1.5 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={card.examTip}
                onChange={(e) =>
                  setCards((prev) =>
                    prev.map((c, i) =>
                      i === idx ? { ...c, examTip: e.target.value } : c
                    )
                  )
                }
                placeholder="Sınavda nasıl çıkar? (isteğe bağlı)"
                className="w-full border px-3 py-1.5 text-xs outline-none"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-primary)",
                }}
              />
              <input
                type="text"
                value={card.commonMistake}
                onChange={(e) =>
                  setCards((prev) =>
                    prev.map((c, i) =>
                      i === idx ? { ...c, commonMistake: e.target.value } : c
                    )
                  )
                }
                placeholder="Sık yapılan hata (D/Y için isteğe bağlı)"
                className="w-full border px-3 py-1.5 text-xs outline-none"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-primary)",
                }}
              />
            </div>

            <textarea
              rows={2}
              value={card.codeExample}
              onChange={(e) =>
                setCards((prev) =>
                  prev.map((c, i) =>
                    i === idx ? { ...c, codeExample: e.target.value } : c
                  )
                )
              }
              placeholder="Kod örneği (isteğe bağlı)"
              className="w-full border px-3 py-1.5 font-mono text-xs outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            />
          </div>
        ))}
      </div>

      {/* Optional QuickCheck Questions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider">
            Test Soruları ({questions.length} — İsteğe bağlı)
          </h4>
          <button
            type="button"
            onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
            className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Soru Ekle</span>
          </button>
        </div>

        {questions.map((q, qIdx) => (
          <div
            key={qIdx}
            className="space-y-2 border p-3.5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Soru #{qIdx + 1}</span>
              <button
                type="button"
                onClick={() =>
                  setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                }
                className="pressable inline-flex items-center gap-1 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Sil</span>
              </button>
            </div>

            <input
              type="text"
              value={q.question}
              onChange={(e) =>
                setQuestions((prev) =>
                  prev.map((item, i) =>
                    i === qIdx ? { ...item, question: e.target.value } : item
                  )
                )
              }
              placeholder="Soru metni..."
              className="w-full border px-3 py-1.5 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={q.correctIndex === oIdx}
                    onChange={() =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === qIdx
                            ? { ...item, correctIndex: oIdx as 0 | 1 | 2 | 3 }
                            : item
                        )
                      )
                    }
                    title="Doğru seçenek olarak işaretle"
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) => {
                          if (i !== qIdx) return item;
                          const nextOpts: [string, string, string, string] = [
                            item.options[0],
                            item.options[1],
                            item.options[2],
                            item.options[3],
                          ];
                          nextOpts[oIdx] = e.target.value;
                          return { ...item, options: nextOpts };
                        })
                      )
                    }
                    placeholder={`${["A", "B", "C", "D"][oIdx]}) Seçenek`}
                    className="w-full border px-2.5 py-1 text-xs outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-page)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={handleDownloadJson}
          className="pressable btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold sm:text-sm"
        >
          <Download className="h-4 w-4" />
          <span>JSON İndir (Paylaş)</span>
        </button>
        <button
          type="submit"
          className="pressable btn-ink inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold sm:text-sm"
        >
          <Save className="h-4 w-4" />
          <span>Kütüphaneme Kaydet</span>
        </button>
      </div>
    </form>
  );
}
