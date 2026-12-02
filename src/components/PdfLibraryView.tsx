import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Eye,
  FileJson,
  FileText,
  FileUp,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  deleteStoredPdf,
  getPdfBlob,
  listStoredPdfs,
  savePdfFile,
} from "../lib/pdfDb";
import type { AppRoute } from "../lib/router";
import type { RawUnit, StoredPdfMeta } from "../types/curriculum";
import { CustomUnitBuilder } from "./CustomUnitBuilder";

interface PdfLibraryViewProps {
  customUnits: RawUnit[];
  selectedGrade: number;
  onNavigate: (route: AppRoute) => void;
  onAddCustomUnit: (unit: RawUnit) => { ok: boolean; error?: string };
  onDeleteCustomUnit: (unitId: string) => void;
  onExportFullJson: (includePdfs: boolean) => Promise<void>;
  onImportFullJsonFile: (file: File) => Promise<void>;
  onAnnounce: (msg: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfLibraryView({
  customUnits,
  selectedGrade,
  onNavigate,
  onAddCustomUnit,
  onDeleteCustomUnit,
  onExportFullJson,
  onImportFullJsonFile,
  onAnnounce,
}: PdfLibraryViewProps) {
  const reduced = useReducedMotion();
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const unitJsonInputRef = useRef<HTMLInputElement>(null);
  const backupJsonInputRef = useRef<HTMLInputElement>(null);

  const [pdfs, setPdfs] = useState<StoredPdfMeta[]>([]);
  const [loadingPdfs, setLoadingPdfs] = useState(true);
  const [grade, setGrade] = useState<number>(selectedGrade || 9);
  const [subjectLabel, setSubjectLabel] = useState("");
  const [note, setNote] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  // Embedded PDF viewer state (revokes Blob URL on close to keep RAM clean)
  const [viewer, setViewer] = useState<{
    meta: StoredPdfMeta;
    url: string;
  } | null>(null);

  const refreshPdfs = async () => {
    try {
      const list = await listStoredPdfs();
      setPdfs(list);
    } catch {
      setPdfs([]);
    } finally {
      setLoadingPdfs(false);
    }
  };

  useEffect(() => {
    refreshPdfs();
  }, []);

  useEffect(() => {
    return () => {
      if (viewer?.url) URL.revokeObjectURL(viewer.url);
    };
  }, [viewer]);

  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        URL.revokeObjectURL(viewer.url);
        setViewer(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewer]);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    let added = 0;
    let firstError: string | null = null;
    for (const file of files) {
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        continue;
      }
      try {
        await savePdfFile(file, grade, subjectLabel, note);
        added += 1;
      } catch (err: unknown) {
        if (!firstError) {
          firstError =
            err instanceof Error ? err.message : "PDF dosyası kaydedilemedi.";
        }
      }
    }

    e.target.value = "";
    setNote("");
    await refreshPdfs();

    const msg =
      added > 0
        ? `${added} adet PDF tarayıcı kütüphanene kaydedildi.`
        : firstError ?? "Lütfen geçerli bir .pdf dosyası seç.";
    setStatusMsg(msg);
    onAnnounce(msg);
  };

  const handleOpenPdf = async (meta: StoredPdfMeta) => {
    const blob = await getPdfBlob(meta.id);
    if (!blob) {
      setStatusMsg("PDF verisi okunamadı.");
      return;
    }
    if (viewer?.url) URL.revokeObjectURL(viewer.url);
    const url = URL.createObjectURL(blob);
    setViewer({ meta, url });
  };

  const handleDeletePdf = async (meta: StoredPdfMeta) => {
    await deleteStoredPdf(meta.id);
    if (viewer?.meta.id === meta.id) {
      URL.revokeObjectURL(viewer.url);
      setViewer(null);
    }
    await refreshPdfs();
    const msg = `"${meta.name}" kütüphaneden kaldırıldı.`;
    setStatusMsg(msg);
    onAnnounce(msg);
  };

  const handleImportUnitJson = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as RawUnit;
      const res = onAddCustomUnit(parsed);
      const msg = res.ok
        ? `"${parsed.title}" özel ünitesi localStorage'a eklendi.`
        : res.error ?? "Geçersiz ünite JSON dosyası.";
      setStatusMsg(msg);
      onAnnounce(msg);
    } catch {
      const msg = "JSON dosyası okunamadı.";
      setStatusMsg(msg);
      onAnnounce(msg);
    } finally {
      e.target.value = "";
    }
  };

  const handleDownloadUnitJson = (unit: RawUnit) => {
    const blob = new Blob([JSON.stringify(unit, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${unit.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPdfBytes = pdfs.reduce((sum, p) => sum + p.size, 0);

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
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await onExportFullJson(true);
                setStatusMsg(
                  "Profil, ilerleme, notlar ve PDF'ler tek JSON dosyası olarak indirildi."
                );
              } finally {
                setExporting(false);
              }
            }}
            className="pressable btn-ink inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {exporting ? "Hazırlanıyor…" : "Tümünü JSON Olarak İndir"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => backupJsonInputRef.current?.click()}
            className="pressable btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>JSON İçeri Aktar</span>
          </button>
          <input
            ref={backupJsonInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                await onImportFullJsonFile(file);
                await refreshPdfs();
                setStatusMsg("JSON yedeği başarıyla içeri aktarıldı.");
                e.target.value = "";
              }
            }}
          />
        </div>
      </div>

      {statusMsg && (
        <div
          className="mb-6 flex items-center justify-between gap-3 border-l-4 px-4 py-3 text-xs font-semibold sm:text-sm"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-subtle)",
          }}
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="underline underline-offset-2"
          >
            Kapat
          </button>
        </div>
      )}

      <header
        className="mb-8 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">PDF ve Ders Notu </span>
          <span className="brand-emphasis">Kütüphanem</span>
        </h1>
        <p
          className="prose-measure mt-2 text-sm sm:text-base"
          style={{ color: "var(--ink-secondary)" }}
        >
          Kendi PDF ders notlarını, konu anlatımlarını veya JSON ünite dosyalarını
          ekle; tarayıcında sunucusuz sakla, uygulama içinden oku ve tek tıkla
          JSON olarak başka cihazına aktar.
        </p>
      </header>

      {/* Section 1: Add PDF */}
      <section
        className="mb-10 border p-5 sm:p-6"
        style={{
          borderColor: "var(--border-strong)",
          backgroundColor: "var(--surface-page)",
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <FileUp className="h-4 w-4" />
            <span>Kendi PDF Ders Notunu Ekle</span>
          </h2>
          <span className="text-xs font-semibold tabular-nums" style={{ color: "var(--ink-muted)" }}>
            {pdfs.length} PDF · {formatBytes(totalPdfBytes)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="pdf-grade" className="mb-1 block text-xs font-bold">
              Sınıf
            </label>
            <select
              id="pdf-grade"
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="w-full border px-3 py-2 text-sm outline-none"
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
            <label htmlFor="pdf-subject" className="mb-1 block text-xs font-bold">
              Ders / Etiket
            </label>
            <input
              id="pdf-subject"
              type="text"
              value={subjectLabel}
              onChange={(e) => setSubjectLabel(e.target.value)}
              placeholder="Örn. Veri Tabanı — 1. Yazılı Notu"
              className="w-full border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-primary)",
              }}
            />
          </div>

          <div>
            <label htmlFor="pdf-note" className="mb-1 block text-xs font-bold">
              Kısa Not (İsteğe bağlı)
            </label>
            <input
              id="pdf-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn. Sayfa 12–24 arası sınavda çıkacak"
              className="w-full border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
                color: "var(--ink-primary)",
              }}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="pressable btn-ink inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
          >
            <FileUp className="h-4 w-4" />
            <span>Bilgisayardan / Telefondan PDF Seç</span>
          </button>
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="sr-only"
            onChange={handleUploadPdf}
          />
          <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Dosyalar hiçbir sunucuya gönderilmez; yalnızca senin tarayıcında saklanır.
          </span>
        </div>

        {/* Stored PDF List */}
        <div className="mt-6">
          {loadingPdfs ? (
            <div
              className="h-20 border"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            />
          ) : pdfs.length === 0 ? (
            <div
              className="border border-dashed p-6 text-center text-xs sm:text-sm"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-muted)",
              }}
            >
              Henüz eklenmiş PDF yok. Öğretmeninin paylaştığı ders notu veya çalışma
              kâğıdı PDF’ini yukarıdan ekleyebilirsin.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {pdfs.map((meta) => (
                <li
                  key={meta.id}
                  className="surface-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center border"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <FileText className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">
                        {meta.name}
                      </div>
                      <div
                        className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        <span>{meta.grade}. Sınıf</span>
                        <span>{meta.subjectLabel}</span>
                        <span className="tabular-nums">
                          {formatBytes(meta.size)}
                        </span>
                      </div>
                      {meta.note && (
                        <p
                          className="mt-1 text-xs"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          {meta.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenPdf(meta)}
                      className="pressable btn-ink inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Oku</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePdf(meta)}
                      className="pressable btn-subtle inline-flex h-8 w-8 items-center justify-center"
                      aria-label={`${meta.name} dosyasını sil`}
                      title="Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Section 2: Custom Unit JSONs stored in localStorage */}
      <section
        className="border p-5 sm:p-6"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-page)",
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <FileJson className="h-4 w-4" />
              <span>Özel Ders Ünitesi JSON’ları (localStorage)</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
              Herhangi bir BozkırEdu ünite JSON dosyasını içeri aktar; Konu Özeti, 3D
              Kartlar, Eşleştirme ve Test olarak doğrudan çalış.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBuilderOpen((v) => !v)}
              className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{builderOpen ? "Formu Kapat" : "Sıfırdan Ünite Oluştur"}</span>
            </button>
            <button
              type="button"
              onClick={() => unitJsonInputRef.current?.click()}
              className="pressable btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Ünite JSON Yükle</span>
            </button>
          </div>
          <input
            ref={unitJsonInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleImportUnitJson}
          />
        </div>

        {builderOpen && (
          <div className="mb-5">
            <CustomUnitBuilder
              defaultGrade={selectedGrade}
              onSaveUnit={(raw) => {
                const res = onAddCustomUnit(raw);
                if (res.ok) {
                  const msg = `"${raw.title}" özel ünitesi kütüphanene kaydedildi.`;
                  setStatusMsg(msg);
                  onAnnounce(msg);
                }
                return res;
              }}
              onClose={() => setBuilderOpen(false)}
            />
          </div>
        )}

        {customUnits.length === 0 ? (
          <div
            className="border border-dashed p-6 text-center text-xs sm:text-sm"
            style={{
              borderColor: "var(--border-hairline)",
              color: "var(--ink-muted)",
            }}
          >
            Henüz özel ünite JSON dosyası eklenmedi. Herhangi bir ünite içindeki “JSON
            İndir” butonuyla şablonu görebilir veya başka bir arkadaşının ünite JSON’unu
            buradan yükleyebilirsin.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {customUnits.map((unit) => (
              <li
                key={unit.id}
                className="surface-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: "var(--ink-muted)" }}>
                    {unit.grade}. Sınıf · {unit.subject} · Ünite {unit.unitNumber}
                  </div>
                  <div className="truncate text-sm font-bold">{unit.title}</div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--ink-secondary)" }}>
                    {unit.summaryCards.length} konu kartı · {unit.quickCheck.length} soru
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ kind: "custom-unit", unitId: unit.id })
                    }
                    className="pressable btn-ink inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
                  >
                    <span>Çalış</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadUnitJson(unit)}
                    className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold"
                    title="JSON olarak indir"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomUnit(unit.id)}
                    className="pressable btn-subtle inline-flex h-8 w-8 items-center justify-center"
                    aria-label={`${unit.title} özel ünitesini sil`}
                    title="Sil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Embedded PDF Reader Modal */}
      <AnimatePresence>
        {viewer && (
          <motion.div
            key="pdf-viewer-modal"
            className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--ink-primary) 58%, transparent)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              URL.revokeObjectURL(viewer.url);
              setViewer(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={`${viewer.meta.name} PDF okuyucu`}
          >
            <motion.div
              className="flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden border-2"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
              }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between gap-3 border-b px-4 py-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">
                    {viewer.meta.name}
                  </div>
                  <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {viewer.meta.grade}. Sınıf · {viewer.meta.subjectLabel}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={viewer.url}
                    download={viewer.meta.name}
                    className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>PDF İndir</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(viewer.url);
                      setViewer(null);
                    }}
                    className="pressable btn-ink inline-flex h-8 w-8 items-center justify-center"
                    aria-label="PDF okuyucuyu kapat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <iframe
                src={viewer.url}
                title={viewer.meta.name}
                className="h-full w-full flex-1 border-0 bg-white"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
