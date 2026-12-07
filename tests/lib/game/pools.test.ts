import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { COUNTRY_GROUPS } from "@/data/groups";
import {
  buildPools,
  isIncluded,
  poolKindOf,
  resolvePool,
  slugify,
  togglePool,
  WORLD_POOL_ID,
} from "@/lib/game/pools";

const pools = buildPools(COUNTRIES, COUNTRY_GROUPS);
const ids = (
  poolIds: string[],
  level: Parameters<typeof resolvePool>[2] = "un-observers",
  match: Parameters<typeof resolvePool>[4] = "any",
) => resolvePool(poolIds, COUNTRIES, level, pools, match).map((c) => c.id);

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

  it("adds regions together, without duplicates, sorted by id", () => {
    const result = ids(["continent:africa", "continent:europe", "subregion:western-europe"]);
    expect(new Set(result).size).toBe(result.length);
    expect(result).toEqual([...result].sort());
    expect(result).toContain("KEN");
    expect(result).toContain("FRA");
    expect(result).not.toContain("JPN");
  });

  it("uses groups to narrow the selected regions down", () => {
    const landlockedAfrica = ids(["continent:africa", "group:landlocked"]);
    expect(landlockedAfrica).toHaveLength(16);
    expect(landlockedAfrica).toContain("ETH");
    expect(landlockedAfrica).not.toContain("KEN"); // African, but has a coast
    expect(landlockedAfrica).not.toContain("AUT"); // landlocked, but not African
  });

  it("returns nothing when no country is in both the region and the group", () => {
    expect(ids(["continent:africa", "group:doubly-landlocked"])).toEqual([]);
  });

  it("treats groups without a region as the whole world", () => {
    expect(ids(["group:doubly-landlocked"])).toEqual(["LIE", "UZB"]);
    expect(ids(["world", "group:doubly-landlocked"])).toEqual(["LIE", "UZB"]);
  });

  it("matches any or all of several groups", () => {
    const any = ids(["group:g7", "group:eu"], "un-observers", "any");
    expect(any).toContain("JPN"); // G7 only
    expect(any).toContain("POL"); // EU only
    const all = ids(["group:g7", "group:eu"], "un-observers", "all");
    expect(all).toEqual(["DEU", "FRA", "ITA"]);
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
  it("swaps between the world and specific regions", () => {
    expect(togglePool(["world"], "continent:africa")).toEqual(["continent:africa"]);
    expect(togglePool(["continent:africa"], "continent:asia")).toEqual([
      "continent:africa",
      "continent:asia",
    ]);
    expect(togglePool(["continent:africa", "continent:asia"], "world")).toEqual(["world"]);
    expect(togglePool(["continent:africa"], "continent:africa")).toEqual(["world"]);
  });

  it("toggles groups without touching the regions", () => {
    expect(togglePool(["continent:africa"], "group:landlocked")).toEqual([
      "continent:africa",
      "group:landlocked",
    ]);
    expect(togglePool(["world", "group:eu"], "group:g7")).toEqual([
      "world",
      "group:eu",
      "group:g7",
    ]);
    expect(togglePool(["world", "group:eu"], "group:eu")).toEqual(["world"]);
  });

  it("keeps groups when the regions change", () => {
    expect(togglePool(["continent:africa", "group:landlocked"], "world")).toEqual([
      "world",
      "group:landlocked",
    ]);
    expect(togglePool(["continent:africa", "group:landlocked"], "continent:africa")).toEqual([
      "world",
      "group:landlocked",
    ]);
  });
});

describe("poolKindOf", () => {
  it("reads the kind from the id", () => {
    expect(poolKindOf("world")).toBe("world");
    expect(poolKindOf("continent:africa")).toBe("continent");
    expect(poolKindOf("subregion:caribbean")).toBe("subregion");
    expect(poolKindOf("group:eu")).toBe("group");
    expect(() => poolKindOf("planet:mars")).toThrow(/Unknown pool/);
  });
});
