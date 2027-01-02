import { useEffect, useState } from "react";
import { activeSimClient } from "../sim/SimClient";
import { useAppStore, type Warp } from "../stores/useAppStore";
import { TimeScrubber } from "./TimeScrubber";
import { useT } from "../i18n";

/**
 * Bottom-center overlay: Bangkok sim clock, warp controls, vehicle count and
 * the validation summary line (the visible MVP 2 DoD artifact). Reads only
 * slow-changing UI state from Zustand; the clock text ticks on a local
 * interval so nothing re-renders per animation frame (ENGINE_CONTRACT.md §6).
 */

const WARPS: Warp[] = [1, 5, 10, 60];

const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const standInDateFormat = {
  en: new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }),
  th: new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "UTC" }),
};

/** YYYYMMDD as a Date at UTC midnight. */
const isoDate = (yyyymmdd: number) =>
  new Date(String(yyyymmdd).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"));

export function TimeControls() {
  const engineStatus = useAppStore((s) => s.engineStatus);
  const engineError = useAppStore((s) => s.engineError);
  const validation = useAppStore((s) => s.validation);
  const warp = useAppStore((s) => s.warp);
  const vehicleCount = useAppStore((s) => s.vehicleCount);
  const primaryLang = useAppStore((s) => s.primaryLang);
  const t = useT();
  const [clockText, setClockText] = useState("--:--:--");

  useEffect(() => {
    if (engineStatus !== "ready") return;
    const tick = () => {
      const { clockEpochMs, clockSetAt, warp: w } = useAppStore.getState();
      // React bails out when the formatted string is unchanged.
      setClockText(clockFormat.format(clockEpochMs + (performance.now() - clockSetAt) * w));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [engineStatus]);

  if (engineStatus === "off") return null;

  return (
    <div
      data-testid="time-controls"
      className="panel-glass pointer-events-auto w-full rounded-xl border px-4 py-3 shadow-xl shadow-ink/10 backdrop-blur-md md:max-w-md"
    >
      {engineStatus === "error" ? (
        <p className="max-w-xs text-xs text-danger-ink">
          {t("time.engineError", { error: engineError ?? "unknown" })}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-2xl leading-none font-bold tracking-tight tabular-nums text-ink">
              {engineStatus === "ready" ? clockText : "--:--:--"}
            </span>
            <span className="text-xs text-ink-muted">
              {t("time.bangkok")}{engineStatus === "loading" ? t("time.startingEngine") : ""}
            </span>
            {engineStatus === "ready" && (
              <span className="ml-auto rounded-md bg-note-bg px-2 py-0.5 text-xs tabular-nums text-note-ink">
                {vehicleCount === 1
                  ? t("time.trainsOne", { count: 1 })
                  : t("time.trainsOther", { count: vehicleCount })}
              </span>
            )}
          </div>
          <TimeScrubber />
          <div className="flex items-center gap-1 rounded-lg bg-surface-sunken p-1">
            {WARPS.map((w) => (
              <button
                key={w}
                aria-pressed={w === warp}
                type="button"
                disabled={engineStatus !== "ready"}
                onClick={() => activeSimClient.current?.setWarp(w)}
                className={`min-h-11 flex-1 rounded-md px-1 py-2.5 text-sm font-medium transition-colors disabled:opacity-40 md:px-2 md:py-1 md:text-xs md:pointer-fine:min-h-0 ${
                  w === warp
                    ? "bg-sign text-sign-ink"
                    : "bg-surface-sunken text-ink-muted hover:bg-edge hover:text-ink"
                }`}
              >
                {w}×
              </button>
            ))}
            <button
              type="button"
              disabled={engineStatus !== "ready"}
              onClick={() => activeSimClient.current?.resetToNow()}
              className="ml-1 min-h-11 rounded-md border-l border-edge px-2 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-edge hover:text-ink disabled:opacity-40 md:px-2 md:py-1 md:text-xs md:pointer-fine:min-h-0"
            >
              {t("time.now")}
            </button>
          </div>
          {validation?.standInDate != null && (
            <p
              data-testid="stand-in-timetable-note"
              className="rounded bg-note-bg px-2 py-1 text-[10px] leading-snug text-note-ink"
            >
              {t("notes.standInTimetable", {
                date: standInDateFormat[primaryLang].format(isoDate(validation.standInDate)),
              })}
            </p>
          )}
          {validation && (
            <p className="border-t border-edge pt-2 text-center text-[10px] text-ink-muted">
              {t("time.validationFeed", {
                feedVersion: validation.feedVersion,
                routes: validation.routes,
                stations: validation.stations,
                patterns: validation.patterns,
                runs: validation.runs,
                services: validation.services,
              })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
