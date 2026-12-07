import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { COUNTRY_GROUPS } from "@/data/groups";
import {
  buildPools,
  isIncluded,
  resolvePool,
  slugify,
  togglePool,
  WORLD_POOL_ID,
} from "@/lib/game/pools";

const pools = buildPools(COUNTRIES, COUNTRY_GROUPS);
const ids = (poolIds: string[], level: Parameters<typeof resolvePool>[2] = "un-observers") =>
  resolvePool(poolIds, COUNTRIES, level, pools).map((c) => c.id);

describe("buildPools", () => {
  it("creates world, continent, subregion and group pools with unique ids", () => {
    const poolIds = pools.map((p) => p.id);
    expect(new Set(poolIds).size).toBe(poolIds.length);
    expect(poolIds).toContain(WORLD_POOL_ID);
    expect(poolIds).toContain("continent:north-america");
    expect(poolIds).toContain("subregion:caribbean");
    expect(poolIds).toContain("group:commonwealth");
  });
});

describe("resolvePool", () => {
  it.each([
    ["un", 193],
    ["un-observers", 195],
    ["partially-recognised", 198],
    ["all", COUNTRIES.length],
  ] as const)("the world has the right number of places at level %s", (level, expected) => {
    expect(ids([WORLD_POOL_ID], level)).toHaveLength(expected);
  });

  it("filters by continent", () => {
    const southAmerica = ids(["continent:south-america"]);
    expect(southAmerica).toHaveLength(12);
    expect(southAmerica).toContain("BRA");
    expect(southAmerica).not.toContain("FLK"); // a territory, so not at this level
    expect(ids(["continent:south-america"], "all")).toContain("FLK");
  });

  it("unions several pools without duplicates, sorted by id", () => {
    const result = ids(["group:g7", "group:eu"]);
    expect(new Set(result).size).toBe(result.length);
    expect(result).toEqual([...result].sort());
    expect(result).toContain("JPN");
    expect(result).toContain("POL");
    expect(result.filter((id) => id === "FRA")).toHaveLength(1);
  });

  it("applies the inclusion level to groups too", () => {
    expect(ids(["group:spanish-speaking"], "un-observers")).not.toContain("PRI");
    expect(ids(["group:spanish-speaking"], "all")).toContain("PRI");
  });

  it("throws on an unknown pool id", () => {
    expect(() => ids(["continent:atlantis"])).toThrow(/Unknown pool/);
  });
});

describe("isIncluded", () => {
  const taiwan = COUNTRIES.find((c) => c.id === "TWN")!;
  it("includes partially recognised places only from that level up", () => {
    expect(isIncluded(taiwan, "un-observers")).toBe(false);
    expect(isIncluded(taiwan, "partially-recognised")).toBe(true);
    expect(isIncluded(taiwan, "all")).toBe(true);
  });
});

describe("slugify", () => {
  it("makes URL-safe ids", () => {
    expect(slugify("South-Eastern Asia")).toBe("south-eastern-asia");
    expect(slugify("  Australia and New Zealand ")).toBe("australia-and-new-zealand");
  });
});

describe("togglePool", () => {
  it("swaps the world for a specific pool and back", () => {
    expect(togglePool(["world"], "group:eu")).toEqual(["group:eu"]);
    expect(togglePool(["group:eu"], "group:g7")).toEqual(["group:eu", "group:g7"]);
    expect(togglePool(["group:eu", "group:g7"], "group:eu")).toEqual(["group:g7"]);
    expect(togglePool(["group:eu"], "group:eu")).toEqual(["world"]);
    expect(togglePool(["group:eu", "group:g7"], "world")).toEqual(["world"]);
  });
});
