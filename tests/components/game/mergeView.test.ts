import { geoDistance } from "d3-geo";
import { describe, expect, it } from "vitest";
import { continentView, mergeView } from "@/components/game/mergeView";
import { getCountryAnchor } from "@/components/globe/world";

const toRadians = Math.PI / 180;
const lngLat = (id: string): [number, number] => {
  const a = getCountryAnchor(id)!;
  return [a.lng, a.lat];
};

describe("mergeView", () => {
  it("shows the whole continent, not the pair, when the pair is near the middle", () => {
    const view = mergeView("EST", "LVA")!;
    const { centre, distance } = continentView("Europe");
    expect(view.lng).toBeCloseTo(centre[0]);
    expect(view.lat).toBeCloseTo(centre[1]);
    expect(view.distance).toBe(distance);
  });

  it("gives every pair on a continent the same view, so the view is no clue", () => {
    expect(mergeView("FRA", "ESP")).toEqual(mergeView("POL", "DEU"));
  });

  it("moves towards a pair that would otherwise be near the edge of the globe", () => {
    // Indonesia and Timor-Leste are far from the middle of Asia.
    const view = mergeView("IDN", "TLS")!;
    const centre = continentView("Asia").centre;
    expect(geoDistance(centre, lngLat("IDN"))).toBeGreaterThan(40 * toRadians);
    expect(geoDistance([view.lng, view.lat], lngLat("IDN"))).toBeLessThanOrEqual(41 * toRadians);
  });

  it("returns nothing for unknown countries", () => {
    expect(mergeView("XXX", "FRA")).toBeNull();
  });
});

describe("continentView", () => {
  it("backs the camera off further for bigger continents", () => {
    expect(continentView("Asia").distance).toBeGreaterThan(continentView("Europe").distance);
    for (const continent of ["Europe", "Asia", "Africa"] as const) {
      const { distance } = continentView(continent);
      expect(distance).toBeGreaterThanOrEqual(2.2);
      expect(distance).toBeLessThanOrEqual(3.2);
    }
  });
});
