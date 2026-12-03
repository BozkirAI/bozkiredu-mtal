import { useEffect, useRef } from "react";
import type { AppRoute } from "../lib/router";
import type { HighGraphicsMode } from "../types/curriculum";
import { HighGraphicsStage, type ActiveHighGraphicsMode } from "./HighGraphicsStage";
import "./high-graphics.css";

interface HighGraphicsLayerProps {
  mode: ActiveHighGraphicsMode;
  animationsEnabled: boolean;
  isCodeLabActive?: boolean;
  onSwitchMode?: (next: HighGraphicsMode) => void;
  onNavigate?: (route: AppRoute) => void;
}

export function HighGraphicsLayer({
  mode,
  animationsEnabled,
}: HighGraphicsLayerProps) {
  const scrollBarRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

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
    </>
  );
}
