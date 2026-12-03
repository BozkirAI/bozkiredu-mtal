import { useEffect, useMemo, useRef, useState } from "react";
import { BorderBeam } from "border-beam";
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { AppRoute } from "../lib/router";
import type { HighGraphicsMode } from "../types/curriculum";
import { analyzeCode, type LabLanguage } from "./bugAnalyzer";
import { BUG_MISSIONS, DEVICE_FLOWS, EXECUTION_TRACES } from "./codeLabData";

interface CodeLabViewProps {
  highGraphicsMode: HighGraphicsMode;
  animationsEnabled: boolean;
  onEnableHighGraphics: (mode: "hg-dark" | "hg-light") => void;
  onNavigate: (route: AppRoute) => void;
}

type StudioTab = "device" | "trace" | "bug";

export function CodeLabView({
  highGraphicsMode,
  animationsEnabled,
  onEnableHighGraphics,
  onNavigate,
}: CodeLabViewProps) {
  const reduced = useReducedMotion();
  const allowMotion = animationsEnabled && !reduced;
  const isDark = highGraphicsMode === "hg-dark";

  const [activeTab, setActiveTab] = useState<StudioTab>("device");

  // 1. Device Flow state
  const [flowId, setFlowId] = useState(DEVICE_FLOWS[0].id);
  const [flowStep, setFlowStep] = useState(0);
  const [flowPlaying, setFlowPlaying] = useState(false);

  // 2. Code Execution Trace state
  const [traceId, setTraceId] = useState(EXECUTION_TRACES[0].id);
  const [traceStep, setTraceStep] = useState(0);
  const [tracePlaying, setTracePlaying] = useState(false);

  // 3. Bug Finder state
  const [bugMode, setBugMode] = useState<"mission" | "free">("mission");
  const [missionId, setMissionId] = useState(BUG_MISSIONS[0].id);
  const [freeLang, setFreeLang] = useState<LabLanguage>("sql");
  const [code, setCode] = useState(BUG_MISSIONS[0].buggyCode);
  const [showHint, setShowHint] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const currentFlow = useMemo(
    () => DEVICE_FLOWS.find((f) => f.id === flowId) ?? DEVICE_FLOWS[0],
    [flowId]
  );
  const currentTrace = useMemo(
    () => EXECUTION_TRACES.find((t) => t.id === traceId) ?? EXECUTION_TRACES[0],
    [traceId]
  );
  const currentMission = useMemo(
    () => BUG_MISSIONS.find((m) => m.id === missionId) ?? BUG_MISSIONS[0],
    [missionId]
  );

  // Autoplay timer for Device Flow (with pause & reduced-motion respect)
  useEffect(() => {
    if (!flowPlaying) return;
    const id = window.setInterval(() => {
      setFlowStep((prev) => {
        if (prev >= currentFlow.steps.length - 1) {
          setFlowPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => window.clearInterval(id);
  }, [flowPlaying, currentFlow.steps.length]);

  // Autoplay timer for Execution Trace
  useEffect(() => {
    if (!tracePlaying) return;
    const id = window.setInterval(() => {
      setTraceStep((prev) => {
        if (prev >= currentTrace.steps.length - 1) {
          setTracePlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [tracePlaying, currentTrace.steps.length]);

  const activeLang: LabLanguage =
    bugMode === "mission" ? currentMission.lang : freeLang;

  const diagnostics = useMemo(
    () => analyzeCode(activeLang, code),
    [activeLang, code]
  );

  const errorLines = useMemo(
    () => new Set(diagnostics.filter((d) => d.severity === "error").map((d) => d.line)),
    [diagnostics]
  );
  const errorCount = diagnostics.filter((d) => d.severity === "error").length;

  // Strict gate: High Graphics MUST be active to view this studio
  if (highGraphicsMode === "off") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="panel-frame space-y-5 p-6 text-center sm:p-8">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-subtle)",
            }}
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Yüksek Grafik Modu Kapalı
            </h1>
            <p
              className="mx-auto max-w-md text-sm leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              Kod Nasıl Çalışır, Cihaz Akışı ve SQL / JS / Python Hata Avı
              stüdyosu yalnızca Ayarlar’dan Yüksek Grafik modu açıldığında
              yüklenir.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onEnableHighGraphics("hg-dark")}
              className="pressable btn-ink px-4 py-2.5 text-xs font-semibold sm:text-sm"
            >
              Yüksek Grafik · Siyah / Beyaz Aç
            </button>
            <button
              type="button"
              onClick={() => onEnableHighGraphics("hg-light")}
              className="pressable btn-outline px-4 py-2.5 text-xs font-semibold sm:text-sm"
            >
              Yüksek Grafik · Beyaz / Siyah Aç
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ kind: "home" })}
              className="pressable btn-subtle px-4 py-2.5 text-xs font-semibold sm:text-sm"
            >
              Kampüse Dön
            </button>
          </div>
        </div>
      </main>
    );
  }

  const flowStepData =
    currentFlow.steps[Math.min(flowStep, currentFlow.steps.length - 1)];
  const traceStepData =
    currentTrace.steps[Math.min(traceStep, currentTrace.steps.length - 1)];
  const codeLines = code.replace(/\r\n/g, "\n").split("\n");

  const selectMission = (id: string) => {
    const found = BUG_MISSIONS.find((m) => m.id === id);
    if (!found) return;
    setBugMode("mission");
    setMissionId(found.id);
    setCode(found.buggyCode);
    setShowHint(false);
    setCheckedOnce(false);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 pb-24 sm:px-6 sm:py-9">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kampüse dön</span>
        </button>

        <span
          className="font-mono-code rounded-md border px-2.5 py-1 text-[11px] font-medium"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--surface-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          Yüksek Grafik Stüdyosu · %100 Yerel Analiz
        </span>
      </div>

      {/* Header */}
      <header className="mb-7 space-y-2">
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Kod &amp; Cihaz </span>
          <span className="brand-emphasis">Laboratuvarı</span>
        </h1>
        <p
          className="prose-measure text-sm sm:text-base"
          style={{ color: "var(--ink-secondary)" }}
        >
          İşlemci ve ağ paketlerinin nasıl çalıştığını adım adım izle, Python /
          JavaScript / SQL kodlarının bellekteki akışını gör ve hatalı kodları
          canlı pencerede yakala.
        </p>
      </header>

      {/* Studio Mode Switcher */}
      <nav
        aria-label="Laboratuvar bölümleri"
        className="mb-6 grid grid-cols-1 gap-2 rounded-xl border p-1.5 sm:grid-cols-3"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        {(
          [
            {
              id: "device",
              icon: Cpu,
              label: "Cihaz & Sistem Akışı",
              sub: "CPU · SQL Motoru · Ağ",
            },
            {
              id: "trace",
              icon: Terminal,
              label: "Kod Nasıl Çalışır?",
              sub: "Adım Adım Bellek İzleyici",
            },
            {
              id: "bug",
              icon: Bug,
              label: "Kod Yaz & Hata Bul",
              sub: "SQL · JS · Python Analizci",
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setActiveTab(tab.id);
                setFlowPlaying(false);
                setTracePlaying(false);
              }}
              className="pressable relative flex items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors"
              style={{
                backgroundColor: active ? "var(--inv-bg)" : "transparent",
                color: active ? "var(--inv-ink)" : "var(--ink-primary)",
              }}
            >
              <tab.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{tab.label}</div>
                <div
                  className="truncate text-[11px]"
                  style={{
                    color: active ? "var(--inv-muted)" : "var(--ink-muted)",
                  }}
                >
                  {tab.sub}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: ANIMATED DEVICE & SYSTEM FLOW */}
      {activeTab === "device" && (
        <section aria-label="Cihaz ve sistem akışı anlatımı" className="space-y-5">
          {/* Scenario selector */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {DEVICE_FLOWS.map((scenario) => {
              const selected = scenario.id === currentFlow.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => {
                    setFlowId(scenario.id);
                    setFlowStep(0);
                    setFlowPlaying(false);
                  }}
                  className="surface-card surface-card-interactive p-4 text-left"
                  style={{
                    borderColor: selected
                      ? "var(--border-strong)"
                      : "var(--border-hairline)",
                  }}
                  aria-pressed={selected}
                >
                  <div
                    className="font-mono-code text-[11px] font-medium"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {scenario.badge}
                  </div>
                  <div className="mt-1 text-sm font-semibold">
                    {scenario.title}
                  </div>
                  <p
                    className="mt-1 text-xs leading-snug"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    {scenario.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Schematic Stage */}
          <BorderBeam
            size="md"
            colorVariant="mono"
            theme={isDark ? "dark" : "light"}
            active={allowMotion && flowPlaying}
            strength={0.7}
            className="w-full"
            style={{ borderRadius: 18 }}
          >
            <div className="panel-frame space-y-6 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span
                    className="font-mono-code text-xs font-medium tabular-nums"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Adım {flowStep + 1} / {currentFlow.steps.length} ·{" "}
                    {flowStepData.busLabel}
                  </span>
                  <h2 className="mt-0.5 text-xl font-bold tracking-tight">
                    {flowStepData.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlowPlaying(false);
                      setFlowStep((s) => Math.max(0, s - 1));
                    }}
                    disabled={flowStep === 0}
                    className="pressable btn-subtle flex h-9 w-9 items-center justify-center disabled:opacity-40"
                    aria-label="Önceki adım"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (flowStep >= currentFlow.steps.length - 1) {
                        setFlowStep(0);
                      }
                      setFlowPlaying((p) => !p);
                    }}
                    className="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    {flowPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Duraklat</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Oynat</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlowPlaying(false);
                      setFlowStep((s) =>
                        Math.min(currentFlow.steps.length - 1, s + 1)
                      );
                    }}
                    disabled={flowStep >= currentFlow.steps.length - 1}
                    className="pressable btn-subtle flex h-9 w-9 items-center justify-center disabled:opacity-40"
                    aria-label="Sonraki adım"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlowPlaying(false);
                      setFlowStep(0);
                    }}
                    className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
                    aria-label="Başa sar"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Hardware / Pipeline Nodes */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                {currentFlow.nodes.map((node, idx) => {
                  const isActive = node.id === flowStepData.activeNodeId;
                  return (
                    <motion.button
                      key={node.id}
                      type="button"
                      onClick={() => {
                        setFlowPlaying(false);
                        const matchIdx = currentFlow.steps.findIndex(
                          (s) => s.activeNodeId === node.id
                        );
                        if (matchIdx >= 0) setFlowStep(matchIdx);
                      }}
                      animate={
                        allowMotion && isActive
                          ? { y: -4, scale: 1.02 }
                          : { y: 0, scale: 1 }
                      }
                      transition={{ type: "spring", duration: 0.35, bounce: 0 }}
                      className={`pressable flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                        isActive ? "hg-node-active" : ""
                      }`}
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="font-mono-code opacity-75">
                          0{idx + 1}
                        </span>
                        {isActive && (
                          <span className="font-mono-code text-[10px]">
                            AKTİF
                          </span>
                        )}
                      </div>
                      <div className="mt-3">
                        <div className="text-sm font-bold leading-snug">
                          {node.label}
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80">
                          {node.role}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Narration + Live Registers */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div
                  className="rounded-xl border-l-4 p-4 lg:col-span-7"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                  aria-live="polite"
                >
                  <div
                    className="text-xs font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Bu adımda cihaz içinde ne oluyor?
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    {flowStepData.narration}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 lg:col-span-5">
                  {flowStepData.registers.map((reg) => (
                    <div
                      key={reg.label}
                      className="rounded-xl border p-3 transition-colors"
                      style={{
                        borderColor: reg.changed
                          ? "var(--border-strong)"
                          : "var(--border-hairline)",
                        backgroundColor: reg.changed
                          ? "var(--surface-elevated)"
                          : "var(--surface-subtle)",
                      }}
                    >
                      <div
                        className="font-mono-code text-[11px]"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {reg.label}
                      </div>
                      <div
                        translate="no"
                        className="font-mono-code mt-1 truncate text-sm font-bold tabular-nums"
                      >
                        {reg.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </BorderBeam>
        </section>
      )}

      {/* TAB 2: STEP-BY-STEP CODE EXECUTION VISUALIZER */}
      {activeTab === "trace" && (
        <section aria-label="Adım adım kod çalışma izleyicisi" className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {EXECUTION_TRACES.map((t) => {
              const selected = t.id === currentTrace.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTraceId(t.id);
                    setTraceStep(0);
                    setTracePlaying(false);
                  }}
                  className={`pressable px-3.5 py-2 text-xs font-semibold ${
                    selected ? "btn-ink" : "btn-subtle"
                  }`}
                  aria-pressed={selected}
                >
                  {t.title}
                </button>
              );
            })}
          </div>

          <div className="panel-frame space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div
                  className="font-mono-code text-xs tabular-nums"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {currentTrace.gradeTag} · Adım {traceStep + 1} /{" "}
                  {currentTrace.steps.length}
                </div>
                <h2 className="mt-0.5 text-lg font-bold tracking-tight">
                  {currentTrace.title}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTracePlaying(false);
                    setTraceStep((s) => Math.max(0, s - 1));
                  }}
                  disabled={traceStep === 0}
                  className="pressable btn-subtle flex h-9 w-9 items-center justify-center disabled:opacity-40"
                  aria-label="Önceki satır adımı"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (traceStep >= currentTrace.steps.length - 1) {
                      setTraceStep(0);
                    }
                    setTracePlaying((p) => !p);
                  }}
                  className="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  {tracePlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Duraklat</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Adım Adım Oynat</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTracePlaying(false);
                    setTraceStep((s) =>
                      Math.min(currentTrace.steps.length - 1, s + 1)
                    );
                  }}
                  disabled={traceStep >= currentTrace.steps.length - 1}
                  className="pressable btn-subtle flex h-9 w-9 items-center justify-center disabled:opacity-40"
                  aria-label="Sonraki satır adımı"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTracePlaying(false);
                    setTraceStep(0);
                  }}
                  className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
                  aria-label="Sıfırla"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Code Lines Panel */}
              <div
                translate="no"
                className="overflow-x-auto rounded-xl border p-3 lg:col-span-7"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <ol className="hg-code-editor space-y-1">
                  {currentTrace.code.map((lineText, idx) => {
                    const lineNum = idx + 1;
                    const active = traceStepData.line === lineNum;
                    return (
                      <li
                        key={lineNum}
                        className="flex items-center gap-3 rounded-lg px-2.5 py-1.5 transition-colors"
                        style={{
                          backgroundColor: active
                            ? "var(--inv-bg)"
                            : "transparent",
                          color: active
                            ? "var(--inv-ink)"
                            : "var(--ink-primary)",
                        }}
                      >
                        <span className="w-5 shrink-0 text-right text-xs opacity-60 tabular-nums">
                          {lineNum}
                        </span>
                        <code className="whitespace-pre">{lineText}</code>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* RAM / Variables & Console Output */}
              <div className="space-y-4 lg:col-span-5">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div
                    className="mb-2.5 text-xs font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Bellek / Değişken Durumu
                  </div>
                  <div className="space-y-2">
                    {traceStepData.vars.map((v) => (
                      <div
                        key={v.name}
                        className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                        style={{
                          borderColor: v.changed
                            ? "var(--border-strong)"
                            : "var(--border-hairline)",
                          backgroundColor: v.changed
                            ? "var(--surface-elevated)"
                            : "var(--surface-page)",
                        }}
                      >
                        <span translate="no" className="font-mono-code font-semibold">
                          {v.name}
                        </span>
                        <span
                          translate="no"
                          className="font-mono-code truncate font-bold tabular-nums"
                        >
                          {v.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-xl border-l-4 p-4"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                  aria-live="polite"
                >
                  <div
                    className="text-xs font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Satır {traceStepData.line} Açıklaması
                  </div>
                  <p className="mt-1 text-sm leading-relaxed">
                    {traceStepData.narration}
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-page)",
                  }}
                >
                  <div
                    className="mb-1.5 font-mono-code text-[11px] font-semibold"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Konsol / Sonuç Çıktısı
                  </div>
                  {traceStepData.output.length === 0 ? (
                    <div
                      className="font-mono-code text-xs"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      Henüz çıktı üretilmedi…
                    </div>
                  ) : (
                    <pre
                      translate="no"
                      className="font-mono-code overflow-x-auto text-xs font-semibold"
                    >
                      {traceStepData.output.join("\n")}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: INTERACTIVE CODE WRITER & BUG FINDER */}
      {activeTab === "bug" && (
        <section aria-label="Kod yaz ve hata bul penceresi" className="space-y-5">
          {/* Mode & Mission Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => selectMission(currentMission.id)}
                className={`pressable px-3.5 py-2 text-xs font-semibold ${
                  bugMode === "mission" ? "btn-ink" : "btn-subtle"
                }`}
              >
                Hata Avı Görevleri (6)
              </button>
              <button
                type="button"
                onClick={() => {
                  setBugMode("free");
                  setShowHint(false);
                  setCheckedOnce(false);
                }}
                className={`pressable px-3.5 py-2 text-xs font-semibold ${
                  bugMode === "free" ? "btn-ink" : "btn-subtle"
                }`}
              >
                Serbest Kod Kontrolü
              </button>
            </div>

            {bugMode === "free" && (
              <div className="flex items-center gap-1.5">
                {(["sql", "js", "python"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setFreeLang(lang);
                      setCheckedOnce(false);
                    }}
                    className={`pressable px-3 py-1.5 font-mono-code text-xs font-semibold uppercase ${
                      freeLang === lang ? "btn-ink" : "btn-subtle"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
          </div>

          {bugMode === "mission" && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {BUG_MISSIONS.map((m) => {
                const active = m.id === currentMission.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectMission(m.id)}
                    className="surface-card surface-card-interactive p-3.5 text-left"
                    style={{
                      borderColor: active
                        ? "var(--border-strong)"
                        : "var(--border-hairline)",
                    }}
                    aria-pressed={active}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className="font-mono-code font-semibold uppercase"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {m.lang}
                      </span>
                      <span
                        className="rounded-md border px-1.5 py-0.5 text-[10px]"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        {m.difficulty}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold sm:text-sm">
                      {m.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Editor + Live Bug Diagnostic Window */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="panel-frame flex flex-col overflow-hidden lg:col-span-7">
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="font-mono-code uppercase">
                    {activeLang}
                  </span>
                  <span style={{ color: "var(--ink-muted)" }}>·</span>
                  <span>
                    {bugMode === "mission"
                      ? currentMission.title
                      : "Serbest Hata Tarayıcı"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {bugMode === "mission" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowHint((v) => !v)}
                        className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>İpucu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCode(currentMission.buggyCode);
                          setCheckedOnce(false);
                        }}
                        className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sıfırla</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {bugMode === "mission" && (
                <div
                  className="border-b px-4 py-3 text-xs leading-relaxed"
                  style={{
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {currentMission.description}
                  {showHint && (
                    <div
                      className="mt-2 rounded-lg border-l-4 px-3 py-2 font-medium"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      İpucu: {currentMission.hint}
                    </div>
                  )}
                </div>
              )}

              {/* Gutter + Textarea */}
              <div className="flex flex-1 focus-within:ring-2 focus-within:ring-inset">
                <div
                  aria-hidden="true"
                  className="hg-code-editor select-none border-r px-3 py-3 text-right tabular-nums"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-muted)",
                    minWidth: "2.75rem",
                  }}
                >
                  {codeLines.map((_, idx) => {
                    const ln = idx + 1;
                    const hasErr = errorLines.has(ln);
                    return (
                      <div
                        key={ln}
                        style={{
                          color: hasErr
                            ? "var(--ink-primary)"
                            : "var(--ink-muted)",
                          fontWeight: hasErr ? 700 : 400,
                        }}
                      >
                        {hasErr ? `!${ln}` : ln}
                      </div>
                    );
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <label htmlFor="hg-bug-editor" className="sr-only">
                    Kod düzenleyici ({activeLang})
                  </label>
                  <textarea
                    id="hg-bug-editor"
                    ref={editorRef}
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      setCheckedOnce(true);
                    }}
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    rows={Math.max(8, codeLines.length + 1)}
                    maxLength={2000}
                    placeholder="SQL, JavaScript veya Python kodunu buraya yaz…"
                    className="hg-code-editor w-full resize-y bg-transparent p-3 outline-none"
                    style={{ color: "var(--ink-primary)" }}
                  />
                </div>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <span
                  className="font-mono-code text-[11px] tabular-nums"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {code.length} / 2000 karakter · Canlı statik analiz (eval yok)
                </span>
                <div className="flex items-center gap-2">
                  {bugMode === "mission" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCode(currentMission.solutionCode);
                        setCheckedOnce(true);
                      }}
                      className="pressable btn-outline px-3 py-1.5 text-xs font-semibold"
                    >
                      Doğru Çözümü Göster
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCheckedOnce(true)}
                    className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <Bug className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hataları Tara</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Diagnostic Panel */}
            <div className="panel-frame flex flex-col gap-4 p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight">
                  Hata Tarama Raporu
                </h2>
                <span
                  className="font-mono-code rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums"
                  style={{
                    backgroundColor:
                      errorCount === 0 ? "var(--inv-bg)" : "var(--surface-subtle)",
                    color:
                      errorCount === 0 ? "var(--inv-ink)" : "var(--ink-primary)",
                    border: "1px solid var(--border-strong)",
                  }}
                >
                  {errorCount === 0
                    ? "Temiz · 0 Hata"
                    : `${errorCount} Hata Bulundu`}
                </span>
              </div>

              <div className="space-y-3" aria-live="polite">
                {diagnostics.length === 0 ? (
                  <div
                    className="space-y-2 rounded-xl border p-5 text-center"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <CheckCircle2
                      className="mx-auto h-7 w-7"
                      aria-hidden="true"
                    />
                    <div className="text-sm font-bold">
                      {checkedOnce
                        ? "Tüm hatalar temizlendi"
                        : "Kodda bilinen sözdizimi hatası yok"}
                    </div>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      Sorgu/kod yapısı kurallara uygun görünüyor. İstersen başka
                      bir görev seçip yeni hatalar avlayabilirsin.
                    </p>
                  </div>
                ) : (
                  diagnostics.map((d) => (
                    <article
                      key={d.id}
                      className="space-y-1.5 rounded-xl border p-4"
                      style={{
                        borderColor:
                          d.severity === "error"
                            ? "var(--border-strong)"
                            : "var(--border-hairline)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{d.title}</span>
                        </span>
                        <span
                          className="font-mono-code shrink-0 rounded border px-1.5 py-0.5 text-[11px] tabular-nums"
                          style={{
                            borderColor: "var(--border-hairline)",
                            color: "var(--ink-muted)",
                          }}
                        >
                          Satır {d.line}
                        </span>
                      </div>
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {d.message}
                      </p>
                      <p className="text-xs font-semibold">
                        Düzeltme: {d.fix}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
