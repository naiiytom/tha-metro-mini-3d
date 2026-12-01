import { useEffect, useState } from "react";
import { activeSimClient } from "../sim/SimClient";
import { bangkokDayStartMs, bangkokSecOfDay, DAY_SEC } from "../sim/bangkok";
import { formatServiceSec } from "../sim/time";
import { useAppStore } from "../stores/useAppStore";
import { useT } from "../i18n";

/**
 * Time scrubber (F2.3): drag to any moment of the current Bangkok service day
 * and the whole network jumps to where it should be then.
 *
 * Scrubbing rebases the sim clock through SimClient.setClock, which is the
 * same path the warp buttons use — the worker re-evaluates from scratch, so
 * positions are a pure function of the new time with no state to unwind.
 *
 * While dragging, the slider is driven by local state; the rest of the time it
 * follows the sim clock on a 1 Hz tick (never per frame).
 */

/** One minute per slider step — finer than anyone can aim at this width. */
const STEP_SEC = 60;
const TICK_MS = 1000;

export function TimeScrubber() {
  const engineStatus = useAppStore((s) => s.engineStatus);
  const t = useT();
  const [sec, setSec] = useState(() => bangkokSecOfDay(Date.now()));
  const [dragging, setDragging] = useState(false);

  // Belt and braces: a pointerup delivered to another element (released off
  // the slider, or some touch paths) would never clear `dragging`, wedging the
  // resync effect below and silently stopping the scrubber from tracking.
  useEffect(() => {
    if (!dragging) return;
    const release = () => setDragging(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [dragging]);

  useEffect(() => {
    if (engineStatus !== "ready" || dragging) return;
    const tick = () => {
      const client = activeSimClient.current;
      if (client) setSec(bangkokSecOfDay(client.getSimNow()));
    };
    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [engineStatus, dragging]);

  if (engineStatus !== "ready") return null;

  /** Move the sim clock to `nextSec` on the day currently being shown. */
  const scrubTo = (nextSec: number) => {
    const client = activeSimClient.current;
    if (!client) return;
    const dayStart = bangkokDayStartMs(client.getSimNow());
    client.setClock(dayStart + nextSec * 1000, client.getClockParams().warp);
  };

  const minute = Math.floor(sec / STEP_SEC) * STEP_SEC;

  return (
    <div data-testid="time-scrubber" className="flex items-center gap-3">
      <span className="shrink-0 text-[10px] uppercase tracking-wide text-ink-muted">
        {t("time.scrub")}
      </span>
      <input
        type="range"
        min={0}
        max={DAY_SEC - STEP_SEC}
        step={STEP_SEC}
        value={minute}
        aria-valuetext={formatServiceSec(minute)}
        aria-label={t("time.scrubAriaLabel")}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onChange={(e) => {
          const next = Number(e.target.value);
          setSec(next);
          scrubTo(next);
        }}
        className="h-6 min-w-0 flex-1 cursor-pointer accent-sign"
      />
      <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-ink-muted">
        {formatServiceSec(sec)}
      </span>
    </div>
  );
}
