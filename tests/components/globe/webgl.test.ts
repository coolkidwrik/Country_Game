import { describe, expect, it, vi } from "vitest";
import { supportsWebGL } from "@/components/globe/webgl";

/** A stand-in canvas whose getContext returns the given contexts by name. */
function fakeCanvas(contexts: Record<string, unknown>) {
  return () =>
    ({ getContext: (name: string) => contexts[name] ?? null }) as unknown as HTMLCanvasElement;
}

describe("supportsWebGL", () => {
  it("is true when WebGL 2 or WebGL 1 is available, and frees the test context", () => {
    const loseContext = vi.fn();
    const gl = { getExtension: () => ({ loseContext }) };
    expect(supportsWebGL(fakeCanvas({ webgl2: gl }))).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
    expect(supportsWebGL(fakeCanvas({ webgl: { getExtension: () => null } }))).toBe(true);
  });

  it("is false when there's no WebGL context", () => {
    expect(supportsWebGL(fakeCanvas({}))).toBe(false);
  });

  it("is false when asking for a context throws", () => {
    const throwing = () =>
      ({
        getContext: () => {
          throw new Error("blocked");
        },
      }) as unknown as HTMLCanvasElement;
    expect(supportsWebGL(throwing)).toBe(false);
  });
});
