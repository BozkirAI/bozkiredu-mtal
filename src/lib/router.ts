import { useCallback, useEffect, useState } from "react";
import type { UnitTabId } from "../types/curriculum";

export type AppRoute =
  | { kind: "home" }
  | { kind: "landing" }
  | { kind: "subject"; grade: number; fieldSlug: string; subjectSlug: string }
  | { kind: "mock"; grade: number; fieldSlug: string; subjectSlug: string }
  | { kind: "unit"; unitId: string; tab?: UnitTabId; cardIndex?: number }
  | { kind: "custom-unit"; unitId: string; tab?: UnitTabId }
  | { kind: "glossary" }
  | { kind: "atelier" }
  | { kind: "schedule" }
  | { kind: "sprint" }
  | { kind: "playlist" }
  | { kind: "library" }
  | { kind: "software" }
  | { kind: "codelab" }
  | { kind: "settings" }
  | { kind: "review" }
  | { kind: "report" };

const VALID_TABS: Set<string> = new Set([
  "ozet",
  "kartlar",
  "eslestirme",
  "etkinlik",
  "test",
]);

export function parseHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, "").replace(/^\/+/, "");
  if (!cleaned) return { kind: "home" };

  const [pathPart, queryPart] = cleaned.split("?");
  const segments = pathPart.split("/").filter(Boolean);

  if (segments[0] === "tanitim") return { kind: "landing" };
  if (segments[0] === "sozluk") return { kind: "glossary" };
  if (segments[0] === "atolye") return { kind: "atelier" };
  if (segments[0] === "takvim") return { kind: "schedule" };
  if (segments[0] === "sprint") return { kind: "sprint" };
  if (segments[0] === "liste") return { kind: "playlist" };
  if (segments[0] === "karne") return { kind: "report" };
  if (segments[0] === "tekrar") return { kind: "review" };
  if (segments[0] === "kutuphane") return { kind: "library" };
  if (segments[0] === "programlar") return { kind: "software" };
  if (segments[0] === "kod-lab") return { kind: "codelab" };
  if (segments[0] === "ayarlar") return { kind: "settings" };

  if (segments[0] === "sinif" && segments.length >= 4) {
    const grade = Number(segments[1]);
    if (Number.isInteger(grade)) {
      return {
        kind: "subject",
        grade,
        fieldSlug: decodeURIComponent(segments[2]),
        subjectSlug: decodeURIComponent(segments[3]),
      };
    }
  }

  if (segments[0] === "prova" && segments.length >= 4) {
    const grade = Number(segments[1]);
    if (Number.isInteger(grade)) {
      return {
        kind: "mock",
        grade,
        fieldSlug: decodeURIComponent(segments[2]),
        subjectSlug: decodeURIComponent(segments[3]),
      };
    }
  }

  if (segments[0] === "ozel-unite" && segments.length >= 2) {
    const params = new URLSearchParams(queryPart ?? "");
    const tabParam = params.get("sekme");
    const tab =
      tabParam && VALID_TABS.has(tabParam) ? (tabParam as UnitTabId) : undefined;
    return {
      kind: "custom-unit",
      unitId: decodeURIComponent(segments[1]),
      tab,
    };
  }

  if (segments[0] === "unite" && segments.length >= 2) {
    const params = new URLSearchParams(queryPart ?? "");
    const tabParam = params.get("sekme");
    const konuParam = params.get("konu");
    const tab =
      tabParam && VALID_TABS.has(tabParam) ? (tabParam as UnitTabId) : undefined;
    const cardIndex =
      konuParam !== null && Number.isInteger(Number(konuParam))
        ? Number(konuParam)
        : undefined;
    return {
      kind: "unit",
      unitId: decodeURIComponent(segments[1]),
      tab,
      cardIndex,
    };
  }

  return { kind: "home" };
}

export function buildHash(route: AppRoute): string {
  switch (route.kind) {
    case "home":
      return "#/";
    case "landing":
      return "#/tanitim";
    case "glossary":
      return "#/sozluk";
    case "atelier":
      return "#/atolye";
    case "schedule":
      return "#/takvim";
    case "sprint":
      return "#/sprint";
    case "playlist":
      return "#/liste";
    case "report":
      return "#/karne";
    case "review":
      return "#/tekrar";
    case "library":
      return "#/kutuphane";
    case "software":
      return "#/programlar";
    case "codelab":
      return "#/kod-lab";
    case "settings":
      return "#/ayarlar";
    case "subject":
      return `#/sinif/${route.grade}/${encodeURIComponent(route.fieldSlug)}/${encodeURIComponent(route.subjectSlug)}`;
    case "mock":
      return `#/prova/${route.grade}/${encodeURIComponent(route.fieldSlug)}/${encodeURIComponent(route.subjectSlug)}`;
    case "custom-unit":
      return route.tab && route.tab !== "ozet"
        ? `#/ozel-unite/${encodeURIComponent(route.unitId)}?sekme=${route.tab}`
        : `#/ozel-unite/${encodeURIComponent(route.unitId)}`;
    case "unit": {
      const params = new URLSearchParams();
      if (route.tab && route.tab !== "ozet") params.set("sekme", route.tab);
      if (typeof route.cardIndex === "number") {
        params.set("konu", String(route.cardIndex));
      }
      const q = params.toString();
      return q
        ? `#/unite/${encodeURIComponent(route.unitId)}?${q}`
        : `#/unite/${encodeURIComponent(route.unitId)}`;
    }
  }
}

export function useHashRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== "undefined" ? parseHash(window.location.hash) : { kind: "home" }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetHash = buildHash(next);
    if (window.location.hash === targetHash) {
      setRoute(next);
      return;
    }
    window.location.hash = targetHash;
  }, []);

  return { route, navigate };
}
