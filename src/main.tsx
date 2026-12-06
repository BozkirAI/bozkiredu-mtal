import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/plus-jakarta-sans/wght-italic.css";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/jetbrains-mono/wght-italic.css";
import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Local-first app: no external telemetry
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
          <h1 className="text-2xl font-extrabold">Beklenmeyen bir hata oluştu</h1>
          <p className="mt-2 text-sm" style={{ color: "var(--ink-secondary)" }}>
            Çalışma verilerin tarayıcında güvende. Sayfayı yenileyerek kaldığın yerden devam edebilirsin.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pressable btn-ink mt-6 px-5 py-2.5 text-sm font-bold"
          >
            Sayfayı Yenile
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const swUrl = `${import.meta.env.BASE_URL || "./"}sw.js`;
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Service Worker unavailable (e.g. insecure origin or restricted browser)
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
