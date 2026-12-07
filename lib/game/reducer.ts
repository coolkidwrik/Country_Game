import { maxScore, pointsAvailable } from "./scoring";
import type { GameSession } from "./session";
import type { CountryId } from "./types";

/**
 * The round lifecycle as a pure state machine:
 *
 *   ready ──start──▶ playing ──(correct | 3rd wrong | out of time | skip)──▶ feedback
 *                      ▲                                                       │
 *                      └───────────────────────── next ◀───────────────────────┘
 *                                                  │ (after the last round)
 *                                                  ▼
 *                                               finished
 *
 * Every action carries `now` (a timestamp in ms) instead of reading the clock, so the reducer is
 * deterministic and timing can be tested exactly. The UI sends performance.now().
 */

export type RoundOutcome = "correct" | "out-of-guesses" | "out-of-time" | "skipped";

export type RoundResult = {
  targetId: CountryId;
  outcome: RoundOutcome;
  wrongGuesses: CountryId[];
  elapsedMs: number;
  points: number;
};

export type ActiveRound = {
  index: number;
  targetId: CountryId;
  startedAt: number;
  wrongGuesses: CountryId[];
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
  const targetId = session.targets[index];
  if (targetId === undefined) throw new Error(`Round ${index} does not exist`);
  return { index, targetId, startedAt: now, wrongGuesses: [] };
}

function endRound(
  state: Extract<GameState, { status: "playing" }>,
  round: ActiveRound,
  outcome: RoundOutcome,
  now: number,
): GameState {
  const rules = state.session.config.rules;
  const elapsedMs = Math.max(0, now - round.startedAt);
  const points =
    outcome === "correct" ? pointsAvailable(elapsedMs, round.wrongGuesses.length, rules) : 0;

  const result: RoundResult = {
    targetId: round.targetId,
    outcome,
    wrongGuesses: round.wrongGuesses,
    elapsedMs,
    points,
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
      if (action.countryId === round.targetId) {
        return endRound(state, round, "correct", action.now);
      }
      // Clicking the same wrong country again is not punished twice.
      if (round.wrongGuesses.includes(action.countryId)) return state;

      const updated = { ...round, wrongGuesses: [...round.wrongGuesses, action.countryId] };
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
      if (nextIndex >= state.session.targets.length) {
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
  correct: number;
  rounds: number;
  accuracy: number;
  totalTimeMs: number;
};

export function summarize(session: GameSession, results: readonly RoundResult[]): GameSummary {
  const correct = results.filter((r) => r.outcome === "correct").length;
  return {
    score: results.reduce((sum, r) => sum + r.points, 0),
    maxScore: maxScore(session.targets.length, session.config.rules),
    correct,
    rounds: session.targets.length,
    accuracy: results.length ? correct / results.length : 0,
    totalTimeMs: results.reduce((sum, r) => sum + r.elapsedMs, 0),
  };
}
