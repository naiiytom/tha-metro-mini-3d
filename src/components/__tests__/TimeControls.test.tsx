// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "../../stores/useAppStore";
import { TimeControls } from "../TimeControls";

const validation = {
  feedVersion: "20261113",
  routes: 14,
  stations: 198,
  patterns: 64,
  runs: 9609,
  services: 6,
  standInDate: null as number | null,
};

describe("TimeControls stand-in timetable note", () => {
  afterEach(() => cleanup());
  beforeEach(() => useAppStore.setState({ engineStatus: "ready", primaryLang: "en", validation }));

  it("stays hidden while the timetable covers today", () => {
    render(<TimeControls />);
    expect(screen.queryByTestId("stand-in-timetable-note")).toBeNull();
  });

  it("names the date being shown, in both languages", () => {
    useAppStore.setState({ validation: { ...validation, standInDate: 20261226 } });
    const { rerender } = render(<TimeControls />);
    expect(screen.getByTestId("stand-in-timetable-note")).toHaveTextContent("26 December 2026");

    useAppStore.setState({ primaryLang: "th" });
    rerender(<TimeControls />);
    expect(screen.getByTestId("stand-in-timetable-note")).toHaveTextContent("26 ธันวาคม 2569");
  });
});
