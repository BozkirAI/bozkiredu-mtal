import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Award,
  BookA,
  BookmarkCheck,
  CalendarDays,
  Contrast,
  Download,
  FileText,
  Home,
  ListMusic,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Terminal,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { toPublicUrl } from "../lib/data";
import type { AppRoute } from "../lib/router";
import type { ResolvedTheme } from "../lib/theme";
import type { PomodoroStats, UserProfile } from "../types/curriculum";
import { PomodoroTimer } from "./PomodoroTimer";

const SIDEBAR_COLLAPSE_KEY = "bozkiredu-sidebar-collapsed";

interface TopBarProps {
  grades: number[];
  selectedGrade: number;
  route: AppRoute;
  isLandingMode?: boolean;
  resolvedTheme: ResolvedTheme;
  profile?: UserProfile;
  completedUnitsCount: number;
  totalUnitsCount: number;
  reviewCount: number;
  playlistUnitCount?: number;
  pomodoroStats?: PomodoroStats;
  canInstallPwa?: boolean;
  isOnline?: boolean;
  onInstallPwa?: () => void;
  onSelectGrade: (grade: number) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  onCompletePomodoro: (minutes: number) => void;
  onTitlePrefixChange: (prefix: string | null) => void;
  onAnnounce: (message: string) => void;
}

export function TopBar({
  grades,
  selectedGrade,
  route,
  isLandingMode = false,
  resolvedTheme,
  profile,
  completedUnitsCount,
  totalUnitsCount,
  reviewCount,
  playlistUnitCount = 0,
  pomodoroStats,
  canInstallPwa = false,
  isOnline = true,
  onInstallPwa,
  onSelectGrade,
  onNavigate,
  onOpenSearch,
  onToggleTheme,
  onCompletePomodoro,
  onTitlePrefixChange,
  onAnnounce,
}: TopBarProps) {
  const reduced = useReducedMotion();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toLocaleUpperCase("tr-TR")
    : "";

  const logoSrc = toPublicUrl(
    resolvedTheme === "dark"
      ? "brand/bozkiredu-white.png"
      : "brand/bozkiredu-black.png"
  );

  const navGo = (next: AppRoute) => {
    onNavigate(next);
    setMobileOpen(false);
  };

  // Minimalist top header for the Landing Page
  if (isLandingMode) {
    return (
      <header
        className="glass-header no-print sticky top-0 z-30 border-b"
        style={{
          borderColor: "var(--border-hairline)",
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate({ kind: "home" })}
            className="pressable flex shrink-0 items-center py-1 text-left"
            aria-label="BozkırEdu"
          >
            <img
              src={logoSrc}
              alt="BozkırEdu"
              className="h-5 w-auto select-none sm:h-7"
              decoding="async"
            />
          </button>

          <div className="flex items-center gap-2">
            {profile && (
              <button
                type="button"
                onClick={() => onNavigate({ kind: "home" })}
                className="pressable btn-ink px-3.5 py-2 text-xs font-bold sm:text-sm"
              >
                Kampüse geç
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate({ kind: "settings" })}
              className="pressable btn-subtle flex h-9 items-center gap-1.5 px-3 text-xs font-semibold sm:text-sm"
              title="Tema, RAM ve hesap ayarları"
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Ayarlar</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
              aria-label="Tema değiştir"
              title="Hızlı tema değiştir"
            >
              <Contrast className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  const navItems: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    route: AppRoute;
    active: boolean;
    badge?: string;
  }[] = [
    {
      id: "home",
      label: "Kampüs",
      icon: Home,
      route: { kind: "home" },
      active: route.kind === "home" || route.kind === "subject" || route.kind === "unit",
    },
    {
      id: "playlist",
      label: "Çalışma Listem",
      icon: ListMusic,
      route: { kind: "playlist" },
      active: route.kind === "playlist",
      badge: playlistUnitCount > 0 ? String(playlistUnitCount) : undefined,
    },
    {
      id: "atelier",
      label: "Bilişim Atölyesi",
      icon: Terminal,
      route: { kind: "atelier" },
      active: route.kind === "atelier",
    },
    {
      id: "glossary",
      label: "A–Z Sözlük",
      icon: BookA,
      route: { kind: "glossary" },
      active: route.kind === "glossary",
    },
    {
      id: "sprint",
      label: "60 sn Sprint",
      icon: Zap,
      route: { kind: "sprint" },
      active: route.kind === "sprint",
    },
    {
      id: "schedule",
      label: "Yazılı Takvimi",
      icon: CalendarDays,
      route: { kind: "schedule" },
      active: route.kind === "schedule",
    },
    {
      id: "library",
      label: "PDF Kütüphanem",
      icon: FileText,
      route: { kind: "library" },
      active: route.kind === "library" || route.kind === "custom-unit",
    },
    {
      id: "software",
      label: "Programlar & Kılavuz",
      icon: Package,
      route: { kind: "software" },
      active: route.kind === "software",
    },
    {
      id: "review",
      label: "Tekrar Kutum",
      icon: BookmarkCheck,
      route: { kind: "review" },
      active: route.kind === "review",
      badge: reviewCount > 0 ? String(reviewCount) : undefined,
    },
    {
      id: "report",
      label: "Çalışma Karnem",
      icon: Award,
      route: { kind: "report" },
      active: route.kind === "report",
      badge: `${completedUnitsCount}/${totalUnitsCount}`,
    },
  ];

  const renderSidebarBody = (isCompact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      {/* Top: Brand + Collapse + Grades + Search + Nav */}
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand row — logo stays visible even when collapsed */}
        <div
          className={`flex shrink-0 border-b ${
            isCompact
              ? "flex-col items-center gap-1.5 px-2 py-2.5"
              : "h-16 flex-row items-center justify-between px-3"
          }`}
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <button
            type="button"
            onClick={() => navGo({ kind: "home" })}
            className="pressable flex items-center py-0.5 text-left"
            aria-label="BozkırEdu ana sayfa"
          >
            <img
              src={logoSrc}
              alt="BozkırEdu"
              className={`w-auto select-none ${
                isCompact ? "max-h-3.5 max-w-[60px]" : "h-5"
              }`}
              decoding="async"
            />
          </button>

          <button
            type="button"
            onClick={mobileOpen ? () => setMobileOpen(false) : toggleCollapsed}
            className="pressable btn-subtle flex h-9 w-9 shrink-0 items-center justify-center"
            aria-label={
              mobileOpen
                ? "Menüyü kapat"
                : isCompact
                  ? "Kenar çubuğunu genişlet"
                  : "Kenar çubuğunu daralt"
            }
            title={
              mobileOpen
                ? "Kapat"
                : isCompact
                  ? "Kenar çubuğunu genişlet"
                  : "Kenar çubuğunu daralt"
            }
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : isCompact ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Grade selector */}
        <div
          className="shrink-0 border-b p-2.5"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div
            className={`grid gap-1 ${isCompact ? "grid-cols-1" : "grid-cols-4"}`}
            role="group"
            aria-label="Sınıf seçimi"
          >
            {grades.map((grade) => {
              const active = selectedGrade === grade;
              return (
                <button
                  key={grade}
                  type="button"
                  onClick={() => {
                    onSelectGrade(grade);
                    if (route.kind !== "home") navGo({ kind: "home" });
                  }}
                  className={`pressable py-1.5 text-xs font-extrabold tabular-nums ${
                    active ? "btn-ink" : "btn-subtle"
                  }`}
                  title={`${grade}. Sınıf Dersleri`}
                  aria-current={active && route.kind === "home" ? "page" : undefined}
                >
                  {grade}
                  {!isCompact ? "." : ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Search button */}
        <div className="shrink-0 p-2.5 pb-1">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSearch();
            }}
            className={`pressable btn-subtle flex h-9 w-full items-center text-xs font-semibold ${
              isCompact ? "justify-center px-0" : "justify-between px-3"
            }`}
            title="Ders ve ünite ara (Ctrl+K)"
            aria-label="Ders ve ünite ara (Ctrl+K)"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" />
              {!isCompact && <span>Hızlı Ara</span>}
            </span>
            {!isCompact && (
              <kbd
                className="border px-1.5 py-0.5 text-[10px]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-muted)",
                }}
              >
                Ctrl K
              </kbd>
            )}
          </button>
        </div>

        {/* Scrollable Navigation Links */}
        <nav
          aria-label="Ana menü"
          className="thin-scroll flex-1 space-y-1 overflow-y-auto p-2.5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navGo(item.route)}
                className={`pressable flex h-9 w-full items-center text-xs font-semibold ${
                  isCompact ? "justify-center px-0" : "justify-between px-3"
                } ${item.active ? "btn-ink" : "btn-subtle"}`}
                aria-current={item.active ? "page" : undefined}
                title={item.label}
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </span>
                {!isCompact && item.badge && (
                  <span
                    className="ml-2 shrink-0 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums leading-none"
                    style={{
                      backgroundColor: item.active
                        ? "var(--inv-ink)"
                        : "var(--surface-page)",
                      color: item.active
                        ? "var(--inv-bg)"
                        : "var(--ink-secondary)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Dock: Pomodoro + PWA + Settings + Theme */}
      <div
        className="shrink-0 space-y-1.5 border-t p-2.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <PomodoroTimer
          stats={pomodoroStats}
          compact={isCompact}
          fullWidth
          onCompleteFocus={onCompletePomodoro}
          onTitlePrefixChange={onTitlePrefixChange}
          onAnnounce={onAnnounce}
        />

        {!isOnline && (
          <div
            className={`flex h-8 items-center gap-2 border px-2 text-xs font-bold ${
              isCompact ? "justify-center" : ""
            }`}
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--surface-subtle)",
            }}
            title="Çevrimdışı mod aktif"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Çevrimdışı Mod</span>}
          </div>
        )}

        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className={`pressable btn-ink flex h-9 w-full items-center gap-2 text-xs font-bold ${
              isCompact ? "justify-center px-0" : "px-3"
            }`}
            title="BozkırEdu'yu çevrimdışı uygulama olarak kur"
          >
            <Download className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Uygulamayı Kur</span>}
          </button>
        )}

        <div className={`flex gap-1.5 ${isCompact ? "flex-col" : "items-center"}`}>
          <button
            type="button"
            onClick={() => navGo({ kind: "settings" })}
            className={`pressable flex h-9 flex-1 items-center gap-2 text-xs font-semibold ${
              isCompact ? "justify-center px-0" : "px-2.5"
            } ${route.kind === "settings" ? "btn-ink" : "btn-subtle"}`}
            title={
              profile
                ? `${profile.firstName} ${profile.lastName} — Ayarlar`
                : "Ayarlar & 10 Tema"
            }
          >
            {initials ? (
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center text-[10px] font-extrabold leading-none"
                style={{
                  backgroundColor:
                    route.kind === "settings"
                      ? "var(--inv-ink)"
                      : "var(--inv-bg)",
                  color:
                    route.kind === "settings"
                      ? "var(--inv-bg)"
                      : "var(--inv-ink)",
                }}
              >
                {initials}
              </span>
            ) : (
              <Settings className="h-4 w-4 shrink-0" />
            )}
            {!isCompact && (
              <span className="truncate">
                {profile?.firstName ? profile.firstName : "Ayarlar"}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className={`pressable btn-subtle flex h-9 shrink-0 items-center justify-center ${
              isCompact ? "w-full" : "w-9"
            }`}
            aria-label="Hızlı tema değiştir"
            title="Hızlı tema değiştir (10 tema için Ayarlar)"
          >
            <Contrast className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* DESKTOP COLLAPSIBLE LEFT SIDEBAR */}
      <motion.aside
        aria-label="Kenar gezinme çubuğu"
        initial={false}
        animate={{ width: collapsed ? 76 : 240 }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", duration: 0.34, bounce: 0 }
        }
        className="no-print sticky top-0 z-30 hidden h-dvh shrink-0 overflow-hidden border-r lg:flex lg:flex-col"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-page)",
        }}
      >
        {renderSidebarBody(collapsed)}
      </motion.aside>

      {/* MOBILE COMPACT TOP BAR */}
      <header
        className="glass-header no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-3 lg:hidden"
        style={{
          borderColor: "var(--border-hairline)",
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
            aria-label="Menüyü aç"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navGo({ kind: "home" })}
            className="pressable flex items-center"
            aria-label="BozkırEdu ana sayfa"
          >
            <img
              src={logoSrc}
              alt="BozkırEdu"
              className="h-5 w-auto select-none"
              decoding="async"
            />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <PomodoroTimer
            stats={pomodoroStats}
            onCompleteFocus={onCompletePomodoro}
            onTitlePrefixChange={onTitlePrefixChange}
            onAnnounce={onAnnounce}
          />
          <button
            type="button"
            onClick={onOpenSearch}
            className="pressable btn-subtle flex h-9 w-9 items-center justify-center"
            aria-label="Ara"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* MOBILE SLIDE-IN DRAWER */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            className="no-print fixed inset-0 z-50 flex bg-black/50 backdrop-blur-[2px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: reduced ? 0.1 : 0.22, ease: "easeOut" },
            }}
            exit={{
              opacity: 0,
              transition: { duration: reduced ? 0.1 : 0.16, ease: "easeOut" },
            }}
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              key="mobile-drawer-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Gezinme menüsü"
              className="overscroll-contain h-dvh w-72 max-w-[85vw] border-r shadow-2xl"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
              }}
              initial={reduced ? { opacity: 0 } : { x: "-100%" }}
              animate={
                reduced
                  ? { opacity: 1, transition: { duration: 0.12 } }
                  : {
                      x: 0,
                      transition: { type: "spring", duration: 0.36, bounce: 0 },
                    }
              }
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0.1 } }
                  : {
                      x: "-100%",
                      transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] },
                    }
              }
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebarBody(false)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
