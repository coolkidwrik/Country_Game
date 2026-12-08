import type { CountryId } from "@/lib/game/types";
import flagUrls from "./flags.generated.json";

/**
 * Flags come from the flag-icons package (MIT), copied into public/flags by
 * `npm run build:flags`. Northern Cyprus and Somaliland have no flag there, so flag mode leaves
 * them out.
 */
const urls: Readonly<Record<string, string>> = flagUrls;

export function getFlagUrl(id: CountryId): string | undefined {
  return urls[id];
}

export function hasFlag(id: CountryId): boolean {
  return id in urls;
}

/**
 * Pairs whose flags are practically identical. In flag mode either country is accepted, since
 * there's no way to tell them apart from the flag alone.
 */
export const LOOK_ALIKE_FLAGS: readonly (readonly [CountryId, CountryId])[] = [
  ["TCD", "ROU"], // Chad and Romania
  ["IDN", "MCO"], // Indonesia and Monaco
];

export function haveSameFlag(a: CountryId, b: CountryId): boolean {
  return a === b || LOOK_ALIKE_FLAGS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}
