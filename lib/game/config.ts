import { z } from "zod";
import { defaultAnswer, GAME_MODES, supportsAnswer } from "./modes";
import { WORLD_POOL_ID } from "./pools";
import { DEFAULT_SCORING } from "./scoring";
import type { GameConfig, GameModeId, GameRules, PoolId } from "./types";
import { INCLUSION_LEVELS } from "./types";

/**
 * Game settings live in the URL (?pools=continent:africa&rounds=10&seed=k7mq2xpa) so that any
 * game can be bookmarked or sent to a friend as a challenge. Parsing never throws: anything
 * missing or invalid falls back to a default.
 */

export const ROUND_OPTIONS = [5, 10, 25, 50, "all"] as const;
export const MAX_ROUNDS = 250;

export const DEFAULT_RULES: GameRules = {
  ...DEFAULT_SCORING,
  rounds: 10,
  borders: true,
};

export function defaultConfig(mode: GameModeId): GameConfig {
  return {
    mode,
    pools: [WORLD_POOL_ID],
    groupMatch: "any",
    answer: defaultAnswer(mode),
    inclusion: GAME_MODES[mode].fixedInclusion ?? "un-observers",
    rules: { ...DEFAULT_RULES, ...GAME_MODES[mode].fixedRules },
    seed: "",
  };
}

const searchParamsSchema = z.object({
  pools: z.string().optional(),
  match: z.enum(["any", "all"]).optional().catch(undefined),
  answer: z.string().optional(),
  include: z.enum(INCLUSION_LEVELS).optional().catch(undefined),
  rounds: z
    .union([z.literal("all"), z.coerce.number().int().min(1).max(MAX_ROUNDS)])
    .optional()
    .catch(undefined),
  borders: z.enum(["0", "1"]).optional().catch(undefined),
  seed: z
    .string()
    .regex(/^[a-zA-Z0-9-]{1,32}$/)
    .optional()
    .catch(undefined),
});

type RawSearchParams = URLSearchParams | Record<string, string | string[] | undefined>;

function toRecord(params: RawSearchParams): Record<string, string | undefined> {
  if (params instanceof URLSearchParams) return Object.fromEntries(params.entries());
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
}

export function parseGameConfig(
  mode: GameModeId,
  params: RawSearchParams,
  validPoolIds: ReadonlySet<PoolId>,
): GameConfig {
  const defaults = defaultConfig(mode);
  const parsed = searchParamsSchema.parse(toRecord(params));

  const pools = [
    ...new Set(
      (parsed.pools ?? "")
        .split(",")
        .map((id) => id.trim())
        .filter((id) => validPoolIds.has(id)),
    ),
  ];

  return {
    mode,
    pools: pools.length ? pools : defaults.pools,
    groupMatch: parsed.match ?? defaults.groupMatch,
    answer: parsed.answer && supportsAnswer(mode, parsed.answer) ? parsed.answer : defaults.answer,
    inclusion: GAME_MODES[mode].fixedInclusion ?? parsed.include ?? defaults.inclusion,
    rules: {
      ...defaults.rules,
      rounds: parsed.rounds ?? defaults.rules.rounds,
      borders: parsed.borders ? parsed.borders === "1" : defaults.rules.borders,
      // The mode's fixed rules win over anything in the URL.
      ...GAME_MODES[mode].fixedRules,
    },
    seed: parsed.seed ?? "",
  };
}

export function serializeGameConfig(config: GameConfig): URLSearchParams {
  const params = new URLSearchParams();
  params.set("pools", config.pools.join(","));
  if (config.groupMatch === "all") params.set("match", "all");
  if (config.answer !== defaultAnswer(config.mode)) params.set("answer", config.answer);
  params.set("include", config.inclusion);
  params.set("rounds", String(config.rules.rounds));
  params.set("borders", config.rules.borders ? "1" : "0");
  if (config.seed) params.set("seed", config.seed);
  return params;
}
