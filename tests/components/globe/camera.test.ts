import { describe, expect, it } from "vitest";
import { fitDistance, resolveFocus } from "@/components/globe/CameraRig";

describe("fitDistance", () => {
  it("keeps the base distance on landscape and square screens", () => {
    expect(fitDistance(3, 16 / 9, 5)).toBe(3);
    expect(fitDistance(3, 1, 5)).toBe(3);
  });

  it("backs off on portrait screens, up to the maximum", () => {
    const phone = fitDistance(3, 390 / 844, 5);
    expect(phone).toBeGreaterThan(3);
    expect(phone).toBeLessThanOrEqual(5);
    expect(fitDistance(3, 0.05, 5)).toBe(5);
  });
});

describe("resolveFocus", () => {
  it("turns to coordinates as given", () => {
    expect(resolveFocus({ lat: 10, lng: 20 })).toEqual({ lat: 10, lng: 20 });
  });

  it("doesn't turn for a zoom-only focus", () => {
    expect(resolveFocus({ zoom: "default" })).toBeUndefined();
  });
});
