import { useAppStore } from "../../stores/useAppStore";
import { groupLinesByOperator } from "../../data/operators";
import { LineRow } from "../LineRow";
import { ViewControls } from "../ViewControls";
import { TimeControls } from "../TimeControls";
import { useT } from "../../i18n";

export function LinesTab({ isMobile }: { isMobile: boolean }) {
  const t = useT();
  const routes = useAppStore((s) => s.routes);
  const stations = useAppStore((s) => s.stations);
  const primaryLang = useAppStore((s) => s.primaryLang);

  const simulatedCount = routes.filter(
    (r) => r.gtfsRouteId !== null || r.syntheticSchedule !== null,
  ).length;
  const stationCount = stations.length > 0 ? stations.length : 198;

  const operatorGroups = groupLinesByOperator(routes);

  return (
    <div data-testid="lines-tab" className="px-1 py-1">
      {isMobile && (
        <div className="mb-2">
          <TimeControls />
        </div>
      )}
      {/* Network Stats Summary */}
      <div
        data-testid="network-stats"
        className="mb-2 flex items-center justify-between border-b border-edge px-1 py-2 text-[11px] text-ink-muted"
      >
        <span>
          {t("lines.networkStats", { total: routes.length, simulated: simulatedCount })}
        </span>
        <span>
          {t("lines.stationStats", { count: stationCount })}
        </span>
      </div>

      {operatorGroups.length > 0 ? (
        <div className="divide-y divide-edge">
          {operatorGroups.map((group, index) => (
            <details key={group.operator.id} open={index === 0} data-testid={`operator-group-${group.operator.id}`} className="metro-disclosure">
              <summary className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md px-2 hover:bg-surface-sunken">
                <span
                  className="h-5 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: group.operator.brandColor }}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-ink">
                  {primaryLang === "th" && group.operator.nameTh ? group.operator.nameTh : group.operator.nameEn}
                </span>
                <span className="ml-auto text-[11px] font-medium text-ink-muted">
                  {group.activeLines.length + group.preRevenueLines.length === 1
                    ? t("lines.oneLine")
                    : t("lines.lineCount", { count: group.activeLines.length + group.preRevenueLines.length })}
                </span>
              </summary>

              {group.activeLines.length > 0 && (
                <ul className="space-y-0.5">
                  {group.activeLines.map(({ line, routeIdx }) => (
                    <LineRow key={line.key || routeIdx} line={line} routeIdx={routeIdx} />
                  ))}
                </ul>
              )}

              {group.preRevenueLines.length > 0 && (
                <div className="mt-1 ml-2 pl-2 border-l-2 border-amber-500/30">
                  <div className="text-[10px] font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider py-0.5">
                    {t("lines.preRevenueSection")}
                  </div>
                  <ul className="space-y-0.5">
                    {group.preRevenueLines.map(({ line, routeIdx }) => (
                      <LineRow key={line.key || routeIdx} line={line} routeIdx={routeIdx} />
                    ))}
                  </ul>
                </div>
              )}
            </details>
          ))}
        </div>
      ) : (
        <ul className="space-y-0.5">
          {routes.map((line, idx) => (
            <LineRow key={line.key || idx} line={line} routeIdx={idx} />
          ))}
        </ul>
      )}

      <details className="metro-disclosure mt-2 border-t border-edge">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between rounded-md px-2 text-sm font-semibold text-ink hover:bg-surface-sunken">
          {t("view.mapSettings")}
        </summary>
        <ViewControls />
      </details>
    </div>
  );
}
