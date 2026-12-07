import type { Country } from "./types";

/**
 * Typed-answer matching for name mode and "name them all".
 *
 * Rules:
 * 1. Answers are compared after normalising (case, accents, punctuation, "St" → "Saint", a
 *    leading "The").
 * 2. An exact match on a country's name or one of its aliases is always accepted.
 * 3. Small typos are forgiven (1 edit for names of 5–8 letters, 2 for longer names), but never
 *    when the answer is the exact name of a different country ("Niger" is not "Nigeria") or is
 *    at least as close to a different country ("Austria" is not "Australia").
 */

export function normalizeName(input: string): string {
  const words = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((word) => (word === "st" ? "saint" : word));

  if (words[0] === "the" && words.length > 1) words.shift();
  return words.join(" ");
}

/** Edit distance (insertions, deletions, substitutions), using two rolling rows. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let current = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (previous[j] as number) + 1,
        (current[j - 1] as number) + 1,
        (previous[j - 1] as number) + cost,
      );
    }
    [previous, current] = [current, previous];
  }
  return previous[b.length] as number;
}

/** How many typos are forgiven for a name of this length. */
export function typoAllowance(nameLength: number): number {
  if (nameLength <= 4) return 0;
  if (nameLength <= 8) return 1;
  return 2;
}

/** All normalised names a country is known by. */
export function namesFor(country: Country): string[] {
  return [...new Set([country.name, ...country.aliases].map(normalizeName))];
}

function closestDistance(input: string, country: Country): { distance: number; length: number } {
  let best = { distance: Infinity, length: 0 };
  for (const name of namesFor(country)) {
    const distance = levenshtein(input, name);
    if (distance < best.distance) best = { distance, length: name.length };
  }
  return best;
}

/** Is `input` an acceptable answer for `target`, given every country that could be confused? */
export function isCorrectAnswer(
  input: string,
  target: Country,
  countries: readonly Country[],
): boolean {
  const answer = normalizeName(input);
  if (!answer) return false;
  if (namesFor(target).includes(answer)) return true;

  const others = countries.filter((c) => c.id !== target.id);
  if (others.some((c) => namesFor(c).includes(answer))) return false;

  const { distance, length } = closestDistance(answer, target);
  if (distance > typoAllowance(length)) return false;
  return others.every((c) => closestDistance(answer, c).distance > distance);
}

/** Which country does `input` name? Returns null when there is no clear single match. */
export function findCountryByName(input: string, countries: readonly Country[]): Country | null {
  const answer = normalizeName(input);
  if (!answer) return null;

  const exact = countries.find((c) => namesFor(c).includes(answer));
  if (exact) return exact;

  let best: Country | null = null;
  let bestDistance = Infinity;
  let tie = false;
  for (const country of countries) {
    const { distance, length } = closestDistance(answer, country);
    if (distance > typoAllowance(length)) continue;
    if (distance < bestDistance) {
      best = country;
      bestDistance = distance;
      tie = false;
    } else if (distance === bestDistance) {
      tie = true;
    }
  }
  return tie ? null : best;
}
