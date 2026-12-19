import { useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Cpu,
  Download,
  HardDrive,
  Info,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { clearUnitMemoryCache, getUnitCacheSize } from "../lib/data";
import { clearAllStoredPdfs } from "../lib/pdfDb";
import type { AppRoute } from "../lib/router";
import { getLocalStorageUsageKB } from "../lib/storage";
import { THEME_PRESETS } from "../lib/theme";
import type {
  AppSettings,
  ProgressStore,
  ThemePresetId,
  UserProfile,
} from "../types/curriculum";

interface SettingsViewProps {
  store: ProgressStore;
  themePreset: ThemePresetId;
  onSelectThemePreset: (id: ThemePresetId) => void;
  onSaveProfile: (
    profile: Omit<UserProfile, "onboardedAt">,
    grade?: number
  ) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportFullJson: (includePdfs: boolean) => Promise<void>;
  onImportFullJsonFile: (file: File) => Promise<void>;
  onResetAll: (keepProfile: boolean) => void;
  onNavigate: (route: AppRoute) => void;
  onAnnounce: (msg: string) => void;
}

export function SettingsView({
  store,
  themePreset,
  onSelectThemePreset,
  onSaveProfile,
  onUpdateSettings,
  onExportFullJson,
  onImportFullJsonFile,
  onResetAll,
  onNavigate,
  onAnnounce,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(store.profile?.firstName ?? "");
  const [lastName, setLastName] = useState(store.profile?.lastName ?? "");
  const [school, setSchool] = useState(store.profile?.school ?? "");
  const [grade, setGrade] = useState(store.selectedGrade ?? 9);
  const [includePdfsInExport, setIncludePdfsInExport] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [cacheCount, setCacheCount] = useState(() => getUnitCacheSize());
  const [storageKB, setStorageKB] = useState(() => getLocalStorageUsageKB());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<"none" | "progress" | "all">(
    "none"
  );

  const animationsEnabled = store.settings?.animationsEnabled ?? true;
  const visualEffectsEnabled = store.settings?.visualEffectsEnabled ?? true;
  const highGraphicsMode = store.settings?.highGraphicsMode ?? "off";

  const notify = (msg: string) => {
    setStatusMsg(msg);
    onAnnounce(msg);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      notify("Ad alanı boş bırakılamaz.");
      return;
    }
    onSaveProfile(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        school: school.trim() || undefined,
      },
      grade
    );
    setStorageKB(getLocalStorageUsageKB());
    notify("Hesap bilgilerin localStorage üzerine kaydedildi.");
  };

  const handleClearRam = () => {
    const cleared = clearUnitMemoryCache();
    setCacheCount(getUnitCacheSize());
    notify(
      cleared > 0
        ? `RAM önbelleğinden ${cleared} ünite temizlendi.`
        : "RAM önbelleği zaten boş."
    );
  };

  const initials = `${(firstName || "B")[0] ?? "B"}${(lastName || "E")[0] ?? ""}`.toUpperCase();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kampüse dön</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: "landing" })}
          className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Tanıtım sayfasını gör</span>
        </button>
      </div>

      <header
        className="mb-8 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Hesap ve </span>
          <span className="brand-emphasis">Ayarlar</span>
        </h1>
        <p className="mt-2 text-sm sm:text-base" style={{ color: "var(--ink-secondary)" }}>
          Tüm profilin, teman, performans tercihlerin ve çalışma verilerin yalnızca
          bu tarayıcıda (`localStorage`) tutulur.
        </p>
      </header>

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

      <div className="space-y-8">
        {/* 1. Account Profile (localStorage) */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-5 flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center text-sm font-extrabold"
              style={{
                backgroundColor: "var(--inv-bg)",
                color: "var(--inv-ink)",
              }}
            >
              {initials}
            </span>
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <User className="h-4 w-4" />
                <span>Öğrenci Profili</span>
              </h2>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Ad, soyad ve varsayılan sınıfın yerel tarayıcı deposunda saklanır.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAccount} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-first" className="mb-1 block text-xs font-bold">
                  Ad *
                </label>
                <input
                  id="set-first"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full border px-3 py-2 text-sm outline-none"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>

              <div>
                <label htmlFor="set-last" className="mb-1 block text-xs font-bold">
                  Soyad
                </label>
                <input
                  id="set-last"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full border px-3 py-2 text-sm outline-none"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-school" className="mb-1 block text-xs font-bold">
                  Okul / Dal
                </label>
                <input
                  id="set-school"
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="Örn. MTAL Bilişim Teknolojileri"
                  className="w-full border px-3 py-2 text-sm outline-none"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>

              <div>
                <label htmlFor="set-grade" className="mb-1 block text-xs font-bold">
                  Varsayılan Sınıf
                </label>
                <select
                  id="set-grade"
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
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="pressable btn-ink inline-flex items-center gap-2 px-5 py-2 text-sm font-bold"
              >
                <Check className="h-4 w-4" />
                <span>Profili Kaydet</span>
              </button>
            </div>
          </form>
        </section>

        {/* 2. Themes */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Palette className="h-4 w-4" />
              <span>Görünüm ve Temalar</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--ink-muted)" }}>
              Yüksek kontrastlı {THEME_PRESETS.length} tema (4 aydınlık, 6 koyu) arasında tek tıkla anında geçiş yap.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PRESETS.map((t) => {
              const active = highGraphicsMode === "off" && themePreset === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelectThemePreset(t.id);
                    onUpdateSettings({
                      themePreset: t.id,
                      highGraphicsMode: "off",
                    });
                    notify(`Tema "${t.name}" olarak değiştirildi.`);
                  }}
                  className="pressable flex flex-col justify-between p-4 text-left"
                  style={{
                    border: active
                      ? "2px solid var(--border-strong)"
                      : "1px solid var(--border-hairline)",
                    backgroundColor: active
                      ? "var(--surface-subtle)"
                      : "var(--surface-page)",
                  }}
                  aria-pressed={active}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {t.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="inline-block h-5 w-5 border"
                          style={{
                            backgroundColor: hex,
                            borderColor: "var(--border-hairline)",
                          }}
                        />
                      ))}
                    </div>
                    {active ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--inv-bg)",
                          color: "var(--inv-ink)",
                        }}
                      >
                        <Check className="h-3 w-3" /> Aktif
                      </span>
                    ) : (
                      <span
                        className="border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-muted)",
                        }}
                      >
                        {t.mode === "dark" ? "Koyu" : "Aydınlık"}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold">{t.name}</div>
                    <p
                      className="mt-0.5 text-xs leading-snug"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {t.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2b. High Graphics Mode (Isolated 3D + Monochrome Studio + Code Lab) */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor:
              highGraphicsMode !== "off"
                ? "var(--border-strong)"
                : "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Yüksek Grafik Modu</span>
              </h2>
              <p className="mt-1 text-xs" style={{ color: "var(--ink-muted)" }}>
                Varsayılan sade temalara dokunmadan ayrı bir katman olarak çalışır.
                Yalnızca buradan açtığında 3D mimari sahne, buzlu cam derinliği ve
                Kod &amp; Cihaz Laboratuvarı yüklenir; kapalıyken sıfır kaynak tüketir.
              </p>
            </div>
            {highGraphicsMode !== "off" && (
              <button
                type="button"
                onClick={() => onNavigate({ kind: "codelab" })}
                className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kod &amp; Cihaz Laboratuvarını Aç</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: "off",
                  name: "Kapalı (Sade UI)",
                  badge: "Varsayılan",
                  swatches: ["#f5f5f5", "#dcdcdc", "#171717"],
                  desc: "Mevcut 10 tema ve sade arayüz çalışır; 3D sahne ve yüksek grafik katmanı hiç yüklenmez.",
                },
                {
                  id: "hg-dark",
                  name: "Yüksek Grafik · Siyah / Beyaz",
                  badge: "3D · Koyu",
                  swatches: ["#050506", "#141418", "#ffffff"],
                  desc: "Canlı Three.js 3D obsidyen sahne, buzlu cam kartlar, scroll çizgisi ve Kod & Cihaz Lab.",
                },
                {
                  id: "hg-light",
                  name: "Yüksek Grafik · Beyaz / Siyah",
                  badge: "3D · Aydınlık",
                  swatches: ["#f6f6f4", "#e4e4e0", "#09090b"],
                  desc: "Porselen galeri 3D tel kafes sahne, optik derinlik ve Kod & Cihaz Lab.",
                },
              ] as const
            ).map((opt) => {
              const active = highGraphicsMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ highGraphicsMode: opt.id });
                    notify(
                      opt.id === "off"
                        ? "Yüksek Grafik modu kapatıldı, sade arayüze dönüldü."
                        : `${opt.name} etkinleştirildi.`
                    );
                  }}
                  className="pressable flex flex-col justify-between p-4 text-left"
                  style={{
                    border: active
                      ? "2px solid var(--border-strong)"
                      : "1px solid var(--border-hairline)",
                    backgroundColor: active
                      ? "var(--surface-subtle)"
                      : "var(--surface-page)",
                  }}
                  aria-pressed={active}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {opt.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="inline-block h-5 w-5 border"
                          style={{
                            backgroundColor: hex,
                            borderColor: "var(--border-hairline)",
                          }}
                        />
                      ))}
                    </div>
                    {active ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--inv-bg)",
                          color: "var(--inv-ink)",
                        }}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" /> Aktif
                      </span>
                    ) : (
                      <span
                        className="border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-muted)",
                        }}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold">{opt.name}</div>
                    <p
                      className="mt-0.5 text-xs leading-snug"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Performance & RAM Reduction */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Cpu className="h-4 w-4" />
              <span>Performans ve RAM Azaltma</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--ink-muted)" }}>
              Eski okul bilgisayarları veya düşük RAM’li telefonlar için animasyonları
              ve GPU efektlerini tek tıkla kapatabilirsin.
            </p>
          </div>

          <div className="space-y-3">
            <ToggleRow
              title="Animasyonlar (Motion + GSAP + Geçişler)"
              description={
                animationsEnabled
                  ? "Açık — akıcı yay animasyonları ve 3D kart çevirme aktif."
                  : "Kapalı (Düşük RAM Modu) — tüm animasyonlar durduruldu, en düşük CPU/RAM tüketimi."
              }
              checked={animationsEnabled}
              onToggle={() => {
                const next = !animationsEnabled;
                onUpdateSettings({ animationsEnabled: next });
                notify(
                  next
                    ? "Animasyonlar açıldı."
                    : "Animasyonlar kapatıldı (Düşük RAM Modu aktif)."
                );
              }}
            />

            <ToggleRow
              title="Arka Plan Nokta Izgarası ve Cam Efekti (Backdrop Blur)"
              description={
                visualEffectsEnabled
                  ? "Açık — ince defter dokusu ve yarı saydam üst çubuk aktif."
                  : "Kapalı — düz yüzeyler kullanılır, GPU bellek yükü azalır."
              }
              checked={visualEffectsEnabled}
              onToggle={() => {
                const next = !visualEffectsEnabled;
                onUpdateSettings({ visualEffectsEnabled: next });
                notify(
                  next
                    ? "Görsel efektler açıldı."
                    : "Görsel efektler kapatıldı (GPU tasarrufu)."
                );
              }}
            />

            <div
              className="flex flex-wrap items-center justify-between gap-3 border p-4"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              <div className="text-xs sm:text-sm">
                <div className="font-bold">Bellek ve Yerel Depolama Durumu</div>
                <div style={{ color: "var(--ink-secondary)" }}>
                  RAM önbelleği: <strong className="tabular-nums">{cacheCount}/12</strong> ünite ·{" "}
                  <code>localStorage</code>: <strong className="tabular-nums">{storageKB} KB</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearRam}
                className="pressable btn-outline inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>RAM Önbelleğini Temizle</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4. Data Portability (JSON Export / Import) */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <HardDrive className="h-4 w-4" />
              <span>Verilerini JSON İndir / Başka Cihaza Aktar</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
              Hesap profilin, teman, 184 ünite ilerlemen, notların, Pomodoro
              kayıtların, özel ünitelerin ve istersen PDF’lerin tek bir{" "}
              <code>.json</code> dosyasında toplanır.
            </p>
          </div>

          <label className="mb-4 flex cursor-pointer items-center gap-2.5 text-xs font-semibold sm:text-sm">
            <input
              type="checkbox"
              checked={includePdfsInExport}
              onChange={(e) => setIncludePdfsInExport(e.target.checked)}
              className="h-4 w-4 accent-current"
            />
            <span>
              PDF Kütüphanem’deki ekli PDF dosyalarını da JSON yedeğine dahil et
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await onExportFullJson(includePdfsInExport);
                  notify("Tüm verilerin JSON dosyası olarak indirildi.");
                } finally {
                  setExporting(false);
                }
              }}
              className="pressable btn-ink inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>
                {exporting ? "JSON Hazırlanıyor…" : "JSON Olarak İndir"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="pressable btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
            >
              <Upload className="h-4 w-4" />
              <span>JSON Olarak İçeri Aktar</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  await onImportFullJsonFile(file);
                  setStorageKB(getLocalStorageUsageKB());
                  notify("JSON yedeği başarıyla içeri aktarıldı.");
                  e.target.value = "";
                }
              }}
            />
          </div>

          {/* Danger Zone: Reset */}
          <div
            className="mt-6 border-t pt-5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {confirmMode === "none" ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmMode("progress")}
                  className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Yalnızca ilerlemeyi sıfırla</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmMode("all")}
                  className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hesabı ve tüm yerel verileri sil</span>
                </button>
              </div>
            ) : (
              <div
                className="hatch-surface flex flex-wrap items-center justify-between gap-3 border border-dashed p-3.5 text-xs"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <span className="font-bold">
                  {confirmMode === "progress"
                    ? "Profilin korunur, tüm ünite ilerlemeleri ve test skorları silinir. Onaylıyor musun?"
                    : "Profil, ilerleme, notlar ve yerel PDF kütüphanesi tamamen silinir. Emin misin?"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirmMode === "all") {
                        await clearAllStoredPdfs().catch(() => {});
                        onResetAll(false);
                        setConfirmMode("none");
                        notify("Tüm hesap ve yerel veriler temizlendi.");
                        onNavigate({ kind: "landing" });
                      } else {
                        onResetAll(true);
                        setConfirmMode("none");
                        setStorageKB(getLocalStorageUsageKB());
                        notify("Çalışma ilerlemesi sıfırlandı.");
                      }
                    }}
                    className="pressable btn-ink px-3 py-1 font-bold"
                  >
                    Evet, onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode("none")}
                    className="pressable btn-subtle px-3 py-1 font-bold"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 5. About & Legal Disclaimer */}
        <section
          className="border p-5 sm:p-6"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-page)",
          }}
        >
          <div className="space-y-2.5">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Info className="h-4 w-4" />
              <span>Hakkında, Bağımsızlık ve Telif Şerhi</span>
            </h2>
            <p className="text-xs leading-relaxed sm:text-sm" style={{ color: "var(--ink-secondary)" }}>
              BozkırEdu MTAL tamamen ücretsiz, reklamsız ve Apache-2.0 lisanslı
              bağımsız bir çalışma uygulamasıdır; geliştirici stüdyo (
              <a
                href="https://bozkiredu.org"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-4 hover:opacity-80"
                style={{ color: "var(--ink-primary)" }}
              >
                bozkiredu.org
              </a>
              ) sürdürülebilirliğini kurumsal web yazılımı ve lokal AI
              projelerinden sağlar.
            </p>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              BozkırEdu MTAL, T.C. Millî Eğitim Bakanlığı (MEB) veya herhangi bir
              resmi kurum ile bağlantılı değildir; 5580 sayılı Kanun kapsamında
              özel öğretim kurumu değildir. Telifli MEB ders kitaplarının
              kopyasını değil, MTAL Bilişim müfredat başlıklarıyla uyumlu özgün
              çalışma özetleri ve alıştırmalar sunar. Kod lisansı: Apache-2.0 ·
              Veriler yalnızca cihazınızda (localStorage / IndexedDB) saklanır
              (0 KB dış veri çıkışı).
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-4 border p-4"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--surface-page)",
      }}
    >
      <div className="space-y-0.5">
        <div className="text-sm font-bold">{title}</div>
        <p className="text-xs" style={{ color: "var(--ink-secondary)" }}>
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className="pressable relative inline-flex h-7 w-12 shrink-0 items-center border p-0.5"
        style={{
          borderColor: "var(--border-strong)",
          backgroundColor: checked ? "var(--inv-bg)" : "var(--surface-subtle)",
        }}
      >
        <span
          className="inline-block h-5 w-5 transition-transform duration-150"
          style={{
            backgroundColor: checked ? "var(--inv-ink)" : "var(--ink-primary)",
            transform: checked ? "translateX(20px)" : "translateX(0px)",
          }}
        />
        <span className="sr-only">{title}</span>
      </button>
    </div>
  );
}
