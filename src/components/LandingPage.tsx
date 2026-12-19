import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardCheck,
  Code2,
  Cpu,
  FileUp,
  HardDrive,
  HeartHandshake,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  Palette,
  Printer,
  RotateCw,
  ShieldAlert,
  Shuffle,
  Upload,
  UserRound,
} from "lucide-react";
import { BorderBeam } from "border-beam";
import { motion, useReducedMotion } from "motion/react";
import { toPublicUrl } from "../lib/data";
import type { ResolvedTheme } from "../lib/theme";
import type { CurriculumIndex, UserProfile } from "../types/curriculum";

interface LandingPageProps {
  index: CurriculumIndex;
  resolvedTheme: ResolvedTheme;
  animationsEnabled: boolean;
  existingProfile?: UserProfile;
  selectedGrade: number;
  onCompleteOnboarding: (
    profile: Omit<UserProfile, "onboardedAt">,
    grade: number
  ) => void;
  onImportBackupFile: (file: File) => Promise<void>;
  onSkipToCampus: () => void;
}

export function LandingPage({
  index,
  resolvedTheme,
  animationsEnabled,
  existingProfile,
  selectedGrade,
  onCompleteOnboarding,
  onImportBackupFile,
  onSkipToCampus,
}: LandingPageProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(existingProfile?.firstName ?? "");
  const [lastName, setLastName] = useState(existingProfile?.lastName ?? "");
  const [school, setSchool] = useState(existingProfile?.school ?? "");
  const [grade, setGrade] = useState<number>(selectedGrade || 9);
  const [formError, setFormError] = useState<string | null>(null);

  // Interactive live product teaser inside the hero
  const [previewTab, setPreviewTab] = useState<"ozet" | "kart" | "test">("ozet");
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [previewAnswer, setPreviewAnswer] = useState<number | null>(null);

  const logoSrc = toPublicUrl(
    resolvedTheme === "dark"
      ? "brand/bozkiredu-white.png"
      : "brand/bozkiredu-black.png"
  );

  // Dynamically load GSAP + ScrollTrigger ONLY when animations are enabled
  useEffect(() => {
    if (!animationsEnabled || reduced || !rootRef.current) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !rootRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          gsap.from("[data-hero-enter]", {
            y: 20,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });

          ScrollTrigger.batch("[data-scroll-reveal]", {
            start: "top 86%",
            once: true,
            onEnter: (batch) => {
              gsap.fromTo(
                batch,
                { y: 24, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.55,
                  stagger: 0.08,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                }
              );
            },
          });
        }, rootRef);

        cleanup = () => ctx.revert();
      })
      .catch(() => {
        // Fallback silently to static visible DOM
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [animationsEnabled, reduced]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      setFormError("Başlamak için en azından adını yazmalısın.");
      return;
    }
    setFormError(null);
    onCompleteOnboarding(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        school: school.trim() || undefined,
      },
      grade
    );
  };

  const totalQuestions = index.units.length * 5;
  const fxActive = animationsEnabled && !reduced;
  const previewTabs = [
    { id: "ozet", label: "Konu Özeti" },
    { id: "kart", label: "3D Bilgi Kartı" },
    { id: "test", label: "Yazılı Sorusu" },
  ] as const;

  return (
    <div ref={rootRef} className="w-full">
      {/* SCREEN 1: HERO + ONBOARDING + LIVE PRODUCT PREVIEW */}
      <section className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Brand statement + Ad Soyad onboarding */}
          <div className="space-y-6 lg:col-span-6">
            <div data-hero-enter className="flex flex-wrap items-center gap-3">
              <img
                src={logoSrc}
                alt="BozkırEdu"
                className="h-7 w-auto select-none sm:h-8"
              />
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                  color: "var(--ink-secondary)",
                }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: "var(--border-strong)" }}
                  aria-hidden="true"
                />
                Açık kaynak · %100 ücretsiz · 9–12. Sınıf MTAL
              </span>
              <a
                href="https://bozkiredu.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-secondary)",
                }}
              >
                <span>bozkiredu.org tarafından geliştirildi</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            <h1
              data-hero-enter
              className="text-3xl leading-[1.1] tracking-tight sm:text-5xl"
            >
              <span className="brand-light">Sınırsız, ücretsiz ve </span>
              <span className="brand-emphasis">açık kaynak</span>
              <span className="brand-light"> MTAL kampüsü</span>
            </h1>

            <p
              data-hero-enter
              className="prose-measure text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Öğrenciler için, öğrenciler tarafından hazırlandı.{" "}
              <span className="tabular-nums">{index.subjects.length}</span> ders,{" "}
              <span className="tabular-nums">{index.units.length}</span> ünite,{" "}
              <span className="tabular-nums">{totalQuestions}</span> yazılı sorusu,
              20’li bilgi kartları ve A–Z sözlük tek yerde; abonelik ve reklam yok.{" "}
              <strong className="font-semibold" style={{ color: "var(--ink-primary)" }}>
                Verin cihazından asla ayrılmaz.
              </strong>
            </p>

            {/* First-step Account / Onboarding Card (100% localStorage) */}
            <form
              data-hero-enter
              onSubmit={handleSubmit}
              className="panel-frame space-y-4 p-5 sm:p-6"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight">
                  {existingProfile
                    ? `Profilin hazır · ${existingProfile.firstName}`
                    : "Hemen başla"}
                </h2>
                <span
                  className="font-mono-code rounded-md border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-muted)",
                  }}
                >
                  localStorage · sunucusuz
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onboard-first-name"
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    Adın *
                  </label>
                  <input
                    id="onboard-first-name"
                    name="given-name"
                    autoComplete="given-name"
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Örn. Deniz"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors"
                    style={{
                      borderColor: formError
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                    aria-invalid={Boolean(formError)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboard-last-name"
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    Soyadın
                  </label>
                  <input
                    id="onboard-last-name"
                    name="family-name"
                    autoComplete="family-name"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Örn. Yılmaz"
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>
              </div>

              <div>
                <span
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Sınıfın
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[9, 10, 11, 12].map((g) => {
                    const active = grade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`pressable py-2 text-xs font-semibold tabular-nums sm:text-sm ${
                          active ? "btn-ink" : "btn-subtle"
                        }`}
                        aria-pressed={active}
                      >
                        {g}. Sınıf
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="onboard-school"
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  Okul veya dal (isteğe bağlı)
                </label>
                <input
                  id="onboard-school"
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="Örn. Atatürk MTAL · Yazılım Geliştirme"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-dashed px-3 py-2 text-xs font-medium"
                  style={{ borderColor: "var(--border-strong)" }}
                >
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  className="pressable btn-ink inline-flex flex-1 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold"
                >
                  <span>
                    {existingProfile ? "Kaydet ve Kampüse Gir" : "Kampüse Başla"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onSkipToCampus}
                  className="pressable btn-outline inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold"
                >
                  {!existingProfile && <UserRound className="h-4 w-4 shrink-0" />}
                  <span>
                    {existingProfile ? "Devam Et" : "Konuk Olarak Devam Et"}
                  </span>
                </button>
              </div>

              {!existingProfile && (
                <p
                  className="text-[11px] leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Ad girmeden konuk olarak hemen başlayabilir, istersen profilini
                  sonradan Ayarlar bölümünden ekleyebilirsin.
                </p>
              )}

              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-muted)",
                }}
              >
                <span>Başka cihazda yedeğin var mı?</span>
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="pressable inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
                  style={{ color: "var(--ink-primary)" }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>JSON yedeği aktar</span>
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      await onImportBackupFile(file);
                      e.target.value = "";
                    }
                  }}
                />
              </div>
            </form>
          </div>

          {/* Right: Real interactive BozkırEdu product preview app-frame with BorderBeam + Liquid tabs */}
          <div data-hero-enter className="lg:col-span-6">
            <BorderBeam
              size="md"
              colorVariant="mono"
              theme={resolvedTheme}
              active={fxActive}
              strength={0.75}
              className="w-full"
              style={{
                borderRadius: "var(--radius-panel)",
                boxShadow: "var(--shadow-elevated)",
              }}
            >
              <div
                className="overflow-hidden border"
                style={{
                  borderRadius: "var(--radius-panel)",
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                }}
              >
                {/* Window app-frame chrome */}
                <div
                  className="flex items-center justify-between gap-3 border-b px-4 py-3"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span
                        className="h-2.5 w-2.5 rounded-full border"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--surface-page)",
                        }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full border"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--surface-page)",
                        }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: "var(--ink-primary)" }}
                      />
                    </div>
                    <span
                      className="font-mono-code truncate text-[11px] font-medium"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      11. Sınıf / Veri Tabanı / Ünite 4
                    </span>
                  </div>
                  <span
                    className="shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-page)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    Canlı Önizleme
                  </span>
                </div>

                {/* Mini tabs */}
                <div
                  className="grid grid-cols-3 gap-1 border-b p-1.5"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  {previewTabs.map((t) => {
                    const active = previewTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPreviewTab(t.id)}
                        className="pressable relative rounded-lg py-2 text-xs font-semibold transition-colors"
                        style={{
                          color: active
                            ? "var(--inv-ink)"
                            : "var(--ink-secondary)",
                        }}
                      >
                        {active && (
                          <motion.span
                            layoutId="landing-preview-pill"
                            className="absolute inset-0 z-0 rounded-lg"
                            style={{ backgroundColor: "var(--inv-bg)" }}
                            transition={{
                              type: "spring",
                              duration: 0.3,
                              bounce: 0,
                            }}
                          />
                        )}
                        <span className="relative z-10">{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive frame body */}
                <div className="min-h-[348px] p-5 sm:p-6">
                  {previewTab === "ozet" && (
                    <div className="space-y-4">
                      <div>
                        <span
                          className="font-mono-code text-[11px] font-medium"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          Konu 01 / 05
                        </span>
                        <h3 className="mt-0.5 text-lg font-bold tracking-tight">
                          INNER JOIN ile İki Tabloyu Birleştirme
                        </h3>
                      </div>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        İlişkisel veri tabanlarında öğrenciler ve bölümler ayrı
                        tablolarda tutulur.{" "}
                        <strong className="font-semibold" style={{ color: "var(--ink-primary)" }}>
                          INNER JOIN
                        </strong>
                        , iki tabloda ortak anahtar sütunu eşleşen satırları tek
                        sonuçta birleştirir.
                      </p>
                      <pre
                        className="font-mono-code overflow-x-auto rounded-lg border p-3.5 text-xs leading-relaxed"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--surface-subtle)",
                        }}
                      >
                        <code>
                          <strong>SELECT</strong> o.ad, b.bolum_adi{"\n"}
                          <strong>FROM</strong> ogrenciler o{"\n"}
                          <strong>INNER JOIN</strong> bolumler b{" "}
                          <strong>ON</strong> o.bolum_id = b.id;
                        </code>
                      </pre>
                      <div
                        className="rounded-lg border-l-4 p-3 text-xs leading-relaxed"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-subtle)",
                        }}
                      >
                        <strong className="font-semibold">Sınavda nasıl çıkar?</strong>{" "}
                        İki tablo verilip <code>ON</code> koşulu eksik bırakılır;
                        eşleşmeyen kayıtları da görmek için <code>LEFT JOIN</code>{" "}
                        farkı sorulur.
                      </div>
                    </div>
                  )}

                  {previewTab === "kart" && (
                    <div className="space-y-4">
                      <div className="perspective-1200">
                        <button
                          type="button"
                          onClick={() => setPreviewFlipped((v) => !v)}
                          className="block w-full text-left"
                        >
                          <motion.div
                            className="preserve-3d relative min-h-[260px] w-full"
                            animate={{
                              rotateY: previewFlipped ? 180 : 0,
                            }}
                            transition={{
                              type: "spring",
                              duration: 0.42,
                              bounce: 0,
                            }}
                          >
                            <div
                              className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-xl border p-5"
                              style={{
                                borderColor: "var(--border-strong)",
                                backgroundColor: "var(--surface-subtle)",
                                boxShadow: "var(--shadow-card)",
                              }}
                            >
                              <span
                                className="font-mono-code text-xs font-medium"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                Ön Yüz · Bilgi Kartı
                              </span>
                              <div className="text-center text-xl font-bold tracking-tight">
                                INNER JOIN ile LEFT JOIN farkı nedir?
                              </div>
                              <span
                                className="flex items-center justify-center gap-1.5 text-xs font-medium"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                <RotateCw className="h-3.5 w-3.5" />
                                Çevirmek için tıkla
                              </span>
                            </div>

                            <div
                              className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-xl border p-5"
                              style={{
                                borderColor: "var(--border-strong)",
                                backgroundColor: "var(--inv-bg)",
                                color: "var(--inv-ink)",
                                boxShadow: "var(--shadow-card)",
                              }}
                            >
                              <span
                                className="font-mono-code text-xs font-medium"
                                style={{ color: "var(--inv-muted)" }}
                              >
                                Arka Yüz · Cevap
                              </span>
                              <p className="text-sm leading-relaxed">
                                <strong>INNER JOIN</strong> yalnızca her iki
                                tabloda eşleşen satırları getirir.{" "}
                                <strong>LEFT JOIN</strong> sol tablodaki tüm
                                satırları korur; sağda eşleşme yoksa{" "}
                                <code>NULL</code> yazar.
                              </p>
                              <span
                                className="text-xs"
                                style={{ color: "var(--inv-muted)" }}
                              >
                                Ön yüze dönmek için tıkla
                              </span>
                            </div>
                          </motion.div>
                        </button>
                      </div>
                    </div>
                  )}

                  {previewTab === "test" && (
                    <div className="space-y-3">
                      <p className="text-sm font-semibold leading-snug">
                        SQL sorgusunda eşleşmeyen sol tablo kayıtlarını da{" "}
                        <code>NULL</code> ile görmek için hangi birleştirme
                        kullanılır?
                      </p>
                      <div className="space-y-2">
                        {["INNER JOIN", "LEFT JOIN", "GROUP BY", "ORDER BY"].map(
                          (opt, idx) => {
                            const picked = previewAnswer === idx;
                            const right = idx === 1;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setPreviewAnswer(idx)}
                                className="pressable flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold"
                                style={{
                                  backgroundColor:
                                    previewAnswer !== null && right
                                      ? "var(--inv-bg)"
                                      : "var(--surface-subtle)",
                                  color:
                                    previewAnswer !== null && right
                                      ? "var(--inv-ink)"
                                      : "var(--ink-primary)",
                                  borderColor:
                                    picked || (previewAnswer !== null && right)
                                      ? "var(--border-strong)"
                                      : "var(--border-hairline)",
                                  borderStyle:
                                    picked && !right ? "dashed" : "solid",
                                }}
                              >
                                <span className="font-mono-code">{opt}</span>
                                {previewAnswer !== null && right && (
                                  <Check className="h-4 w-4" />
                                )}
                              </button>
                            );
                          }
                        )}
                      </div>
                      {previewAnswer !== null && (
                        <p
                          className="rounded-lg border-l-4 p-2.5 text-xs leading-relaxed"
                          style={{
                            borderColor: "var(--border-strong)",
                            backgroundColor: "var(--surface-subtle)",
                          }}
                        >
                          {previewAnswer === 1
                            ? "Doğru. LEFT JOIN sol tablodaki tüm kayıtları korur."
                            : "Doğru cevap LEFT JOIN: sol tablodaki eşleşmeyen satırlar NULL ile listelenir."}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Metric strip */}
                <div
                  className="grid grid-cols-4 border-t text-center"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  {[
                    { n: "4", l: "Sınıf" },
                    { n: String(index.subjects.length), l: "Ders" },
                    { n: String(index.units.length), l: "Ünite" },
                    { n: String(totalQuestions), l: "Soru" },
                  ].map((m) => (
                    <div
                      key={m.l}
                      className="border-r py-3 last:border-r-0"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <div className="text-lg font-bold tabular-nums">
                        {m.n}
                      </div>
                      <div
                        className="text-[11px]"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {m.l}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </BorderBeam>
          </div>
        </div>
      </section>

      {/* SCREEN 2: OPEN-SOURCE & FREE MANIFESTO */}
      <section
        className="border-t py-14 sm:py-20"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div data-scroll-reveal className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl tracking-tight sm:text-4xl">
              <span className="brand-light">Öğrenciler için, </span>
              <span className="brand-emphasis">öğrenciler tarafından</span>
            </h2>
            <p
              className="text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              BozkırEdu MTAL tamamen ücretsiz, reklamsız ve Apache-2.0 lisanslı
              bağımsız bir çalışma uygulamasıdır; geliştirici stüdyo
              (bozkiredu.org) sürdürülebilirliğini kurumsal web yazılımı ve lokal
              AI projelerinden sağlar.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: InfinityIcon,
                title: "Sınırsız ve %100 Bedava",
                desc: "Kilitli ünite, günlük soru limiti, reklam ya da kredi kartı yok. 9–12. sınıfın tüm dersleri herkese sınırsız açık.",
              },
              {
                icon: Lock,
                title: "Verin Bilgisayarından Ayrılmaz",
                desc: "Sunucu, takip çerezi veya harici veritabanı yok. Profilin, notların ve PDF'lerin sadece senin cihazında saklanır.",
              },
              {
                icon: Code2,
                title: "Açık Kaynak & Şeffaf",
                desc: "Uygulama kodu da sadeleştirilmiş müfredat veri seti de açık kaynaklıdır; tüm üniteleri JSON olarak indirebilirsin.",
              },
              {
                icon: HeartHandshake,
                title: "Veri Tamamen Senin",
                desc: "Hesabını, ilerlemeni ve ders PDF’lerini tek JSON dosyasıyla dışa aktar, başka bilgisayara veya telefona anında taşı.",
              },
            ].map((item) => (
              <div
                key={item.title}
                data-scroll-reveal
                className="surface-card space-y-3 p-5"
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: "var(--inv-bg)",
                    color: "var(--inv-ink)",
                  }}
                >
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold tracking-tight">{item.title}</h3>
                <p
                  className="text-xs leading-relaxed sm:text-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SCREEN 3: 6-MODULE LEARNING SYSTEM */}
      <section
        className="border-t py-16 sm:py-24"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div data-scroll-reveal className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl tracking-tight sm:text-4xl">
              <span className="brand-light">Sıkmayan </span>
              <span className="brand-emphasis">etkinlik çeşitliliği</span>
            </h2>
            <p className="text-sm sm:text-base" style={{ color: "var(--ink-secondary)" }}>
              YKS/TYT şablonu değil — doğrudan MTAL okul yazılılarına ve atölye
              uygulamalarına göre sadeleştirilmiş özgün içerik ve etkinlikler.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: BookOpen,
                title: "Konu Özeti & Odak Modu",
                desc: "Akış veya tek kart slayt modu, kod vurgusu, kişisel not, yer imi ve sınav ipucu filtresi.",
              },
              {
                icon: Layers,
                title: "Her Ünitede 20 Bilgi Kartı",
                desc: "Konu özü, hızlı soru, sınav ipucu ve hata avından oluşan 20’li 3D çevrilebilir kart destesi.",
              },
              {
                icon: ShieldAlert,
                title: "Doğru/Yanlış & Boşluk Doldurma",
                desc: "Sık yapılan hatalardan Hata Avı (D/Y) ve teknik terimlerden Kelime Bankalı Boşluk Doldurma.",
              },
              {
                icon: Shuffle,
                title: "Kavram Eşleştirme & A–Z Sözlük",
                desc: `Eşleştirme oyunu ve ${index.subjects.length} dersin 1.388 kavramından oluşan harf filtreli Bilişim Sözlüğü.`,
              },
              {
                icon: ClipboardCheck,
                title: "Ünite Testi & Karma Yazılı Provası",
                desc: "Her ünitede 5 soru; ayrıca seçtiğin ünitelerden 5–15 soruluk süreli yazılı provası.",
              },
              {
                icon: Printer,
                title: "Cevap Anahtarlı A4 Çalışma Kâğıdı",
                desc: "Test + D/Y + Boşluk Doldurma kâğıdını cevap anahtarı sayfa sonunda olacak şekilde tek tıkla A4 PDF yazdır.",
              },
            ].map((item, idx) => (
              <div
                key={item.title}
                data-scroll-reveal
                className="surface-card flex flex-col justify-between p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span
                      className="font-mono-code text-xs font-semibold tabular-nums"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold tracking-tight">{item.title}</h3>
                  <p
                    className="text-xs leading-relaxed sm:text-sm"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SCREEN 4: LOCAL PDF LIBRARY + JSON PORTABILITY + PERFORMANCE & THEMES */}
      <section
        className="border-t py-16 sm:py-24"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div data-scroll-reveal className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl tracking-tight sm:text-4xl">
              <span className="brand-light">Senin cihazında, </span>
              <span className="brand-emphasis">senin kontrolünde</span>
            </h2>
            <p className="text-sm sm:text-base" style={{ color: "var(--ink-secondary)" }}>
              Kendi PDF ders notlarını ekle, 10 temadan birini seç, düşük RAM
              moduyla okul bilgisayarında bile sıfır kasma ile çalış.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FileUp,
                title: "PDF Kütüphaneni Ekle",
                desc: "Öğretmeninin verdiği PDF ders notlarını siteye ekle, uygulama içinde oku ve not al.",
              },
              {
                icon: HardDrive,
                title: "JSON İndir / İçeri Aktar",
                desc: "Profilini, tüm ünite ilerlemeni, notlarını ve PDF’lerini tek JSON dosyasıyla başka cihaza taşı.",
              },
              {
                icon: Palette,
                title: "10 Özel Okuma Teması",
                desc: "Aydınlık, OLED Koyu, Sıcak Kâğıt, Gece Mürekkebi, Bilişim Atölyesi ve 5 yeni WCAG uyumlu tema.",
              },
              {
                icon: Cpu,
                title: "Düşük RAM & Hız Modu",
                desc: "Ayarlardan animasyonları ve cam efektlerini tek tıkla kapat, okul bilgisayarında sıfır kasma.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                data-scroll-reveal
                className="surface-card space-y-3 p-5"
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: "var(--inv-bg)",
                    color: "var(--inv-ink)",
                  }}
                >
                  <feat.icon className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold tracking-tight">{feat.title}</h3>
                <p
                  className="text-xs leading-relaxed sm:text-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>

          <div
            data-scroll-reveal
            className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center sm:p-8"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--inv-bg)",
              color: "var(--inv-ink)",
              boxShadow: "var(--shadow-elevated)",
            }}
          >
            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                Tamamen ücretsiz ve sınırsız, hemen başla
              </h3>
              <p className="text-xs sm:text-sm" style={{ color: "var(--inv-muted)" }}>
                Adını ve sınıfını gir; hiçbir veri sunucuya gönderilmeden{" "}
                <span className="tabular-nums">{index.units.length}</span>{" "}
                ünitenin ve A–Z sözlüğün tamamı anında açılsın.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (existingProfile) {
                    onSkipToCampus();
                  } else {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    window.setTimeout(() => {
                      document.getElementById("onboard-first-name")?.focus();
                    }, 300);
                  }
                }}
                className="pressable inline-flex shrink-0 items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-semibold"
                style={{
                  borderColor: "var(--inv-ink)",
                  backgroundColor: "var(--inv-ink)",
                  color: "var(--inv-bg)",
                }}
              >
                <span>{existingProfile ? "Kampüse Git" : "Yukarı Çık ve Başla"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {!existingProfile && (
                <button
                  type="button"
                  onClick={onSkipToCampus}
                  className="pressable inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold"
                  style={{
                    borderColor: "var(--inv-ink)",
                    backgroundColor: "transparent",
                    color: "var(--inv-ink)",
                  }}
                >
                  <UserRound className="h-4 w-4" />
                  <span>Konuk Olarak Devam Et</span>
                </button>
              )}
            </div>
          </div>

          <div
            className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ color: "var(--ink-muted)" }}
          >
            <span>
              Bu platform{" "}
              <a
                href="https://bozkiredu.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-4 transition-opacity hover:opacity-80"
                style={{ color: "var(--ink-primary)" }}
              >
                bozkiredu.org
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>{" "}
              tarafından geliştirildi.
            </span>
            <span>Apache-2.0 · %100 Yerel &amp; Çevrimdışı</span>
          </div>
        </div>
      </section>
    </div>
  );
}
