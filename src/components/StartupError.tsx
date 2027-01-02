import { Component, type ReactNode } from "react";
import { useT } from "../i18n";
import { useAppStore } from "../stores/useAppStore";

export type StartupErrorReason = "webgl" | "crash";

/** Full-page message shown in place of the map when the app cannot run. */
export function StartupError({ reason }: { reason: StartupErrorReason }) {
  const t = useT();
  const primaryLang = useAppStore((s) => s.primaryLang);

  return (
    <main
      role="alert"
      lang={primaryLang}
      data-testid="startup-error"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-surface px-6 text-center text-ink"
    >
      <p className="text-sm font-semibold text-ink-muted">{t("nav.title")}</p>
      <h1 className="text-balance text-xl font-bold">
        {reason === "webgl" ? t("error.webglTitle") : t("error.crashTitle")}
      </h1>
      <p className="max-w-md text-pretty text-sm text-ink-muted">
        {reason === "webgl" ? t("error.webglBody") : t("error.crashBody")}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-2 min-h-11 rounded-lg bg-sign px-5 text-sm font-semibold text-sign-ink"
      >
        {t("error.reload")}
      </button>
    </main>
  );
}

/**
 * Catches anything thrown while rendering or mounting the app — including the
 * MapLibre constructor, which runs inside MapContainer's effect. Without a
 * boundary React unmounts the whole tree on such an error and leaves a blank
 * white page. React has already logged the error itself by the time this renders.
 */
export class StartupErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <StartupError reason="crash" /> : this.props.children;
  }
}
