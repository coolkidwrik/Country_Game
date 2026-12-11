import { findCountryByName, namesFor, normalizeName } from "./matching";
import type { Country, CountryId } from "./types";

/**
 * "Name them all": no rounds and no points. A clock runs while the player names every country
 * in the pool, in any order, and stops when they've named them all or give up.
 *
 * Like the round reducer, actions carry `now` instead of reading the clock, so it's
 * deterministic and timing is testable.
 */

export type NamedCountry = { id: CountryId; atMs: number };

export type NameAllState = {
  targets: readonly CountryId[];
  startedAt: number;
  /** In the order they were named, with the time since the start. */
  named: NamedCountry[];
  status: "playing" | "finished";
  endedAt?: number;
  gaveUp: boolean;
};

export type NameAllAction =
  { type: "name"; id: CountryId; now: number } | { type: "give-up"; now: number };

export function startNameAll(targets: readonly CountryId[], now: number): NameAllState {
  return { targets, startedAt: now, named: [], status: "playing", gaveUp: false };
}

export function nameAllReducer(state: NameAllState, action: NameAllAction): NameAllState {
  if (state.status === "finished") return state;
  switch (action.type) {
    case "name": {
      if (!state.targets.includes(action.id)) return state;
      if (state.named.some((n) => n.id === action.id)) return state;
      const named = [...state.named, { id: action.id, atMs: action.now - state.startedAt }];
      return named.length === state.targets.length
        ? { ...state, named, status: "finished", endedAt: action.now }
        : { ...state, named };
    }
    case "give-up":
      return { ...state, status: "finished", endedAt: action.now, gaveUp: true };
  }
}

/** Time on the clock: frozen once the game is finished. */
export function elapsedMs(state: NameAllState, now: number): number {
  return Math.max(0, (state.endedAt ?? now) - state.startedAt);
}

/** The targets not named, in pool order. */
export function missedIds(state: NameAllState): CountryId[] {
  const named = new Set(state.named.map((n) => n.id));
  return state.targets.filter((id) => !named.has(id));
}

export type TypedName =
  /** A target not named yet: accept it. */
  | { kind: "named"; country: Country }
  | { kind: "already-named"; country: Country }
  /** A territory: it counts for nothing on its own. */
  | { kind: "territory"; country: Country }
  /** A real country outside the selected pool. */
  | { kind: "not-in-quiz"; country: Country }
  /**
   * Live typing only: the text names a country exactly, but it's also the start of another
   * unnamed country's name ("Niger" → "Nigeria"), so wait for more typing or for Enter.
   */
  | { kind: "wait" }
  | { kind: "no-match" };

export type MatchContext = {
  /** Every country the game knows, so territories and out-of-pool countries are recognised. */
  countries: readonly Country[];
  targets: ReadonlySet<CountryId>;
  named: ReadonlySet<CountryId>;
  /** Places that don't count on their own (territories). */
  territories: ReadonlySet<CountryId>;
};

/**
 * Works out what the text in the box means.
 *
 * - `live` (on every keystroke): only exact names count, so nothing is accepted halfway
 *   through a word, and an exact name that starts another unnamed country's name waits.
 * - `submit` (Enter): exact names are accepted even if they start another name, and small
 *   typos are forgiven.
 */
export function matchTypedName(
  input: string,
  context: MatchContext,
  mode: "live" | "submit",
): TypedName {
  const text = normalizeName(input);
  if (!text) return { kind: "no-match" };

  const exact = context.countries.find((c) => namesFor(c).includes(text));

  if (mode === "live") {
    if (!exact) return { kind: "no-match" };
    const startsAnother = context.countries.some(
      (c) =>
        c.id !== exact.id &&
        context.targets.has(c.id) &&
        !context.named.has(c.id) &&
        namesFor(c).some((name) => name !== text && name.startsWith(text)),
    );
    if (startsAnother) return { kind: "wait" };
    const result = classify(exact, context);
    // While typing, only act on countries in play; everything else waits for Enter.
    return result.kind === "named" || result.kind === "already-named"
      ? result
      : { kind: "no-match" };
  }

  const country = exact ?? findCountryByName(text, context.countries);
  return country ? classify(country, context) : { kind: "no-match" };
}

function classify(country: Country, context: MatchContext): TypedName {
  if (context.territories.has(country.id)) return { kind: "territory", country };
  if (context.named.has(country.id)) return { kind: "already-named", country };
  if (context.targets.has(country.id)) return { kind: "named", country };
  return { kind: "not-in-quiz", country };
}
