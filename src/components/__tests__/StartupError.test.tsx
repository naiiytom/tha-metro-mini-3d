// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "../../stores/useAppStore";
import { StartupError, StartupErrorBoundary } from "../StartupError";

describe("StartupError", () => {
  beforeEach(() => useAppStore.setState({ primaryLang: "en" }));
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("explains a missing WebGL 2 in the reader's language", () => {
    const { rerender } = render(<StartupError reason="webgl" />);
    expect(screen.getByRole("alert")).toHaveTextContent(/WebGL 2/);
    expect(screen.getByRole("button", { name: "Reload page" })).toBeTruthy();

    useAppStore.setState({ primaryLang: "th" });
    rerender(<StartupError reason="webgl" />);
    expect(screen.getByRole("alert")).toHaveAttribute("lang", "th");
    expect(screen.getByRole("button", { name: "โหลดหน้าใหม่" })).toBeTruthy();
  });

  it("replaces the app when a component throws from an effect", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // MapLibre's constructor throws inside MapContainer's effect, not its render.
    function FailsOnMount() {
      useEffect(() => {
        throw new Error("Failed to initialize WebGL");
      }, []);
      return <p>map</p>;
    }
    render(
      <StartupErrorBoundary>
        <FailsOnMount />
      </StartupErrorBoundary>,
    );
    expect(screen.queryByText("map")).toBeNull();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeTruthy();
  });

  it("renders its children untouched when nothing fails", () => {
    render(
      <StartupErrorBoundary>
        <p>map</p>
      </StartupErrorBoundary>,
    );
    expect(screen.getByText("map")).toBeTruthy();
    expect(screen.queryByTestId("startup-error")).toBeNull();
  });
});
