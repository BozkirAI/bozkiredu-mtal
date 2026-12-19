import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ClipboardCheck, Printer, X } from "lucide-react";
import {
  generateFillBlankItems,
  generateTrueFalseItems,
} from "../../lib/activities";
import type { NormalizedUnit, UserProfile } from "../../types/curriculum";

interface WorksheetPrintModalProps {
  open: boolean;
  unit: NormalizedUnit;
  profile?: UserProfile;
  onClose: () => void;
}

type SheetMode = "exam" | "summary";

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function WorksheetPrintModal({
  open,
  unit,
  profile,
  onClose,
}: WorksheetPrintModalProps) {
  const [sheetMode, setSheetMode] = useState<SheetMode>("exam");
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [answerKeyNewPage, setAnswerKeyNewPage] = useState(false);

  const tfItems = useMemo(() => generateTrueFalseItems(unit).slice(0, 8), [unit]);
  const fillItems = useMemo(() => generateFillBlankItems(unit).slice(0, 6), [unit]);

  // Word bank for Fill-in-the-blank section (sorted alphabetically)
  const wordBank = useMemo(
    () =>
      [...fillItems.map((i) => i.answer)].sort((a, b) =>
        a.localeCompare(b, "tr-TR")
      ),
    [fillItems]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handlePrint = () => {
    document.body.dataset.printSheet = "worksheet";
    const cleanup = () => {
      delete document.body.dataset.printSheet;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.setTimeout(() => {
      window.print();
      // Safety fallback in case browser doesn't fire afterprint
      window.setTimeout(cleanup, 1500);
    }, 60);
  };

  if (!open) return null;

  const fullName = profile
    ? `${profile.firstName}${profile.lastName ? ` ${profile.lastName}` : ""}`
    : "";
  const todayText = new Date().toLocaleDateString("tr-TR");

  const printableBody = (
    <div className="space-y-5 font-sans text-black">
      {/* Official A4 Exam / Worksheet Header */}
      <div className="border-2 border-black p-3.5">
        <div className="flex items-start justify-between gap-4 border-b border-black pb-2.5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider">
              BozkırEdu · MTAL {unit.grade}. Sınıf · {unit.subject}
            </div>
            <h1 className="mt-0.5 text-lg font-extrabold leading-snug">
              Ünite {unit.unitNumber}: {unit.title} —{" "}
              {sheetMode === "exam"
                ? "Yazılı Çalışma Kâğıdı"
                : "Konu Özeti Ders Notu"}
            </h1>
          </div>
          <div className="shrink-0 text-right text-[11px]">
            <div>Tarih: {todayText}</div>
            {sheetMode === "exam" && (
              <div className="mt-1 border border-black px-2 py-0.5 font-bold">
                Puan: ____ / 100
              </div>
            )}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-3 text-xs">
          <div>
            <strong>Ad Soyad:</strong>{" "}
            {fullName ? fullName : "_______________________"}
          </div>
          <div>
            <strong>Sınıf / No:</strong> {unit.grade} / _______
          </div>
          <div>
            <strong>Okul:</strong>{" "}
            {profile?.school ? profile.school : "_________________"}
          </div>
        </div>
      </div>

      {/* MODE A: EXAM WORKSHEET */}
      {sheetMode === "exam" && (
        <>
          {/* Section 1: Multiple Choice */}
          <section className="space-y-3">
            <h2 className="border-b-2 border-black pb-1 text-sm font-extrabold uppercase tracking-wide">
              Bölüm A — Çoktan Seçmeli Sorular ({unit.quickCheck.length} Soru)
            </h2>
            <ol className="space-y-3 text-xs leading-relaxed">
              {unit.quickCheck.map((q, idx) => (
                <li key={idx} className="print-avoid-break space-y-1.5">
                  <div className="whitespace-pre-line font-bold">
                    {idx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 gap-1 pl-4 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx}>
                        <strong>{OPTION_LETTERS[oIdx]})</strong> {opt}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Section 2: True / False */}
          {tfItems.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="border-b-2 border-black pb-1 text-sm font-extrabold uppercase tracking-wide">
                Bölüm B — Doğru / Yanlış (Hata Avı) ({tfItems.length} İfade)
              </h2>
              <p className="text-[11px]">
                Aşağıdaki ifadelerin başına doğru ise <strong>(D)</strong>,
                yanlış / tuzak ise <strong>(Y)</strong> yazınız.
              </p>
              <ol className="space-y-1.5 text-xs leading-relaxed">
                {tfItems.map((item, idx) => (
                  <li
                    key={item.id}
                    className="print-avoid-break flex items-start gap-2"
                  >
                    <span className="shrink-0 font-mono font-bold">
                      ( &nbsp;&nbsp; )
                    </span>
                    <span>
                      <strong>{idx + 1}.</strong> {item.statement}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Section 3: Fill in the Blank */}
          {fillItems.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="border-b-2 border-black pb-1 text-sm font-extrabold uppercase tracking-wide">
                Bölüm C — Boşluk Doldurma ({fillItems.length} Cümle)
              </h2>
              <div className="border border-black p-2 text-[11px]">
                <strong>Kelime Bankası:</strong> {wordBank.join("  ·  ")}
              </div>
              <ol className="space-y-2 text-xs leading-relaxed">
                {fillItems.map((item, idx) => (
                  <li key={item.id} className="print-avoid-break">
                    <strong>{idx + 1}.</strong> {item.before}
                    <span className="inline-block min-w-[85px] border-b border-black px-2 text-center">
                      &nbsp;
                    </span>
                    {item.after}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Answer Key Box at End of Sheet */}
          {includeAnswerKey && (
            <section
              className={`print-avoid-break border-2 border-dashed border-black p-3.5 ${
                answerKeyNewPage ? "print-page-break" : "mt-6"
              }`}
            >
              <div className="mb-2 flex items-center justify-between border-b border-black pb-1">
                <h2 className="text-xs font-extrabold uppercase tracking-wider">
                  Cevap Anahtarı (Kesip Ayırabilirsiniz)
                </h2>
                <span className="text-[10px]">
                  Ünite {unit.unitNumber} · {unit.subject}
                </span>
              </div>

              <div className="space-y-2 text-[11px] leading-relaxed">
                <div>
                  <strong>Bölüm A (Test):</strong>{" "}
                  {unit.quickCheck
                    .map((q, idx) => `${idx + 1}-${OPTION_LETTERS[q.correctIndex]}`)
                    .join("   ")}
                </div>

                {tfItems.length > 0 && (
                  <div>
                    <strong>Bölüm B (D/Y):</strong>{" "}
                    {tfItems
                      .map((item, idx) => `${idx + 1}-${item.isTrue ? "D" : "Y"}`)
                      .join("   ")}
                  </div>
                )}

                {fillItems.length > 0 && (
                  <div>
                    <strong>Bölüm C (Boşluk):</strong>{" "}
                    {fillItems
                      .map((item, idx) => `${idx + 1}) ${item.answer}`)
                      .join("   ·   ")}
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* MODE B: SUMMARY STUDY SHEET */}
      {sheetMode === "summary" && (
        <div className="space-y-3.5">
          {unit.summaryCards.map((card) => (
            <article
              key={card.index}
              className="print-avoid-break border border-black p-3.5 text-xs leading-relaxed"
            >
              <h2 className="border-b border-black pb-1 text-sm font-extrabold">
                {card.index + 1}. {card.heading}
              </h2>
              <p className="mt-2">{card.coreIdea}</p>

              {card.bulletPoints.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {card.bulletPoints.map((bp, i) => (
                    <li key={i}>{bp}</li>
                  ))}
                </ul>
              )}

              {card.codeExample && (
                <pre className="mt-2 border border-black p-2 font-mono text-[10px] leading-snug">
                  {card.codeExample}
                </pre>
              )}

              {card.textDiagram && (
                <pre className="mt-2 border border-black p-2 font-mono text-[10px] leading-snug">
                  {card.textDiagram}
                </pre>
              )}

              <div className="mt-2 border-l-2 border-black pl-2.5 text-[11px]">
                <strong>Sınavda Nasıl Çıkar?</strong> {card.examTip}
              </div>

              {card.mistakes.length > 0 && (
                <div className="mt-1.5 text-[11px]">
                  <strong>Sık Yapılan Hata:</strong> {card.mistakes.join(" | ")}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* A4 Worksheet Footer */}
      <footer className="print-avoid-break mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-black pt-2 text-[9px] leading-snug text-black">
        <span>
          BozkırEdu MTAL ile oluşturulmuş bağımsız çalışma kâğıdıdır; resmi MEB sınav belgesi değildir.
        </span>
        <span className="text-right">
          Kaynak: mtal.bozkiredu.org | Hazırlayan: Deniz Çınar Güven - BozkırEdu/BozkırAI
        </span>
      </footer>
    </div>
  );

  return (
    <>
      {/* Modal overlay (hidden in print) */}
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="worksheet-modal-title"
        onClick={onClose}
      >
        <div
          className="flex max-h-[90dvh] w-full max-w-4xl flex-col border-2"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-page)",
            color: "var(--ink-primary)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal header */}
          <div
            className="flex items-center justify-between gap-3 border-b px-5 py-4"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div>
              <h2
                id="worksheet-modal-title"
                className="text-base font-extrabold sm:text-lg"
              >
                A4 Çalışma Kâğıdı & PDF Baskı
              </h2>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Siyah-beyaz fotokopi dostu, temiz A4 çıktı veya tarayıcıdan PDF kaydetme
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Options bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSheetMode("exam")}
                className={`pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                  sheetMode === "exam" ? "btn-ink" : "btn-outline"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Yazılı Çalışma Kâğıdı (Test + D/Y + Boşluk)</span>
              </button>
              <button
                type="button"
                onClick={() => setSheetMode("summary")}
                className={`pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                  sheetMode === "summary" ? "btn-ink" : "btn-outline"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Konu Özeti Ders Notu</span>
              </button>
            </div>

            {sheetMode === "exam" && (
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeAnswerKey}
                    onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  />
                  <span>Cevap anahtarı ekle</span>
                </label>
                {includeAnswerKey && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={answerKeyNewPage}
                      onChange={(e) => setAnswerKeyNewPage(e.target.checked)}
                    />
                    <span>Ayrı sayfada başlat</span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Live A4 black-on-white preview */}
          <div
            className="thin-scroll flex-1 overflow-y-auto p-4 sm:p-6"
            style={{ backgroundColor: "var(--surface-elevated)" }}
          >
            <div className="mx-auto max-w-[760px] border border-black bg-white p-6 shadow-sm sm:p-8">
              {printableBody}
            </div>
          </div>

          {/* Footer actions */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Yazdır penceresinde hedefi “PDF olarak kaydet” seçerek dijital PDF alabilirsin.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="pressable btn-subtle px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="pressable btn-ink inline-flex items-center gap-2 px-5 py-2 text-xs font-bold sm:text-sm"
              >
                <Printer className="h-4 w-4" />
                <span>A4 Yazdır / PDF Kaydet</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated clean A4 sheet portal rendered ONLY during @media print */}
      {createPortal(
        <div className="print-only-sheet">{printableBody}</div>,
        document.body
      )}
    </>
  );
}
