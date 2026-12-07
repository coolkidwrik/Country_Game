import { describe, expect, it } from "vitest";
import { latLngToVector3 } from "@/components/globe/geo";
import {
  GLOBE_COUNTRY_IDS,
  getCountryAnchor,
  getGlobeCountryName,
  WORLD_FEATURES,
} from "@/components/globe/world";

describe("world data", () => {
  it("decodes every country outline with a unique id", () => {
    const ids = WORLD_FEATURES.map((f) => f.id);
    expect(ids).toHaveLength(177);
    expect(new Set(ids).size).toBe(ids.length);
    expect(GLOBE_COUNTRY_IDS.has("SGP")).toBe(true); // marker
    expect(getGlobeCountryName("ATA")).toBe("Antarctica");
  });

  // Rough boxes that each anchor must fall inside: [minLat, maxLat, minLng, maxLng].
  it.each([
    ["BRA", [-20, -5, -60, -40]],
    ["FRA", [43, 49, -1, 6]], // mainland, not French Guiana
    ["USA", [30, 45, -110, -85]], // contiguous states, not Alaska
    ["NOR", [58, 71, 5, 31]],
    ["CHL", [-56, -17, -76, -66]],
    ["RUS", [50, 75, 40, 140]],
    ["IDN", [-9, 6, 95, 141]],
    ["SGP", [1, 2, 103, 104]],
  ] as const)("puts the %s anchor inside the country", (id, [minLat, maxLat, minLng, maxLng]) => {
    const anchor = getCountryAnchor(id);
    expect(anchor).toBeDefined();
    expect(anchor!.lat).toBeGreaterThanOrEqual(minLat);
    expect(anchor!.lat).toBeLessThanOrEqual(maxLat);
    expect(anchor!.lng).toBeGreaterThanOrEqual(minLng);
    expect(anchor!.lng).toBeLessThanOrEqual(maxLng);
  });

  it("returns undefined for unknown ids", () => {
    expect(getCountryAnchor("XXX")).toBeUndefined();
  });
});

describe("latLngToVector3", () => {
  it("maps the poles and equator onto the sphere", () => {
    expect(latLngToVector3(90, 0, 1).y).toBeCloseTo(1);
    expect(latLngToVector3(-90, 0, 1).y).toBeCloseTo(-1);
    expect(latLngToVector3(0, 0, 2).length()).toBeCloseTo(2);
  });
});
