import { resolvePool, type PoolDefinition } from "./pools";
import { createRng, shuffle } from "./rng";
import type { Country, CountryId, GameConfig } from "./types";

export type GameSession = {
  config: GameConfig;
  /** Countries to ask about, in order. */
  targets: CountryId[];
  /** How many countries the selected pools contain. */
  poolSize: number;
};

export class EmptyPoolError extends Error {
  constructor() {
    super("The selected pools contain no countries with the current settings.");
    this.name = "EmptyPoolError";
  }
}

/** Picks the countries for a game. Deterministic: the same config always gives the same rounds. */
export function createSession(
  config: GameConfig,
  countries: readonly Country[],
  pools: readonly PoolDefinition[],
): GameSession {
  if (!config.seed) throw new Error("A game needs a seed. Use randomSeed() to make one.");

  const pool = resolvePool(config.pools, countries, config.inclusion, pools, config.groupMatch);
  if (pool.length === 0) throw new EmptyPoolError();

  const order = shuffle(
    pool.map((c) => c.id),
    createRng(config.seed),
  );
  const rounds = config.rules.rounds === "all" ? order.length : config.rules.rounds;

  return { config, targets: order.slice(0, Math.min(rounds, order.length)), poolSize: pool.length };
}
