import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CloudRain,
  Coffee,
  Headphones,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AMBIENT_SOUNDS,
  ambientAudio,
  type AmbientSoundId,
} from "../lib/ambientAudio";
import type { PomodoroStats } from "../types/curriculum";

interface PomodoroTimerProps {
  stats?: PomodoroStats;
  compact?: boolean;
  fullWidth?: boolean;
  onCompleteFocus: (focusMinutes: number) => void;
  onTitlePrefixChange: (prefix: string | null) => void;
  onAnnounce: (message: string) => void;
}

interface Preset {
  id: string;
  label: string;
  focusMin: number;
  breakMin: number;
}

const PRESETS: Preset[] = [
  { id: "classic", label: "25 / 5", focusMin: 25, breakMin: 5 },
  { id: "deep", label: "50 / 10", focusMin: 50, breakMin: 10 },
  { id: "sprint", label: "15 / 3", focusMin: 15, breakMin: 3 },
];

function playCompletionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.6);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // AudioContext blocked or unavailable
  }
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PomodoroTimer({
  stats,
  compact = false,
  fullWidth = false,
  onCompleteFocus,
  onTitlePrefixChange,
  onAnnounce,
}: PomodoroTimerProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [preset, setPreset] = useState<Preset>(PRESETS[0]);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].focusMin * 60);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);

  // Ambient sound mixer state (Web Audio API — 100% offline)
  const [ambient, setAmbient] = useState<AmbientSoundId>("off");
  const [ambientVol, setAmbientVol] = useState(0.4);
  const [focusGoal, setFocusGoal] = useState("");

  const triggerRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef(false);

  const totalPhaseSeconds =
    (phase === "focus" ? preset.focusMin : preset.breakMin) * 60;
  const progressRatio =
    totalPhaseSeconds > 0
      ? Math.max(0, Math.min(1, 1 - secondsLeft / totalPhaseSeconds))
      : 0;

  const switchPhase = useCallback(
    (nextPhase: "focus" | "break", nextPreset = preset) => {
      setRunning(false);
      setPhase(nextPhase);
      setSecondsLeft(
        (nextPhase === "focus" ? nextPreset.focusMin : nextPreset.breakMin) * 60
      );
      completedRef.current = false;
    },
    [preset]
  );

  // Sync ambient audio engine
  const handleSelectAmbient = (id: AmbientSoundId) => {
    setAmbient(id);
    if (id === "off") {
      ambientAudio.stop();
    } else {
      ambientAudio.play(id, ambientVol);
    }
  };

  const handleVolumeChange = (vol: number) => {
    setAmbientVol(vol);
    ambientAudio.setVolume(vol);
  };

  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    completedRef.current = false;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [running]);

  // Handle phase finish
  useEffect(() => {
    if (!running || secondsLeft > 0 || completedRef.current) return;
    completedRef.current = true;
    setRunning(false);

    if (!muted) {
      playCompletionChime();
    }

    if (phase === "focus") {
      onCompleteFocus(preset.focusMin);
      onAnnounce(
        `${preset.focusMin} dakikalık odak seansı tamamlandı. Şimdi ${preset.breakMin} dakika mola verebilirsin.`
      );
      setPhase("break");
      setSecondsLeft(preset.breakMin * 60);
    } else {
      onAnnounce("Mola süresi bitti. Yeni odak seansına hazırsın.");
      setPhase("focus");
      setSecondsLeft(preset.focusMin * 60);
    }
  }, [
    running,
    secondsLeft,
    muted,
    phase,
    preset,
    onCompleteFocus,
    onAnnounce,
  ]);

  // Sync browser tab title
  useEffect(() => {
    if (running) {
      const label = phase === "focus" ? "Odak" : "Mola";
      onTitlePrefixChange(`${formatClock(secondsLeft)} · ${label}`);
    } else {
      onTitlePrefixChange(null);
    }
    return () => onTitlePrefixChange(null);
  }, [running, secondsLeft, phase, onTitlePrefixChange]);

  // Enter / exit fullscreen studio (also attempts native browser fullscreen)
  const enterFullscreen = () => {
    setOpen(false);
    setFullscreen(true);
    if (
      document.documentElement.requestFullscreen &&
      !document.fullscreenElement
    ) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const exitFullscreen = useCallback(() => {
    setFullscreen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    triggerRef.current?.focus();
  }, []);

  // Close popover or fullscreen on Escape
  useEffect(() => {
    if (!open && !fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (fullscreen) {
          exitFullscreen();
        } else {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, fullscreen, exitFullscreen]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const fsRadius = 122;
  const fsCircumference = 2 * Math.PI * fsRadius;
  const fsDashOffset = fsCircumference * (1 - progressRatio);

  return (
    <div className={fullWidth ? "w-full" : "relative"}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`pressable flex h-9 items-center gap-2 text-sm font-semibold ${
          fullWidth
            ? compact
              ? "w-full justify-center px-0"
              : "w-full justify-between px-3"
            : "px-2.5 sm:px-3"
        } ${running || ambient !== "off" ? "btn-ink" : "btn-subtle"}`}
        aria-expanded={open || fullscreen}
        aria-haspopup="dialog"
        aria-label={
          running
            ? `Pomodoro çalışıyor: ${formatClock(secondsLeft)}`
            : "Pomodoro odak sayacını ve ambiyans seslerini aç"
        }
        title="Pomodoro Sayacı & Ambiyans Sesleri"
      >
        <span className="inline-flex items-center gap-2">
          {phase === "break" && running ? (
            <Coffee className="h-4 w-4 shrink-0" />
          ) : ambient !== "off" && !running ? (
            <CloudRain className="h-4 w-4 shrink-0" />
          ) : (
            <Timer className="h-4 w-4 shrink-0" />
          )}
          {!compact && (
            <span className="tabular-nums text-xs sm:text-sm">
              {running ? formatClock(secondsLeft) : "Odak / Ses"}
            </span>
          )}
        </span>
        {!compact && fullWidth && ambient !== "off" && (
          <Headphones className="h-3.5 w-3.5 shrink-0 opacity-80" />
        )}
      </button>

      {/* Portal for Popover AND Animated Fullscreen Focus Studio */}
      {createPortal(
        <>
          {/* Compact Popover Dialog */}
          <AnimatePresence>
            {open && !fullscreen && (
              <div
                className="no-print fixed inset-0 z-50 flex items-start justify-end p-4 sm:p-6"
                onClick={() => setOpen(false)}
              >
                <motion.div
                  key="pomodoro-popover"
                  layoutId={reduced ? undefined : "pomodoro-surface"}
                  role="dialog"
                  aria-label="Pomodoro Odak Sayacı"
                  onClick={(e) => e.stopPropagation()}
                  className="overscroll-contain max-h-[90dvh] w-[min(94vw,350px)] overflow-y-auto border-2 p-5 shadow-lg"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-page)",
                    color: "var(--ink-primary)",
                  }}
                  initial={
                    reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }
                  }
                  animate={
                    reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
                  }
                  exit={
                    reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -6 }
                  }
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold">
                      <Timer className="h-4 w-4" />
                      <span>Pomodoro & Ambiyans</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={enterFullscreen}
                        className="pressable btn-ink inline-flex h-7 items-center gap-1 px-2 text-[11px] font-bold"
                        title="Tam ekran odak moduna büyüt"
                      >
                        <Maximize2 className="h-3 w-3" />
                        <span>Tam Ekran</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        className="pressable btn-subtle flex h-7 w-7 items-center justify-center"
                        aria-label={muted ? "Sesi aç" : "Sesi kapat"}
                        title={muted ? "Bitiş zili kapalı" : "Bitiş zili açık"}
                      >
                        {muted ? (
                          <VolumeX className="h-3.5 w-3.5" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          triggerRef.current?.focus();
                        }}
                        className="pressable btn-subtle flex h-7 w-7 items-center justify-center"
                        aria-label="Kapat"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Phase tabs */}
                  <div
                    className="mb-3 grid grid-cols-2 gap-1 p-1"
                    style={{
                      backgroundColor: "var(--surface-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => switchPhase("focus")}
                      className="pressable py-1.5 text-xs font-bold"
                      style={{
                        backgroundColor:
                          phase === "focus" ? "var(--inv-bg)" : "transparent",
                        color:
                          phase === "focus"
                            ? "var(--inv-ink)"
                            : "var(--ink-secondary)",
                      }}
                    >
                      Odak ({preset.focusMin} dk)
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPhase("break")}
                      className="pressable py-1.5 text-xs font-bold"
                      style={{
                        backgroundColor:
                          phase === "break" ? "var(--inv-bg)" : "transparent",
                        color:
                          phase === "break"
                            ? "var(--inv-ink)"
                            : "var(--ink-secondary)",
                      }}
                    >
                      Mola ({preset.breakMin} dk)
                    </button>
                  </div>

                  {/* Circular Monochrome Dial */}
                  <div className="relative mx-auto my-2 flex h-36 w-36 items-center justify-center">
                    <svg
                      className="h-36 w-36 -rotate-90"
                      viewBox="0 0 136 136"
                      aria-hidden="true"
                    >
                      <circle
                        cx="68"
                        cy="68"
                        r={radius}
                        fill="none"
                        stroke="var(--border-hairline)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="68"
                        cy="68"
                        r={radius}
                        fill="none"
                        stroke="var(--ink-primary)"
                        strokeWidth="5"
                        strokeLinecap="square"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        style={{
                          transition: reduced
                            ? "none"
                            : "stroke-dashoffset 300ms linear",
                        }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-extrabold tabular-nums tracking-tight">
                        {formatClock(secondsLeft)}
                      </span>
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {phase === "focus" ? "Çalışma" : "Dinlenme"}
                      </span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRunning((r) => !r)}
                      className="pressable btn-ink flex flex-1 items-center justify-center gap-2 py-2.5 text-sm font-bold"
                    >
                      {running ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>Duraklat</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>Başlat</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPhase(phase)}
                      className="pressable btn-subtle flex h-10 w-10 items-center justify-center"
                      aria-label="Sayacı sıfırla"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Presets */}
                  <div
                    className="mt-3.5 border-t pt-3"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      {PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPreset(p);
                            switchPhase("focus", p);
                          }}
                          className={`pressable py-1.5 text-xs font-bold tabular-nums ${
                            preset.id === p.id ? "btn-ink" : "btn-subtle"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ambient Sound Mixer */}
                  <div
                    className="mt-3.5 space-y-2.5 border-t pt-3"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <Headphones className="h-3.5 w-3.5" />
                        <span>Ambiyans Sesleri (Çevrimdışı)</span>
                      </span>
                      {ambient !== "off" && (
                        <span className="tabular-nums">
                          %{Math.round(ambientVol * 100)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {AMBIENT_SOUNDS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectAmbient(s.id)}
                          className={`pressable px-2.5 py-1 text-[11px] font-bold ${
                            ambient === s.id ? "btn-ink" : "btn-subtle"
                          }`}
                          title={s.desc}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>

                    {ambient !== "off" && (
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={ambientVol}
                        onChange={(e) =>
                          handleVolumeChange(Number(e.target.value))
                        }
                        aria-label="Ambiyans ses seviyesi"
                        className="w-full accent-current"
                      />
                    )}
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between border-t pt-2.5 text-xs"
                    style={{
                      borderColor: "var(--border-hairline)",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    <span>Tamamlanan:</span>
                    <strong className="tabular-nums">
                      {stats?.completedSessions ?? 0} seans (
                      {stats?.totalFocusMinutes ?? 0} dk)
                    </strong>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Animated FULLSCREEN Focus Studio */}
          <AnimatePresence>
            {fullscreen && (
              <motion.div
                key="pomodoro-fullscreen"
                layoutId={reduced ? undefined : "pomodoro-surface"}
                role="dialog"
                aria-modal="true"
                aria-label="Tam Ekran Pomodoro Odak Stüdyosu"
                className="no-print fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto p-5 sm:p-8"
                style={{
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-primary)",
                }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={{
                  type: "spring",
                  duration: 0.42,
                  bounce: 0,
                }}
              >
                {/* Top bar of fullscreen studio */}
                <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                    <Timer className="h-4 w-4" />
                    <span>BozkırEdu · Tam Ekran Odak Stüdyosu</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
                      aria-label={muted ? "Bitiş zilini aç" : "Bitiş zilini kapat"}
                    >
                      {muted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={exitFullscreen}
                      className="pressable btn-outline inline-flex h-9 items-center gap-1.5 px-3.5 text-xs font-bold"
                    >
                      <Minimize2 className="h-4 w-4" />
                      <span>Küçült (Esc)</span>
                    </button>
                  </div>
                </div>

                {/* Center giant animated dial */}
                <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center py-6 text-center">
                  {/* Phase switcher */}
                  <div
                    className="mb-6 inline-flex items-center gap-1 border p-1"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => switchPhase("focus")}
                      className={`pressable px-4 py-1.5 text-xs font-bold sm:text-sm ${
                        phase === "focus" ? "btn-ink" : ""
                      }`}
                    >
                      Odak ({preset.focusMin} dk)
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPhase("break")}
                      className={`pressable px-4 py-1.5 text-xs font-bold sm:text-sm ${
                        phase === "break" ? "btn-ink" : ""
                      }`}
                    >
                      Mola ({preset.breakMin} dk)
                    </button>
                  </div>

                  <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
                    <svg
                      className="h-full w-full -rotate-90"
                      viewBox="0 0 280 280"
                      aria-hidden="true"
                    >
                      <circle
                        cx="140"
                        cy="140"
                        r={fsRadius}
                        fill="none"
                        stroke="var(--border-hairline)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="140"
                        cy="140"
                        r={fsRadius}
                        fill="none"
                        stroke="var(--ink-primary)"
                        strokeWidth="8"
                        strokeLinecap="square"
                        strokeDasharray={fsCircumference}
                        strokeDashoffset={fsDashOffset}
                        style={{
                          transition: reduced
                            ? "none"
                            : "stroke-dashoffset 300ms linear",
                        }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-extrabold tabular-nums tracking-tight sm:text-6xl">
                        {formatClock(secondsLeft)}
                      </span>
                      <span
                        className="mt-1 text-xs font-bold uppercase tracking-widest"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {phase === "focus" ? "Derin Odak" : "Kısa Mola"}
                      </span>
                    </div>
                  </div>

                  {/* Current study target input */}
                  <input
                    type="text"
                    value={focusGoal}
                    onChange={(e) => setFocusGoal(e.target.value)}
                    placeholder="Şu an ne çalışıyorsun? (Örn. 10. Sınıf Ağ Sistemleri Ünite 2)"
                    className="mt-6 w-full max-w-md border-b-2 bg-transparent px-3 py-2 text-center text-sm font-semibold outline-none sm:text-base"
                    style={{
                      borderColor: "var(--border-hairline)",
                      color: "var(--ink-primary)",
                    }}
                  />

                  {/* Main play/pause + reset + presets */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setRunning((r) => !r)}
                      className="pressable btn-ink inline-flex items-center gap-2 px-8 py-3 text-sm font-extrabold sm:text-base"
                    >
                      {running ? (
                        <>
                          <Pause className="h-5 w-5" />
                          <span>Duraklat</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-5 w-5 fill-current" />
                          <span>{secondsLeft < totalPhaseSeconds ? "Devam Et" : "Başlat"}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPhase(phase)}
                      className="pressable btn-outline inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Sıfırla</span>
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPreset(p);
                          switchPhase("focus", p);
                        }}
                        className={`pressable px-3 py-1 text-xs font-bold tabular-nums ${
                          preset.id === p.id ? "btn-ink" : "btn-subtle"
                        }`}
                      >
                        {p.label} dk
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bottom Ambient Sound Studio Bar */}
                <div
                  className="mx-auto flex w-full max-w-4xl flex-col justify-between gap-4 border p-4 sm:flex-row sm:items-center"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--surface-subtle)",
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-extrabold">
                      <CloudRain className="h-4 w-4" />
                      <span>Ambiyans:</span>
                    </span>
                    {AMBIENT_SOUNDS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectAmbient(s.id)}
                        className={`pressable px-3 py-1.5 text-xs font-bold ${
                          ambient === s.id ? "btn-ink" : "btn-outline"
                        }`}
                        title={s.desc}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    {ambient !== "off" && (
                      <div className="flex items-center gap-2">
                        <Volume2 className="h-4 w-4 shrink-0" />
                        <input
                          type="range"
                          min={0.05}
                          max={1}
                          step={0.05}
                          value={ambientVol}
                          onChange={(e) =>
                            handleVolumeChange(Number(e.target.value))
                          }
                          aria-label="Ambiyans ses seviyesi"
                          className="w-28 accent-current"
                        />
                        <span className="w-8 text-right text-xs font-bold tabular-nums">
                          %{Math.round(ambientVol * 100)}
                        </span>
                      </div>
                    )}
                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {stats?.completedSessions ?? 0} seans ·{" "}
                      {stats?.totalFocusMinutes ?? 0} dk
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>,
        document.body
      )}
    </div>
  );
}
