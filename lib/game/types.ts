/**
 * Core domain types for the quiz engine.
 *
 * The engine is plain TypeScript with no React or browser dependencies, so it can be unit
 * tested in isolation and reused on the server (e.g. to re-score a submitted game).
 */

/** ISO 3166-1 alpha-3 code (plus a few user-assigned codes such as XKX for Kosovo). */
export type CountryId = string;

export const CONTINENTS = [
  "Africa",
  "Asia",
  "Europe",
  "North America",
  "South America",
  "Oceania",
] as const;
export type Continent = (typeof CONTINENTS)[number];

/**
 * How widely a place is recognised. Drives the "which places count" setting so the game stays
 * neutral: the player decides whether disputed places and territories are in or out.
 */
export type CountryStatus =
  "un-member" | "un-observer" | "partially-recognised" | "unrecognised" | "territory";

export type Country = {
  id: CountryId;
  name: string;
  /** Other accepted names for typed answers ("UK", "Czech Republic", ...). */
  aliases: readonly string[];
  continent: Continent;
  /** UN geoscheme subregion, e.g. "Western Africa". */
  subregion: string;
  status: CountryStatus;
};

/** What the player is shown each round. */
export type PromptType =
  | "name"
  | "flag"
  | "capital"
  | "outline"
  | "highlight"
  | "merged"
  /** No prompt: name everything (name them all). */
  | "none";
/** How the player answers. */
export type AnswerType = "click-globe" | "type" | "multiple-choice";

export const INCLUSION_LEVELS = ["un", "un-observers", "partially-recognised", "all"] as const;
export type InclusionLevel = (typeof INCLUSION_LEVELS)[number];

export type ScoringRules = {
  /** Points for a perfect, fast answer. */
  maxPoints: number;
  /** One point is lost each time this many milliseconds pass. */
  decayIntervalMs: number;
  /** Wrong guesses allowed before the round is lost. Each wrong guess also costs a point. */
  maxWrongGuesses: number;
};

export type GameRules = ScoringRules & {
  /** Number of rounds, or "all" to go through the entire pool. */
  rounds: number | "all";
  /** Show country borders on the globe. */
  borders: boolean;
};

/** Pool id, e.g. "world", "continent:africa", "subregion:caribbean", "group:commonwealth". */
export type PoolId = string;

export type GameConfig = {
  mode: GameModeId;
  /** Regions (world, continents, subregions) and groups. See resolvePool for how they combine. */
  pools: PoolId[];
  /** With several groups: must a country be in any of them or all of them? */
  groupMatch: "any" | "all";
  /** How the player answers. Must be one of the mode's `answers`. */
  answer: AnswerType;
  inclusion: InclusionLevel;
  rules: GameRules;
  /** Same seed + same config ⇒ same countries in the same order. */
  seed: string;
};

export type GameModeId = "find" | "name" | "flag" | "outline" | "merge" | "all";

export type GameMode = {
  id: GameModeId;
  label: string;
  prompt: PromptType;
  /** Ways this mode can be answered. The first is the default. */
  answers: readonly [AnswerType, ...AnswerType[]];
  /**
   * Rules this mode always uses, whatever the URL or setup form says. Spot the merge needs
   * borders (a missing border is the clue) and a slower clock (you have to search for it).
   */
  fixedRules?: Partial<GameRules>;
  /** Which places count, when the mode decides instead of the player. */
  fixedInclusion?: InclusionLevel;
};
