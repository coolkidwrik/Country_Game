import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { ISLAND_NATIONS, MICRO_STATES } from "@/components/globe/constants";
import worldTopology from "@/components/globe/data/world.topo.json";
import { namesFor } from "@/lib/game/matching";
import { CONTINENTS } from "@/lib/game/types";
import { COUNTRIES } from "@/data/countries";
import { COUNTRY_GROUPS } from "@/data/groups";

const topology = worldTopology as unknown as Topology<{ countries: GeometryCollection }>;
const mapIds = new Set(
  feature(topology, topology.objects.countries).features.map((f) => String(f.id)),
);
const markerIds = new Set([...Object.keys(MICRO_STATES), ...Object.keys(ISLAND_NATIONS)]);
const countryIds = new Set(COUNTRIES.map((c) => c.id));

describe("country data", () => {
  it("has unique ids", () => {
    expect(countryIds.size).toBe(COUNTRIES.length);
  });

  it("has exactly 193 UN members and 2 observers", () => {
    expect(COUNTRIES.filter((c) => c.status === "un-member")).toHaveLength(193);
    expect(
      COUNTRIES.filter((c) => c.status === "un-observer")
        .map((c) => c.id)
        .sort(),
    ).toEqual(["PSE", "VAT"]);
  });

  it("can draw every country on the globe", () => {
    const missing = COUNTRIES.filter((c) => !mapIds.has(c.id) && !markerIds.has(c.id));
    expect(missing.map((c) => c.id)).toEqual([]);
  });

  it("uses known continents and has a subregion for every country", () => {
    for (const c of COUNTRIES) {
      expect(CONTINENTS).toContain(c.continent);
      expect(c.subregion.length).toBeGreaterThan(0);
    }
  });

  it("never gives two countries the same name or alias", () => {
    const seen = new Map<string, string>();
    for (const c of COUNTRIES) {
      for (const name of namesFor(c)) {
        expect(
          seen.get(name),
          `"${name}" is used by ${seen.get(name)} and ${c.id}`,
        ).toBeUndefined();
        seen.set(name, c.id);
      }
    }
  });
});

describe("country groups", () => {
  it("only refers to countries that exist, without duplicates", () => {
    for (const group of COUNTRY_GROUPS) {
      const unknown = group.members.filter((id) => !countryIds.has(id));
      expect(unknown, group.id).toEqual([]);
      expect(new Set(group.members).size, group.id).toBe(group.members.length);
    }
  });

  it.each([
    ["commonwealth", 56],
    ["eu", 27],
    ["nato", 32],
    ["g7", 7],
    ["g20", 19],
    ["asean", 11],
    ["opec", 11],
    ["arab-league", 22],
    ["equator", 13],
  ])("%s has %i members", (id, count) => {
    expect(COUNTRY_GROUPS.find((g) => g.id === id)?.members).toHaveLength(count);
  });
});
