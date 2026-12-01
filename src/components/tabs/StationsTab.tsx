import { useMemo, useState } from "react";
import { lngLatToLocal, localToLngLat } from "../../map/coordinates";
import { findStationHub } from "../../stations/stationHubs";
import { formatDistance, geoErrorMessage, nearestStation } from "../../search/stationSearch";
import { useAppStore } from "../../stores/useAppStore";
import { formatBilingualStation, resolveLineName } from "../../utils/stationTypography";
import { useT } from "../../i18n";
import { StationCombobox } from "../StationCombobox";
import type { StationInfo } from "../../sim/protocol";

type GeoState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; userLocal: [number, number] }
  | { status: "error"; code: number };

export function StationsTab() {
  const t = useT();
  const stations = useAppStore((s) => s.stations);
  const routes = useAppStore((s) => s.routes);
  const hiddenRoutes = useAppStore((s) => s.hiddenRoutes);
  const selectStation = useAppStore((s) => s.selectStation);
  const requestFlyTo = useAppStore((s) => s.requestFlyTo);
  const primaryLang = useAppStore((s) => s.primaryLang);

  const [geo, setGeo] = useState<GeoState>({ status: "idle" });

  const findNearest = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeo({ status: "error", code: 0 });
      return;
    }
    setGeo({ status: "loading" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          status: "ready",
          userLocal: lngLatToLocal(pos.coords.longitude, pos.coords.latitude),
        });
      },
      (err) => setGeo({ status: "error", code: err.code }),
      { timeout: 8000, maximumAge: 300_000 },
    );
  };

  const visibleStations = useMemo(() => {
    const list: StationInfo[] = [];
    for (const s of stations) {
      if (hiddenRoutes.includes(s.route_idx)) continue;
      const line = routes[s.route_idx];
      if (line && line.gtfsRouteId === null && line.syntheticSchedule === null) continue;
      list.push(s);
    }
    return list;
  }, [stations, routes, hiddenRoutes]);

  const nearest = useMemo(() => {
    if (geo.status !== "ready") return null;
    return nearestStation(geo.userLocal, visibleStations);
  }, [geo, visibleStations]);

  const goToStation = (routeIdx: number, stationIdx: number, x: number, y: number) => {
    selectStation({ routeIdx, stationIdx });
    const hub = findStationHub(stations, routeIdx, stationIdx);
    requestFlyTo(localToLngLat(hub ? hub.x : x, hub ? hub.y : y));
  };

  const nearestBilingual = useMemo(
    () => (nearest ? formatBilingualStation(nearest.station, primaryLang) : null),
    [nearest, primaryLang],
  );

  return (
    <div data-testid="stations-tab" className="space-y-3 px-2 py-1">
      <StationCombobox
        label={t("stations.findStation")}
        stations={visibleStations}
        routes={routes}
        unifyHubs
        onPick={(s) => {
          if (!s) return;
          goToStation(s.route_idx, s.station_idx, s.x, s.y);
        }}
        autoFocus
      />

      <div className="rounded-lg bg-surface-sunken p-2.5">
        <p className="text-sm font-semibold text-ink">
          {t("stations.nearestStation")}
        </p>
        {(geo.status === "idle" || (geo.status === "error" && geo.code !== 0)) && (
          <button type="button" onClick={findNearest} className="mt-2 min-h-11 rounded-lg bg-sign px-4 text-sm font-semibold text-sign-ink">
            {t("stations.useLocation")}
          </button>
        )}
        {geo.status === "loading" && (
          <p role="status" className="mt-1 text-xs text-ink-muted">{t("stations.findingLocation")}</p>
        )}
        {geo.status === "error" && (
          <p className="mt-1 text-xs text-ink-muted">
            {geo.code === 0 ? t("stations.geoNotSupported") : geoErrorMessage({ code: geo.code }, primaryLang)}
          </p>
        )}
        {geo.status === "ready" && !nearest && (
          <p className="mt-1 text-xs text-ink-muted">{t("stations.noStationsNearby")}</p>
        )}
        {geo.status === "ready" && nearest && nearestBilingual && (
          <button
            type="button"
            data-testid="nearest-station"
            onClick={() =>
              goToStation(
                nearest.station.route_idx,
                nearest.station.station_idx,
                nearest.station.x,
                nearest.station.y,
              )
            }
            className="mt-1.5 flex w-full items-center justify-between rounded-md bg-surface p-2 text-left shadow-sm transition-colors hover:bg-surface/80"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">
                {nearestBilingual.primaryName}
                {nearestBilingual.secondaryName ? ` · ${nearestBilingual.secondaryName}` : ""}
              </p>
              <p className="text-[10px] text-ink-muted">
                {resolveLineName(
                  routes[nearest.station.route_idx],
                  primaryLang,
                  t("stations.transitLineFallback"),
                )}
              </p>
            </div>
            <span className="ml-2 shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
              {formatDistance(nearest.distanceM, primaryLang)}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

