import { COUNTRIES } from "@/data/countries";
import { COUNTRY_GROUPS } from "@/data/groups";
import { defaultConfig } from "@/lib/game/config";
import { buildPools } from "@/lib/game/pools";
import { createSession, type GameSession } from "@/lib/game/session";
import type { GameConfig, GameRules } from "@/lib/game/types";

type ConfigOverrides = Omit<Partial<GameConfig>, "rules"> & { rules?: Partial<GameRules> };

export const TEST_POOLS = buildPools(COUNTRIES, COUNTRY_GROUPS);

export function makeConfig(overrides: ConfigOverrides = {}): GameConfig {
  const base = defaultConfig("find");
  return { ...base, seed: "test-seed", ...overrides, rules: { ...base.rules, ...overrides.rules } };
}

export function makeSession(overrides: ConfigOverrides = {}): GameSession {
  return createSession(makeConfig(overrides), COUNTRIES, TEST_POOLS);
}
