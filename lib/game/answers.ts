import { findCountryByName, isCorrectAnswer, normalizeName } from "./matching";
import type { Country } from "./types";

export type TypedAnswer =
  /** Nothing (or only spaces and punctuation) was typed. */
  | { kind: "empty" }
  /** The answer names the target, allowing for aliases and small typos. */
  | { kind: "correct" }
  /** The answer clearly names a different country. Counts as a wrong guess. */
  | { kind: "wrong"; country: Country }
  /** Not a country we recognise. Doesn't count as a guess, so a typo can't cost a try. */
  | { kind: "unknown" };

/**
 * Works out what a typed answer means for the current round.
 *
 * `countries` should be every country the game knows (not just the current pool), so typing
 * "Greenland" is recognised as a wrong country rather than as gibberish.
 */
export function interpretTypedAnswer(
  input: string,
  target: Country,
  countries: readonly Country[],
): TypedAnswer {
  if (!normalizeName(input)) return { kind: "empty" };
  if (isCorrectAnswer(input, target, countries)) return { kind: "correct" };
  const named = findCountryByName(input, countries);
  return named ? { kind: "wrong", country: named } : { kind: "unknown" };
}
