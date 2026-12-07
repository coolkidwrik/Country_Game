import type { CountryGroup } from "@/data/groups";
import type { Country, CountryStatus, InclusionLevel, PoolId } from "./types";
import { CONTINENTS } from "./types";

export type PoolKind = "world" | "continent" | "subregion" | "group";

export type PoolDefinition = {
  id: PoolId;
  kind: PoolKind;
  label: string;
  description?: string;
  includes: (country: Country) => boolean;
};

export const WORLD_POOL_ID = "world";

const INCLUDED_STATUSES: Record<InclusionLevel, readonly CountryStatus[]> = {
  un: ["un-member"],
  "un-observers": ["un-member", "un-observer"],
  "partially-recognised": ["un-member", "un-observer", "partially-recognised"],
  all: ["un-member", "un-observer", "partially-recognised", "unrecognised", "territory"],
};

export const INCLUSION_LABELS: Record<InclusionLevel, string> = {
  un: "UN members (193)",
  "un-observers": "UN members + observers (195)",
  "partially-recognised": "+ partially recognised (Taiwan, Kosovo, W. Sahara)",
  all: "Everything on the map (incl. territories)",
};

export function isIncluded(country: Country, level: InclusionLevel): boolean {
  return INCLUDED_STATUSES[level].includes(country.status);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Builds every selectable pool: the world, each continent, each subregion and each group. */
export function buildPools(
  countries: readonly Country[],
  groups: readonly CountryGroup[],
): PoolDefinition[] {
  const subregions = [...new Set(countries.map((c) => c.subregion))].sort();

  return [
    { id: WORLD_POOL_ID, kind: "world", label: "Whole world", includes: () => true },
    ...CONTINENTS.map((continent): PoolDefinition => ({
      id: `continent:${slugify(continent)}`,
      kind: "continent",
      label: continent,
      includes: (c) => c.continent === continent,
    })),
    ...subregions.map((subregion): PoolDefinition => ({
      id: `subregion:${slugify(subregion)}`,
      kind: "subregion",
      label: subregion,
      includes: (c) => c.subregion === subregion,
    })),
    ...groups.map((group): PoolDefinition => {
      const members = new Set<string>(group.members);
      return {
        id: `group:${group.id}`,
        kind: "group",
        label: group.label,
        description: group.description,
        includes: (c) => members.has(c.id),
      };
    }),
  ];
}

export type GroupMatch = "any" | "all";

/** Pool ids are structured ("group:eu", "continent:africa"), so the kind can be read from the id. */
export function poolKindOf(id: PoolId): PoolKind {
  if (id === WORLD_POOL_ID) return "world";
  const prefix = id.split(":")[0];
  if (prefix === "continent" || prefix === "subregion" || prefix === "group") return prefix;
  throw new Error(`Unknown pool: ${id}`);
}

const isRegion = (id: PoolId) => poolKindOf(id) !== "group";

/**
 * The countries a game draws from:
 *
 *   (region₁ OR region₂ OR …)  AND  (group₁ OR/AND group₂ …)  AND  the inclusion level
 *
 * - Regions (the world, continents, subregions) add up: "Africa + Europe" is both continents.
 *   No region selected means the whole world.
 * - Groups narrow the regions down: "Africa + landlocked" is landlocked African countries.
 *   With several groups, `groupMatch` decides whether a country needs to be in any of them
 *   ("EU or NATO") or all of them ("EU and NATO").
 *
 * The result is sorted by id, so it does not depend on the order pools were picked in.
 */
export function resolvePool(
  poolIds: readonly PoolId[],
  countries: readonly Country[],
  inclusion: InclusionLevel,
  pools: readonly PoolDefinition[],
  groupMatch: GroupMatch = "any",
): Country[] {
  const selected = poolIds.map((id) => {
    const pool = pools.find((p) => p.id === id);
    if (!pool) throw new Error(`Unknown pool: ${id}`);
    return pool;
  });
  const regions = selected.filter((p) => p.kind !== "group");
  const groups = selected.filter((p) => p.kind === "group");

  const inRegion = (c: Country) => regions.length === 0 || regions.some((pool) => pool.includes(c));
  const inGroups = (c: Country) =>
    groups.length === 0 ||
    (groupMatch === "all"
      ? groups.every((pool) => pool.includes(c))
      : groups.some((pool) => pool.includes(c)));

  return countries
    .filter((c) => isIncluded(c, inclusion) && inRegion(c) && inGroups(c))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Updates the selection when a pool chip is clicked. Regions and groups are independent:
 * - Picking the world clears other regions; picking a continent or subregion clears the world.
 *   Removing the last region falls back to the world.
 * - Groups are toggled on and off without touching the regions.
 */
export function togglePool(current: readonly PoolId[], id: PoolId): PoolId[] {
  const regions = current.filter(isRegion);
  const groups = current.filter((p) => !isRegion(p));
  const toggle = (list: PoolId[]) =>
    list.includes(id) ? list.filter((p) => p !== id) : [...list, id];

  let nextRegions: PoolId[];
  let nextGroups = groups;
  if (id === WORLD_POOL_ID) nextRegions = [WORLD_POOL_ID];
  else if (isRegion(id)) nextRegions = toggle(regions.filter((p) => p !== WORLD_POOL_ID));
  else {
    nextRegions = regions;
    nextGroups = toggle(groups);
  }

  return [...(nextRegions.length ? nextRegions : [WORLD_POOL_ID]), ...nextGroups];
}
