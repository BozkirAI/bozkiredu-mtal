import { useEffect, useRef } from "react";
import { BorderBeam } from "border-beam";
import { Contrast, Cpu, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { AppRoute } from "../lib/router";
import type { HighGraphicsMode } from "../types/curriculum";
import { HighGraphicsStage, type ActiveHighGraphicsMode } from "./HighGraphicsStage";
import "./high-graphics.css";

interface HighGraphicsLayerProps {
  mode: ActiveHighGraphicsMode;
  animationsEnabled: boolean;
  isCodeLabActive: boolean;
  onSwitchMode: (next: HighGraphicsMode) => void;
  onNavigate: (route: AppRoute) => void;
}

export function HighGraphicsLayer({
  mode,
  animationsEnabled,
  isCodeLabActive,
  onSwitchMode,
  onNavigate,
}: HighGraphicsLayerProps) {
  const scrollBarRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const isDark = mode === "hg-dark";
  const allowMotion = animationsEnabled && !reduced;

  // GSAP ScrollTrigger top hairline progress + subtle pointer spotlight
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animationsEnabled || prefersReduced) return;

    let cancelled = false;
    let cleanupGsap: (() => void) | undefined;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !scrollBarRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          gsap.to(scrollBarRef.current, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          });
        });

        cleanupGsap = () => mm.revert();
      })
      .catch(() => {
        // Fallback silently if gsap fails to load
      });

    const onPointerMove = (event: PointerEvent) => {
      if (!spotlightRef.current) return;
      spotlightRef.current.style.setProperty("--hg-mx", `${event.clientX}px`);
      spotlightRef.current.style.setProperty("--hg-my", `${event.clientY}px`);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      cancelled = true;
      cleanupGsap?.();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [animationsEnabled]);

  const toggleMonochromePair = () => {
    onSwitchMode(isDark ? "hg-light" : "hg-dark");
  };

  return (
    <>
      <HighGraphicsStage mode={mode} animationsEnabled={animationsEnabled} />
      <div
        ref={spotlightRef}
        className="hg-spotlight-layer no-print"
        aria-hidden="true"
      />
      <div
        ref={scrollBarRef}
        className="hg-scroll-bar no-print"
        aria-hidden="true"
      />

      {/* High Graphics Studio Dock (visible ONLY while High Graphics mode is ON) */}
      <aside
        aria-label="Yüksek Grafik Stüdyo Çubuğu"
        className="hg-dock no-print"
      >
        <BorderBeam
          size="md"
          colorVariant="mono"
          theme={isDark ? "dark" : "light"}
          active={allowMotion}
          strength={0.65}
          style={{ borderRadius: 14 }}
        >
          <div className="hg-dock-inner">
            <button
              type="button"
              onClick={() => onNavigate({ kind: "codelab" })}
              className={`pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                isCodeLabActive ? "btn-ink" : "btn-subtle"
              }`}
              aria-current={isCodeLabActive ? "page" : undefined}
            >
              <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Kod &amp; Cihaz Lab</span>
            </button>

            <button
              type="button"
              onClick={toggleMonochromePair}
              className="pressable btn-subtle inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
              title={
                isDark
                  ? "Yüksek Grafik · Beyaz / Siyah temasına geç"
                  : "Yüksek Grafik · Siyah / Beyaz temasına geç"
              }
              aria-label={
                isDark
                  ? "Yüksek Grafik Beyaz Siyah temasına geç"
                  : "Yüksek Grafik Siyah Beyaz temasına geç"
              }
            >
              <Contrast className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isDark ? "Siyah / Beyaz" : "Beyaz / Siyah"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchMode("off")}
              className="pressable btn-subtle flex h-7 w-7 items-center justify-center rounded-lg"
              title="Yüksek Grafik modunu kapat ve sade arayüze dön"
              aria-label="Yüksek Grafik modunu kapat"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </BorderBeam>
      </aside>
    </>
  );
}
