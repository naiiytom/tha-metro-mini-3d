import { useEffect } from "react";
import { FollowHudChip } from "./components/FollowHudChip";
import { MapContainer } from "./components/MapContainer";
import { NavigationPanel } from "./components/NavigationPanel";
import { StationBoard } from "./components/StationBoard";
import { TimeControls } from "./components/TimeControls";
import { useIsMobile } from "./hooks/useIsMobile";
import { TrainInspector } from "./components/TrainInspector";
import { useAppStore } from "./stores/useAppStore";

export default function App() {
  const isMobile = useIsMobile();
  const uiHidden = useAppStore((s) => s.uiHidden);
  const primaryLang = useAppStore((s) => s.primaryLang);
  // The side panel only reaches the bottom of the screen while a tab is open.
  const panelOpen = useAppStore((s) => s.activeTab !== null);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = primaryLang;
    }
  }, [primaryLang]);

  return (
    <div
      data-testid="map-container"
      className="relative h-dvh w-dvw overflow-hidden bg-slate-900"
    >
      <MapContainer />
      <FollowHudChip />
      <NavigationPanel />
      {/* Below `md:`, TrainInspector/StationBoard join the bottom stack as
       * full-width sheets. `md:contents` makes this wrapper vanish from the
       * box tree at desktop widths, so each child restores its own `md:absolute`
       * corner/bottom-center position. */}
      <div
        data-testid="bottom-sheet-stack"
        className={
          uiHidden
            ? "hidden"
            : "pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center pl-[max(0rem,env(safe-area-inset-left))] pr-[max(0rem,env(safe-area-inset-right))] md:contents md:p-0"
        }
      >
        <TrainInspector />
        <StationBoard />
        {!isMobile && !uiHidden && (
          // Between `md:` and `xl:` a screen-centered clock would sit under the
          // open side panel (w-88 + left-4 = 23rem), so center it in the map area
          // to the panel's right instead. From `xl:` up there is room for both.
          <div
            data-testid="desktop-time-controls"
            className={`pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4 ${
              panelOpen ? "md:pl-96 xl:pl-4" : ""
            }`}
          >
            <TimeControls />
          </div>
        )}
      </div>
    </div>
  );
}

