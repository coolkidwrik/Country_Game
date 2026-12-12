"use client";

import { useSyncExternalStore } from "react";

/**
 * Can this browser draw the globe? WebGL can be missing on old devices, turned off by the user
 * or an administrator, or blocked when hardware acceleration is disabled.
 *
 * `createCanvas` is a parameter so the check can be unit tested without a browser.
 */
export function supportsWebGL(createCanvas: () => HTMLCanvasElement): boolean {
  try {
    const canvas = createCanvas();
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    // Free the test context straight away; browsers limit how many can exist at once.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

let cached: boolean | undefined;
function checkOnce(): boolean {
  cached ??= supportsWebGL(() => document.createElement("canvas"));
  return cached;
}

const subscribe = () => () => {};

/**
 * `"supported"` or `"unsupported"` in the browser, `"unknown"` during server rendering (there is
 * no canvas on the server, so the answer is only known once the page is running).
 */
export function useWebGLSupport(): "supported" | "unsupported" | "unknown" {
  return useSyncExternalStore(
    subscribe,
    () => (checkOnce() ? "supported" : "unsupported"),
    () => "unknown",
  );
}
