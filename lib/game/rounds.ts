import { shuffle } from "./rng";
import type { Country, CountryId } from "./types";

/**
 * A round builder turns the pool into every possible round, in a random order. The session then
 * takes as many as the player asked for. Each round is the list of countries it asks about.
 */
export type RoundBuilder = (pool: readonly Country[], rng: () => number) => CountryId[][];

/** One country per round: find, name, flag and outline modes. */
export const singleCountryRounds: RoundBuilder = (pool, rng) =>
  shuffle(
    pool.map((c) => c.id),
    rng,
  ).map((id) => [id]);

/**
 * Two neighbouring countries per round (spot the merge). Both must be in the pool. Each country
 * is used in at most one round, so the pairs in a game never overlap.
 */
export function neighbourPairRounds(
  neighboursOf: (id: CountryId) => readonly CountryId[],
): RoundBuilder {
  return (pool, rng) => {
    const inPool = new Set(pool.map((c) => c.id));
    const pairs: [CountryId, CountryId][] = [];
    for (const { id } of pool) {
      for (const other of neighboursOf(id)) {
        if (inPool.has(other) && id < other) pairs.push([id, other]);
      }
    }

    const used = new Set<CountryId>();
    const rounds: CountryId[][] = [];
    for (const [a, b] of shuffle(pairs, rng)) {
      if (used.has(a) || used.has(b)) continue;
      used.add(a);
      used.add(b);
      rounds.push(rng() < 0.5 ? [a, b] : [b, a]);
    }
    return rounds;
  };
}
