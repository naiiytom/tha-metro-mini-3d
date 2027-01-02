/**
 * Whether this browser can hand out the WebGL 2 context the shared
 * MapLibre/Three canvas needs (the SRS browser baseline).
 *
 * The probe context is released straight away: browsers cap how many live
 * contexts a page may hold, and the map needs one of its own right after this.
 */
export function isWebGL2Available(
  createCanvas: () => HTMLCanvasElement = () => document.createElement("canvas"),
): boolean {
  try {
    const gl = createCanvas().getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
