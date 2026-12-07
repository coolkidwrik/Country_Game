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

/**
 * The countries in the union of the selected pools, filtered by the inclusion level and sorted by
 * id so the result does not depend on the order pools were picked in.
 */
export function resolvePool(
  poolIds: readonly PoolId[],
  countries: readonly Country[],
  inclusion: InclusionLevel,
  pools: readonly PoolDefinition[],
): Country[] {
  const selected = poolIds.map((id) => {
    const pool = pools.find((p) => p.id === id);
    if (!pool) throw new Error(`Unknown pool: ${id}`);
    return pool;
  });

  return countries
    .filter((c) => isIncluded(c, inclusion) && selected.some((pool) => pool.includes(c)))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** Picking the world clears everything else; picking anything else clears the world. */
export function togglePool(current: readonly PoolId[], id: PoolId): PoolId[] {
  if (id === WORLD_POOL_ID) return [WORLD_POOL_ID];
  const withoutWorld = current.filter((p) => p !== WORLD_POOL_ID);
  const next = withoutWorld.includes(id)
    ? withoutWorld.filter((p) => p !== id)
    : [...withoutWorld, id];
  return next.length ? next : [WORLD_POOL_ID];
}
