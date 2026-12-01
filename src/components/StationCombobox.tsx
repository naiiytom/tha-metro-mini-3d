import { useEffect, useId, useMemo, useReducer, useRef, type KeyboardEvent } from "react";
import { countMatches, groupByRoute, stationOptions } from "../search/stationSearch";
import { INITIAL_COMBO, comboReducer, type ComboEvent, type ComboState } from "../search/comboboxState";
import { useAppStore } from "../stores/useAppStore";
import { formatBilingualHub, formatBilingualStation, resolveLineName } from "../utils/stationTypography";
import { useT } from "../i18n";
import type { StationInfo } from "../sim/protocol";
import type { LineGeometry } from "../types";
import { buildStationHubs, type StationHub } from "../stations/stationHubs";

export function StationCombobox({
  label,
  stations,
  routes,
  onPick,
  placeholder,
  autoFocus = false,
  /** Search surfaces show unified station hubs; route planning retains stops. */
  unifyHubs = false,
}: {
  label: string;
  stations: StationInfo[];
  routes: LineGeometry[];
  onPick: (s: StationInfo | null) => void;
  placeholder?: string;
  autoFocus?: boolean;
  unifyHubs?: boolean;
}) {
  const t = useT();
  const primaryLang = useAppStore((s) => s.primaryLang);
  const resolvedPlaceholder = placeholder ?? t("stations.searchPlaceholder");
  const listId = useId();

  const { hubByStopKey, browseStations, searchStations } = useMemo(() => {
    if (!unifyHubs) {
      return {
        hubByStopKey: new Map<string, StationHub>(),
        browseStations: stations,
        searchStations: stations,
      };
    }
    const hubs = buildStationHubs(stations);
    const byStop = new Map<string, StationHub>();
    for (const hub of hubs) {
      for (const stop of hub.stops) {
        byStop.set(`${stop.routeIdx}:${stop.stationIdx}`, hub);
      }
    }
    // Route browsing keeps all stops under their respective routes with compound hub names:
    const browse = stations.map((s) => {
      const hub = byStop.get(`${s.route_idx}:${s.station_idx}`);
      return hub ? { ...s, name_en: hub.nameEn, name_th: hub.nameTh } : s;
    });
    // Typed query search returns distinct hubs to avoid duplicate rows:
    const seenHubs = new Set<string>();
    const search: StationInfo[] = [];
    for (const s of stations) {
      const hub = byStop.get(`${s.route_idx}:${s.station_idx}`);
      if (hub) {
        if (!seenHubs.has(hub.id)) {
          seenHubs.add(hub.id);
          search.push({ ...s, name_en: hub.nameEn, name_th: hub.nameTh });
        }
      } else {
        search.push(s);
      }
    }
    return { hubByStopKey: byStop, browseStations: browse, searchStations: search };
  }, [stations, unifyHubs]);

  const options = useMemo(() => stationOptions(browseStations, ""), [browseStations]);

  const [state, rawDispatch] = useReducer(
    (s: ComboState, e: ComboEvent) => comboReducer(s, e, currentCount(s, e)),
    INITIAL_COMBO,
  );

  function currentCount(s: ComboState, e: ComboEvent): number {
    const query = e.type === "input" ? e.query : s.query;
    return query.trim() === "" ? options.length : stationOptions(searchStations, query).length;
  }

  const visible = useMemo(
    () => (state.query.trim() === "" ? options : stationOptions(searchStations, state.query)),
    [options, searchStations, state.query],
  );
  const groups = useMemo(() => groupByRoute(visible), [visible]);
  // The render loop below walks `groups` (grouped-by-route order), not
  // `visible` (flat alphabetical order) — those two orders diverge whenever
  // a typed query's alphabetical matches interleave routes. `flatIndex`
  // (assigned during the render walk) and `state.activeIndex` are indices
  // into the GROUPED order, so any lookup that resolves an index back to a
  // `StationInfo` (the Enter handler, below) must index into `flatOptions`,
  // not `visible` — indexing `visible` with a grouped-order index silently
  // picks the wrong station whenever the two orders disagree.
  const flatOptions = useMemo(() => groups.flatMap((g) => g.stations), [groups]);

  // Only the SEARCH (typed-query) path truncates (`filterStations`'s
  // `limit`) — the empty-query browse-all path never does (issue #28), so
  // there's nothing to disclose there. `totalMatches` lets the truncated
  // case say so instead of silently looking complete.
  const totalMatches = useMemo(
    () => (state.query.trim() === "" ? visible.length : countMatches(searchStations, state.query)),
    [searchStations, state.query, visible.length],
  );
  const truncated = totalMatches > visible.length;

  // Populated via each option button's ref callback below; keyed by the same
  // flat index the reducer's activeIndex uses, so arrow-key navigation can
  // scroll the highlighted row into view without a DOM query.
  const optionRefs = useRef(new Map<number, HTMLButtonElement>());

  useEffect(() => {
    if (!state.open) return;
    optionRefs.current.get(state.activeIndex)?.scrollIntoView({ block: "nearest" });
  }, [state.open, state.activeIndex]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      rawDispatch({ type: "move", delta: 1 });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      rawDispatch({ type: "move", delta: -1 });
    } else if (e.key === "Enter") {
      const chosen = flatOptions[state.activeIndex];
      if (chosen) {
        e.preventDefault();
        onPick(chosen);
        const label = primaryLang === "th" && chosen.name_th ? chosen.name_th : chosen.name_en;
        rawDispatch({ type: "pick", label });
      }
    } else if (e.key === "Escape") {
      rawDispatch({ type: "close" });
    }
  };

  let flatIndex = -1;

  return (
    <div className="py-2">
      <label className="mb-1 block text-sm font-semibold text-ink">
        {label}
        <input
          type="text"
          role="combobox"
          aria-expanded={state.open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            state.activeIndex >= 0 ? `${listId}-opt-${state.activeIndex}` : undefined
          }
          aria-label={t("stations.ariaStationInput", { label })}
          value={state.query}
          autoFocus={autoFocus}
          onFocus={() => rawDispatch({ type: "focus" })}
          onBlur={() => window.setTimeout(() => rawDispatch({ type: "close" }), 120)}
          onChange={(e) => {
            rawDispatch({ type: "input", query: e.target.value });
            onPick(null);
          }}
          onKeyDown={onKeyDown}
          placeholder={resolvedPlaceholder}
          className="mt-2 block min-h-11 w-full rounded-xl border border-edge bg-surface-raised px-3 text-base font-normal text-ink placeholder:text-ink-muted focus:border-sign"
        />
      </label>

      {state.open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("stations.ariaStationResults", { label })}
          className="mt-1 max-h-60 overflow-y-auto rounded-md border border-edge bg-surface"
        >
          {visible.length === 0 && (
            <li role="presentation" className="px-2 py-2 text-xs text-ink-subtle">
              {t("stations.noMatchingStation")}
            </li>
          )}
          {groups.map((group) => {
            const lineName = resolveLineName(
              routes[group.routeIdx],
              primaryLang,
              t("stations.lineFallback", { index: group.routeIdx }),
            );
            return (
              <li key={group.routeIdx} role="presentation">
                <div
                  role="presentation"
                  className="sticky top-0 bg-surface-sunken px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-ink-muted"
                >
                  {lineName}
                </div>
                <ul role="group" aria-label={lineName}>
                  {group.stations.map((s) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const hub = hubByStopKey.get(`${s.route_idx}:${s.station_idx}`);
                    const { primaryName, subtitle } = hub
                      ? formatBilingualHub(hub, primaryLang)
                      : formatBilingualStation(s, primaryLang);
                    const routeIndices = hub?.routeIndices ?? [s.route_idx];

                    return (
                      <li key={`${s.route_idx}-${s.station_idx}`} role="presentation">
                        <button
                          type="button"
                          ref={(el) => {
                            if (el) optionRefs.current.set(index, el);
                            else optionRefs.current.delete(index);
                          }}
                          id={`${listId}-opt-${index}`}
                          role="option"
                          aria-selected={state.activeIndex === index}
                          tabIndex={-1}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onPick(s);
                            rawDispatch({ type: "pick", label: primaryName });
                          }}
                          className={`flex w-full items-center gap-2 min-h-11 px-3 py-2 text-left text-sm text-ink-muted hover:bg-surface-sunken ${
                            state.activeIndex === index ? "bg-surface-sunken" : ""
                          }`}
                        >
                          <span className="flex shrink-0 gap-0.5" aria-label={t("stations.interchangeTitle")}>
                            {routeIndices.map((routeIdx) => (
                              <span key={routeIdx} className="inline-block h-2 w-2 rounded-full" style={{ background: routes[routeIdx]?.color ?? "#64748b" }} />
                            ))}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-ink">{primaryName}</span>
                            {subtitle && <span className="block text-xs text-ink-muted">{subtitle}</span>}
                          </span>
                          {s.interchanges.length > 0 && (
                            <span className="shrink-0 text-[10px] text-ink-subtle" title={t("stations.interchangeTitle")}>
                              ⇄
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      {state.open && truncated && (
        <p className="mt-1 px-1 text-[10px] text-ink-subtle">
          {t("stations.showingMatches", { count: visible.length, total: totalMatches })}
        </p>
      )}
    </div>
  );
}
