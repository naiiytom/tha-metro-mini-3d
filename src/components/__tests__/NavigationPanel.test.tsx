// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavigationPanel } from "../NavigationPanel";
import { useAppStore } from "../../stores/useAppStore";
import type { LineGeometry } from "../../types";

function makeLine(overrides: Partial<LineGeometry> = {}): LineGeometry {
  return {
    key: "test-line",
    name: "Test Line",
    nameTh: "สายทดสอบ",
    color: "#ff0000",
    structure: "elevated",
    vehicleType: "heavy",
    gtfsRouteId: "1",
    preRevenue: false,
    syntheticSchedule: null,
    estimatedRunTimes: null,
    rollingStock: null,
    relationId: 1,
    osmName: "test",
    track: [],
    stations: [],
    ...overrides,
  };
}

describe("NavigationPanel tab switching", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    useAppStore.setState({
      activeTab: "lines",
      routes: [
        makeLine({ key: "sukhumvit", name: "Sukhumvit Line", color: "#7CB342" }),
        makeLine({ key: "orange", name: "Orange Line", preRevenue: true, gtfsRouteId: null, color: "#FF9800" }),
      ],
      stations: [],
      mapReady: true,
      uiHidden: false,
    });
  });

  it("renders tablist and all 4 tabs with proper ARIA tabpanel attributes", () => {
    render(<NavigationPanel />);
    expect(screen.getByRole("tablist", { name: /navigation sections/i })).toBeTruthy();
    const linesTab = screen.getByRole("tab", { name: /lines/i });
    expect(linesTab).toBeTruthy();
    expect(linesTab).toHaveAttribute("aria-controls", "tabpanel-lines");
    expect(screen.getByRole("tab", { name: /stations/i })).toHaveAttribute("aria-controls", "tabpanel-stations");
    expect(screen.getByRole("tab", { name: /route/i })).toHaveAttribute("aria-controls", "tabpanel-route");
    expect(screen.getByRole("tab", { name: /about/i })).toHaveAttribute("aria-controls", "tabpanel-about");

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("id", "tabpanel-lines");
    expect(panel).toHaveAttribute("aria-labelledby", "tab-lines");
  });

  it("displays Lines tab by default and switches to Stations on tab click", () => {
    render(<NavigationPanel />);
    expect(screen.getByTestId("lines-tab")).toBeTruthy();
    expect(screen.getByTestId("network-stats")).toBeTruthy();
    expect(screen.queryByTestId("time-controls")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: /stations/i }));
    expect(useAppStore.getState().activeTab).toBe("stations");
    expect(screen.getByTestId("stations-tab")).toBeTruthy();
    expect(screen.queryByTestId("lines-tab")).toBeNull();
  });

  it("requests location only when the nearest-station action is chosen", () => {
    const getCurrentPosition = vi.fn();
    const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition } });
    try {
      render(<NavigationPanel />);
      fireEvent.click(screen.getByRole("tab", { name: /stations/i }));
      expect(getCurrentPosition).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    } finally {
      if (original) Object.defineProperty(navigator, "geolocation", original);
      else Reflect.deleteProperty(navigator, "geolocation");
    }
  });

  it("switches to Route tab and About tab on click", () => {
    render(<NavigationPanel />);

    fireEvent.click(screen.getByRole("tab", { name: /route/i }));
    expect(useAppStore.getState().activeTab).toBe("route");
    expect(screen.getByTestId("route-tab")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: /about/i }));
    expect(useAppStore.getState().activeTab).toBe("about");
    expect(screen.getByTestId("about-tab")).toBeTruthy();
  });

  it("navigates tabs using keyboard arrow keys", () => {
    render(<NavigationPanel />);
    const tablist = screen.getByRole("tablist");

    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(useAppStore.getState().activeTab).toBe("stations");

    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(useAppStore.getState().activeTab).toBe("route");

    fireEvent.keyDown(tablist, { key: "ArrowLeft" });
    expect(useAppStore.getState().activeTab).toBe("stations");

    fireEvent.keyDown(tablist, { key: "Home" });
    expect(useAppStore.getState().activeTab).toBe("lines");

    fireEvent.keyDown(tablist, { key: "End" });
    expect(useAppStore.getState().activeTab).toBe("about");
  });

  it("collapses panel on toggle click and synchronizes activeTab with store", () => {
    render(<NavigationPanel />);
    expect(screen.getByTestId("lines-tab")).toBeTruthy();
    expect(useAppStore.getState().activeTab).toBe("lines");

    const collapseButton = screen.getByRole("button", { name: /collapse navigation panel/i });
    fireEvent.click(collapseButton);
    expect(screen.queryByTestId("lines-tab")).toBeNull();
    expect(useAppStore.getState().activeTab).toBeNull();

    const expandButton = screen.getByRole("button", { name: /expand navigation panel/i });
    fireEvent.click(expandButton);
    expect(screen.getByTestId("lines-tab")).toBeTruthy();
    expect(useAppStore.getState().activeTab).toBe("lines");
  });

  it("shows pre-revenue badge on pre-revenue lines in Lines tab", () => {
    render(<NavigationPanel />);
    expect(screen.getByTestId("pre-revenue-badge")).toBeTruthy();
    expect(screen.getByText("Orange Line")).toBeTruthy();
  });

  it("toggles language between English and Thai via header switcher", () => {
    render(<NavigationPanel />);
    const langBtn = screen.getByRole("button", { name: /switch language/i });
    expect(langBtn).toBeTruthy();
    expect(useAppStore.getState().primaryLang).toBe("en");

    fireEvent.click(langBtn);
    expect(useAppStore.getState().primaryLang).toBe("th");

    fireEvent.click(langBtn);
    expect(useAppStore.getState().primaryLang).toBe("en");
  });

  it("renders clean slim vertical icon rail when collapsed on desktop", () => {
    render(<NavigationPanel />);
    const collapseButton = screen.getByRole("button", { name: /collapse navigation panel/i });
    fireEvent.click(collapseButton);

    // Header title and language button should be hidden in collapsed mode
    expect(screen.queryByText("Greater Bangkok Metro Mini 3D")).toBeNull();
    expect(screen.queryByRole("button", { name: /switch language/i })).toBeNull();

    // Expand button (▼) should be visible
    expect(screen.getByRole("button", { name: /expand navigation panel/i })).toBeTruthy();

    // Clicking a tab while collapsed expands the panel and selects the tab
    const stationsTab = screen.getByRole("tab", { name: /stations/i });
    fireEvent.click(stationsTab);
    expect(useAppStore.getState().activeTab).toBe("stations");
    expect(screen.getByText("Greater Bangkok Metro Mini 3D")).toBeTruthy();
    expect(screen.getByTestId("stations-tab")).toBeTruthy();
  });
});

describe("NavigationPanel mobile bottom sheet", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: true, // Mobile mode
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    useAppStore.setState({
      activeTab: "lines",
      sheetDetent: "peek",
      selectedStation: null,
      selectedRunIdx: null,
      routes: [
        makeLine({ key: "sukhumvit", name: "Sukhumvit Line", color: "#7CB342" }),
      ],
      stations: [],
      mapReady: true,
      uiHidden: false,
      engineStatus: "ready",
    });
  });

  it("renders drag handle and fixed bottom-sheet styling on mobile", () => {
    render(<NavigationPanel />);
    const nav = screen.getByTestId("navigation-panel");
    expect(nav.className).toContain("fixed inset-x-0 bottom-0");
    expect(screen.getByTestId("bottom-sheet-handle")).toBeTruthy();
  });

  it("snaps sheetDetent from peek to half when tapping a tab on mobile", () => {
    render(<NavigationPanel />);
    expect(useAppStore.getState().sheetDetent).toBe("peek");

    const stationsTab = screen.getByRole("tab", { name: /stations/i });
    fireEvent.click(stationsTab);

    expect(useAppStore.getState().activeTab).toBe("stations");
    expect(useAppStore.getState().sheetDetent).toBe("half");
  });

  it("yields the mobile bottom surface during station or run inspection", () => {
    const { rerender } = render(<NavigationPanel />);
    expect(screen.getByTestId("navigation-panel")).toBeTruthy();

    // Select station -> yields
    useAppStore.setState({ selectedStation: { routeIdx: 0, stationIdx: 1 } });
    rerender(<NavigationPanel />);
    expect(screen.queryByTestId("navigation-panel")).toBeNull();

    // Clear station -> restores
    useAppStore.setState({ selectedStation: null });
    rerender(<NavigationPanel />);
    expect(screen.getByTestId("navigation-panel")).toBeTruthy();

    // Select train -> yields
    useAppStore.setState({ selectedRunIdx: 4 });
    rerender(<NavigationPanel />);
    expect(screen.queryByTestId("navigation-panel")).toBeNull();

    // Clear train -> restores
    useAppStore.setState({ selectedRunIdx: null });
    rerender(<NavigationPanel />);
    expect(screen.getByTestId("navigation-panel")).toBeTruthy();
  });

  it("renders mobile TimeScrubber and TimeControls inside LinesTab on mobile", () => {
    render(<NavigationPanel />);
    fireEvent.click(screen.getByRole("tab", { name: /lines/i }));
    expect(screen.getByTestId("lines-tab").firstElementChild).toContainElement(screen.getByTestId("time-controls"));
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", expect.stringMatching(/^\d\d:\d\d$/));
    expect(screen.getByRole("button", { pressed: true, name: "1×" })).toBeTruthy();
    expect(screen.getByTestId("time-controls")).toBeTruthy();
  });

  it("leaves the show UI button accessible when uiHidden is true and clicking it restores UI", () => {
    render(<NavigationPanel />);
    const hideBtn = screen.getByRole("button", { name: /hide overlay ui/i });
    fireEvent.click(hideBtn);
    expect(useAppStore.getState().uiHidden).toBe(true);

    const showBtn = screen.getByRole("button", { name: /show overlay ui/i });
    expect(showBtn).toBeTruthy();

    fireEvent.click(showBtn);
    expect(useAppStore.getState().uiHidden).toBe(false);
    expect(screen.getByRole("button", { name: /hide overlay ui/i })).toBeTruthy();
  });

  it("ensures the first tab (lines) has tabIndex 0 when activeTab is null", () => {
    useAppStore.setState({ activeTab: null });
    render(<NavigationPanel />);
    const linesTab = screen.getByRole("tab", { name: /lines/i });
    expect(linesTab).toHaveAttribute("tabindex", "0");

    const stationsTab = screen.getByRole("tab", { name: /stations/i });
    expect(stationsTab).toHaveAttribute("tabindex", "-1");
  });

  it("navigates relative to the currently focused tab button", () => {
    render(<NavigationPanel />);
    const stationsTab = screen.getByRole("tab", { name: /stations/i });
    stationsTab.focus();

    fireEvent.keyDown(stationsTab, { key: "ArrowRight" });
    expect(useAppStore.getState().activeTab).toBe("route");

    const routeTab = screen.getByRole("tab", { name: /route/i });
    fireEvent.keyDown(routeTab, { key: "ArrowLeft" });
    expect(useAppStore.getState().activeTab).toBe("stations");
  });

  it("renders estimated run times badge and synthetic schedule badge on corresponding lines", () => {
    useAppStore.setState({
      routes: [
        makeLine({ key: "pink", name: "Pink Line", estimatedRunTimes: { basisLine: "yellow" } }),
        makeLine({
          key: "apm",
          name: "APM Line",
          gtfsRouteId: null,
          syntheticSchedule: { headwaySec: 180, runtimeSec: 120, dwellSec: 30, startSec: 0, endSec: 86400 },
        }),
      ],
    });
    render(<NavigationPanel />);
    expect(screen.getByTestId("estimated-run-times-badge")).toBeTruthy();
    expect(screen.getByTestId("synthetic-schedule-badge")).toBeTruthy();
  });
});



