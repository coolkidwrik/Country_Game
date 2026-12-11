import type { CountryId } from "@/lib/game/types";

/**
 * Places that don't count as countries on their own in "name them all", mapped to the country
 * whose name colours them in. Naming Denmark turns Greenland green too; typing "Greenland"
 * counts for nothing.
 *
 * Territories go with the country they belong to. Northern Cyprus and Somaliland are
 * unrecognised (or barely recognised) and go with the country that claims them, matching the
 * mode's rule that UN members, observers and partially recognised states are the countries.
 * The French Southern and Antarctic Lands aren't a quiz country, but they are on the globe.
 */
export const COUNTED_WITH: Readonly<Record<CountryId, CountryId>> = {
  GRL: "DNK", // Greenland → Denmark
  FLK: "GBR", // Falkland Islands → United Kingdom
  PRI: "USA", // Puerto Rico → United States
  NCL: "FRA", // New Caledonia → France
  ATF: "FRA", // French Southern and Antarctic Lands → France
  HKG: "CHN", // Hong Kong → China
  MAC: "CHN", // Macau → China
  CYN: "CYP", // Northern Cyprus → Cyprus
  SOL: "SOM", // Somaliland → Somalia
};

/** The country itself plus every place that is coloured in with it. */
export function partsOf(id: CountryId): CountryId[] {
  return [id, ...Object.keys(COUNTED_WITH).filter((part) => COUNTED_WITH[part] === id)];
}
