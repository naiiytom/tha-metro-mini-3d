// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "../../stores/useAppStore";

// The real map needs WebGL and a worker, neither of which jsdom has.
vi.mock("../MapContainer", () => ({ MapContainer: () => null }));

import App from "../../App";

describe("App desktop layout", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
    useAppStore.setState({ activeTab: "lines", uiHidden: false, primaryLang: "en" });
  });

  it("keeps the clock clear of the side panel only while the panel is open", () => {
    render(<App />);
    expect(screen.getByTestId("desktop-time-controls").className).toContain("md:pl-96");

    fireEvent.click(screen.getByRole("button", { name: /collapse navigation panel/i }));
    expect(screen.getByTestId("desktop-time-controls").className).not.toContain("md:pl-96");
  });

  it("leaves a way back after hiding the whole interface (#102)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /hide overlay ui/i }));
    expect(screen.queryByTestId("desktop-time-controls")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /show overlay ui/i }));
    expect(screen.getByTestId("desktop-time-controls")).toBeTruthy();
  });
});
