import type { ScoringRules } from "./types";

/**
 * Default scoring:
 * - Up to 5 points per country.
 * - One point is lost for every 5 seconds that pass (0–4.99 s → 5, 5–9.99 s → 4, ...).
 * - Each wrong guess costs one point, and the third wrong guess ends the round with 0.
 */
export const DEFAULT_SCORING: ScoringRules = {
  maxPoints: 5,
  decayIntervalMs: 5_000,
  maxWrongGuesses: 3,
};

/** Points the player would get for answering correctly right now. */
export function pointsAvailable(
  elapsedMs: number,
  wrongGuesses: number,
  rules: ScoringRules = DEFAULT_SCORING,
): number {
  if (wrongGuesses >= rules.maxWrongGuesses) return 0;
  const timePenalty = Math.floor(Math.max(0, elapsedMs) / rules.decayIntervalMs);
  return Math.max(0, rules.maxPoints - timePenalty - wrongGuesses);
}

/**
 * Milliseconds until no points are left for a given number of wrong guesses. The round ends at
 * this point because there is nothing left to win.
 */
export function timeUntilNoPointsMs(
  wrongGuesses: number,
  rules: ScoringRules = DEFAULT_SCORING,
): number {
  const pointsLeft = Math.max(0, rules.maxPoints - wrongGuesses);
  return pointsLeft * rules.decayIntervalMs;
}

/** Fraction of the current point that is still left, for drawing a countdown bar (1 → 0). */
export function currentPointProgress(
  elapsedMs: number,
  rules: ScoringRules = DEFAULT_SCORING,
): number {
  const intoInterval = Math.max(0, elapsedMs) % rules.decayIntervalMs;
  return 1 - intoInterval / rules.decayIntervalMs;
}

/** The best possible score when asking about this many countries in total. */
export function maxScore(countries: number, rules: ScoringRules = DEFAULT_SCORING): number {
  return countries * rules.maxPoints;
}
