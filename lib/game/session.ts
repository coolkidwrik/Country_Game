import { resolvePool, type PoolDefinition } from "./pools";
import { createRng } from "./rng";
import { singleCountryRounds, type RoundBuilder } from "./rounds";
import type { Country, CountryId, GameConfig } from "./types";

export type GameSession = {
  config: GameConfig;
  /** The rounds in order. Each lists the countries it asks about (one, or two for a merge). */
  rounds: CountryId[][];
  /** How many countries the selected pools contain. */
  poolSize: number;
};

export class EmptyPoolError extends Error {
  constructor(message = "The selected pools contain no countries with the current settings.") {
    super(message);
    this.name = "EmptyPoolError";
  }
}

/** Picks the rounds for a game. Deterministic: the same config always gives the same rounds. */
export function createSession(
  config: GameConfig,
  countries: readonly Country[],
  pools: readonly PoolDefinition[],
  buildRounds: RoundBuilder = singleCountryRounds,
): GameSession {
  if (!config.seed) throw new Error("A game needs a seed. Use randomSeed() to make one.");

  const pool = resolvePool(config.pools, countries, config.inclusion, pools, config.groupMatch);
  if (pool.length === 0) throw new EmptyPoolError();

  const all = buildRounds(pool, createRng(config.seed));
  if (all.length === 0) {
    throw new EmptyPoolError("The selected countries don't give any rounds for this mode.");
  }
  const count = config.rules.rounds === "all" ? all.length : config.rules.rounds;

  return { config, rounds: all.slice(0, Math.min(count, all.length)), poolSize: pool.length };
}
