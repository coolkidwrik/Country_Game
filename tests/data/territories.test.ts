import { describe, expect, it } from "vitest";
import { GLOBE_COUNTRY_IDS } from "@/components/globe/world";
import { COUNTRIES } from "@/data/countries";
import { COUNTED_WITH, partsOf } from "@/data/territories";
import { isIncluded } from "@/lib/game/pools";

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));

describe("territories", () => {
  it("covers every quiz place that isn't a country in name-them-all", () => {
    const notCounted = COUNTRIES.filter((c) => !isIncluded(c, "partially-recognised"));
    for (const c of notCounted) expect(COUNTED_WITH, c.id).toHaveProperty(c.id);
  });

  it("only maps places on the globe to countries that count", () => {
    for (const [part, country] of Object.entries(COUNTED_WITH)) {
      expect(GLOBE_COUNTRY_IDS.has(part), part).toBe(true);
      expect(isIncluded(byId.get(country)!, "partially-recognised"), country).toBe(true);
    }
  });

  it("lists a country with the places coloured in with it", () => {
    expect(partsOf("DNK")).toEqual(["DNK", "GRL"]);
    expect(partsOf("FRA").sort()).toEqual(["ATF", "FRA", "NCL"]);
    expect(partsOf("KEN")).toEqual(["KEN"]);
  });
});
