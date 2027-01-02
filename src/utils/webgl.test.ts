import { describe, expect, it, vi } from "vitest";
import { isWebGL2Available } from "./webgl";

const canvasWith = (getContext: () => unknown) =>
  () => ({ getContext }) as unknown as HTMLCanvasElement;

describe("isWebGL2Available", () => {
  it("accepts a browser that returns a context, and releases the probe", () => {
    const loseContext = vi.fn();
    const gl = { getExtension: () => ({ loseContext }) };
    expect(isWebGL2Available(canvasWith(() => gl))).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it("rejects a browser that returns no context", () => {
    expect(isWebGL2Available(canvasWith(() => null))).toBe(false);
  });

  it("rejects a browser that throws instead of returning null", () => {
    expect(
      isWebGL2Available(
        canvasWith(() => {
          throw new Error("blocked");
        }),
      ),
    ).toBe(false);
  });
});
