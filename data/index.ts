import { buildPools } from "@/lib/game/pools";
import type { Country, CountryId } from "@/lib/game/types";
import { COUNTRIES } from "./countries";
import { COUNTRY_GROUPS } from "./groups";

export { COUNTRIES, COUNTRY_GROUPS };
export { getFlagUrl, hasFlag, haveSameFlag, LOOK_ALIKE_FLAGS } from "./flags";

/** Every selectable pool, built once from the static data. */
export const POOLS = buildPools(COUNTRIES, COUNTRY_GROUPS);
export const POOL_IDS: ReadonlySet<string> = new Set(POOLS.map((p) => p.id));

const byId = new Map<CountryId, Country>(COUNTRIES.map((c) => [c.id, c]));

export function getCountry(id: CountryId): Country | undefined {
  return byId.get(id);
}
