import { maxScore, pointsAvailable } from "./scoring";
import type { GameSession } from "./session";
import type { CountryId } from "./types";

/**
 * The round lifecycle as a pure state machine:
 *
 *   ready ──start──▶ playing ──(all found | 3rd wrong | out of time | skip)──▶ feedback
 *                      ▲                                                       │
 *                      └───────────────────────── next ◀───────────────────────┘
 *                                                  │ (after the last round)
 *                                                  ▼
 *                                               finished
 *
 * A round asks about one or more countries (two in spot the merge). Each country found scores
 * like a normal round at the moment it's found: up to 5, minus the time and wrong-guess
 * penalties so far. A round that ends early keeps the points for the countries already found.
 *
 * Every action carries `now` (a timestamp in ms) instead of reading the clock, so the reducer is
 * deterministic and timing can be tested exactly. The UI sends performance.now().
 */

export type RoundOutcome = "correct" | "out-of-guesses" | "out-of-time" | "skipped";

export type RoundResult = {
  targetIds: CountryId[];
  /** The targets the player found, in the order they were found. */
  found: CountryId[];
  /** "correct" only when every target was found. */
  outcome: RoundOutcome;
  wrongGuesses: CountryId[];
  elapsedMs: number;
  points: number;
};

export type FoundTarget = { id: CountryId; points: number };

export type ActiveRound = {
  index: number;
  targetIds: CountryId[];
  startedAt: number;
  wrongGuesses: CountryId[];
  found: FoundTarget[];
  /** The most recent guess that counted, for feedback ("That's Niger" / "Kenya! One to go"). */
  lastGuess?: { id: CountryId; correct: boolean };
};

export type GameState =
  | { status: "ready"; session: GameSession }
  | { status: "playing"; session: GameSession; round: ActiveRound; results: RoundResult[] }
  | {
      status: "feedback";
      session: GameSession;
      round: ActiveRound;
      /** Includes the round that just ended as its last entry. */
      results: RoundResult[];
    }
  | { status: "finished"; session: GameSession; results: RoundResult[] };

export type GameAction =
  | { type: "start"; now: number }
  | { type: "guess"; countryId: CountryId; now: number }
  | { type: "tick"; now: number }
  | { type: "skip"; now: number }
  | { type: "next"; now: number };

export function initGameState(session: GameSession): GameState {
  return { status: "ready", session };
}

function startRound(session: GameSession, index: number, now: number): ActiveRound {
  const targetIds = session.rounds[index];
  if (targetIds === undefined) throw new Error(`Round ${index} does not exist`);
  return { index, targetIds, startedAt: now, wrongGuesses: [], found: [] };
}

function endRound(
  state: Extract<GameState, { status: "playing" }>,
  round: ActiveRound,
  outcome: RoundOutcome,
  now: number,
): GameState {
  const elapsedMs = Math.max(0, now - round.startedAt);
  const result: RoundResult = {
    targetIds: round.targetIds,
    found: round.found.map((f) => f.id),
    outcome,
    wrongGuesses: round.wrongGuesses,
    elapsedMs,
    points: round.found.reduce((sum, f) => sum + f.points, 0),
  };
  return { ...state, status: "feedback", round, results: [...state.results, result] };
}

function isOutOfTime(round: ActiveRound, now: number, state: GameState): boolean {
  const rules = state.session.config.rules;
  return pointsAvailable(now - round.startedAt, round.wrongGuesses.length, rules) === 0;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start": {
      if (state.status !== "ready") return state;
      return {
        status: "playing",
        session: state.session,
        round: startRound(state.session, 0, action.now),
        results: [],
      };
    }

    case "guess": {
      if (state.status !== "playing") return state;
      const { round } = state;

      // A guess that lands after time ran out (between ticks) does not count.
      if (isOutOfTime(round, action.now, state)) {
        return endRound(state, round, "out-of-time", action.now);
      }
      if (round.targetIds.includes(action.countryId)) {
        // Naming a country you already found again changes nothing.
        if (round.found.some((f) => f.id === action.countryId)) return state;
        const points = pointsAvailable(
          action.now - round.startedAt,
          round.wrongGuesses.length,
          state.session.config.rules,
        );
        const found = { ...round, found: [...round.found, { id: action.countryId, points }] };
        const withGuess = { ...found, lastGuess: { id: action.countryId, correct: true } };
        return withGuess.found.length === round.targetIds.length
          ? endRound(state, withGuess, "correct", action.now)
          : { ...state, round: withGuess };
      }
      // Clicking the same wrong country again is not punished twice.
      if (round.wrongGuesses.includes(action.countryId)) return state;

      const updated = {
        ...round,
        wrongGuesses: [...round.wrongGuesses, action.countryId],
        lastGuess: { id: action.countryId, correct: false },
      };
      if (updated.wrongGuesses.length >= state.session.config.rules.maxWrongGuesses) {
        return endRound(state, updated, "out-of-guesses", action.now);
      }
      if (isOutOfTime(updated, action.now, state)) {
        return endRound(state, updated, "out-of-time", action.now);
      }
      return { ...state, round: updated };
    }

    case "tick": {
      if (state.status !== "playing") return state;
      return isOutOfTime(state.round, action.now, state)
        ? endRound(state, state.round, "out-of-time", action.now)
        : state;
    }

    case "skip": {
      if (state.status !== "playing") return state;
      return endRound(state, state.round, "skipped", action.now);
    }

    case "next": {
      if (state.status !== "feedback") return state;
      const nextIndex = state.round.index + 1;
      if (nextIndex >= state.session.rounds.length) {
        return { status: "finished", session: state.session, results: state.results };
      }
      return {
        status: "playing",
        session: state.session,
        round: startRound(state.session, nextIndex, action.now),
        results: state.results,
      };
    }
  }
}

/** The result of the round that just ended, while in feedback. */
export function lastResult(state: GameState): RoundResult | undefined {
  return state.status === "feedback" ? state.results.at(-1) : undefined;
}

export type GameSummary = {
  score: number;
  maxScore: number;
  /** Rounds where every target was found. */
  correct: number;
  rounds: number;
  accuracy: number;
  totalTimeMs: number;
};

export function summarize(session: GameSession, results: readonly RoundResult[]): GameSummary {
  const correct = results.filter((r) => r.outcome === "correct").length;
  return {
    score: results.reduce((sum, r) => sum + r.points, 0),
    maxScore: maxScore(
      session.rounds.reduce((sum, targets) => sum + targets.length, 0),
      session.config.rules,
    ),
    correct,
    rounds: session.rounds.length,
    accuracy: results.length ? correct / results.length : 0,
    totalTimeMs: results.reduce((sum, r) => sum + r.elapsedMs, 0),
  };
}
